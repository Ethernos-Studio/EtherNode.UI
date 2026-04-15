import { memo, useEffect } from 'react'
import type { NodeProps } from 'reactflow'
import { Type } from 'lucide-react'
import { useWorkflowStore } from '@/stores/workflowStore'
import {
  NodeContainer,
  NodeHeader,
  NodeContent,
  NodeLabel,
  NodeTextarea,
  NodeOutputItem,
  NodeExecutionResult,
  type NodeType,
} from './NodeBase'

interface TextNodeData {
  config: { text?: string }
  onConfigChange: (config: Record<string, unknown>) => void
}

const NODE_TYPE: NodeType = 'text'

function TextNodeComponent({ id, data, selected }: NodeProps<TextNodeData>) {
  const text = data.config?.text || ''
  const computeNodePreview = useWorkflowStore(state => state.computeNodePreview)
  const getNodePreviewValue = useWorkflowStore(state => state.getNodePreviewValue)
  const getNodeExecutionResult = useWorkflowStore(state => state.getNodeExecutionResult)

  // 获取实时输出值
  const outputValue = getNodePreviewValue(id, 'text') || ''
  
  // 获取执行结果
  const executionResult = getNodeExecutionResult(id)

  // 文本变化时重新计算
  useEffect(() => {
    computeNodePreview(id)
  }, [text])

  return (
    <NodeContainer type={NODE_TYPE} selected={selected} width="w-64">
      <NodeHeader
        icon={<Type className="w-4 h-4 text-blue-400" />}
        title="文本节点"
        type={NODE_TYPE}
      />

      <NodeContent
        outputs={
          <NodeOutputItem
            id="text_out"
            label="文本"
            nodeType={NODE_TYPE}
          />
        }
      >
        <div>
          <NodeLabel>文本内容</NodeLabel>
          <NodeTextarea
            value={text}
            onValueChange={(value) => data.onConfigChange({ text: value })}
            placeholder="输入文本..."
            rows={4}
          />
        </div>

        {/* 实时输出预览 */}
        {outputValue && (
          <div className="mt-2 pt-2 border-t border-slate-800">
            <div className="flex items-center justify-between mb-1">
              <label className="text-[10px] text-blue-400">输出预览</label>
              <span className="text-[9px] text-slate-600">{String(outputValue).length} 字符</span>
            </div>
            <div className="text-[11px] text-slate-300 bg-slate-800/50 px-2 py-1.5 rounded max-h-16 overflow-y-auto break-all">
              {String(outputValue)}
            </div>
          </div>
        )}
        
        {/* 执行结果 */}
        <NodeExecutionResult result={executionResult} />
      </NodeContent>
    </NodeContainer>
  )
}

export const TextNode = memo(TextNodeComponent)
