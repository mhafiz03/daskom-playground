import { configure, fs } from "@zenfs/core";
import { IndexedDB } from "@zenfs/dom";
import type { Jor1kInstance, Jor1kWatchInfo, FileSystemNode } from "../types";

type ChangeListener = () => void;

export class VirtualFileSystem {
  private static instance: VirtualFileSystem | null = null;
  private jor1kInstance: Jor1kInstance | null = null;
  private initialized = false;
  private changeListeners: ChangeListener[] = [];

  private constructor() { }

  static getInstance(): VirtualFileSystem {
    if (!VirtualFileSystem.instance) {
      VirtualFileSystem.instance = new VirtualFileSystem();
    }
    return VirtualFileSystem.instance;
  }

  static isInitialized(): boolean {
    const instance = VirtualFileSystem.getInstance();
    return instance.initialized && instance.jor1kInstance !== null;
  }

  static async syncToVM(): Promise<void> {
    const instance = VirtualFileSystem.getInstance();
    return instance.syncToVM();
  }

  async initialize(jor1kInstance: Jor1kInstance) {
    if (this.initialized && this.jor1kInstance === jor1kInstance) {
      return;
    }

    // If we're already initialized with a different instance, don't re-configure ZenFS
    if (this.initialized && this.jor1kInstance !== jor1kInstance) {
      this.jor1kInstance = jor1kInstance;
      this.setupDirectoryWatching();
      return;
    }

    this.jor1kInstance = jor1kInstance;

    try {
      // Only configure ZenFS once globally
      if (!this.initialized) {
        await configure({
          mounts: {
            "/": IndexedDB,
          },
        });
        console.log("VirtualFileSystem initialized with ZenFS");
        this.initialized = true;
      }

      // Set up directory watching for the VM
      this.setupDirectoryWatching();

      // Sync initial state from VM
      await this.syncFromVM();

      console.log("VM filesystem ready, syncing local files to VM...");
      await this.syncToVM();
    } catch (error) {
      console.error("Failed to initialize VirtualFileSystem:", error);
      // Fall back to memory-only mode without persistence
      this.initialized = true;
    }
  }

  private setupDirectoryWatching() {
    if (!this.jor1kInstance?.fs.WatchDirectory) return;

    // Watch the home/user directory for changes
    this.jor1kInstance.fs.WatchDirectory(
      "home/user",
      (info: { event: string; path: string; info?: unknown }) => {
        console.log("VM filesystem change:", info);
        // Convert to our internal type format
        const watchInfo: Jor1kWatchInfo = {
          event: info.event,
          path: info.path,
          info: info.info as { [key: string]: unknown; oldpath?: string } | undefined
        };
        this.handleVMChange(watchInfo);
      }
    );
  }

  private handleVMChange(info: Jor1kWatchInfo) {
    // Convert VM path to local path
    const localPath = info.path.replace("home/user", "");

    switch (info.event) {
      case "newfile":
      case "write":
        this.syncFileFromVM(info.path);
        break;
      case "newdir":
        this.syncDirectoryFromVM(info.path);
        break;
      case "delete":
        this.deleteLocalNode(localPath);
        break;
      case "rename":
        if (info.info?.oldpath) {
          const oldLocalPath = info.info.oldpath
            .toString()
            .replace("home/user", "");
          this.renameLocalNode(oldLocalPath, localPath);
        }
        break;
    }

    // Notify listeners of changes
    this.notifyChangeListeners();
  }

  private async syncFileFromVM(vmPath: string) {
    if (!this.jor1kInstance?.fs.ReadFile) return;

    const localPath = vmPath.replace("home/user", "") || "/";

    // Add a small delay to ensure file is fully written in VM
    setTimeout(() => {
      this.jor1kInstance!.fs.ReadFile!(vmPath, (file) => {
        if (file && file.data) {
          try {
            // Ensure parent directory exists
            const parentDir = localPath.substring(
              0,
              localPath.lastIndexOf("/")
            );
            if (parentDir && !fs.existsSync(parentDir)) {
              fs.mkdirSync(parentDir, { recursive: true });
            }

            // Convert ArrayBuffer to Uint8Array for ZenFS
            const data = file.data instanceof ArrayBuffer
              ? new Uint8Array(file.data)
              : file.data;

            // Write to local filesystem using Uint8Array directly
            fs.writeFileSync(localPath, data);
            console.log(
              `Synced file from VM: ${vmPath} -> ${localPath}`,
              data.length
            );
          } catch (error) {
            console.error(`Failed to sync file ${vmPath}:`, error);
          }
        } else {
          console.warn(`No file data received for ${vmPath}`);
        }
      });
    }, 10); // Small delay to ensure file is fully written
  }

  private async syncDirectoryFromVM(vmPath: string) {
    const localPath = vmPath.replace("home/user", "") || "/";

    try {
      if (!fs.existsSync(localPath)) {
        fs.mkdirSync(localPath, { recursive: true });
        console.log(`Created directory: ${localPath}`);
      }
    } catch (error) {
      console.error(`Failed to create directory ${localPath}:`, error);
    }
  }

