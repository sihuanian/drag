import { Component } from 'solid-js';

interface DropIndicatorProps {
  visible: boolean;
  /** 'horizontal' = 水平蓝色虚线（列内插入位置）；'vertical' = 垂直蓝色虚线（列间插入位置） */
  orientation: 'horizontal' | 'vertical';
}

const DropIndicator: Component<DropIndicatorProps> = (props) => {
  const isHorizontal = () => props.orientation === 'horizontal';

  return (
    <div
      class={`transition-[opacity,border-color,background,box-shadow] duration-200 ${
        props.visible ? 'opacity-100 drop-indicator-active' : 'opacity-0'
      }`}
      style={{
        'flex-shrink': 0,
        ...(isHorizontal()
          ? {
              'width': '100%',
              'height': props.visible ? '24px' : '0',
              'border': props.visible ? '2px dashed rgba(91, 130, 245, 0.5)' : 'none',
              'border-radius': '8px',
              'background': props.visible ? 'rgba(91, 130, 245, 0.06)' : 'transparent',
              'box-shadow': props.visible ? '0 0 12px rgba(91, 130, 245, 0.15), inset 0 0 8px rgba(91, 130, 245, 0.05)' : 'none',
            }
          : {
              'width': props.visible ? '10px' : '0',
              'height': '100%',
              'border-left': props.visible ? '2px dashed rgba(91, 130, 245, 0.5)' : 'none',
              'border-right': props.visible ? '2px dashed rgba(91, 130, 245, 0.5)' : 'none',
              'background': props.visible ? 'rgba(91, 130, 245, 0.06)' : 'transparent',
              'border-radius': '6px',
              'box-shadow': props.visible ? '0 0 12px rgba(91, 130, 245, 0.15)' : 'none',
            }),
      }}
    />
  );
};

export default DropIndicator;
