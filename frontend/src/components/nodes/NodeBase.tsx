import React from 'react'
import { Handle, Position } from 'reactflow'
import { cn } from '@/lib/utils'

// 节点主题配置
export const nodeThemes = {
  text: {
    color: 'blue',
    bgHeader: 'bg-blue-950/50',
    border: 'border-blue-500',
    shadow: 'shadow-blue-500/20',
    handle: '!bg-blue-500',
  },
  image: {
    color: 'amber',
    bgHeader: 'bg-amber-950/50',
    border: 'border-amber-500',
    shadow: 'shadow-amber-500/20',
    handle: '!bg-amber-500',
  },
  ai_chat: {
    color: 'purple',
    bgHeader: 'bg-purple-950/50',
    border: 'border-purple-500',
    shadow: 'shadow-purple-500/20',
    handle: '!bg-purple-500',
  },
  ai_image: {
    color: 'pink',
    bgHeader: 'bg-pink-950/50',
    border: 'border-pink-500',
    shadow: 'shadow-pink-500/20',
    handle: '!bg-pink-500',
  },
  gemini_image: {
    color: 'cyan',
    bgHeader: 'bg-cyan-950/50',
    border: 'border-cyan-500',
    shadow: 'shadow-cyan-500/20',
    handle: '!bg-cyan-500',
  },
  grsai_image: {
    color: 'indigo',
    bgHeader: 'bg-indigo-950/50',
    border: 'border-indigo-500',
    shadow: 'shadow-indigo-500/20',
    handle: '!bg-indigo-500',
  },
  string_join: {
    color: 'orange',
    bgHeader: 'bg-orange-950/50',
    border: 'border-orange-500',
    shadow: 'shadow-orange-500/20',
    handle: '!bg-orange-500',
  },
  prompt_template: {
    color: 'teal',
    bgHeader: 'bg-teal-950/50',
    border: 'border-teal-500',
    shadow: 'shadow-teal-500/20',
    handle: '!bg-teal-500',
  },
  output: {
    color: 'green',
    bgHeader: 'bg-green-950/50',
    border: 'border-green-500',
    shadow: 'shadow-green-500/20',
    handle: '!bg-green-500',
  },
} as const

export type NodeType = keyof typeof nodeThemes

// 输入框阻止拖动 - 阻止事件冒泡到 React Flow
export const stopNodeDrag = (e: React.MouseEvent | React.TouchEvent) => {
  e.stopPropagation()
}

// 节点容器组件 - Blender风格布局
interface NodeContainerProps {
  children: React.ReactNode
  type: NodeType
  selected: boolean
  width?: string
  className?: string
}

export function NodeContainer({ children, type, selected, width = 'w-64', className }: NodeContainerProps) {
  const theme = nodeThemes[type]

  return (
    <div
      className={cn(
        'rounded-lg border-2 bg-slate-900',
        width,
        selected ? `${theme.border} shadow-lg ${theme.shadow}` : 'border-slate-700',
        className
      )}
    >
      {children}
    </div>
  )
}

// 节点头部组件
interface NodeHeaderProps {
  icon: React.ReactNode
  title: string
  type: NodeType
  actions?: React.ReactNode
}

export function NodeHeader({ icon, title, type, actions }: NodeHeaderProps) {
  const theme = nodeThemes[type]

  return (
    <div className={cn('flex items-center justify-between px-3 py-2 border-b border-slate-700', theme.bgHeader)}>
      <div className="flex items-center gap-2">
        {icon}
        <span className="text-sm font-medium text-slate-200">{title}</span>
      </div>
      {actions && <div className="flex items-center">{actions}</div>}
    </div>
  )
}

// 节点内容容器 - Blender风格：输入在左，输出在右
interface NodeContentProps {
  children: React.ReactNode
  className?: string
  inputs?: React.ReactNode
  outputs?: React.ReactNode
}

