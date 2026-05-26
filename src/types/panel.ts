import { Component } from 'solid-js';

export interface PanelModule {
  id: string;
  type: string;
  title: string;
  heightRatio: number;
  position: number;
}

export interface PanelColumn {
  id: string;
  moduleIds: string[];
  flexRatio: number;
}

export interface PanelRow {
  id: string;
  columns: PanelColumn[];
  heightRatio: number; // 行间 flex 比例
}

export interface ModuleTypeDefinition {
  type: string;
  title: string;
  component: Component<ModuleComponentProps>;
  defaultWidth: number;
  defaultHeight: number;
  minWidth: number;
  minHeight: number;
  maxWidth?: number;
  maxHeight?: number;
  icon?: Component<{ size?: number }>;
}

export interface ModuleComponentProps {
  moduleId: string;
}

/** 拖拽落点位置 */
export interface DropPosition {
  /** 'column' = 列间插入（创建新列）；'within' = 列内插入；'row' = 行间插入（创建新行）；'side-column' = 侧栏插入 */
  type: 'column' | 'within' | 'row' | 'side-column';
  /** 目标行索引 */
  rowIndex: number;
  /** 目标列索引 */
  columnIndex: number;
  /** 列内插入位置（仅在 type='within' 时有效） */
  insertIndex?: number;
  /** 侧栏方向（仅在 type='side-column' 时有效） */
  side?: 'left' | 'right';
}

export interface DragState {
  isDragging: boolean;
  draggedId: string | null;
  dropPosition: DropPosition | null;
}
