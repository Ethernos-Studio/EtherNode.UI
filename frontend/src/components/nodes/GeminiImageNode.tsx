import { memo } from 'react'
import { Sparkles } from 'lucide-react'
import type { NodeProps } from 'reactflow'
import {
  NodeContainer,
  NodeHeader,
  NodeContent,
  NodeInputItem,
  NodeOutputItem,
  NodeTextarea,
  NodeExecutionResult,
  type NodeType
} from './NodeBase'
import { useWorkflowStore } from '@/stores/workflowStore'

const NODE_TYPE: NodeType = 'gemini_image'

interface GeminiImageNodeData {
  config: {
    api_url?: string
    api_key?: string
    model?: string
    prompt?: string
  }
  onConfigChange: (config: Record<string, unknown>) => void
}

type GeminiImageNodeProps = NodeProps<GeminiImageNodeData>

function GeminiImageNodeComponent({ id, data, selected }: GeminiImageNodeProps) {
  const config = data.config || {}
  const getNodeExecutionResult = useWorkflowStore(state => state.getNodeExecutionResult)
  const executionResult = getNodeExecutionResult(id)

  return (
    <NodeContainer type={NODE_TYPE} selected={selected} width="w-72">
      <NodeHeader
        icon={<Sparkles className="w-4 h-4 text-cyan-400" />}
        title="Gemini生图"
        type={NODE_TYPE}
      />

      <NodeContent
        inputs={
          <NodeInputItem
            id="prompt"
            label="提示词"
            nodeType={NODE_TYPE}
          >
            <NodeTextarea
              value={config.prompt || ''}
              onValueChange={(value) => data.onConfigChange({ prompt: value })}
              placeholder="描述你想要生成的图片..."
              rows={3}
              className="text-[11px]"
            />
          </NodeInputItem>
        }
        outputs={
          <>
            <NodeOutputItem
              id="image"
              label="图片"
              nodeType={NODE_TYPE}
            />
            <NodeOutputItem
              id="text"
              label="文本"
              nodeType={NODE_TYPE}
              color="!bg-blue-500"
            />
          </>
        }
      >
        {/* API配置 */}
        <div className="space-y-3">
          <div>
            <label className="text-[11px] text-slate-500 mb-1 block">API地址</label>
            <input
              type="text"
              value={config.api_url || 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp-image-generation:generateContent'}
              onChange={(e) => data.onConfigChange({ api_url: e.target.value })}
              className="w-full px-2 py-1 text-[11px] bg-slate-800 border border-slate-600 rounded text-slate-200 focus:outline-none focus:border-cyan-500 nodrag"
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
            />
          </div>

          <div>
            <label className="text-[11px] text-slate-500 mb-1 block">API密钥</label>
            <input
              type="password"
              value={config.api_key || ''}
              onChange={(e) => data.onConfigChange({ api_key: e.target.value })}
              placeholder="AIzaSy..."
              className="w-full px-2 py-1 text-[11px] bg-slate-800 border border-slate-600 rounded text-slate-200 focus:outline-none focus:border-cyan-500 nodrag"
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
            />
          </div>

          <div>
            <label className="text-[11px] text-slate-500 mb-1 block">模型</label>
            <input
              type="text"
              value={config.model || 'gemini-2.0-flash-exp-image-generation'}
              onChange={(e) => data.onConfigChange({ model: e.target.value })}
              className="w-full px-2 py-1 text-[11px] bg-slate-800 border border-slate-600 rounded text-slate-200 focus:outline-none focus:border-cyan-500 nodrag"
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
            />
          </div>
        </div>
        
        {/* 执行结果 */}
        <NodeExecutionResult result={executionResult} />
      </NodeContent>
    </NodeContainer>
  )
}

export const GeminiImageNode = memo(GeminiImageNodeComponent)
