import { memo, useEffect } from 'react'
import { FileText } from 'lucide-react'
import type { NodeProps } from 'reactflow'
import { useWorkflowStore } from '@/stores/workflowStore'
import {
  NodeContainer,
  NodeHeader,
  NodeContent,
  NodeOutputItem,
  NodeTextarea,
  NodeExecutionResult,
  nodeThemes,
  type NodeType
} from './NodeBase'

const NODE_TYPE: NodeType = 'prompt_template'
void nodeThemes[NODE_TYPE]

interface PromptTemplateNodeData {
  config: {
    template?: string
  }
  onConfigChange: (config: Record<string, unknown>) => void
}

type PromptTemplateNodeProps = NodeProps<PromptTemplateNodeData>

function PromptTemplateNodeComponent({ id, data, selected }: PromptTemplateNodeProps) {
  const config = data.config || {}
  const computeNodePreview = useWorkflowStore(state => state.computeNodePreview)
  const getNodePreviewValue = useWorkflowStore(state => state.getNodePreviewValue)
  const getNodeExecutionResult = useWorkflowStore(state => state.getNodeExecutionResult)
  const executionResult = getNodeExecutionResult(id)

  // 获取实时值
  const templateValue = config.template || ''
  const outputValue = getNodePreviewValue(id, 'text') || ''

  // 配置变化时重新计算
  useEffect(() => {
    computeNodePreview(id)
  }, [templateValue])

  return (
    <NodeContainer type={NODE_TYPE} selected={selected} width="w-72">
      <NodeHeader
        icon={<FileText className="w-4 h-4 text-teal-400" />}
        title="预设提示词"
        type={NODE_TYPE}
      />

      <NodeContent
        inputs={null}
        outputs={
          <NodeOutputItem
            id="text"
            label="文本"
            nodeType={NODE_TYPE}
          />
        }
      >
        {/* 提示词模板 */}
        <div>
          <label className="text-[11px] text-slate-500 mb-1 block">提示词模板</label>
          <NodeTextarea
            value={templateValue}
            onValueChange={(value) => data.onConfigChange({ template: value })}
            placeholder="输入预设的提示词内容..."
            rows={5}
            className="text-[11px]"
          />
        </div>

        {/* 实时输出预览 */}
        {outputValue && (
          <div className="mt-2 pt-2 border-t border-slate-800">
            <div className="flex items-center justify-between mb-1">
              <label className="text-[10px] text-teal-400">输出预览</label>
              <span className="text-[9px] text-slate-600">{String(outputValue).length} 字符</span>
            </div>
            <div className="text-[11px] text-slate-300 bg-slate-800/50 px-2 py-1.5 rounded max-h-20 overflow-y-auto break-all">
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

export const PromptTemplateNode = memo(PromptTemplateNodeComponent)
