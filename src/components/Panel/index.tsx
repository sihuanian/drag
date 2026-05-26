import { Component, For, Show } from 'solid-js';
import { usePanelState } from '../../hooks/usePanelState';
import PanelModule from './PanelModule';
import AddModuleButton from './AddModuleButton';
import DropIndicator from './DropIndicator';
import { HiOutlineViewColumns } from 'solid-icons/hi';
import { getModuleDefinition } from '../modules';
import type { DropPosition, PanelColumn } from '../../types/panel';

const Panel: Component = () => {
  const {
    modules,
    rows,
    dragState,
    addModule,
    removeModule,
    resizeColumn,
    resizeRow,
    resizeModule,
    getColumnForModule,
    getColumnConstraints,
    startDrag,
    updateDropPosition,
    endDrag,
    lastMovedId,
    leftSideModuleIds,
    rightSideModuleIds,
    sideWidthRatio,
    resizeSide,
    setContainerRefForResize,
  } = usePanelState();

  /** 容器 DOM 引用 */
  let containerRef: HTMLDivElement | undefined;
  /** 列 DOM 引用映射 */
  const columnRefMap: Record<string, HTMLDivElement> = {};
  /** 行 DOM 引用映射 */
  const rowRefMap: Record<string, HTMLDivElement> = {};

  const getModuleById = (id: string) => modules().find((m) => m.id === id);

  /** 判断是否应该显示列间指示器 */
  const showColumnIndicator = (rowIndex: number, colIndex: number) => {
    const ds = dragState();
    if (!ds.isDragging || !ds.dropPosition) return false;
    if (ds.dropPosition.type !== 'column') return false;
    return ds.dropPosition.rowIndex === rowIndex && ds.dropPosition.columnIndex === colIndex;
  };

  /** 判断是否应该显示列内指示器 */
  const showWithinIndicator = (rowIndex: number, colIndex: number, insertIndex: number) => {
    const ds = dragState();
    if (!ds.isDragging || !ds.dropPosition) return false;
    if (ds.dropPosition.type !== 'within') return false;
    return (
      ds.dropPosition.rowIndex === rowIndex &&
      ds.dropPosition.columnIndex === colIndex &&
      ds.dropPosition.insertIndex === insertIndex
    );
  };

  /** 判断是否应该显示行间指示器 */
  const showRowIndicator = (rowIndex: number) => {
    const ds = dragState();
    if (!ds.isDragging || !ds.dropPosition) return false;
    if (ds.dropPosition.type !== 'row') return false;
    return ds.dropPosition.rowIndex === rowIndex;
  };

  /** 判断是否应该显示侧栏指示器 */
  const showSideIndicator = (side: 'left' | 'right') => {
    const ds = dragState();
    if (!ds.isDragging || !ds.dropPosition) return false;
    if (ds.dropPosition.type !== 'side-column') return false;
    return ds.dropPosition.side === side;
  };

  /** 根据 Y 坐标确定行索引 */
  const getRowIndexFromY = (clientY: number): number => {
    const rs = rows();
    for (let i = 0; i < rs.length; i++) {
      const el = rowRefMap[rs[i].id];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (clientY >= rect.top && clientY <= rect.bottom) return i;
    }
    return rs.length > 0 ? rs.length - 1 : 0;
  };

  /**
   * 处理模块拖拽回调，将占位符替换为真实的行/列索引
   */
  const handleModuleDragOver = (
    rowIndex: number,
    colIndex: number,
    modIndexInCol: number,
    _e: DragEvent,
    dropPos: DropPosition
  ) => {
    // 检查是否在容器的边缘区域（优先于模块级别逻辑）
    // 注意：此处使用外层容器（p-3 的 div）的坐标，与 handleContainerDragOver 保持一致
    if (containerRef) {
      const outerEl = containerRef.parentElement;
      if (outerEl) {
        const outerRect = outerEl.getBoundingClientRect();
        const relativeX = _e.clientX - outerRect.left;
        const relativeY = _e.clientY - outerRect.top;
        const EDGE_ZONE = 36;
        // 顶部边缘 → 新建行
        if (relativeY <= EDGE_ZONE) {
          updateDropPosition({ type: 'row', rowIndex: 0, columnIndex: 0 });
          return;
        }
        // 底部边缘 → 新建行
        if (relativeY >= outerRect.height - EDGE_ZONE) {
          updateDropPosition({ type: 'row', rowIndex: rows().length, columnIndex: 0 });
          return;
        }
        // 左边缘 → 侧栏
        if (relativeX <= EDGE_ZONE) {
          updateDropPosition({ type: 'side-column', rowIndex: 0, columnIndex: 0, side: 'left' });
          return;
        }
        // 右边缘 → 侧栏
        if (relativeX >= outerRect.width - EDGE_ZONE) {
          updateDropPosition({ type: 'side-column', rowIndex: 0, columnIndex: 0, side: 'right' });
          return;
        }
      }
    }

    if (dropPos.type === 'column') {
      if (dropPos.columnIndex === -1) {
        updateDropPosition({ type: 'column', rowIndex, columnIndex: colIndex });
      } else {
        updateDropPosition({ type: 'column', rowIndex, columnIndex: colIndex + 1 });
      }
    } else {
      const actualInsertIndex = dropPos.insertIndex === 0 ? modIndexInCol : modIndexInCol + 1;
      updateDropPosition({
        type: 'within',
        rowIndex,
        columnIndex: colIndex,
        insertIndex: actualInsertIndex,
      });
    }
  };

  /** 列容器拖放事件处理（当鼠标在列内但不在模块上时触发） */
  const handleColumnBodyDragOver = (
    e: DragEvent,
    rowIndex: number,
    colIndex: number,
    column: PanelColumn
  ) => {
    e.preventDefault();
    if (!dragState().isDragging) return;

    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const relativeY = e.clientY - rect.top;
    const yRatio = relativeY / rect.height;

    e.dataTransfer!.dropEffect = 'move';

    if (yRatio < 0.5) {
      updateDropPosition({ type: 'within', rowIndex, columnIndex: colIndex, insertIndex: 0 });
    } else {
      updateDropPosition({
        type: 'within',
        rowIndex,
        columnIndex: colIndex,
        insertIndex: column.moduleIds.length,
      });
    }
  };

  /** 列间拖放区域事件处理 */
  const handleColumnGapDragOver = (e: DragEvent, rowIndex: number, colIndex: number) => {
    e.preventDefault();
    if (!dragState().isDragging) return;
    e.dataTransfer!.dropEffect = 'move';
    updateDropPosition({ type: 'column', rowIndex, columnIndex: colIndex });
  };

  const handleContainerDragOver = (e: DragEvent) => {
    e.preventDefault();
    if (!dragState().isDragging) return;

    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const relativeX = e.clientX - rect.left;
    const relativeY = e.clientY - rect.top;

    const EDGE_ZONE = 36; // 边缘检测区域（px）

    // 顶部边缘 → 新建行
    if (relativeY <= EDGE_ZONE) {
      e.dataTransfer!.dropEffect = 'move';
      updateDropPosition({ type: 'row', rowIndex: 0, columnIndex: 0 });
      return;
    }
    // 底部边缘 → 新建行
    if (relativeY >= rect.height - EDGE_ZONE) {
      e.dataTransfer!.dropEffect = 'move';
      updateDropPosition({ type: 'row', rowIndex: rows().length, columnIndex: 0 });
      return;
    }
    // 左边缘 → 侧栏
    if (relativeX <= EDGE_ZONE) {
      e.dataTransfer!.dropEffect = 'move';
      updateDropPosition({ type: 'side-column', rowIndex: 0, columnIndex: 0, side: 'left' });
      return;
    }
    // 右边缘 → 侧栏
    if (relativeX >= rect.width - EDGE_ZONE) {
      e.dataTransfer!.dropEffect = 'move';
      updateDropPosition({ type: 'side-column', rowIndex: 0, columnIndex: 0, side: 'right' });
      return;
    }
  };

  const handleContainerDrop = (e: DragEvent) => {
    e.preventDefault();
    endDrag();
  };

  const handleContainerDragLeave = (e: DragEvent) => {
    const relatedTarget = e.relatedTarget as HTMLElement | null;
    const currentTarget = e.currentTarget as HTMLElement;
    if (relatedTarget && currentTarget.contains(relatedTarget)) return;
    updateDropPosition(null);
  };

  /** 列宽分隔线拖拽 mousedown */
  const handleColumnSplitterMouseDown = (
    e: MouseEvent,
    rowIndex: number,
    leftColIndex: number,
    rightColIndex: number
  ) => {
    e.preventDefault();
    e.stopPropagation();

    const rs = rows();
    const row = rs[rowIndex];
    if (!row) return;
    const leftCol = row.columns[leftColIndex];
    const rightCol = row.columns[rightColIndex];
    if (!leftCol || !rightCol) return;

    let lastX = e.clientX;

    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'col-resize';

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - lastX;
      lastX = moveEvent.clientX;
      handleResizeWidth(leftCol.id, rightCol.id, deltaX);
    };

    const handleMouseUp = () => {
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  /** 行高分隔线拖拽 mousedown */
  const handleRowSplitterMouseDown = (e: MouseEvent, topRowId: string, bottomRowId: string) => {
    e.preventDefault();
    e.stopPropagation();

    let lastY = e.clientY;

    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'row-resize';

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaY = moveEvent.clientY - lastY;
      lastY = moveEvent.clientY;
      handleResizeRow(topRowId, bottomRowId, deltaY);
    };

    const handleMouseUp = () => {
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  /** 模块高度分隔线拖拽 mousedown */
  const handleModuleSplitterMouseDown = (
    e: MouseEvent,
    columnId: string,
    topModuleId: string,
    bottomModuleId: string
  ) => {
    e.preventDefault();
    e.stopPropagation();

    let lastY = e.clientY;

    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'row-resize';

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaY = moveEvent.clientY - lastY;
      lastY = moveEvent.clientY;
      handleResizeHeight(topModuleId, bottomModuleId, columnId, deltaY);
    };

    const handleMouseUp = () => {
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  /** 处理行高度 resize：将像素增量转换为比例增量，检查约束后应用 */
  const handleResizeRow = (topRowId: string, bottomRowId: string, deltaY: number) => {
    if (!containerRef) return;
    const containerH = containerRef.clientHeight;
    if (containerH === 0) return;

    const allRows = rows();
    const totalRatio = allRows.reduce((sum, r) => sum + r.heightRatio, 0);
    const deltaRatio = (deltaY * totalRatio) / containerH;

    const topRow = allRows.find((r) => r.id === topRowId);
    const bottomRow = allRows.find((r) => r.id === bottomRowId);
    if (!topRow || !bottomRow) return;

    const newTopRatio = topRow.heightRatio + deltaRatio;
    const newBottomRatio = bottomRow.heightRatio - deltaRatio;
    if (newTopRatio <= 0.05 || newBottomRatio <= 0.05) return;

    resizeRow(topRowId, deltaRatio, bottomRowId);
  };

  /** 处理列宽度 resize：将像素增量转换为比例增量，检查约束后应用 */
  const handleResizeWidth = (leftColId: string, rightColId: string, deltaX: number) => {
    // 在行中找到对应列所在的行
    const allRows = rows();
    let leftCol: PanelColumn | undefined;
    let rightCol: PanelColumn | undefined;
    let containingRow: typeof allRows[0] | undefined;

    for (const row of allRows) {
      const l = row.columns.find((c) => c.id === leftColId);
      const r = row.columns.find((c) => c.id === rightColId);
      if (l && r) {
        leftCol = l;
        rightCol = r;
        containingRow = row;
        break;
      }
    }
    if (!leftCol || !rightCol || !containingRow) return;

    const containerW = containerRef?.clientWidth ?? 0;
    if (containerW === 0) return;

    const numCols = containingRow.columns.length;
    const availW = containerW - 10 * (numCols + 1);
    if (availW <= 0) return;

    const totalRatio = containingRow.columns.reduce((sum, c) => sum + c.flexRatio, 0);
    const deltaRatio = (deltaX * totalRatio) / availW;

    const newLeftRatio = leftCol.flexRatio + deltaRatio;
    const newRightRatio = rightCol.flexRatio - deltaRatio;

    if (newLeftRatio <= 0.05 || newRightRatio <= 0.05) return;

    // 像素约束检查
    const leftPixelW = (availW * newLeftRatio) / totalRatio;
    const rightPixelW = (availW * newRightRatio) / totalRatio;

    const leftConstraints = getColumnConstraints(leftColId);
    const rightConstraints = getColumnConstraints(rightColId);

    if (leftPixelW < leftConstraints.minWidth || rightPixelW < rightConstraints.minWidth) return;

    resizeColumn(leftColId, deltaRatio, rightColId);
  };

  /** 处理模块高度 resize：将像素增量转换为比例增量，检查约束后应用 */
  const handleResizeHeight = (
    topModuleId: string,
    bottomModuleId: string,
    columnId: string,
    deltaY: number
  ) => {
    const col = getColumnForModule(topModuleId);
    if (!col || col.id !== columnId) return;

    const colEl = columnRefMap[columnId];
    if (!colEl) return;
    const colH = colEl.clientHeight;
    if (colH === 0) return;

    const numMods = col.moduleIds.length;
    // 分隔线高度（每个分隔线 6px）
    const splitterTotalH = 6 * (numMods - 1);
    const availH = colH - splitterTotalH;
    if (availH <= 0) return;

    const allMods = modules();
    const heightRatios = col.moduleIds.map((id) => {
      const mod = allMods.find((m) => m.id === id);
      return mod?.heightRatio ?? 1;
    });
    const totalRatio = heightRatios.reduce((sum, r) => sum + r, 0);
    const deltaRatio = (deltaY * totalRatio) / availH;

    const topIndex = col.moduleIds.indexOf(topModuleId);
    const bottomIndex = col.moduleIds.indexOf(bottomModuleId);
    if (topIndex === -1 || bottomIndex === -1) return;

    const newTopRatio = heightRatios[topIndex] + deltaRatio;
    const newBottomRatio = heightRatios[bottomIndex] - deltaRatio;

    if (newTopRatio <= 0.05 || newBottomRatio <= 0.05) return;

    const topPixelH = (availH * newTopRatio) / totalRatio;
    const bottomPixelH = (availH * newBottomRatio) / totalRatio;

    const topMod = allMods.find((m) => m.id === topModuleId);
    const bottomMod = allMods.find((m) => m.id === bottomModuleId);
    if (!topMod || !bottomMod) return;

    const topDef = getModuleDefinition(topMod.type);
    const bottomDef = getModuleDefinition(bottomMod.type);

    // 仅对正在缩小的模块检查 minHeight
    const isTopShrinking = deltaRatio < 0;
    const isBottomShrinking = deltaRatio > 0;

    if (isTopShrinking && topPixelH < (topDef?.minHeight ?? 200)) return;
    if (isBottomShrinking && bottomPixelH < (bottomDef?.minHeight ?? 200)) return;

    resizeModule(topModuleId, deltaRatio, bottomModuleId);
  };

  return (
    <div class="h-full w-full flex flex-col bg-panel-bg overflow-hidden">
      {/* Top bar */}
      <div class="flex items-center justify-between px-5 py-3 border-b border-white/[0.06] bg-panel-surface/40 backdrop-blur-sm flex-shrink-0">
        <div class="flex items-center gap-2.5">
          <HiOutlineViewColumns size={18} class="text-panel-accent" />
          <span class="text-sm font-semibold text-panel-text tracking-wide">模块化面板</span>
          <span class="text-xs text-panel-muted ml-2 px-2 py-0.5 rounded-md bg-white/[0.04]">
            {modules().length} 个模块
          </span>
        </div>
        <AddModuleButton onAdd={addModule} />
      </div>

      {/* Module container */}
      <div
        class="flex-1 overflow-hidden p-3"
        onDragOver={handleContainerDragOver}
        onDrop={handleContainerDrop}
        onDragLeave={handleContainerDragLeave}
      >
        <Show
          when={rows().length > 0 || leftSideModuleIds().length > 0 || rightSideModuleIds().length > 0}
          fallback={
            <div class="h-full flex flex-col items-center justify-center text-panel-muted gap-5">
              <div class="w-16 h-16 rounded-2xl bg-panel-surface/60 border border-white/[0.06] flex items-center justify-center">
                <HiOutlineViewColumns size={28} class="text-panel-border" />
              </div>
              <div class="text-center">
                <p class="text-sm font-medium mb-1.5 text-panel-text/70">暂无模块</p>
                <p class="text-xs text-panel-muted">点击上方「添加模块」按钮开始</p>
              </div>
            </div>
          }
        >
          <div
            class="flex h-full w-full"
            ref={(el) => {
              containerRef = el;
              setContainerRefForResize(el);
            }}
          >
            {/* 左侧栏 */}
            <Show when={leftSideModuleIds().length > 0 || showSideIndicator('left')}>
              <div
                class="flex flex-col h-full relative"
                style={{
                  flex: leftSideModuleIds().length > 0 ? `${sideWidthRatio().left} 1 0%` : '0 0 0%',
                  'min-width': 0,
                  'min-height': 0,
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (!dragState().isDragging) return;
                  e.dataTransfer!.dropEffect = 'move';
                  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                  const relativeY = e.clientY - rect.top;
                  const yRatio = relativeY / rect.height;
                  const ids = leftSideModuleIds();
                  const draggedId = dragState().draggedId;
                  // 计算插入位置
                  let insertIndex = ids.length;
                  for (let i = 0; i < ids.length; i++) {
                    const mod = modules().find((m) => m.id === ids[i]);
                    if (!mod) continue;
                    const modEl = document.querySelector(`[data-module-id="${ids[i]}"]`) as HTMLElement;
                    if (modEl) {
                      const modRect = modEl.getBoundingClientRect();
                      if (e.clientY < modRect.top + modRect.height / 2) {
                        insertIndex = i;
                        break;
                      }
                    }
                  }
                  updateDropPosition({ type: 'side-column', rowIndex: 0, columnIndex: 0, side: 'left', insertIndex });
                }}
              >
                {/* 侧栏指示器（左） */}
                <Show when={showSideIndicator('left')}>
                  <div class="absolute top-0 right-0 bottom-0 w-1.5 z-20 pointer-events-none"
                    style={{
                      'border-right': '2px dashed rgba(91, 130, 245, 0.5)',
                      'background': 'rgba(91, 130, 245, 0.06)',
                      'box-shadow': '0 0 12px rgba(91, 130, 245, 0.15)',
                    }}
                  />
                </Show>
                <For each={leftSideModuleIds()}>
                  {(moduleId, getIndex) => (
                    <>
                      <DropIndicator
                        visible={
                          dragState().isDragging &&
                          dragState().dropPosition?.type === 'side-column' &&
                          dragState().dropPosition?.side === 'left' &&
                          dragState().dropPosition?.insertIndex === getIndex()
                        }
                        orientation="horizontal"
                      />
                      <div style={{ flex: '1 1 0%', 'min-height': 0, display: 'flex', 'flex-direction': 'column' }}>
                        <PanelModule
                          data={getModuleById(moduleId)!}
                          dragState={dragState()}
                          lastMovedId={lastMovedId()}
                          onClose={() => removeModule(moduleId)}
                          onDragStart={startDrag}
                          onDragEnd={endDrag}
                          onDragOver={(e, dropPos) => {
                            // 侧栏模块的拖拽处理：先检查边缘，再处理侧栏内排序
                            if (containerRef) {
                              const outerEl = containerRef.parentElement;
                              if (outerEl) {
                                const outerRect = outerEl.getBoundingClientRect();
                                const relativeX = e.clientX - outerRect.left;
                                const relativeY = e.clientY - outerRect.top;
                                const EDGE_ZONE = 36;
                                if (relativeY <= EDGE_ZONE) {
                                  updateDropPosition({ type: 'row', rowIndex: 0, columnIndex: 0 });
                                  return;
                                }
                                if (relativeY >= outerRect.height - EDGE_ZONE) {
                                  updateDropPosition({ type: 'row', rowIndex: rows().length, columnIndex: 0 });
                                  return;
                                }
                                if (relativeX <= EDGE_ZONE) {
                                  updateDropPosition({ type: 'side-column', rowIndex: 0, columnIndex: 0, side: 'left' });
                                  return;
                                }
                                if (relativeX >= outerRect.width - EDGE_ZONE) {
                                  updateDropPosition({ type: 'side-column', rowIndex: 0, columnIndex: 0, side: 'right' });
                                  return;
                                }
                              }
                            }
                            // 侧栏内排序
                            const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                            const yRatio = (e.clientY - rect.top) / rect.height;
                            const idx = getIndex();
                            const insertIdx = yRatio < 0.5 ? idx : idx + 1;
                            updateDropPosition({ type: 'side-column', rowIndex: 0, columnIndex: 0, side: 'left', insertIndex: insertIdx });
                          }}
                        />
                      </div>
                    </>
                  )}
                </For>
                {/* 最后一个模块下方的指示器 */}
                <DropIndicator
                  visible={
                    dragState().isDragging &&
                    dragState().dropPosition?.type === 'side-column' &&
                    dragState().dropPosition?.side === 'left' &&
                    dragState().dropPosition?.insertIndex === leftSideModuleIds().length
                  }
                  orientation="horizontal"
                />
              </div>
            </Show>

            {/* 左侧栏分隔线 */}
            <Show when={leftSideModuleIds().length > 0}>
              <div class="flex-shrink-0 relative" style={{ width: '10px' }}>
                <div
                  class="splitter-v"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    let lastX = e.clientX;
                    document.body.style.userSelect = 'none';
                    document.body.style.cursor = 'col-resize';
                    const handleMouseMove = (moveEvent: MouseEvent) => {
                      const deltaX = moveEvent.clientX - lastX;
                      lastX = moveEvent.clientX;
                      resizeSide('left', deltaX);
                    };
                    const handleMouseUp = () => {
                      document.body.style.userSelect = '';
                      document.body.style.cursor = '';
                      document.removeEventListener('mousemove', handleMouseMove);
                      document.removeEventListener('mouseup', handleMouseUp);
                    };
                    document.addEventListener('mousemove', handleMouseMove);
                    document.addEventListener('mouseup', handleMouseUp);
                  }}
                />
              </div>
            </Show>

            {/* 主内容区 */}
            <div
              class="flex flex-col h-full"
              style={{
                flex: `${sideWidthRatio().main} 1 0%`,
                'min-width': 0,
              }}
            >
              <For each={rows()}>
                {(row, getRowIndex) => (
                  <>
                    {/* 行间分隔线 */}
                    <Show when={getRowIndex() > 0 && !dragState().isDragging}>
                      <div
                        class="splitter-h-row"
                        onMouseDown={(e) => {
                          const rs = rows();
                          const topRow = rs[getRowIndex() - 1];
                          const bottomRow = rs[getRowIndex()];
                          if (topRow && bottomRow)
                            handleRowSplitterMouseDown(e, topRow.id, bottomRow.id);
                        }}
                      />
                    </Show>

                    {/* 行级 DropIndicator */}
                    <Show when={dragState().isDragging}>
                      <DropIndicator
                        visible={showRowIndicator(getRowIndex())}
                        orientation="horizontal"
                      />
                    </Show>

                    {/* 行容器 */}
                    <div
                      ref={(el) => {
                        rowRefMap[row.id] = el;
                      }}
                      class="flex"
                      style={{
                        flex: `${row.heightRatio} 1 0%`,
                        'min-height': 0,
                      }}
                    >
                      {/* 列渲染 */}
                      <For each={row.columns}>
                        {(column, getColIndex) => (
                          <>
                            {/* 列间指示区域 */}
                            <div
                              class="flex-shrink-0 flex items-center relative"
                              style={{ width: '10px' }}
                              onDragOver={(e) =>
                                handleColumnGapDragOver(e, getRowIndex(), getColIndex())
                              }
                            >
                              <DropIndicator
                                visible={showColumnIndicator(getRowIndex(), getColIndex())}
                                orientation="vertical"
                              />
                              <Show
                                when={
                                  getColIndex() > 0 &&
                                  !dragState().isDragging
                                }
                              >
                                <div
                                  class="splitter-v"
                                  onMouseDown={(e) =>
                                    handleColumnSplitterMouseDown(
                                      e,
                                      getRowIndex(),
                                      getColIndex() - 1,
                                      getColIndex()
                                    )
                                  }
                                />
                              </Show>
                            </div>

                            {/* 列容器 */}
                            <div
                              ref={(el) => {
                                columnRefMap[column.id] = el;
                              }}
                              class="flex flex-col h-full"
                              style={{
                                flex: `${column.flexRatio} 1 0%`,
                                'min-width': 0,
                                'min-height': 0,
                              }}
                              onDragOver={(e) =>
                                handleColumnBodyDragOver(
                                  e,
                                  getRowIndex(),
                                  getColIndex(),
                                  column
                                )
                              }
                            >
                              <For each={column.moduleIds}>
                                {(moduleId, getModIndex) => (
                                  <>
                                    <DropIndicator
                                      visible={showWithinIndicator(
                                        getRowIndex(),
                                        getColIndex(),
                                        getModIndex()
                                      )}
                                      orientation="horizontal"
                                    />
                                    <Show when={getModIndex() > 0 && !dragState().isDragging}>
                                      <div
                                        class="splitter-h"
                                        onMouseDown={(e) => {
                                          const rs = rows();
                                          const col = rs[getRowIndex()]?.columns[getColIndex()];
                                          if (!col) return;
                                          const modIdx = getModIndex();
                                          const topModId = col.moduleIds[modIdx - 1];
                                          if (!topModId) return;
                                          handleModuleSplitterMouseDown(
                                            e,
                                            col.id,
                                            topModId,
                                            moduleId
                                          );
                                        }}
                                      />
                                    </Show>
                                    <PanelModule
                                      data={getModuleById(moduleId)!}
                                      dragState={dragState()}
                                      lastMovedId={lastMovedId()}
                                      onClose={() => removeModule(moduleId)}
                                      onDragStart={startDrag}
                                      onDragEnd={endDrag}
                                      onDragOver={(e, dropPos) =>
                                        handleModuleDragOver(
                                          getRowIndex(),
                                          getColIndex(),
                                          getModIndex(),
                                          e,
                                          dropPos
                                        )
                                      }
                                    />
                                  </>
                                )}
                              </For>
                              {/* 列内最后一个模块下方的指示器 */}
                              <DropIndicator
                                visible={showWithinIndicator(
                                  getRowIndex(),
                                  getColIndex(),
                                  column.moduleIds.length
                                )}
                                orientation="horizontal"
                              />
                            </div>
                          </>
                        )}
                      </For>
                      {/* 最后一列右侧的列间指示区域 */}
                      <div
                        class="flex-shrink-0 flex items-center"
                        style={{ width: '10px' }}
                        onDragOver={(e) =>
                          handleColumnGapDragOver(e, getRowIndex(), row.columns.length)
                        }
                      >
                        <DropIndicator
                          visible={showColumnIndicator(getRowIndex(), row.columns.length)}
                          orientation="vertical"
                        />
                      </div>
                    </div>
                  </>
                )}
              </For>
              {/* 最后一行下方的行级指示器 */}
              <Show when={dragState().isDragging}>
                <DropIndicator
                  visible={showRowIndicator(rows().length)}
                  orientation="horizontal"
                />
              </Show>
            </div>

            {/* 右侧栏分隔线 */}
            <Show when={rightSideModuleIds().length > 0}>
              <div class="flex-shrink-0 relative" style={{ width: '10px' }}>
                <div
                  class="splitter-v"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    let lastX = e.clientX;
                    document.body.style.userSelect = 'none';
                    document.body.style.cursor = 'col-resize';
                    const handleMouseMove = (moveEvent: MouseEvent) => {
                      const deltaX = moveEvent.clientX - lastX;
                      lastX = moveEvent.clientX;
                      resizeSide('right', -deltaX);
                    };
                    const handleMouseUp = () => {
                      document.body.style.userSelect = '';
                      document.body.style.cursor = '';
                      document.removeEventListener('mousemove', handleMouseMove);
                      document.removeEventListener('mouseup', handleMouseUp);
                    };
                    document.addEventListener('mousemove', handleMouseMove);
                    document.addEventListener('mouseup', handleMouseUp);
                  }}
                />
              </div>
            </Show>

            {/* 右侧栏 */}
            <Show when={rightSideModuleIds().length > 0 || showSideIndicator('right')}>
              <div
                class="flex flex-col h-full relative"
                style={{
                  flex: rightSideModuleIds().length > 0 ? `${sideWidthRatio().right} 1 0%` : '0 0 0%',
                  'min-width': 0,
                  'min-height': 0,
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (!dragState().isDragging) return;
                  e.dataTransfer!.dropEffect = 'move';
                  const ids = rightSideModuleIds();
                  let insertIndex = ids.length;
                  for (let i = 0; i < ids.length; i++) {
                    const modEl = document.querySelector(`[data-module-id="${ids[i]}"]`) as HTMLElement;
                    if (modEl) {
                      const modRect = modEl.getBoundingClientRect();
                      if (e.clientY < modRect.top + modRect.height / 2) {
                        insertIndex = i;
                        break;
                      }
                    }
                  }
                  updateDropPosition({ type: 'side-column', rowIndex: 0, columnIndex: 0, side: 'right', insertIndex });
                }}
              >
                {/* 侧栏指示器（右） */}
                <Show when={showSideIndicator('right')}>
                  <div class="absolute top-0 left-0 bottom-0 w-1.5 z-20 pointer-events-none"
                    style={{
                      'border-left': '2px dashed rgba(91, 130, 245, 0.5)',
                      'background': 'rgba(91, 130, 245, 0.06)',
                      'box-shadow': '0 0 12px rgba(91, 130, 245, 0.15)',
                    }}
                  />
                </Show>
                <For each={rightSideModuleIds()}>
                  {(moduleId, getIndex) => (
                    <>
                      <DropIndicator
                        visible={
                          dragState().isDragging &&
                          dragState().dropPosition?.type === 'side-column' &&
                          dragState().dropPosition?.side === 'right' &&
                          dragState().dropPosition?.insertIndex === getIndex()
                        }
                        orientation="horizontal"
                      />
                      <div style={{ flex: '1 1 0%', 'min-height': 0, display: 'flex', 'flex-direction': 'column' }}>
                        <PanelModule
                          data={getModuleById(moduleId)!}
                          dragState={dragState()}
                          lastMovedId={lastMovedId()}
                          onClose={() => removeModule(moduleId)}
                          onDragStart={startDrag}
                          onDragEnd={endDrag}
                          onDragOver={(e, dropPos) => {
                            // 侧栏模块的拖拽处理：先检查边缘，再处理侧栏内排序
                            if (containerRef) {
                              const outerEl = containerRef.parentElement;
                              if (outerEl) {
                                const outerRect = outerEl.getBoundingClientRect();
                                const relativeX = e.clientX - outerRect.left;
                                const relativeY = e.clientY - outerRect.top;
                                const EDGE_ZONE = 36;
                                if (relativeY <= EDGE_ZONE) {
                                  updateDropPosition({ type: 'row', rowIndex: 0, columnIndex: 0 });
                                  return;
                                }
                                if (relativeY >= outerRect.height - EDGE_ZONE) {
                                  updateDropPosition({ type: 'row', rowIndex: rows().length, columnIndex: 0 });
                                  return;
                                }
                                if (relativeX <= EDGE_ZONE) {
                                  updateDropPosition({ type: 'side-column', rowIndex: 0, columnIndex: 0, side: 'left' });
                                  return;
                                }
                                if (relativeX >= outerRect.width - EDGE_ZONE) {
                                  updateDropPosition({ type: 'side-column', rowIndex: 0, columnIndex: 0, side: 'right' });
                                  return;
                                }
                              }
                            }
                            // 侧栏内排序
                            const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                            const yRatio = (e.clientY - rect.top) / rect.height;
                            const idx = getIndex();
                            const insertIdx = yRatio < 0.5 ? idx : idx + 1;
                            updateDropPosition({ type: 'side-column', rowIndex: 0, columnIndex: 0, side: 'right', insertIndex: insertIdx });
                          }}
                        />
                      </div>
                    </>
                  )}
                </For>
                {/* 最后一个模块下方的指示器 */}
                <DropIndicator
                  visible={
                    dragState().isDragging &&
                    dragState().dropPosition?.type === 'side-column' &&
                    dragState().dropPosition?.side === 'right' &&
                    dragState().dropPosition?.insertIndex === rightSideModuleIds().length
                  }
                  orientation="horizontal"
                />
              </div>
            </Show>
          </div>
        </Show>
      </div>
    </div>
  );
};

export default Panel;
