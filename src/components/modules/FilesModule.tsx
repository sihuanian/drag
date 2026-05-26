import { Component, For } from 'solid-js';
import type { ModuleComponentProps } from '../../types/panel';

interface FileItem {
  name: string;
  type: 'file' | 'folder';
  indent: number;
  icon: string;
}

const FilesModule: Component<ModuleComponentProps> = (props) => {
  const files: FileItem[] = [
    { name: 'src', type: 'folder', indent: 0, icon: '📁' },
    { name: 'components', type: 'folder', indent: 1, icon: '📁' },
    { name: 'Panel.tsx', type: 'file', indent: 2, icon: '⚛️' },
    { name: 'Header.tsx', type: 'file', indent: 2, icon: '⚛️' },
    { name: 'hooks', type: 'folder', indent: 1, icon: '📁' },
    { name: 'usePanel.ts', type: 'file', indent: 2, icon: '📜' },
    { name: 'types', type: 'folder', indent: 1, icon: '📁' },
    { name: 'panel.ts', type: 'file', indent: 2, icon: '📜' },
    { name: 'modules', type: 'folder', indent: 1, icon: '📁' },
    { name: 'ChatModule.tsx', type: 'file', indent: 2, icon: '⚛️' },
    { name: 'FilesModule.tsx', type: 'file', indent: 2, icon: '⚛️' },
    { name: 'TerminalModule.tsx', type: 'file', indent: 2, icon: '⚛️' },
    { name: 'App.tsx', type: 'file', indent: 1, icon: '⚛️' },
    { name: 'index.tsx', type: 'file', indent: 1, icon: '⚛️' },
    { name: 'index.css', type: 'file', indent: 1, icon: '🎨' },
    { name: 'package.json', type: 'file', indent: 0, icon: '📦' },
    { name: 'tsconfig.json', type: 'file', indent: 0, icon: '⚙️' },
    { name: 'vite.config.ts', type: 'file', indent: 0, icon: '⚡' },
  ];

  return (
    <div class="flex flex-col h-full overflow-hidden">
      <div class="px-3 py-2 border-b border-white/[0.06] flex items-center gap-2">
        <span class="text-panel-muted/70 text-[11px] font-semibold uppercase tracking-widest">Explorer</span>
      </div>
      <div class="flex-1 overflow-y-auto py-1 scrollbar-thin">
        <For each={files}>
          {(file) => (
            <div
              class="flex items-center gap-2 px-3 py-[5px] hover:bg-white/[0.04] cursor-pointer text-[13px] transition-all duration-150 group"
              style={{ 'padding-left': `${12 + file.indent * 18}px` }}
            >
              <span class="text-sm flex-shrink-0">{file.icon}</span>
              <span class={`${file.type === 'folder' ? 'text-panel-text/90 font-medium' : 'text-panel-muted group-hover:text-panel-text/80'} transition-colors truncate`}>
                {file.name}
              </span>
            </div>
          )}
        </For>
      </div>
    </div>
  );
};

export default FilesModule;