export function NodeContent({ children, className, inputs, outputs }: NodeContentProps) {
  return (
    <div className={cn('relative', className)}>
      {/* 输入端口区域 - 左侧 */}
      {inputs && (
        <div className="flex flex-col gap-1 py-2">
          {inputs}
        </div>
      )}
      
      {/* 中间内容区域 */}
      {children && (
        <div className="px-3 py-2 space-y-3 border-t border-slate-800/50">
          {children}
        </div>
      )}
      
      {/* 输出端口区域 - 右侧 */}
      {outputs && (
        <div className="flex flex-col gap-1 py-2 border-t border-slate-800/50">
          {outputs}
        </div>
      )}
    </div>
  )
}

// 输入端口项 - 左侧带连接点
interface NodeInputItemProps {
  id: string
  label: string
  nodeType: NodeType
  color?: string
  children?: React.ReactNode
}

export function NodeInputItem({ id, label, nodeType, color, children }: NodeInputItemProps) {
  const theme = nodeThemes[nodeType]

  return (
    <div className="relative flex items-center gap-2 px-3 py-1.5">
      {/* 连接点 - 左侧 - 凸出边框外 */}
      <Handle
        type="target"
        position={Position.Left}
        id={id}
        className={cn(
          '!w-3 !h-3 !border-2 !border-slate-900 !z-50',
          color ? color : theme.handle
        )}
        style={{ left: '-7px' }}
      />
      {/* 标签 */}
      <span className="text-xs text-slate-400 ml-2">{label}</span>
      {/* 可选的内容区域 */}
      {children && <div className="flex-1 ml-2">{children}</div>}
    </div>
  )
}

// 输出端口项 - 右侧带连接点
interface NodeOutputItemProps {
  id: string
  label: string
  nodeType: NodeType
  color?: string
}

export function NodeOutputItem({ id, label, nodeType, color }: NodeOutputItemProps) {
  const theme = nodeThemes[nodeType]

  return (
    <div className="relative flex items-center justify-end gap-2 px-3 py-1.5">
      {/* 标签 */}
      <span className="text-xs text-slate-400 mr-2">{label}</span>
      {/* 连接点 - 右侧 - 凸出边框外 */}
      <Handle
        type="source"
        position={Position.Right}
        id={id}
        className={cn(
          '!w-3 !h-3 !border-2 !border-slate-900 !z-50',
          color ? color : theme.handle
        )}
        style={{ right: '-7px' }}
      />
    </div>
  )
}

// 表单标签
export function NodeLabel({ children }: { children: React.ReactNode }) {
  return <label className="text-xs text-slate-400 mb-1.5 block">{children}</label>
}

// 文本输入框 - 支持中文输入法
interface NodeInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  onValueChange: (value: string) => void
}

export function NodeInput({ onValueChange, className, value, ...props }: NodeInputProps) {
  const [localValue, setLocalValue] = React.useState(value as string || '')
  const [isComposing, setIsComposing] = React.useState(false)
  const inputRef = React.useRef<HTMLInputElement>(null)

  // 同步外部 value 变化
  React.useEffect(() => {
    if (value !== undefined && value !== localValue && !isComposing) {
      setLocalValue(value as string)
    }
  }, [value])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value
    setLocalValue(newValue)
    // 只有在非输入法组合状态才触发 onChange
    if (!isComposing) {
      onValueChange(newValue)
    }
  }

  const handleCompositionStart = () => {
    setIsComposing(true)
  }

  const handleCompositionEnd = (e: React.CompositionEvent<HTMLInputElement>) => {
    setIsComposing(false)
    const newValue = (e.target as HTMLInputElement).value
    setLocalValue(newValue)
    onValueChange(newValue)
  }

  return (
    <input
      ref={inputRef}
      {...props}
      value={localValue}
      onChange={handleChange}
      onCompositionStart={handleCompositionStart}
      onCompositionEnd={handleCompositionEnd}
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      className={cn(
        'w-full px-2.5 py-1.5 text-xs bg-slate-800 border border-slate-600 rounded text-slate-200 nodrag',
        'focus:outline-none focus:border-blue-500',
        className
      )}
    />
  )
}

