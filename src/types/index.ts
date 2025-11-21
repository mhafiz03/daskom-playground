// Type definitions for the jor1k library and compiler

export interface Jor1kWatchInfo {
  event: string;
  path: string;
  info?: {
    oldpath?: string;
    [key: string]: unknown;
  };
}

export interface Jor1kInstance {
  [key: string]: unknown;
  message: {
    Send: (target: string, data: unknown) => void;
    Register?: (type: string, listener: (data: unknown) => void) => void;
  };
  Pause: (pause: boolean) => void;
  Reset: () => void;
  fs: {
    UploadExternalFile: (path: string, file: File) => void;
    TAR: (path: string) => void;
    Sync: (path: string) => void;
    WatchDirectory?: (path: string, callback: (info: { event: string; path: string; info?: unknown }) => void, context?: unknown) => void;
    ReadFile?: (path: string, callback: (file: { name: string; data: ArrayBuffer; mode?: number } | null) => void, context?: unknown) => void;
    DeleteNode?: (path: string) => void;
    CreateDirectory?: (path: string) => void;
    MergeBinaryFile?: (path: string, data: Uint8Array, mode?: number) => void;
    Rename?: (oldPath: string, newPath: string) => void;
  };
}

export interface FileSystemNode {
  name: string;
  path: string;
  isDirectory: boolean;
  children?: FileSystemNode[];
  parent?: FileSystemNode;
}

export interface CompileResult {
  success: boolean;
  errors: Array<{
    row: number;
    column: number;
    type: "error" | "warning" | "info";
    text: string;
  }>;
  output: string;
}

// Extend global Window interface
declare global {
  interface Window {
    require: (module: string) => unknown;
    monaco: {
      editor: {
        setModelMarkers: (
          model: unknown,
          owner: string,
          markers: unknown[]
        ) => void;
      };
    };
  }
}
