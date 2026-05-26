import { Component, Show } from 'solid-js';
import type { PanelModule as PanelModuleData, DragState, DropPosition } from '../../types/panel';
import { getModuleDefinition } from '../modules';
import ModuleHeader from './ModuleHeader';

interface PanelModuleProps {
  data: PanelModuleData;
  dragState: DragState;
  lastMovedId: string | null;
  onClose: () => void;
  onDragStart: (id: string) => void;
  onDragEnd: () => void;
  /** 模块拖拽回调，e 是原始事件，dropPos 是计算出的落点位置 */
  onDragOver: (e: DragEvent, dropPos: DropPosition) => void;
}

const PanelModule: Component<PanelModuleProps> = (props) => {
  const definition = () => getModuleDefinition(props.data.type);

  const isDragged = () => props.dragState.isDragging && props.dragState.draggedId === props.data.id;

  const handleDragStart = (_e: DragEvent) => {
    props.onDragStart(props.data.id);
  };

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault();
    if (!props.dragState.isDragging) return;
    if (props.dragState.draggedId === props.data.id) return;
    e.stopPropagation();
    e.dataTransfer!.dropEffect = 'move';

    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const relativeX = e.clientX - rect.left;
    const relativeY = e.clientY - rect.top;
    const xRatio = relativeX / rect.width;
    const yRatio = relativeY / rect.height;

    // 当鼠标在模块的顶部 15% 或底部 15% 区域时，优先触发列内插入
    // 这样用户更容易在首行前/尾行后新增一行
    if (yRatio < 0.15 || yRatio > 0.85) {
      props.onDragOver(e, {
        type: 'within',
        rowIndex: -1,
        columnIndex: -1,
        insertIndex: yRatio < 0.5 ? 0 : 1,
      });
    } else if (xRatio < 0.2) {
      props.onDragOver(e, {
        type: 'column',
        rowIndex: -1,
        columnIndex: -1,
      });
    } else if (xRatio > 0.8) {
      props.onDragOver(e, {
        type: 'column',
        rowIndex: -1,
        columnIndex: -2,
      });
    } else {
      props.onDragOver(e, {
        type: 'within',
        rowIndex: -1,
        columnIndex: -1,
        insertIndex: yRatio < 0.5 ? 0 : 1,
      });
    }
  };

  const isJustMoved = () => props.lastMovedId === props.data.id;

  return (
    <div
      data-module-id={props.data.id}
      class={`relative bg-module-bg border border-white/[0.08] rounded-xl overflow-hidden flex flex-col transition-[opacity,box-shadow,border-color,transform] duration-200 ${
        isDragged()
          ? 'opacity-40 shadow-2xl ring-2 ring-panel-accent-blue/30 scale-[0.98]'
          : 'shadow-lg shadow-black/20 hover:shadow-xl hover:shadow-black/30 hover:border-white/[0.12]'
      } ${isJustMoved() ? 'module-drop-in' : ''}`}
      style={{
        flex: `${props.data.heightRatio} 1 0%`,
        'min-height': 0,
        width: '100%',
      }}
      onDragOver={handleDragOver}
    >
      <ModuleHeader
        title={props.data.title}
        icon={definition()?.icon}
        onClose={props.onClose}
        onDragStart={handleDragStart}
        onDragEnd={props.onDragEnd}
        isDragging={isDragged()}
      />

      <div class="flex-1 overflow-hidden">
        <Show when={definition()}>
          {(def) => {
            const ModuleComponent = def().component;
            return <ModuleComponent moduleId={props.data.id} />;
          }}
        </Show>
      </div>
    </div>
  );
};

export default PanelModule;