// 文本域 - 支持中文输入法
interface NodeTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  onValueChange: (value: string) => void
}

export function NodeTextarea({ onValueChange, className, value, ...props }: NodeTextareaProps) {
  const [localValue, setLocalValue] = React.useState(value as string || '')
  const [isComposing, setIsComposing] = React.useState(false)
  const textareaRef = React.useRef<HTMLTextAreaElement>(null)

  // 同步外部 value 变化
  React.useEffect(() => {
    if (value !== undefined && value !== localValue && !isComposing) {
      setLocalValue(value as string)
    }
  }, [value])

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value
    setLocalValue(newValue)
    // 只有在非输入法组合状态才触发 onChange
    if (!isComposing) {
      onValueChange(newValue)
    }
  }

  const handleCompositionStart = () => {
    setIsComposing(true)
  }

  const handleCompositionEnd = (e: React.CompositionEvent<HTMLTextAreaElement>) => {
    setIsComposing(false)
    const newValue = (e.target as HTMLTextAreaElement).value
    setLocalValue(newValue)
    onValueChange(newValue)
  }

  return (
    <textarea
      ref={textareaRef}
      {...props}
      value={localValue}
      onChange={handleChange}
      onCompositionStart={handleCompositionStart}
      onCompositionEnd={handleCompositionEnd}
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      className={cn(
        'w-full px-2.5 py-1.5 text-xs bg-slate-800 border border-slate-600 rounded text-slate-200 nodrag',
        'focus:outline-none focus:border-blue-500 resize-none',
        className
      )}
    />
  )
}

// 范围滑块
interface NodeSliderProps {
  value: number
  min: number
  max: number
  step: number
  onChange: (value: number) => void
  label: string
}