  private deleteLocalNode(localPath: string) {
    try {
      if (fs.existsSync(localPath)) {
        const stats = fs.statSync(localPath);
        if (stats.isDirectory()) {
          fs.rmSync(localPath, { recursive: true, force: true });
        } else {
          fs.unlinkSync(localPath);
        }
        console.log(`Deleted: ${localPath}`);
      }
    } catch (error) {
      console.error(`Failed to delete ${localPath}:`, error);
    }
  }

  private renameLocalNode(oldPath: string, newPath: string) {
    try {
      if (fs.existsSync(oldPath)) {
        // Ensure parent directory exists
        const parentDir = newPath.substring(0, newPath.lastIndexOf("/"));
        if (parentDir && !fs.existsSync(parentDir)) {
          fs.mkdirSync(parentDir, { recursive: true });
        }

        fs.renameSync(oldPath, newPath);
        console.log(`Renamed: ${oldPath} -> ${newPath}`);
      }
    } catch (error) {
      console.error(`Failed to rename ${oldPath} to ${newPath}:`, error);
    }
  }

  private async syncFromVM() {
    // Initial sync - create root structure if needed
    try {
      if (!fs.existsSync("/")) {
        fs.mkdirSync("/", { recursive: true });
      }
    } catch (error) {
      console.error("Failed to create root directory:", error);
    }
  }

  // Sync all local files to the VM (when VM is reloaded/restarted)
  async syncToVM() {
    if (!this.jor1kInstance) {
      console.warn("Cannot sync to VM: jor1kInstance not available");
      return;
    }

    console.log("Starting sync from local storage to VM");

    try {
      // Add a small delay after clearing to ensure it's complete
      await new Promise((resolve) => setTimeout(resolve, 500));

      // Sync the entire directory structure
      await this.syncDirectoryToVM("/");

      console.log("Done syncing local files to VM");
    } catch (error) {
      console.error("Failed to sync to VM:", error);
    }
  }

  private async syncDirectoryToVM(directory: string) {
    if (!this.jor1kInstance) return;

    // Create directory in VM if it's not root
    if (directory !== "/" && this.jor1kInstance.fs.CreateDirectory) {
      try {
        this.jor1kInstance.fs.CreateDirectory("home/user" + directory);
        console.log(`Created directory in VM: home/user${directory}`);
        // Small delay after creating directory
        await new Promise((resolve) => setTimeout(resolve, 50));
      } catch (error) {
        console.warn(`Failed to create directory in VM: ${directory}`, error);
      }
    }

    try {
      // Get all children in this directory
      const children = fs.readdirSync(directory);
      console.log(`Syncing ${children.length} items from ${directory}`);

      // Process directories first
      for (const child of children) {
        const fullPath =
          directory === "/" ? "/" + child : directory + "/" + child;

        try {
          const stats = fs.statSync(fullPath);

          if (stats.isDirectory()) {
            // Recursively sync subdirectories
            await this.syncDirectoryToVM(fullPath);
          }
        } catch (error) {
          console.warn(`Failed to stat directory ${fullPath}:`, error);
        }
      }

      // Then process files with small delays to avoid overwhelming the VM
      for (const child of children) {
        const fullPath =
          directory === "/" ? "/" + child : directory + "/" + child;

        try {
          const stats = fs.statSync(fullPath);

          if (!stats.isDirectory()) {
            // Sync file to VM
            if (this.jor1kInstance.fs.MergeBinaryFile) {
              try {
                const fileData = fs.readFileSync(fullPath);
                this.jor1kInstance.fs.MergeBinaryFile(
                  "home/user" + fullPath,
                  fileData
                );
                console.log(
                  `Synced file to VM: ${fullPath} (${fileData.length} bytes)`
                );

                // Small delay between files to prevent overwhelming the VM
                await new Promise((resolve) => setTimeout(resolve, 10));
              } catch (error) {
                console.error(`Failed to sync file ${fullPath}:`, error);
              }
            }
          }
        } catch (error) {
          console.warn(`Failed to sync ${fullPath}:`, error);
        }
      }
    } catch (error) {
      console.warn(`Failed to read directory ${directory}:`, error);
    }
  }

  // Public API methods
  getDirectoryChildren(path: string = "/"): FileSystemNode[] {
    try {
      // Normalize path
      if (path === "" || path === ".") path = "/";
      if (!path.startsWith("/")) path = "/" + path;

      // Check if directory exists
      if (!fs.existsSync(path)) {
        console.warn(`Directory does not exist: ${path}`);
        return [];
      }

      const stats = fs.statSync(path);
      if (!stats.isDirectory()) {
        console.warn(`Path is not a directory: ${path}`);
        return [];
      }

      // Read directory contents
      const entries = fs.readdirSync(path);
      const children: FileSystemNode[] = [];

      for (const entry of entries) {
        // Skip hidden files/directories
        if (entry.startsWith(".")) continue;

        const entryPath = path === "/" ? `/${entry}` : `${path}/${entry}`;

        try {
          const entryStats = fs.statSync(entryPath);
          children.push({
            name: entry,
            isDirectory: entryStats.isDirectory(),
            path: entryPath,
          });
        } catch (error) {
          console.warn(`Failed to stat ${entryPath}:`, error);
        }
      }

      // Sort: directories first, then files, both alphabetically
      children.sort((a, b) => {
        if (a.isDirectory && !b.isDirectory) return -1;
        if (!a.isDirectory && b.isDirectory) return 1;
        return a.name.localeCompare(b.name);
      });

      return children;
    } catch (error) {
      console.error(`Error reading directory ${path}:`, error);
      return [];
    }
  }

