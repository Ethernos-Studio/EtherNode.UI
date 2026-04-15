import { memo, useEffect } from 'react'
import { Link2 } from 'lucide-react'
import type { NodeProps } from 'reactflow'
import { useWorkflowStore } from '@/stores/workflowStore'
import {
  NodeContainer,
  NodeHeader,
  NodeContent,
  NodeInputItem,
  NodeOutputItem,
  NodeExecutionResult,
  nodeThemes,
  type NodeType
} from './NodeBase'

const NODE_TYPE: NodeType = 'string_join'
void nodeThemes[NODE_TYPE]

interface StringJoinNodeData {
  config: {
    separator?: string
    str1?: string
    str2?: string
  }
  onConfigChange: (config: Record<string, unknown>) => void
}

type StringJoinNodeProps = NodeProps<StringJoinNodeData>

function StringJoinNodeComponent({ id, data, selected }: StringJoinNodeProps) {
  const config = data.config || {}
  const computeNodePreview = useWorkflowStore(state => state.computeNodePreview)
  const getNodePreviewValue = useWorkflowStore(state => state.getNodePreviewValue)
  const getNodeInputValue = useWorkflowStore(state => state.getNodeInputValue)
  const getNodeExecutionResult = useWorkflowStore(state => state.getNodeExecutionResult)
  const executionResult = getNodeExecutionResult(id)

  // 获取实时值
  const str1Value = getNodeInputValue(id, 'str1') || config.str1 || ''
  const str2Value = getNodeInputValue(id, 'str2') || config.str2 || ''
  const resultValue = getNodePreviewValue(id, 'result') || ''

  // 配置变化时重新计算
  useEffect(() => {
    computeNodePreview(id)
  }, [config.separator, str1Value, str2Value])

  return (
    <NodeContainer type={NODE_TYPE} selected={selected} width="w-64">
      <NodeHeader
        icon={<Link2 className="w-4 h-4 text-orange-400" />}
        title="字符串拼接"
        type={NODE_TYPE}
      />

      <NodeContent
        inputs={
          <>
            <NodeInputItem
              id="str1"
              label="字符串1"
              nodeType={NODE_TYPE}
            >
              {/* 显示输入值预览 */}
              <div className="text-[10px] text-slate-500 truncate max-w-[80px]" title={String(str1Value)}>
                {str1Value ? String(str1Value).slice(0, 20) : '未连接'}
              </div>
            </NodeInputItem>
            <NodeInputItem
              id="str2"
              label="字符串2"
              nodeType={NODE_TYPE}
            >
              {/* 显示输入值预览 */}
              <div className="text-[10px] text-slate-500 truncate max-w-[80px]" title={String(str2Value)}>
                {str2Value ? String(str2Value).slice(0, 20) : '未连接'}
              </div>
            </NodeInputItem>
          </>
        }
        outputs={
          <NodeOutputItem
            id="result"
            label="结果"
            nodeType={NODE_TYPE}
          />
        }
      >
        {/* 配置 */}
        <div>
          <label className="text-[11px] text-slate-500 mb-1 block">分隔符</label>
          <input
            type="text"
            value={config.separator || ''}
            onChange={(e) => data.onConfigChange({ separator: e.target.value })}
            placeholder="可选，如: 空格、逗号等"
            className="w-full px-2 py-1 text-[11px] bg-slate-800 border border-slate-600 rounded text-slate-200 focus:outline-none focus:border-orange-500 nodrag"
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
          />
        </div>

        {/* 实时结果预览 */}
        {resultValue && (
          <div className="mt-2 pt-2 border-t border-slate-800">
            <label className="text-[10px] text-orange-400 mb-1 block">实时结果</label>
            <div className="text-[11px] text-slate-300 bg-slate-800/50 px-2 py-1.5 rounded max-h-16 overflow-y-auto break-all">
              {String(resultValue)}
            </div>
          </div>
        )}
        
        {/* 执行结果 */}
        <NodeExecutionResult result={executionResult} />
      </NodeContent>
    </NodeContainer>
  )
}

export const StringJoinNode = memo(StringJoinNodeComponent)
