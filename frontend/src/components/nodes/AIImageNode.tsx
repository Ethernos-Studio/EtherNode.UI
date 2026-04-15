import { memo } from 'react'
import { Wand2 } from 'lucide-react'
import type { NodeProps } from 'reactflow'
import { useWorkflowStore } from '@/stores/workflowStore'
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

const NODE_TYPE: NodeType = 'ai_image'

interface AIImageNodeData {
  config: {
    api_url?: string
    api_key?: string
    model?: string
    size?: string
    quality?: string
    n?: number
    prompt?: string
    negative_prompt?: string
  }
  onConfigChange: (config: Record<string, unknown>) => void
}

type AIImageNodeProps = NodeProps<AIImageNodeData>

function AIImageNodeComponent({ id, data, selected }: AIImageNodeProps) {
  const config = data.config || {}
  const getNodeExecutionResult = useWorkflowStore(state => state.getNodeExecutionResult)
  const executionResult = getNodeExecutionResult(id)

  const sizeOptions = [
    { value: '1024x1024', label: '1024x1024 (方形)' },
    { value: '1024x1792', label: '1024x1792 (竖屏)' },
    { value: '1792x1024', label: '1792x1024 (横屏)' },
    { value: '512x512', label: '512x512 (小)' },
    { value: '256x256', label: '256x256 (最小)' }
  ]

  const qualityOptions = [
    { value: 'standard', label: '标准' },
    { value: 'hd', label: '高清' }
  ]

  return (
    <NodeContainer type={NODE_TYPE} selected={selected} width="w-72">
      <NodeHeader
        icon={<Wand2 className="w-4 h-4 text-pink-400" />}
        title="AI生图"
        type={NODE_TYPE}
      />

      <NodeContent
        inputs={
          <>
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
            <NodeInputItem
              id="negative_prompt"
              label="反向提示词"
              nodeType={NODE_TYPE}
              color="!bg-red-500"
            >
              <NodeTextarea
                value={config.negative_prompt || ''}
                onValueChange={(value) => data.onConfigChange({ negative_prompt: value })}
                placeholder="不想出现的元素..."
                rows={2}
                className="text-[11px]"
              />
            </NodeInputItem>
          </>
        }
        outputs={
          <>
            <NodeOutputItem
              id="image"
              label="图片"
              nodeType={NODE_TYPE}
            />
            <NodeOutputItem
              id="url"
              label="图片URL"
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
              value={config.api_url || 'https://api.openai.com/v1/images/generations'}
              onChange={(e) => data.onConfigChange({ api_url: e.target.value })}
              className="w-full px-2 py-1 text-[11px] bg-slate-800 border border-slate-600 rounded text-slate-200 focus:outline-none focus:border-pink-500 nodrag"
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
              placeholder="sk-..."
              className="w-full px-2 py-1 text-[11px] bg-slate-800 border border-slate-600 rounded text-slate-200 focus:outline-none focus:border-pink-500 nodrag"
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
            />
          </div>

          <div>
            <label className="text-[11px] text-slate-500 mb-1 block">模型</label>
            <input
              type="text"
              value={config.model || 'dall-e-3'}
              onChange={(e) => data.onConfigChange({ model: e.target.value })}
              className="w-full px-2 py-1 text-[11px] bg-slate-800 border border-slate-600 rounded text-slate-200 focus:outline-none focus:border-pink-500 nodrag"
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[11px] text-slate-500 mb-1 block">尺寸</label>
              <select
                value={config.size || '1024x1024'}
                onChange={(e) => data.onConfigChange({ size: e.target.value })}
                className="w-full px-2 py-1 text-[11px] bg-slate-800 border border-slate-600 rounded text-slate-200 focus:outline-none focus:border-pink-500 nodrag"
                onPointerDown={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
              >
                {sizeOptions.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] text-slate-500 mb-1 block">质量</label>
              <select
                value={config.quality || 'standard'}
                onChange={(e) => data.onConfigChange({ quality: e.target.value })}
                className="w-full px-2 py-1 text-[11px] bg-slate-800 border border-slate-600 rounded text-slate-200 focus:outline-none focus:border-pink-500 nodrag"
                onPointerDown={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
              >
                {qualityOptions.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-[11px] text-slate-500 mb-1 block">生成数量 ({config.n || 1})</label>
            <input
              type="range"
              min={1}
              max={4}
              step={1}
              value={config.n || 1}
              onChange={(e) => data.onConfigChange({ n: parseInt(e.target.value) })}
              className="w-full nodrag"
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

export const AIImageNode = memo(AIImageNodeComponent)