  readFile(path: string): Uint8Array | null {
    try {
      if (!fs.existsSync(path) || fs.statSync(path).isDirectory()) {
        return null;
      }
      return fs.readFileSync(path);
    } catch (error) {
      console.error(`Error reading file ${path}:`, error);
      return null;
    }
  }

  writeFile(path: string, content: string | Uint8Array): boolean {
    try {
      // Ensure parent directory exists
      const parentDir = path.substring(0, path.lastIndexOf("/"));
      if (parentDir && !fs.existsSync(parentDir)) {
        fs.mkdirSync(parentDir, { recursive: true });
      }

      // Write to local filesystem
      fs.writeFileSync(path, content);

      // Sync to VM if available
      this.syncFileToVM(path, content);

      this.notifyChangeListeners();
      return true;
    } catch (error) {
      console.error(`Error writing file ${path}:`, error);
      return false;
    }
  }

  private syncFileToVM(localPath: string, content: string | Uint8Array) {
    if (!this.jor1kInstance?.fs.MergeBinaryFile) return;

    try {
      const vmPath = `home/user${localPath}`;
      const data =
        typeof content === "string"
          ? new TextEncoder().encode(content)
          : content;

      this.jor1kInstance.fs.MergeBinaryFile(vmPath, data);
      console.log(`Synced file to VM: ${localPath} -> ${vmPath}`);
    } catch (error) {
      console.error(`Failed to sync file to VM: ${localPath}`, error);
    }
  }

  createDirectory(path: string): boolean {
    try {
      fs.mkdirSync(path, { recursive: true });

      // Sync to VM
      if (this.jor1kInstance?.fs.CreateDirectory) {
        const vmPath = `home/user${path}`;
        this.jor1kInstance.fs.CreateDirectory(vmPath);
      }

      this.notifyChangeListeners();
      return true;
    } catch (error) {
      console.error(`Error creating directory ${path}:`, error);
      return false;
    }
  }

  deleteNode(path: string): boolean {
    try {
      if (!fs.existsSync(path)) return false;

      const stats = fs.statSync(path);
      if (stats.isDirectory()) {
        fs.rmSync(path, { recursive: true, force: true });
      } else {
        fs.unlinkSync(path);
      }

      // Sync to VM
      if (this.jor1kInstance?.fs.DeleteNode) {
        const vmPath = `home/user${path}`;
        this.jor1kInstance.fs.DeleteNode(vmPath);
      }

      this.notifyChangeListeners();
      return true;
    } catch (error) {
      console.error(`Error deleting ${path}:`, error);
      return false;
    }
  }

  rename(oldPath: string, newPath: string): boolean {
    try {
      if (!fs.existsSync(oldPath)) return false;

      // Ensure parent directory exists
      const parentDir = newPath.substring(0, newPath.lastIndexOf("/"));
      if (parentDir && !fs.existsSync(parentDir)) {
        fs.mkdirSync(parentDir, { recursive: true });
      }

      fs.renameSync(oldPath, newPath);

      // Sync to VM
      if (this.jor1kInstance?.fs.Rename) {
        const oldVMPath = `home/user${oldPath}`;
        const newVMPath = `home/user${newPath}`;
        this.jor1kInstance.fs.Rename(oldVMPath, newVMPath);
      }

      this.notifyChangeListeners();
      return true;
    } catch (error) {
      console.error(`Error renaming ${oldPath} to ${newPath}:`, error);
      return false;
    }
  }

  // Change listener management
  addChangeListener(callback: ChangeListener) {
    this.changeListeners.push(callback);
  }

  removeChangeListener(callback: ChangeListener) {
    const index = this.changeListeners.indexOf(callback);
    if (index > -1) {
      this.changeListeners.splice(index, 1);
    }
  }

  private notifyChangeListeners() {
    this.changeListeners.forEach((callback) => {
      try {
        callback();
      } catch (error) {
        console.error("Error in change listener:", error);
      }
    });
  }

  // Utility methods
  exists(path: string): boolean {
    try {
      return fs.existsSync(path);
    } catch {
      return false;
    }
  }

  isDirectory(path: string): boolean {
    try {
      return fs.existsSync(path) && fs.statSync(path).isDirectory();
    } catch {
      return false;
    }
  }

  isFile(path: string): boolean {
    try {
      return fs.existsSync(path) && fs.statSync(path).isFile();
    } catch {
      return false;
    }
  }
}

export default VirtualFileSystem.getInstance();
