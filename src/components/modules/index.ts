import ChatModule from './ChatModule';
import FilesModule from './FilesModule';
import TerminalModule from './TerminalModule';
import type { ModuleTypeDefinition } from '../../types/panel';
import { HiOutlineChatBubbleLeftRight, HiOutlineFolder, HiOutlineCommandLine } from 'solid-icons/hi';

const moduleRegistry: ModuleTypeDefinition[] = [
  {
    type: 'chat',
    title: 'Chat',
    component: ChatModule,
    defaultWidth: 360,
    defaultHeight: 500,
    minWidth: 280,
    minHeight: 300,
    maxWidth: 600,
    maxHeight: 800,
    icon: HiOutlineChatBubbleLeftRight,
  },
  {
    type: 'files',
    title: 'Files',
    component: FilesModule,
    defaultWidth: 300,
    defaultHeight: 500,
    minWidth: 240,
    minHeight: 300,
    maxWidth: 500,
    maxHeight: 800,
    icon: HiOutlineFolder,
  },
  {
    type: 'terminal',
    title: 'Terminal',
    component: TerminalModule,
    defaultWidth: 400,
    defaultHeight: 500,
    minWidth: 320,
    minHeight: 250,
    maxWidth: 700,
    maxHeight: 800,
    icon: HiOutlineCommandLine,
  },
];

export function getModuleDefinition(type: string): ModuleTypeDefinition | undefined {
  return moduleRegistry.find((m) => m.type === type);
}

export function getAllModuleTypes(): ModuleTypeDefinition[] {
  return [...moduleRegistry];
}

export default moduleRegistry;
