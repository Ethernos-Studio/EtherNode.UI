import { memo, useState } from 'react'
import type { NodeProps } from 'reactflow'
import { Bot, ChevronDown, ChevronUp } from 'lucide-react'
import {
  NodeContainer,
  NodeHeader,
  NodeContent,
  NodeLabel,
  NodeTextarea,
  NodeInput,
  NodeSlider,
  NodeNumberInput,
  NodeInputItem,
  NodeOutputItem,
  ApiKeyWarning,
  NodeExecutionResult,
  type NodeType,
} from './NodeBase'
import { useWorkflowStore } from '@/stores/workflowStore'

interface AIChatNodeData {
  config: {
    api_url?: string
    api_key?: string
    model?: string
    temperature?: number
    max_tokens?: number
    prompt?: string
  }
  onConfigChange: (config: Record<string, unknown>) => void
}

const NODE_TYPE: NodeType = 'ai_chat'

function AIChatNodeComponent({ id, data, selected }: NodeProps<AIChatNodeData>) {
  const [showConfig, setShowConfig] = useState(false)
  const getNodeExecutionResult = useWorkflowStore(state => state.getNodeExecutionResult)
  const executionResult = getNodeExecutionResult(id)

  const config = {
    api_url: data.config?.api_url || 'https://api.openai.com/v1/chat/completions',
    api_key: data.config?.api_key || '',
    model: data.config?.model || 'gpt-3.5-turbo',
    temperature: data.config?.temperature ?? 0.7,
    max_tokens: data.config?.max_tokens ?? 2000,
    prompt: data.config?.prompt || ''
  }

  return (
    <NodeContainer type={NODE_TYPE} selected={selected} width="w-80">
      <NodeHeader
        icon={<Bot className="w-4 h-4 text-purple-400" />}
        title="AI对话"
        type={NODE_TYPE}
        actions={
          <button
            onClick={() => setShowConfig(!showConfig)}
            className="p-1 rounded hover:bg-slate-800 text-slate-400"
          >
            {showConfig ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        }
      />

      {/* Blender风格：输入端口在左侧 */}
      <NodeContent
        inputs={
          <>
            <NodeInputItem
              id="prompt"
              label="提示词"
              nodeType={NODE_TYPE}
            >
              <NodeTextarea
                value={config.prompt}
                onValueChange={(value) => data.onConfigChange({ prompt: value })}
                placeholder="输入提示词..."
                rows={2}
                className="text-[11px]"
              />
            </NodeInputItem>
            <NodeInputItem
              id="image"
              label="图片"
              nodeType={NODE_TYPE}
              color="!bg-pink-500"
            />
          </>
        }
        outputs={
          <NodeOutputItem
            id="response"
            label="回复"
            nodeType={NODE_TYPE}
          />
        }
      >
        {!config.api_key && <ApiKeyWarning />}
        
        {/* 执行结果 */}
        <NodeExecutionResult result={executionResult} />

        {/* 模型选择 */}
        <div>
          <NodeLabel>模型</NodeLabel>
          <NodeInput
            type="text"
            value={config.model}
            onValueChange={(value) => data.onConfigChange({ model: value })}
            placeholder="gpt-3.5-turbo"
            list="model-suggestions"
          />
          <datalist id="model-suggestions">
            <option value="gpt-3.5-turbo" />
            <option value="gpt-4" />
            <option value="gpt-4-turbo" />
            <option value="gpt-4o" />
            <option value="gpt-4o-mini" />
            <option value="claude-3-opus" />
            <option value="claude-3-sonnet" />
            <option value="claude-3-haiku" />
            <option value="gemini-pro" />
            <option value="gemini-pro-vision" />
          </datalist>
        </div>

        {showConfig && (
          <div className="space-y-3 pt-2 border-t border-slate-800">
            <div>
              <NodeLabel>API地址</NodeLabel>
              <NodeInput
                type="text"
                value={config.api_url}
                onValueChange={(value) => data.onConfigChange({ api_url: value })}
                placeholder="https://api.openai.com/v1/chat/completions"
              />
            </div>

            <div>
              <NodeLabel>API密钥</NodeLabel>
              <NodeInput
                type="password"
                value={config.api_key}
                onValueChange={(value) => data.onConfigChange({ api_key: value })}
                placeholder="sk-..."
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <NodeSlider
                value={config.temperature}
                min={0}
                max={2}
                step={0.1}
                onChange={(value) => data.onConfigChange({ temperature: value })}
                label="温度"
              />
              <NodeNumberInput
                value={config.max_tokens}
                min={1}
                max={8000}
                onChange={(value) => data.onConfigChange({ max_tokens: value })}
                label="Max Tokens"
              />
            </div>
          </div>
        )}
      </NodeContent>
    </NodeContainer>
  )
}

export const AIChatNode = memo(AIChatNodeComponent)
