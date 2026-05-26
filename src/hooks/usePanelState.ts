import { createSignal } from 'solid-js';
import type { PanelModule, PanelColumn, PanelRow, DragState, DropPosition } from '../types/panel';
import { getModuleDefinition } from '../components/modules';

interface ColumnConstraints {
  minWidth: number;
  maxWidth: number;
}

let nextModuleId = 1;
let nextColumnId = 1;
let nextRowId = 1;

function generateModuleId(): string {
  return `module-${nextModuleId++}`;
}

function generateColumnId(): string {
  return `column-${nextColumnId++}`;
}

function generateRowId(): string {
  return `row-${nextRowId++}`;
}

export function usePanelState() {
  const [modules, setModules] = createSignal<PanelModule[]>([]);
  const [rows, setRows] = createSignal<PanelRow[]>([]);
  const [dragState, setDragState] = createSignal<DragState>({
    isDragging: false,
    draggedId: null,
    dropPosition: null,
  });
  const [lastMovedId, setLastMovedId] = createSignal<string | null>(null);
  const [leftSideModuleIds, setLeftSideModuleIds] = createSignal<string[]>([]);
  const [rightSideModuleIds, setRightSideModuleIds] = createSignal<string[]>([]);
  const [sideWidthRatio, setSideWidthRatio] = createSignal<{ left: number; main: number; right: number }>({ left: 0, main: 1, right: 0 });

  /** 获取模块所属的列 */
  const getColumnForModule = (moduleId: string): PanelColumn | undefined => {
    for (const row of rows()) {
      const col = row.columns.find((c) => c.moduleIds.includes(moduleId));
      if (col) return col;
    }
    return undefined;
  };

  /** 计算列的宽度约束（取列内所有模块中最严格的 min/max） */
  const getColumnConstraints = (columnId: string): ColumnConstraints => {
    let col: PanelColumn | undefined;
    for (const row of rows()) {
      col = row.columns.find((c) => c.id === columnId);
      if (col) break;
    }
    if (!col) return { minWidth: 200, maxWidth: 1200 };

    let minWidth = 0;
    let maxWidth = Infinity;

    for (const mid of col.moduleIds) {
      const mod = modules().find((m) => m.id === mid);
      if (!mod) continue;
      const def = getModuleDefinition(mod.type);
      if (!def) continue;
      minWidth = Math.max(minWidth, def.minWidth);
      if (def.maxWidth !== undefined) {
        maxWidth = Math.min(maxWidth, def.maxWidth);
      }
    }

    // 确保 maxWidth 不小于 minWidth
    if (maxWidth < minWidth) maxWidth = minWidth;
    return { minWidth, maxWidth };
  };

  const addModule = (type: string) => {
    const definition = getModuleDefinition(type);
    if (!definition) return;

    const moduleId = generateModuleId();
    const currentPosition = modules().length;
    const newModule: PanelModule = {
      id: moduleId,
      type: definition.type,
      title: definition.title,
      heightRatio: 1,
      position: currentPosition,
    };

    setModules((prev) => [...prev, newModule]);

    const newColumn: PanelColumn = {
      id: generateColumnId(),
      moduleIds: [moduleId],
      flexRatio: 1,
    };

    setRows((prev) => {
      if (prev.length === 0) {
        return [{ id: generateRowId(), columns: [newColumn], heightRatio: 1 }];
      }
      // 在最后一行追加新列
      return prev.map((row, i) =>
        i === prev.length - 1
          ? { ...row, columns: [...row.columns, newColumn] }
          : row
      );
    });
  };

  const removeModule = (id: string) => {
    setModules((prev) => {
      const filtered = prev.filter((m) => m.id !== id);
      return filtered.map((m, i) => ({ ...m, position: i }));
    });

    // 从侧栏中移除
    setLeftSideModuleIds((prev) => {
      const filtered = prev.filter((mid) => mid !== id);
      if (filtered.length === 0) {
        setSideWidthRatio((s) => ({ left: 0, main: s.main + s.left, right: s.right }));
      }
      return filtered;
    });
    setRightSideModuleIds((prev) => {
      const filtered = prev.filter((mid) => mid !== id);
      if (filtered.length === 0) {
        setSideWidthRatio((s) => ({ left: s.left, main: s.main + s.right, right: 0 }));
      }
      return filtered;
    });

    // 从行的列中移除，清理空列和空行
    setRows((prev) => {
      return prev
        .map((row) => ({
          ...row,
          columns: row.columns
            .map((col) => ({ ...col, moduleIds: col.moduleIds.filter((mid) => mid !== id) }))
            .filter((col) => col.moduleIds.length > 0),
        }))
        .filter((row) => row.columns.length > 0);
    });
  };

  /** 调整列的 flexRatio，同时调整相邻列的比例（此消彼长） */
  const resizeColumn = (columnId: string, deltaRatio: number, neighborColumnId: string) => {
    setRows((prev) =>
      prev.map((row) => ({
        ...row,
        columns: row.columns.map((col) => {
          if (col.id === columnId) {
            const newRatio = col.flexRatio + deltaRatio;
            return { ...col, flexRatio: Math.max(0.05, newRatio) };
          }
          if (col.id === neighborColumnId) {
            const newRatio = col.flexRatio - deltaRatio;
            return { ...col, flexRatio: Math.max(0.05, newRatio) };
          }
          return col;
        }),
      }))
    );
  };

  /** 调整行的 heightRatio，同时调整相邻行的比例（此消彼长） */
  const resizeRow = (rowId: string, deltaRatio: number, neighborRowId: string) => {
    setRows((prev) =>
      prev.map((row) => {
        if (row.id === rowId) return { ...row, heightRatio: Math.max(0.05, row.heightRatio + deltaRatio) };
        if (row.id === neighborRowId) return { ...row, heightRatio: Math.max(0.05, row.heightRatio - deltaRatio) };
        return row;
      })
    );
  };

  /** 调整模块的 heightRatio，同时调整相邻模块的比例（此消彼长） */
  const resizeModule = (moduleId: string, deltaRatio: number, neighborModuleId: string) => {
    setModules((prev) =>
      prev.map((m) => {
        if (m.id === moduleId) {
          const newRatio = m.heightRatio + deltaRatio;
          return { ...m, heightRatio: Math.max(0.05, newRatio) };
        }
        if (m.id === neighborModuleId) {
          const newRatio = m.heightRatio - deltaRatio;
          return { ...m, heightRatio: Math.max(0.05, newRatio) };
        }
        return m;
      })
    );
  };

  /**
   * 核心移动逻辑：将模块从原位置移到新的放置位置
   * 支持三种 type：'row'（创建新行）、'column'（列间插入）、'within'（列内插入）
   */
  const moveModule = (draggedId: string, dropPos: DropPosition) => {
    // 从侧栏中移除（如果存在）
    const wasInLeft = leftSideModuleIds().includes(draggedId);
    const wasInRight = rightSideModuleIds().includes(draggedId);
    if (wasInLeft) {
      setLeftSideModuleIds((prev) => prev.filter((id) => id !== draggedId));
    }
    if (wasInRight) {
      setRightSideModuleIds((prev) => prev.filter((id) => id !== draggedId));
    }

    // 如果目标是侧栏
    if (dropPos.type === 'side-column') {
      // 确保模块在 modules 数组中
      setRows((prev) => {
        const allRows = prev.map((row) => ({
          ...row,
          columns: row.columns.map((col) => ({ ...col, moduleIds: [...col.moduleIds] })),
        }));

        // 从行中移除模块
        for (const row of allRows) {
          for (const col of row.columns) {
            const idx = col.moduleIds.indexOf(draggedId);
            if (idx !== -1) {
              col.moduleIds.splice(idx, 1);
            }
          }
          row.columns = row.columns.filter((c) => c.moduleIds.length > 0);
        }

        return allRows.filter((row) => row.columns.length > 0);
      });

      if (dropPos.side === 'left') {
        const insertIdx = dropPos.insertIndex ?? leftSideModuleIds().length;
        setLeftSideModuleIds((prev) => {
          const arr = prev.filter((id) => id !== draggedId);
          arr.splice(insertIdx, 0, draggedId);
          return arr;
        });
        // 首次添加时设置侧栏宽度
        if (!wasInLeft || leftSideModuleIds().filter((id) => id !== draggedId).length === 0) {
          setSideWidthRatio((s) => {
            if (s.left === 0) {
              const newLeft = 0.2;
              return { left: newLeft, main: s.main - newLeft, right: s.right };
            }
            return s;
          });
        }
      } else if (dropPos.side === 'right') {
        const insertIdx = dropPos.insertIndex ?? rightSideModuleIds().length;
        setRightSideModuleIds((prev) => {
          const arr = prev.filter((id) => id !== draggedId);
          arr.splice(insertIdx, 0, draggedId);
          return arr;
        });
        if (!wasInRight || rightSideModuleIds().filter((id) => id !== draggedId).length === 0) {
          setSideWidthRatio((s) => {
            if (s.right === 0) {
              const newRight = 0.2;
              return { left: s.left, main: s.main - newRight, right: newRight };
            }
            return s;
          });
        }
      }

      // 侧栏变空时回收宽度
      const newLeftIds = leftSideModuleIds();
      const newRightIds = rightSideModuleIds();
      setSideWidthRatio((s) => {
        let { left, main, right } = s;
        if (newLeftIds.length === 0 && left > 0) {
          main += left;
          left = 0;
        }
        if (newRightIds.length === 0 && right > 0) {
          main += right;
          right = 0;
        }
        return { left, main, right };
      });

      normalizeHeightRatios();
      return;
    }

    setRows((prev) => {
      // 深拷贝
      const allRows = prev.map((row) => ({
        ...row,
        columns: row.columns.map((col) => ({ ...col, moduleIds: [...col.moduleIds] })),
      }));

      // 找到源位置
      let srcRowIdx = -1,
        srcColIdx = -1,
        srcIdxInCol = -1;
      for (let ri = 0; ri < allRows.length; ri++) {
        for (let ci = 0; ci < allRows[ri].columns.length; ci++) {
          const mi = allRows[ri].columns[ci].moduleIds.indexOf(draggedId);
          if (mi !== -1) {
            srcRowIdx = ri;
            srcColIdx = ci;
            srcIdxInCol = mi;
            break;
          }
        }
        if (srcRowIdx !== -1) break;
      }
      if (srcRowIdx === -1) return prev;

      // 从源位置移除
      allRows[srcRowIdx].columns[srcColIdx].moduleIds.splice(srcIdxInCol, 1);

      // 清理空列
      allRows[srcRowIdx].columns = allRows[srcRowIdx].columns.filter(
        (c) => c.moduleIds.length > 0
      );

      // 记录源行是否变空
      const srcRowEmpty = allRows[srcRowIdx].columns.length === 0;

      // 清理空行
      const cleaned = allRows.filter((row) => row.columns.length > 0);

      // 计算目标行索引偏移
      let targetRowIdx = dropPos.rowIndex;
      if (srcRowEmpty && srcRowIdx < targetRowIdx) {
        targetRowIdx--;
      }

      if (dropPos.type === 'row') {
        // 创建新行
        const newRow: PanelRow = {
          id: generateRowId(),
          columns: [{ id: generateColumnId(), moduleIds: [draggedId], flexRatio: 1 }],
          heightRatio: 1,
        };
        targetRowIdx = Math.max(0, Math.min(targetRowIdx, cleaned.length));
        cleaned.splice(targetRowIdx, 0, newRow);
      } else if (dropPos.type === 'column') {
        // 列间插入
        targetRowIdx = Math.max(0, Math.min(targetRowIdx, cleaned.length - 1));
        if (cleaned.length === 0) {
          cleaned.push({
            id: generateRowId(),
            columns: [{ id: generateColumnId(), moduleIds: [draggedId], flexRatio: 1 }],
            heightRatio: 1,
          });
        } else {
          let targetColIdx = dropPos.columnIndex;
          targetColIdx = Math.max(0, Math.min(targetColIdx, cleaned[targetRowIdx].columns.length));
          const newCol: PanelColumn = { id: generateColumnId(), moduleIds: [draggedId], flexRatio: 1 };
          cleaned[targetRowIdx].columns.splice(targetColIdx, 0, newCol);
        }
      } else {
        // within - 列内插入
        targetRowIdx = Math.max(0, Math.min(targetRowIdx, cleaned.length - 1));
        if (cleaned.length === 0) {
          cleaned.push({
            id: generateRowId(),
            columns: [{ id: generateColumnId(), moduleIds: [draggedId], flexRatio: 1 }],
            heightRatio: 1,
          });
        } else {
          let targetColIdx = Math.min(dropPos.columnIndex, cleaned[targetRowIdx].columns.length - 1);
          targetColIdx = Math.max(0, targetColIdx);
          let insertIdx = dropPos.insertIndex ?? 0;
          insertIdx = Math.max(0, Math.min(insertIdx, cleaned[targetRowIdx].columns[targetColIdx].moduleIds.length));
          cleaned[targetRowIdx].columns[targetColIdx].moduleIds.splice(insertIdx, 0, draggedId);
        }
      }

      return cleaned;
    });

    normalizeHeightRatios();
  };

  /** 归一化所有行的所有列中模块的 heightRatio，确保每列的 heightRatio 之和 >= 1 */
  const normalizeHeightRatios = () => {
    const allRows = rows();
    const allMods = modules();

    const updatedModuleIds: Map<string, number> = new Map();

    for (const row of allRows) {
      for (const col of row.columns) {
        if (col.moduleIds.length === 0) continue;

        const ratios = col.moduleIds.map((id) => {
          const mod = allMods.find((m) => m.id === id);
          return mod?.heightRatio ?? 1;
        });
        const totalRatio = ratios.reduce((sum, r) => sum + r, 0);

        // 如果总和 < 1，按比例放大使总和为 1
        if (totalRatio < 1) {
          const scale = 1 / totalRatio;
          col.moduleIds.forEach((id, i) => {
            updatedModuleIds.set(id, ratios[i] * scale);
          });
        }
      }
    }

    if (updatedModuleIds.size > 0) {
      setModules((prev) =>
        prev.map((m) => {
          const newRatio = updatedModuleIds.get(m.id);
          if (newRatio !== undefined) {
            return { ...m, heightRatio: newRatio };
          }
          return m;
        })
      );
    }
  };

  const startDrag = (id: string) => {
    setDragState({
      isDragging: true,
      draggedId: id,
      dropPosition: null,
    });
  };

  const updateDropPosition = (pos: DropPosition | null) => {
    setDragState((prev) => ({ ...prev, dropPosition: pos }));
  };

  const endDrag = () => {
    const ds = dragState();
    if (ds.draggedId !== null && ds.dropPosition !== null) {
      moveModule(ds.draggedId, ds.dropPosition);
      setLastMovedId(ds.draggedId);
      setTimeout(() => setLastMovedId(null), 300);
    }
    setDragState({
      isDragging: false,
      draggedId: null,
      dropPosition: null,
    });
  };

  /** 调整侧栏宽度比例 */
  const resizeSide = (side: 'left' | 'right', delta: number) => {
    if (!containerRefForResize) return;
    const containerW = containerRefForResize.clientWidth;
    if (containerW === 0) return;
    const deltaRatio = delta / containerW;

    setSideWidthRatio((s) => {
      if (side === 'left') {
        const newLeft = Math.max(0.05, Math.min(0.5, s.left + deltaRatio));
        const deltaActual = newLeft - s.left;
        return { left: newLeft, main: Math.max(0.3, s.main - deltaActual), right: s.right };
      } else {
        const newRight = Math.max(0.05, Math.min(0.5, s.right + deltaRatio));
        const deltaActual = newRight - s.right;
        return { left: s.left, main: Math.max(0.3, s.main - deltaActual), right: newRight };
      }
    });
  };

  /** 容器 DOM 引用，用于 resizeSide 计算比例 */
  let containerRefForResize: HTMLDivElement | undefined;

  return {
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
    moveModule,
    startDrag,
    updateDropPosition,
    endDrag,
    lastMovedId,
    leftSideModuleIds,
    rightSideModuleIds,
    sideWidthRatio,
    resizeSide,
    setContainerRefForResize: (el: HTMLDivElement) => { containerRefForResize = el; },
  };
}
