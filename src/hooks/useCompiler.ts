import { useState, useEffect, useRef, useCallback } from "react";
import type { Jor1kInstance } from "../types";
import VirtualFileSystem from "../services/VirtualFileSystem";

// Define the Jor1k constructor interface
interface Jor1kContructor {
  new(options: Jor1kOptions): Jor1kInstance;
}

// Define the options for the Jor1k constructor
interface Jor1kOptions {
  term: object;
  path: string;
  workerURL?: string;
  worker?: Worker;
  system: {
    kernelURL: string;
    memorysize?: number;
    cpu?: string;
    ncores?: number;
    dtbURL?: string;
    arch?: string;
  };
  fs: {
    basefsURL: string;
    extendedfsURL: string;
  };
  relayURL?: string;
  statsid?: string;
}

// Define LinuxTerm interface
interface LinuxTerm {
  SetCharReceiveListener?: (callback: (char: string) => void) => void;
}

export const useCompiler = () => {
  const [jor1kInstance, setJor1kInstance] = useState<Jor1kInstance | null>(
    null
  );
  const [isVmReady, setIsVmReady] = useState(false);
  const [isShellReady, setIsShellReady] = useState(false);
  const termRef = useRef<HTMLTableElement>(null);
  const termScrollContainerRef = useRef<HTMLDivElement>(null);
  const isInitializedRef = useRef(false);
  const vfsInitializedRef = useRef(false);
  const termOutputRef = useRef("");
  const waitingForActivateRef = useRef(true);
  const shellDetectedRef = useRef(false);
  const workerRef = useRef<Worker | null>(null);

  // Function to scroll terminal to bottom
  const scrollToBottom = useCallback(() => {
    if (termScrollContainerRef.current) {
      const container = termScrollContainerRef.current;
      // Only auto-scroll if user is already near the bottom (within 100px)
      const isNearBottom =
        container.scrollHeight - container.scrollTop - container.clientHeight <
        100;
      if (isNearBottom) {
        container.scrollTop = container.scrollHeight;
      }
    }
  }, []);

  useEffect(() => {
    let worker: Worker | null = null;

    const initializeJor1k = () => {
      if (
        window.require &&
        termRef.current &&
        !isInitializedRef.current
      ) {
        isInitializedRef.current = true;
        try {
          const Jor1k = window.require("Jor1k") as Jor1kContructor;
          const LinuxTermConstructor = window.require("LinuxTerm") as new (
            id: string
          ) => LinuxTerm;

          // Create the terminal instance first with larger size
          console.log("Creating LinuxTerm with id: tty");
          const linuxTerm = new LinuxTermConstructor("tty");

          // Configure terminal size for more columns
          if (linuxTerm && typeof linuxTerm === "object") {
            // Try to set terminal size if the method exists
            try {
              const termWithSize = linuxTerm as {
                TermSize?: (cols: number, rows: number) => void;
              };
              termWithSize.TermSize?.(120, 30); // 120 columns, 30 rows
            } catch (e) {
              console.log("Could not set terminal size:", e);
            }
          }

          console.log("Creating Worker");
          worker = new Worker("/jor1k-worker-min.js");
          workerRef.current = worker;

          console.log("Creating Jor1k instance");
          const instance = new Jor1k({
            term: linuxTerm,
            path: "/riscv-sys/",
            worker,
            system: {
              kernelURL: "kernel/bbl.bz2",
              dtbURL: "kernel/riscv.dtb",
              arch: "riscv",
              cpu: "wasm",
              memorysize: 64,
            },
            fs: {
              basefsURL: "basefs.json",
              extendedfsURL: "fs.json",
            },
            // statsid: "stats",
            // relayURL: "wss://relay.widgetry.org/",
          });

          setJor1kInstance(instance);

          // Set up terminal character receive listener to detect shell readiness
          if (linuxTerm?.SetCharReceiveListener) {
            linuxTerm.SetCharReceiveListener((char: string) => {
              // console.log("Term received:", char); // Too verbose
              termOutputRef.current += char;

              // Keep terminal output manageable (last 5000 characters)
              if (termOutputRef.current.length > 5000) {
                termOutputRef.current = termOutputRef.current.slice(-2500);
              }

              // Auto-scroll to bottom on new output, but be smarter about it
              // Delay scroll slightly longer for clear commands to avoid blank screen issue
              const isClearCommand =
                termOutputRef.current.includes("\x1b[H\x1b[2J") ||
                termOutputRef.current.includes("\x1b[2J\x1b[H");
              const scrollDelay = isClearCommand ? 50 : 10;
              setTimeout(() => scrollToBottom(), scrollDelay);

              // Check for activation prompt - indicates VM is booting
              if (
                waitingForActivateRef.current &&
                termOutputRef.current.indexOf("activate this console.") !== -1
              ) {
                console.log("VM boot detected, sending activation");
                // Send enter key to activate console
                instance.message.Send("tty0", [13]); // Enter key
                waitingForActivateRef.current = false;
                setIsVmReady(true);
              }

              // Check for shell prompt - indicates shell is ready
              if (
                !shellDetectedRef.current &&
                (termOutputRef.current.includes("$ ") ||
                  termOutputRef.current.includes("# ") ||
                  termOutputRef.current.includes("user@host") ||
                  termOutputRef.current.includes("user@Linux"))
              ) {
                shellDetectedRef.current = true;
                setIsShellReady(true);
                console.log("Shell is ready - detected shell prompt");

                // Initialize VFS when shell is ready
                if (!vfsInitializedRef.current) {
                  vfsInitializedRef.current = true;
                  setTimeout(async () => {
                    try {
                      console.log("Initializing VFS after shell ready detection");
                      await VirtualFileSystem.initialize(instance);
                    } catch (error) {
                      console.error(
                        "Failed to initialize VirtualFileSystem:",
                        error
                      );
                      vfsInitializedRef.current = false;
                    }
                  }, 500); // Small delay to ensure shell is fully ready
                }
              }
            });
          }

          // Directory watching function
          const directoryWatchCallback = (info: {
            event: string;
            path: string;
            info?: unknown;
          }) => {
            console.log("Directory change detected:", info);
          };

          const startWatching = () => {
            // Watch the home directory
            if (instance.fs.WatchDirectory) {
              instance.fs.WatchDirectory("home/user", directoryWatchCallback);
            }
          };

          // Use a timeout to ensure the VM's filesystem is initialized
          setTimeout(startWatching, 2000);
        } catch (initError) {
          console.error("Error initializing jor1k:", initError);
          isInitializedRef.current = false; // Reset on error
        }
      }
    };

    const loadJor1k = () => {
      const existingScript = document.querySelector(
        'script[src="/jor1k-master-min.js"]'
      );
      if (existingScript && typeof window.require === "function") {
        initializeJor1k();
        return;
      }

      const script = document.createElement("script");
      script.src = "/jor1k-master-min.js";
      script.async = true;
      script.onload = initializeJor1k;
      script.onerror = () => console.error("Failed to load jor1k script");
      document.head.appendChild(script);
    };

    loadJor1k();

    return () => {
      // Cleanup Jor1k instance if it exists
      if (worker) {
        console.log("Terminating Jor1k worker");
        worker.terminate();
        workerRef.current = null;
      }

      // Reset initialization flags on cleanup
      isInitializedRef.current = false;
      vfsInitializedRef.current = false;
      waitingForActivateRef.current = true;
      shellDetectedRef.current = false;
      termOutputRef.current = "";
    };
  }, [scrollToBottom]);

  useEffect(() => {
    if (jor1kInstance) {
      // Listen for directory changes
      const dirChangeListener = (data: unknown) => {
        if (typeof data === "string") {
          console.log("Dir changed: " + data);
        }
      };
      if (jor1kInstance.message && jor1kInstance.message.Register) {
        jor1kInstance.message.Register("tty.path", dirChangeListener);
      }
    }
  }, [jor1kInstance]);

  return {
    jor1kInstance,
    isVmReady,
    isShellReady,
    termRef,
    termScrollContainerRef,
    isLoading: !jor1kInstance,
    isReady: isShellReady,
  };
};
