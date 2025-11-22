export interface ModuleConfig {
    id: string;
    title: string;
    path: string;
}

export const modules: ModuleConfig[] = [
    { id: 'hello-world', title: 'Halo Dunia', path: '/c/modules/hello-world' },
    { id: 'data-types', title: 'Tipe Data', path: '/c/modules/data-types' },
    { id: 'if-else', title: 'Percabangan', path: '/c/modules/if-else' },
    { id: 'while-for-loops', title: 'Perulangan', path: '/c/modules/while-for-loops' },
    { id: 'functions-procedures', title: 'Fungsi & Prosedur', path: '/c/modules/functions-procedures' },
    { id: 'arrays', title: 'Array', path: '/c/modules/arrays' },
    { id: 'searching', title: 'Searching', path: '/c/modules/searching' },
    { id: 'recursive-functions', title: 'Fungsi Rekursif', path: '/c/modules/recursive-functions' },
    { id: 'file-handling', title: 'File Handling', path: '/c/modules/file-handling' },
    { id: 'pointers', title: 'Pointer', path: '/c/modules/pointers' },
];

export const getModuleById = (id: string) => modules.find(m => m.id === id);

export const getNextModule = (currentId: string) => {
    const index = modules.findIndex(m => m.id === currentId);
    return index !== -1 && index < modules.length - 1 ? modules[index + 1] : null;
};

export const getPrevModule = (currentId: string) => {
    const index = modules.findIndex(m => m.id === currentId);
    return index > 0 ? modules[index - 1] : null;
};
