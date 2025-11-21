import React, { useState, useEffect, useCallback } from "react";
import type { FileSystemNode } from "../types";
import VirtualFileSystem from "../services/VirtualFileSystem";

interface FileNodeProps {
  node: FileSystemNode;
  onFileSelect: (path: string) => void;
  onFileCreate: (parentPath: string, fileName: string) => void;
  onFileDelete: (path: string) => void;
  onDirectoryCreate: (parentPath: string, dirName: string) => void;
  onDirectoryDelete: (path: string) => void;
  activeFile: string | null;
  level?: number;
}

const FileNode: React.FC<FileNodeProps> = ({
  node,
  onFileSelect,
  onFileCreate,
  onFileDelete,
  onDirectoryCreate,
  onDirectoryDelete,
  activeFile,
  level = 0,
}) => {
  const [isExpanded, setIsExpanded] = useState(level === 0);
  const [children, setChildren] = useState<FileSystemNode[]>([]);

  // Load children when expanded
  useEffect(() => {
    if (node.isDirectory && isExpanded) {
      const childNodes = VirtualFileSystem.getDirectoryChildren(node.path);
      setChildren(childNodes);
    }
  }, [node.path, node.isDirectory, isExpanded]);

  const handleClick = () => {
    if (node.isDirectory) {
      setIsExpanded(!isExpanded);
    } else {
      onFileSelect(node.path);
    }
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    // TODO: Implement context menu for file operations
  };

  return (
    <div className="select-none">
      <div
        className={`flex items-center cursor-pointer px-3 py-2 rounded-lg mx-2 my-1 transition-all duration-150 hover:bg-slate-800 ${activeFile === node.path
            ? "bg-blue-600/20 text-blue-400 border-l-2 border-blue-400"
            : "text-slate-300 hover:text-white"
          }`}
        style={{ paddingLeft: `${level * 16 + 12}px` }}
        onClick={handleClick}
        onContextMenu={handleContextMenu}
      >
        <span className="text-base mr-3 flex-shrink-0">
          {node.isDirectory
            ? isExpanded
              ? "📁"
              : "📂"
            : node.name.endsWith(".c")
              ? "🇨"
              : node.name.endsWith(".h")
                ? "🇭"
                : "📄"}
        </span>
        <span className="flex-1 overflow-hidden text-ellipsis whitespace-nowrap text-sm font-medium">
          {node.name}
        </span>
        {node.isDirectory && (
          <svg
            className={`w-4 h-4 ml-2 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        )}
      </div>
      {node.isDirectory && isExpanded && (
        <div className="ml-2">
          {children.map((child) => (
            <FileNode
              key={child.path}
              node={child}
              onFileSelect={onFileSelect}
              onFileCreate={onFileCreate}
              onFileDelete={onFileDelete}
              onDirectoryCreate={onDirectoryCreate}
              onDirectoryDelete={onDirectoryDelete}
              activeFile={activeFile}
              level={level + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
};

interface FileExplorerProps {
  activeFile: string | null;
  onFileSelect: (path: string) => void;
  className?: string;
}

export const FileExplorer: React.FC<FileExplorerProps> = ({
  activeFile,
  onFileSelect,
  className = "",
}) => {
  const [fileTree, setFileTree] = useState<FileSystemNode[]>([]);

  const loadFileTree = useCallback(() => {
    try {
      const rootNodes = VirtualFileSystem.getDirectoryChildren("/");
      setFileTree(rootNodes);
    } catch (error) {
      console.error("Failed to load file tree:", error);
      setFileTree([]);
    }
  }, []);

  useEffect(() => {
    // Load initial file tree
    loadFileTree();

    // Listen for changes
    const handleChange = () => {
      loadFileTree();
    };

    VirtualFileSystem.addChangeListener(handleChange);

    return () => {
      VirtualFileSystem.removeChangeListener(handleChange);
    };
  }, [loadFileTree]);

  const handleFileCreate = useCallback(
    (parentPath: string, fileName: string) => {
      const filePath =
        parentPath === "/" ? `/${fileName}` : `${parentPath}/${fileName}`;
      if (VirtualFileSystem.writeFile(filePath, "")) {
        console.log(`Created file: ${filePath}`);
      } else {
        console.error(`Failed to create file: ${filePath}`);
      }
    },
    []
  );

  const handleFileDelete = useCallback((path: string) => {
    if (VirtualFileSystem.deleteNode(path)) {
      console.log(`Deleted file: ${path}`);
    } else {
      console.error(`Failed to delete file: ${path}`);
    }
  }, []);

  const handleDirectoryCreate = useCallback(
    (parentPath: string, dirName: string) => {
      const dirPath =
        parentPath === "/" ? `/${dirName}` : `${parentPath}/${dirName}`;
      if (VirtualFileSystem.createDirectory(dirPath)) {
        console.log(`Created directory: ${dirPath}`);
      } else {
        console.error(`Failed to create directory: ${dirPath}`);
      }
    },
    []
  );

  const handleDirectoryDelete = useCallback((path: string) => {
    if (VirtualFileSystem.deleteNode(path)) {
      console.log(`Deleted directory: ${path}`);
    } else {
      console.error(`Failed to delete directory: ${path}`);
    }
  }, []);

  return (
    <div className={`flex flex-col h-full ${className}`}>
      <div className="flex justify-between items-center px-4 py-3 border-b border-slate-700">
        <h3 className="text-blue-300 text-sm font-semibold">File Explorer</h3>
        <div className="flex gap-2">
          <button
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-700 rounded transition-colors"
            title="New File"
            onClick={() => {
              const fileName = prompt("Enter file name:");
              if (fileName) {
                handleFileCreate("/", fileName);
              }
            }}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </button>
          <button
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-700 rounded transition-colors"
            title="New Directory"
            onClick={() => {
              const dirName = prompt("Enter directory name:");
              if (dirName) {
                handleDirectoryCreate("/", dirName);
              }
            }}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto py-2">
        {fileTree.length === 0 ? (
          <div className="text-center text-slate-500 italic p-8">
            <svg className="w-12 h-12 mx-auto mb-3 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
            <p>No files found</p>
            <p className="text-xs mt-1">Create your first file to get started</p>
          </div>
        ) : (
          fileTree.map((node) => (
            <FileNode
              key={node.path}
              node={node}
              onFileSelect={onFileSelect}
              onFileCreate={handleFileCreate}
              onFileDelete={handleFileDelete}
              onDirectoryCreate={handleDirectoryCreate}
              onDirectoryDelete={handleDirectoryDelete}
              activeFile={activeFile}
            />
          ))
        )}
      </div>
    </div>
  );
};
