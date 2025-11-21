// components/CEditorConsole.tsx
import { useState, useRef, useEffect, useCallback } from 'react';
import Editor from '@monaco-editor/react';
import { useCompiler } from '../hooks/useCompiler';
import VirtualFileSystem from '../services/VirtualFileSystem';
import { FileExplorer } from './FileExplorer';

interface CEditorConsoleProps {
	isVisible: boolean;
}

const defaultCode = `
#include <stdio.h>
int main() {
	// printf() displays the string inside quotation
	printf("Hello, World!\\n");
	return 0;
}
`;

const CEditorConsole: React.FC<CEditorConsoleProps> = ({
	isVisible: initialVisibility,
}) => {
	const [code, setCode] = useState(defaultCode);
	const [isVisible, setIsVisible] = useState(initialVisibility);
	const [editorWidth, setEditorWidth] = useState(50); // Percentage of the width
	const [isCompiling, setIsCompiling] = useState(false);
	const [isFileExplorerOpen, setIsFileExplorerOpen] = useState(false);
	const [selectedFile, setSelectedFile] = useState<string | null>(null);
	const containerRef = useRef<HTMLDivElement>(null);
	const editorRef = useRef<any>(null);

	// Initialize hooks
	const {
		jor1kInstance,
		isShellReady,
		termRef,
		termScrollContainerRef,
		isLoading,
	} = useCompiler();

	function handleEditorDidMount(editor: any, _: any) {
		editorRef.current = editor;
	}

	const handleCodeChange = useCallback((newCode: string | undefined) => {
		if (newCode !== undefined) {
			setCode(newCode);
			// Auto-save to selected file or default to main.c
			const targetFile = selectedFile || "main.c";
			VirtualFileSystem.writeFile(targetFile, newCode);
		}
	}, [selectedFile]);

	const handleFileSelect = useCallback((path: string) => {
		setSelectedFile(path);
		const content = VirtualFileSystem.readFile(path);
		if (content) {
			const textContent = new TextDecoder().decode(content);
			setCode(textContent);
		}
	}, []);

	// Create a default main.c file when VFS is ready
	useEffect(() => {
		if (isShellReady) {
			const defaultFileName = "main.c";
			if (!VirtualFileSystem.exists(defaultFileName)) {
				VirtualFileSystem.writeFile(defaultFileName, defaultCode);
				VirtualFileSystem.syncToVM();
			}
			if (!selectedFile) {
				setSelectedFile(defaultFileName);
			}
		}
	}, [isShellReady, selectedFile]);

	const handleMouseDown = (e: React.MouseEvent) => {
		e.preventDefault();
		const startX = e.clientX;
		const startWidth = editorWidth;

		const handleMouseMove = (event: MouseEvent) => {
			if (containerRef.current) {
				const newWidth =
					startWidth -
					((event.clientX - startX) /
						window.innerWidth) *
					100;
				setEditorWidth(
					Math.min(Math.max(newWidth, 32), 80)
				); // Clamp the width between 20% and 80%
			}
		};

		const handleMouseUp = () => {
			document.removeEventListener(
				'mousemove',
				handleMouseMove
			);
			document.removeEventListener('mouseup', handleMouseUp);
		};

		document.addEventListener('mousemove', handleMouseMove);
		document.addEventListener('mouseup', handleMouseUp);
	};

	const runCode = useCallback(async () => {
		if (!jor1kInstance || !isShellReady || isCompiling) {
			console.warn("VM not ready or already compiling");
			return;
		}

		setIsCompiling(true);
		console.log('Running code...');

		try {
			// Save current file
			const targetFile = selectedFile || "main.c";
			VirtualFileSystem.writeFile(targetFile, code);
			await VirtualFileSystem.syncToVM();

			// Determine file to compile
			const fileToCompile = selectedFile
				? `/ home / user${selectedFile.startsWith('/') ? selectedFile : '/' + selectedFile} `
				: "/home/user/main.c";

			// Output executable name (strip extension)
			const executablePath = fileToCompile.replace(/\.c$/, '');

			// Send compilation command to the VM
			const compileCommand = `gcc - o ${executablePath} ${fileToCompile} && echo "COMPILE_SUCCESS" || echo "COMPILE_FAILED"`;

			// Send the command character by character to the terminal
			for (const char of compileCommand) {
				jor1kInstance.message.Send("tty0", [char.charCodeAt(0)]);
			}
			// Send Enter key
			jor1kInstance.message.Send("tty0", [13]);

			// Wait a moment then run the compiled program
			setTimeout(() => {
				const runCommand = `${executablePath} && echo "EXECUTION_COMPLETE"`;

				for (const char of runCommand) {
					jor1kInstance.message.Send("tty0", [char.charCodeAt(0)]);
				}
				jor1kInstance.message.Send("tty0", [13]);

				// Reset compilation state after execution
				setTimeout(() => {
					setIsCompiling(false);
				}, 1000);
			}, 2000); // Wait 2 seconds for compilation to complete
		} catch (error) {
			console.error("Compilation error:", error);
			setIsCompiling(false);
		}
	}, [jor1kInstance, isShellReady, code, isCompiling, selectedFile]);

	return (
		<div
			className='relative h-full flex-shrink-0'
			style={{ width: `${editorWidth}% ` }}
			ref={containerRef}>
			<div
				className={`transition - all duration - 300 h - [92vh] ${isVisible ? 'block' : 'hidden'
					} `}>
				{/* Resizer Handle on the Left */}
				<div
					className='absolute top-0 left-0 bottom-0 w-1 bg-black/50 cursor-ew-resize z-10'
					onMouseDown={handleMouseDown}
				/>
				<div className='flex h-screen relative pl-1'>
					{/* File Explorer Drawer */}
					<div
						className={`bg-[#1e1e1e] border-r border-gray-700 transition-all duration-300 overflow-hidden flex flex-col flex-shrink-0 ${isFileExplorerOpen ? 'w-64' : 'w-0'
							} `}
					>
						<FileExplorer
							activeFile={selectedFile}
							onFileSelect={handleFileSelect}
							className="h-full"
						/>
					</div>

					<div className='flex flex-col flex-1 h-full relative'>
						{/* Toggle File Explorer Button */}
						<button
							onClick={() => {
								console.log("Toggling File Explorer:", !isFileExplorerOpen);
								setIsFileExplorerOpen(!isFileExplorerOpen);
							}}
							className="absolute top-2 left-2 z-20 p-1 bg-[#2d2d2d] rounded text-gray-400 hover:text-white hover:bg-[#3d3d3d] transition-colors"
							title={isFileExplorerOpen ? "Close File Explorer" : "Open File Explorer"}
						>
							<svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
								<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
							</svg>
						</button>

						<Editor
							className='h-[60vh]'
							defaultLanguage='c'
							defaultValue={defaultCode}
							value={code}
							onChange={handleCodeChange}
							onMount={handleEditorDidMount}
							theme='vs-dark'
							path={selectedFile || undefined} // Help Monaco with file context
						/>
						<div className='flex w-full h-full max-h-[40vh] bg-[#1e1e1e] flex-col'>
							{/* Terminal Area */}
							<div className='flex-1 bg-[#1e1e1e] p-4 overflow-hidden relative'>
								{isLoading && (
									<div className="absolute inset-0 flex items-center justify-center bg-black/80 z-10 text-white">
										<span>Initializing terminal...</span>
									</div>
								)}
								<div
									ref={termScrollContainerRef}
									className="w-full h-full overflow-auto"
								>
									<table
										id="tty"
										ref={termRef}
										className="w-full text-white font-mono text-sm"
										cellPadding="0"
										cellSpacing="0"
										style={{
											fontFamily: "monospace",
											fontSize: "13px",
											display: isLoading ? "none" : "table",
											minWidth: "100%",
											tableLayout: "fixed",
											whiteSpace: "pre"
										}}
									/>
								</div>
							</div>

							{/* Controls */}
							<div className='flex justify-end bg-[#1e1e1e] border-t border-gray-700'>
								<button
									onClick={runCode}
									disabled={!isShellReady || isCompiling}
									className={`bg - [#1e1e1e] h - [5vh] items - center p - 4 pt - 1 text - white flex gap - 2 ${(!isShellReady || isCompiling) ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-800'} `}>
									<svg
										xmlns='http://www.w3.org/2000/svg'
										viewBox='0 0 24 24'
										className='size-5'>
										<path
											fillRule='evenodd'
											d='M4.5 5.653c0-1.427 1.529-2.33 2.779-1.643l11.54 6.347c1.295.712 1.295 2.573 0 3.286L7.28 19.99c-1.25.687-2.779-.217-2.779-1.643V5.653Z'
											clipRule='evenodd'
											fill='white'
										/>
									</svg>
									{isCompiling ? "Compiling..." : "Run"}
								</button>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
};

export default CEditorConsole;
