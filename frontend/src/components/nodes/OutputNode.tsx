import { memo } from 'react'
import type { NodeProps } from 'reactflow'
import { Monitor } from 'lucide-react'
import {
  NodeContainer,
  NodeHeader,
  NodeContent,
  NodeInputItem,
  NodeExecutionResult,
  type NodeType,
} from './NodeBase'
import { useWorkflowStore } from '@/stores/workflowStore'

interface OutputNodeData {
  config: Record<string, unknown>
  onConfigChange: (config: Record<string, unknown>) => void
}

const NODE_TYPE: NodeType = 'output'

function OutputNodeComponent({ id, selected }: NodeProps<OutputNodeData>) {
  const getNodeExecutionResult = useWorkflowStore(state => state.getNodeExecutionResult)
  const executionResult = getNodeExecutionResult(id)

  return (
    <NodeContainer type={NODE_TYPE} selected={selected} width="w-48">
      <NodeHeader
        icon={<Monitor className="w-4 h-4 text-green-400" />}
        title="输出节点"
        type={NODE_TYPE}
      />

      <NodeContent
        inputs={
          <NodeInputItem
            id="input"
            label="输入"
            nodeType={NODE_TYPE}
          />
        }
      >
        <p className="text-xs text-slate-400">
          接收输入并在输出面板中显示
        </p>
        
        {/* 执行结果 */}
        <NodeExecutionResult result={executionResult} />
      </NodeContent>
    </NodeContainer>
  )
}

export const OutputNode = memo(OutputNodeComponent)