export function NodeSlider({ value, min, max, step, onChange, label }: NodeSliderProps) {
  return (
    <div onPointerDown={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}>
      <NodeLabel>{label} ({value})</NodeLabel>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full nodrag"
        onPointerDown={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
      />
    </div>
  )
}

// 数字输入
interface NodeNumberInputProps {
  value: number
  min?: number
  max?: number
  onChange: (value: number) => void
  label: string
}

export function NodeNumberInput({ value, min, max, onChange, label }: NodeNumberInputProps) {
  return (
    <div onPointerDown={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}>
      <NodeLabel>{label}</NodeLabel>
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        onChange={(e) => onChange(parseInt(e.target.value))}
        className="w-full px-2 py-1 text-xs bg-slate-800 border border-slate-600 rounded text-slate-200 focus:outline-none focus:border-blue-500 nodrag"
        onPointerDown={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
      />
    </div>
  )
}

// 下拉选择
interface NodeSelectProps {
  value: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
  label: string
}

export function NodeSelect({ value, options, onChange, label }: NodeSelectProps) {
  return (
    <div onPointerDown={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}>
      <NodeLabel>{label}</NodeLabel>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-2 py-1.5 text-xs bg-slate-800 border border-slate-600 rounded text-slate-200 focus:outline-none focus:border-blue-500 nodrag"
        onPointerDown={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  )
}

// 连接点组件 - 兼容旧代码
interface NodeHandleProps {
  type: 'source' | 'target'
  position: Position
  id: string
  nodeType: NodeType
  style?: React.CSSProperties
  className?: string
}

export function NodeHandle({ type, position, id, nodeType, style, className }: NodeHandleProps) {
  const theme = nodeThemes[nodeType]

  return (
    <Handle
      type={type}
      position={position}
      id={id}
      className={cn('!w-3 !h-3 !border-2 !border-slate-900', theme.handle, className)}
      style={style}
    />
  )
}

// API密钥警告
export function ApiKeyWarning() {
  return (
    <div className="flex items-center gap-2 p-2 rounded bg-yellow-950/50 border border-yellow-900/50">
      <svg className="w-3.5 h-3.5 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
      </svg>
      <span className="text-[10px] text-yellow-400">请配置API密钥</span>
    </div>
  )
}

// 执行结果显示组件
interface NodeExecutionResultProps {
  result?: {
    success: boolean
    outputs: Record<string, unknown>
    error?: string
    executionTimeMs: number
    timestamp: number
  }
}

export function NodeExecutionResult({ result }: NodeExecutionResultProps) {
  if (!result) return null

  const { success, outputs, error, executionTimeMs } = result

  // 获取主要输出值
  const getMainOutput = () => {
    const priorityKeys = ['text', 'response', 'text_out', 'result', 'display', 'image']
    for (const key of priorityKeys) {
      if (outputs[key] !== undefined) {
        return { key, value: outputs[key] }
      }
    }
    const entries = Object.entries(outputs)
    if (entries.length > 0) {
      return { key: entries[0][0], value: entries[0][1] }
    }
    return null
  }

  const mainOutput = getMainOutput()
  const isImage = mainOutput && (
    String(mainOutput.value).startsWith('http') || 
    String(mainOutput.value).startsWith('data:') ||
    String(mainOutput.value).startsWith('/api/')
  )

  // 下载图片
  const downloadImage = (url: string, filename: string) => {
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // 获取下载URL和保存路径
  const downloadUrl = outputs.download_url as string | undefined
  const savedPath = outputs.saved_path as string | undefined

  return (
    <div className="mt-2 border-t border-slate-700/50 pt-2">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">执行结果</span>
        <div className="flex items-center gap-1.5">
          {success ? (
            <span className="text-[10px] text-green-400">成功</span>
          ) : (
            <span className="text-[10px] text-red-400">失败</span>
          )}
          <span className="text-[10px] text-slate-500">({executionTimeMs}ms)</span>
        </div>
      </div>
      
      {success && mainOutput ? (
        <div className="space-y-1.5">
          {isImage ? (
            <div className="space-y-1">
              <img
                src={String(mainOutput.value)}
                alt="Result"
                className="max-w-full max-h-32 rounded border border-slate-700"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none'
                }}
              />
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-slate-500">{mainOutput.key}</span>
                {downloadUrl && (
                  <button
                    onClick={() => downloadImage(downloadUrl, savedPath ? savedPath.split('/').pop() || 'image.png' : 'image.png')}
                    className="text-[10px] px-2 py-0.5 bg-blue-600 hover:bg-blue-500 text-white rounded transition-colors"
                  >
                    下载
                  </button>
                )}
              </div>
              {savedPath && (
                <div className="text-[9px] text-slate-600 truncate" title={savedPath}>
                  已保存: {savedPath}
                </div>
              )}
            </div>
          ) : (
            <div className="text-xs text-slate-300 bg-slate-800/50 rounded p-2 break-words whitespace-pre-wrap max-h-24 overflow-y-auto">
              {String(mainOutput.value)}
            </div>
          )}
          
          {/* 显示其他输出 */}
          {Object.entries(outputs).filter(([key]) => !['download_url', 'saved_path'].includes(key)).length > 1 && (
            <div className="space-y-0.5">
              {Object.entries(outputs)
                .filter(([key]) => key !== mainOutput.key && !['download_url', 'saved_path'].includes(key))
                .slice(0, 2)
                .map(([key, value]) => (
                  <div key={key} className="text-[10px] text-slate-500">
                    <span className="text-slate-600">{key}:</span>{' '}
                    <span className="text-slate-400">
                      {String(value).length > 30 ? String(value).slice(0, 30) + '...' : String(value)}
                    </span>
                  </div>
                ))}
              {Object.entries(outputs).filter(([key]) => !['download_url', 'saved_path'].includes(key)).length > 3 && (
                <div className="text-[10px] text-slate-600">
                  +{Object.entries(outputs).filter(([key]) => !['download_url', 'saved_path'].includes(key)).length - 3} 更多
                </div>
              )}
            </div>
          )}
        </div>
      ) : error ? (
        <div className="text-xs text-red-400 bg-red-950/30 rounded p-2 break-words">
          {error}
        </div>
      ) : (
        <div className="text-xs text-slate-500">无输出</div>
      )}
    </div>
  )
}
