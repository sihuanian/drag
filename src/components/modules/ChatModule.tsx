import { Component, For } from 'solid-js';
import type { ModuleComponentProps } from '../../types/panel';

const ChatModule: Component<ModuleComponentProps> = (props) => {
  const messages = [
    { id: '1', role: 'user' as const, content: '你好，请帮我分析一下这段代码的性能问题。' },
    { id: '2', role: 'assistant' as const, content: '好的，我来帮你分析。首先看一下循环嵌套的部分，这里存在 O(n²) 的时间复杂度...' },
    { id: '3', role: 'user' as const, content: '有办法优化到 O(n log n) 吗？' },
    { id: '4', role: 'assistant' as const, content: '可以的，我们可以使用分治策略，将问题拆分成更小的子问题来处理...' },
    { id: '5', role: 'user' as const, content: '谢谢，那内存使用方面呢？' },
    { id: '6', role: 'assistant' as const, content: '内存方面，当前实现在每次迭代中都创建了新的数组对象，可以考虑复用缓冲区...' },
  ];

  return (
    <div class="flex flex-col h-full overflow-hidden">
      <div class="flex-1 overflow-y-auto p-3 space-y-2.5 scrollbar-thin">
        <For each={messages}>
          {(msg) => (
            <div
              class={`p-3 rounded-xl text-sm leading-relaxed transition-colors ${
                msg.role === 'user'
                  ? 'bg-panel-accent/[0.12] ml-6 border border-panel-accent/20'
                  : 'bg-white/[0.04] mr-6 border border-white/[0.06]'
              }`}
            >
              <div class={`text-[11px] mb-1.5 font-semibold uppercase tracking-wider ${
                msg.role === 'user' ? 'text-panel-accent/70' : 'text-panel-accent-blue/60'
              }`}>
                {msg.role === 'user' ? 'You' : 'Assistant'}
              </div>
              <div class="text-panel-text/90">{msg.content}</div>
            </div>
          )}
        </For>
      </div>
      <div class="p-3 border-t border-white/[0.06]">
        <div class="flex items-center gap-2">
          <input
            type="text"
            placeholder="输入消息..."
            class="flex-1 bg-white/[0.04] border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-panel-text placeholder-panel-muted/50 focus:outline-none focus:border-panel-accent/40 focus:bg-white/[0.06] transition-all duration-200"
            readonly
          />
          <button class="px-3.5 py-2 bg-panel-accent/80 hover:bg-panel-accent rounded-lg text-[13px] font-medium text-white transition-all duration-200 hover:shadow-lg hover:shadow-panel-accent/20">
            发送
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatModule;
