import React, { Suspense, useMemo } from 'react';
import { useParams, Navigate } from 'react-router-dom';
import { getModuleById, getNextModule, getPrevModule } from '../../config/modules';
import NavigationButton from '../../components/NavigationButton';

// Eagerly load all MDX files
const modules = import.meta.glob('../../content/*.mdx');

const ModuleViewer = () => {
    const { moduleId } = useParams<{ moduleId: string }>();
    const moduleConfig = getModuleById(moduleId || '');

    const ModuleContent = useMemo(() => {
        if (!moduleId) return null;

        // Match the module ID to the file path
        // Assuming file names match module IDs: hello-world.mdx, data-types.mdx, etc.
        const path = `../../content/${moduleId}.mdx`;
        const loader = modules[path];

        if (!loader) return null;

        return React.lazy(loader as any);
    }, [moduleId]);

    if (!moduleConfig || !ModuleContent) {
        return <Navigate to="/404" replace />;
    }

    const prevModule = getPrevModule(moduleConfig.id);
    const nextModule = getNextModule(moduleConfig.id);

    return (
        <div className="flex flex-col h-full">
            <div className="flex-1 overflow-y-auto pr-4">
                <div className="prose prose-invert max-w-none">
                    <Suspense fallback={<div className="text-gray-400">Loading lesson...</div>}>
                        <ModuleContent />
                    </Suspense>
                </div>
            </div>

            <div className='mt-6 pt-4 border-t border-gray-700 flex items-center justify-between'>
                {prevModule ? (
                    <NavigationButton
                        to={prevModule.path}
                        label={prevModule.title}
                        direction='prev'
                    />
                ) : (
                    <div /> // Spacer
                )}

                {nextModule ? (
                    <NavigationButton
                        to={nextModule.path}
                        label={nextModule.title}
                        direction='next'
                    />
                ) : (
                    <div /> // Spacer
                )}
            </div>
        </div>
    );
};

export default ModuleViewer;
