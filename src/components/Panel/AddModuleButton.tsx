import { Component, createSignal, Show, For } from 'solid-js';
import { Dynamic, Portal } from 'solid-js/web';
import { HiOutlinePlus, HiOutlineChevronDown } from 'solid-icons/hi';
import { getAllModuleTypes } from '../modules';
import type { ModuleTypeDefinition } from '../../types/panel';

interface AddModuleButtonProps {
  onAdd: (type: string) => void;
}

const AddModuleButton: Component<AddModuleButtonProps> = (props) => {
  const [isOpen, setIsOpen] = createSignal(false);
  const moduleTypes = getAllModuleTypes();
  let buttonRef: HTMLButtonElement | undefined;

  const handleSelect = (type: string) => {
    props.onAdd(type);
    setIsOpen(false);
  };

  const getDropdownStyle = () => {
    if (!buttonRef) return {};
    const rect = buttonRef.getBoundingClientRect();
    return {
      position: 'fixed' as const,
      top: `${rect.bottom + 8}px`,
      left: `${rect.left}px`,
      'z-index': 9999,
    };
  };

  return (
    <div class="relative flex-shrink-0">
      <button
        ref={buttonRef}
        class="flex items-center gap-1.5 px-3.5 py-1.5 bg-panel-accent/10 border border-panel-accent/20 rounded-lg text-panel-accent hover:bg-panel-accent/20 hover:border-panel-accent/35 transition-all duration-200 group"
        onClick={() => setIsOpen(!isOpen())}
      >
        <HiOutlinePlus size={14} class="transition-transform duration-200 group-hover:rotate-90" />
        <span class="text-[13px] font-medium">添加模块</span>
        <HiOutlineChevronDown
          size={12}
          class={`transition-transform duration-200 ${isOpen() ? 'rotate-180' : ''}`}
        />
      </button>

      <Show when={isOpen()}>
        <Portal>
          <div
            class="fixed inset-0"
            style={{ 'z-index': 9998 }}
            onClick={() => setIsOpen(false)}
          />
          <div
            class="w-52 bg-panel-surface/95 backdrop-blur-md border border-white/[0.08] rounded-xl shadow-2xl shadow-black/40 overflow-hidden"
            style={{ ...getDropdownStyle(), animation: 'fadeInSlide 0.15s ease-out' }}
          >
            <div class="p-1.5">
              <For each={moduleTypes}>
                {(moduleType: ModuleTypeDefinition) => (
                  <button
                    class="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-panel-text/80 hover:bg-white/[0.06] hover:text-panel-text transition-all duration-150 text-left"
                    onClick={() => handleSelect(moduleType.type)}
                  >
                    {moduleType.icon && (
                      <span class="text-panel-accent opacity-80">
                        <Dynamic component={moduleType.icon} size={17} />
                      </span>
                    )}
                    <span class="font-medium">{moduleType.title}</span>
                  </button>
                )}
              </For>
            </div>
          </div>
        </Portal>
      </Show>
    </div>
  );
};

export default AddModuleButton;
