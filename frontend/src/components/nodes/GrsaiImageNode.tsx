import { memo, useState } from 'react'
import { Sparkles } from 'lucide-react'
import type { NodeProps } from 'reactflow'
import { useWorkflowStore } from '@/stores/workflowStore'
import {
  NodeContainer,
  NodeHeader,
  NodeContent,
  NodeInputItem,
  NodeOutputItem,
  NodeExecutionResult,
  type NodeType
} from './NodeBase'

const NODE_TYPE: NodeType = 'grsai_image'

interface GrsaiImageNodeData {
  config: {
    api_url?: string
    api_key?: string
    model?: string
    aspect_ratio?: string
    image_size?: string
    use_webhook?: boolean
    shut_progress?: boolean
    prompt?: string
    reference_image?: string
  }
  onConfigChange: (config: Record<string, unknown>) => void
}

type GrsaiImageNodeProps = NodeProps<GrsaiImageNodeData>

function GrsaiImageNodeComponent({ id, data, selected }: GrsaiImageNodeProps) {
  const config = data.config || {}
  const getNodeInputValue = useWorkflowStore(state => state.getNodeInputValue)
  const getNodeExecutionResult = useWorkflowStore(state => state.getNodeExecutionResult)
  const executionResult = getNodeExecutionResult(id)

  // 获取实时值
  const promptValue = getNodeInputValue(id, 'prompt') || config.prompt || ''
  const referenceImageValue = getNodeInputValue(id, 'reference_image') || config.reference_image || ''

  const [showAdvanced, setShowAdvanced] = useState(false)

  const models = [
    { value: 'nano-banana-fast', label: 'nano-banana-fast (快速)' },
    { value: 'nano-banana', label: 'nano-banana' },
    { value: 'nano-banana-2', label: 'nano-banana-2' },
    { value: 'nano-banana-2-cl', label: 'nano-banana-2-cl' },
    { value: 'nano-banana-2-4k-cl', label: 'nano-banana-2-4k-cl' },
    { value: 'nano-banana-pro', label: 'nano-banana-pro' },
    { value: 'nano-banana-pro-vt', label: 'nano-banana-pro-vt' },
    { value: 'nano-banana-pro-cl', label: 'nano-banana-pro-cl' },
    { value: 'nano-banana-pro-vip', label: 'nano-banana-pro-vip' },
    { value: 'nano-banana-pro-4k-vip', label: 'nano-banana-pro-4k-vip' },
  ]

  const aspectRatios = [
    { value: 'auto', label: '自动' },
    { value: '1:1', label: '1:1' },
    { value: '16:9', label: '16:9' },
    { value: '9:16', label: '9:16' },
    { value: '4:3', label: '4:3' },
    { value: '3:4', label: '3:4' },
    { value: '3:2', label: '3:2' },
    { value: '2:3', label: '2:3' },
    { value: '5:4', label: '5:4' },
    { value: '4:5', label: '4:5' },
    { value: '21:9', label: '21:9' },
  ]

  const imageSizes = [
    { value: '1K', label: '1K' },
    { value: '2K', label: '2K' },
    { value: '4K', label: '4K' },
  ]

  return (
    <NodeContainer type={NODE_TYPE} selected={selected} width="w-80">
      <NodeHeader
        icon={<Sparkles className="w-4 h-4 text-indigo-400" />}
        title="Grsai生图"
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
              <div className="text-[10px] text-slate-500 truncate max-w-[80px]" title={String(promptValue)}>
                {promptValue ? String(promptValue).slice(0, 20) : '未连接'}
              </div>
            </NodeInputItem>
            <NodeInputItem
              id="reference_image"
              label="参考图URL"
              nodeType={NODE_TYPE}
            >
              <div className="text-[10px] text-slate-500 truncate max-w-[80px]" title={String(referenceImageValue)}>
                {referenceImageValue ? '已连接' : '未连接'}
              </div>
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
            <select
              value={config.api_url || 'https://grsai.dakka.com.cn/v1/draw/nano-banana'}
              onChange={(e) => data.onConfigChange({ api_url: e.target.value })}
              className="w-full px-2 py-1 text-[11px] bg-slate-800 border border-slate-600 rounded text-slate-200 focus:outline-none focus:border-indigo-500 nodrag"
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
            >
              <option value="https://grsai.dakka.com.cn/v1/draw/nano-banana">国内直连 (dakka.com.cn)</option>
              <option value="https://grsaiapi.com/v1/draw/nano-banana">海外 (grsaiapi.com)</option>
            </select>
          </div>

          <div>
            <label className="text-[11px] text-slate-500 mb-1 block">API密钥</label>
            <input
              type="password"
              value={config.api_key || ''}
              onChange={(e) => data.onConfigChange({ api_key: e.target.value })}
              placeholder="Bearer token..."
              className="w-full px-2 py-1 text-[11px] bg-slate-800 border border-slate-600 rounded text-slate-200 focus:outline-none focus:border-indigo-500 nodrag"
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
            />
          </div>

          <div>
            <label className="text-[11px] text-slate-500 mb-1 block">模型</label>
            <select
              value={config.model || 'nano-banana-fast'}
              onChange={(e) => data.onConfigChange({ model: e.target.value })}
              className="w-full px-2 py-1 text-[11px] bg-slate-800 border border-slate-600 rounded text-slate-200 focus:outline-none focus:border-indigo-500 nodrag"
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
            >
              {models.map(m => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
          </div>

          {/* 高级选项 */}
          <div className="pt-2 border-t border-slate-800">
            <button
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="text-[11px] text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
            >
              {showAdvanced ? '▼' : '▶'} 高级选项
            </button>

            {showAdvanced && (
              <div className="mt-3 space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-500 mb-1 block">图片比例</label>
                    <select
                      value={config.aspect_ratio || 'auto'}
                      onChange={(e) => data.onConfigChange({ aspect_ratio: e.target.value })}
                      className="w-full px-2 py-1 text-[10px] bg-slate-800 border border-slate-600 rounded text-slate-200 focus:outline-none focus:border-indigo-500 nodrag"
                      onPointerDown={(e) => e.stopPropagation()}
                      onMouseDown={(e) => e.stopPropagation()}
                    >
                      {aspectRatios.map(r => (
                        <option key={r.value} value={r.value}>{r.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 mb-1 block">图片尺寸</label>
                    <select
                      value={config.image_size || '1K'}
                      onChange={(e) => data.onConfigChange({ image_size: e.target.value })}
                      className="w-full px-2 py-1 text-[10px] bg-slate-800 border border-slate-600 rounded text-slate-200 focus:outline-none focus:border-indigo-500 nodrag"
                      onPointerDown={(e) => e.stopPropagation()}
                      onMouseDown={(e) => e.stopPropagation()}
                    >
                      {imageSizes.map(s => (
                        <option key={s.value} value={s.value}>{s.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.use_webhook || false}
                      onChange={(e) => data.onConfigChange({ use_webhook: e.target.checked })}
                      className="w-3 h-3 rounded border-slate-600 bg-slate-800 text-indigo-500 focus:ring-indigo-500"
                      onPointerDown={(e) => e.stopPropagation()}
                      onMouseDown={(e) => e.stopPropagation()}
                    />
                    <span className="text-[10px] text-slate-400">使用Webhook</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.shut_progress || false}
                      onChange={(e) => data.onConfigChange({ shut_progress: e.target.checked })}
                      className="w-3 h-3 rounded border-slate-600 bg-slate-800 text-indigo-500 focus:ring-indigo-500"
                      onPointerDown={(e) => e.stopPropagation()}
                      onMouseDown={(e) => e.stopPropagation()}
                    />
                    <span className="text-[10px] text-slate-400">关闭进度</span>
                  </label>
                </div>
              </div>
            )}
          </div>
        </div>
        
        {/* 执行结果 */}
        <NodeExecutionResult result={executionResult} />
      </NodeContent>
    </NodeContainer>
  )
}

export const GrsaiImageNode = memo(GrsaiImageNodeComponent)
