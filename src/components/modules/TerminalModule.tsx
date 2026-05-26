import { Component, For } from 'solid-js';
import type { ModuleComponentProps } from '../../types/panel';

interface TerminalLine {
  id: string;
  text: string;
  type: 'command' | 'output' | 'error' | 'success';
}

const TerminalModule: Component<ModuleComponentProps> = (props) => {
  const lines: TerminalLine[] = [
    { id: '1', text: '$ npm run dev', type: 'command' },
    { id: '2', text: '', type: 'output' },
    { id: '3', text: '  VITE v5.4.0  ready in 234 ms', type: 'success' },
    { id: '4', text: '', type: 'output' },
    { id: '5', text: '  ➜  Local:   http://localhost:3000/', type: 'output' },
    { id: '6', text: '  ➜  Network: http://192.168.1.5:3000/', type: 'output' },
    { id: '7', text: '  ➜  press h + enter to show help', type: 'output' },
    { id: '8', text: '', type: 'output' },
    { id: '9', text: '$ git status', type: 'command' },
    { id: '10', text: 'On branch main', type: 'output' },
    { id: '11', text: 'Changes not staged for commit:', type: 'output' },
    { id: '12', text: '  modified:   src/App.tsx', type: 'error' },
    { id: '13', text: '  modified:   src/components/Panel.tsx', type: 'error' },
    { id: '14', text: '', type: 'output' },
    { id: '15', text: '$ npm run build', type: 'command' },
    { id: '16', text: '✓ built in 1.23s', type: 'success' },
  ];

  const getLineColor = (type: TerminalLine['type']) => {
    switch (type) {
      case 'command': return 'text-emerald-400/90';
      case 'error': return 'text-red-400/80';
      case 'success': return 'text-emerald-300/80';
      default: return 'text-panel-muted/70';
    }
  };

  return (
    <div class="flex flex-col h-full overflow-hidden bg-[#0a0a14]">
      <div class="flex-1 overflow-y-auto p-3.5 font-mono text-xs leading-[1.7] scrollbar-thin">
        <For each={lines}>
          {(line) => (
            <div class={`${getLineColor(line.type)} whitespace-pre ${line.text === '' ? 'h-[1.7em]' : ''}`}>
              {line.text}
            </div>
          )}
        </For>
        <div class="flex items-center text-emerald-400/90 mt-0.5">
          <span class="font-semibold">$ </span>
          <span
            class="inline-block w-[7px] h-[14px] bg-emerald-400/80 ml-0.5"
            style={{ animation: 'cursor-blink 1s step-end infinite' }}
          />
        </div>
      </div>
    </div>
  );
};

export default TerminalModule;
