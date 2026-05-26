import { Component, Show } from 'solid-js';
import { Dynamic } from 'solid-js/web';
import { HiOutlineXMark } from 'solid-icons/hi';
import type { Component as SolidComponent } from 'solid-js';

interface ModuleHeaderProps {
  title: string;
  icon?: SolidComponent<{ size?: number }>;
  onClose: () => void;
  onDragStart: (e: DragEvent) => void;
  onDragEnd: () => void;
  isDragging: boolean;
}

const ModuleHeader: Component<ModuleHeaderProps> = (props) => {
  const handleDragStart = (e: DragEvent) => {
    if (!e.dataTransfer) return;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', '');

    // 创建自定义幽灵图
    const moduleEl = (e.currentTarget as HTMLElement).closest('[data-module-id]') as HTMLElement;
    if (moduleEl) {
      const ghost = moduleEl.cloneNode(true) as HTMLElement;
      ghost.style.cssText = `
        position: fixed; left: -9999px; top: -9999px;
        width: ${moduleEl.offsetWidth * 0.85}px;
        height: ${moduleEl.offsetHeight * 0.85}px;
        opacity: 0.85; transform: scale(0.85);
        border: 2px solid rgba(91, 130, 245, 0.6);
        border-radius: 12px; box-shadow: 0 20px 60px rgba(0,0,0,0.4);
        pointer-events: none; overflow: hidden;
      `;
      document.body.appendChild(ghost);
      e.dataTransfer.setDragImage(ghost, moduleEl.offsetWidth * 0.42, 20);
      requestAnimationFrame(() => ghost.remove());
    }

    props.onDragStart(e);
  };

  return (
    <div
      class={`flex items-center justify-between px-4 py-2.5 bg-module-header/60 rounded-t-xl border-b border-white/[0.06] select-none transition-all duration-200 ${
        props.isDragging ? 'opacity-60 cursor-grabbing' : 'cursor-grab'
      }`}
      draggable={true}
      onDragStart={handleDragStart}
      onDragEnd={props.onDragEnd}
    >
      <div class="flex items-center gap-2.5 min-w-0">
        {props.icon && (
          <div class="text-panel-accent flex-shrink-0 opacity-80">
            <Dynamic component={props.icon} size={15} />
          </div>
        )}
        <span class="text-[13px] font-medium text-panel-text/90 truncate tracking-wide">{props.title}</span>
      </div>
      <button
        class="flex-shrink-0 p-1.5 rounded-lg hover:bg-white/[0.08] text-panel-muted/60 hover:text-panel-text transition-all duration-200"
        onClick={(e) => {
          e.stopPropagation();
          props.onClose();
        }}
        title="关闭模块"
      >
        <HiOutlineXMark size={13} />
      </button>
    </div>
  );
};

export default ModuleHeader;
