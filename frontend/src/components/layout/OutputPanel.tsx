import { useRef, useEffect, useState } from 'react'
import { ChevronUp, Terminal, Clock, Activity, CheckCircle, AlertCircle, Loader2, Square, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Progress } from '@/components/ui/progress'
import { useWorkflowStore } from '@/stores/workflowStore'
import type { ExecutionProgressEvent } from '@/lib/api'

interface OutputPanelProps {
  collapsed: boolean
  onExpand: () => void
}

// 获取状态图标
function getStatusIcon(eventType: string, isRunning: boolean) {
  if (eventType === 'node_failed') {
    return <AlertCircle className="w-4 h-4 text-red-400" />
  }
  if (eventType === 'node_completed' || eventType === 'workflow_completed') {
    return <CheckCircle className="w-4 h-4 text-green-400" />
  }
  if (eventType === 'node_started') {
    // 只有在工作流仍在运行时才显示旋转图标
    if (isRunning) {
      return <Loader2 className="w-4 h-4 text-blue-400 animate-spin" />
    }
    // 工作流已结束但节点状态未更新，显示完成图标
    return <CheckCircle className="w-4 h-4 text-green-400" />
  }
  return <Activity className="w-4 h-4 text-slate-400" />
}

// 获取事件类型显示名称
function getEventTypeName(eventType: string): string {
  const names: Record<string, string> = {
    'workflow_started': '开始执行',
    'node_started': '节点开始',
    'node_completed': '节点完成',
    'node_failed': '节点失败',
    'workflow_completed': '执行完成',
    'workflow_cancelled': '已取消'
  }
  return names[eventType] || eventType
}

// 获取事件样式
function getEventStyles(eventType: string) {
  switch (eventType) {
    case 'node_failed':
      return 'bg-red-950/30 border-red-900/50'
    case 'node_completed':
      return 'bg-green-950/20 border-green-900/30'
    case 'node_started':
      return 'bg-blue-950/20 border-blue-900/30'
    case 'workflow_completed':
      return 'bg-purple-950/20 border-purple-900/30'
    default:
      return 'bg-slate-800/50 border-slate-700'
  }
}

export function OutputPanel({ collapsed, onExpand }: OutputPanelProps) {
  const [activeTab, setActiveTab] = useState<'output' | 'progress'>('output')
  const outputMessages = useWorkflowStore(state => state.outputMessages)
  const clearOutput = useWorkflowStore(state => state.clearOutput)
  const executionProgress = useWorkflowStore(state => state.executionProgress)
  const isExecuting = useWorkflowStore(state => state.isExecuting)
  const cancelExecution = useWorkflowStore(state => state.cancelExecution)
  const outputScrollRef = useRef<HTMLDivElement>(null)
  const progressScrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (outputScrollRef.current && activeTab === 'output') {
      outputScrollRef.current.scrollTop = outputScrollRef.current.scrollHeight
    }
  }, [outputMessages, activeTab])

  useEffect(() => {
    if (progressScrollRef.current && activeTab === 'progress') {
      progressScrollRef.current.scrollTop = progressScrollRef.current.scrollHeight
    }
  }, [executionProgress.events, activeTab])

  if (collapsed) {
    return (
      <div 
        className="h-full flex items-center justify-center bg-slate-900 border-t border-slate-800 cursor-pointer hover:bg-slate-800/50"
        onClick={onExpand}
      >
        <div className="flex items-center gap-2 text-slate-400">
          <Terminal className="w-4 h-4" />
          <span className="text-xs">输出</span>
          {isExecuting && (
            <span className="text-xs text-blue-400">
              {executionProgress.progressPercent.toFixed(0)}%
            </span>
          )}
          <ChevronUp className="w-3.5 h-3.5" />
        </div>
      </div>
    )
  }

  const { 
    isRunning, 
    totalNodes, 
    completedNodes, 
    progressPercent, 
    currentNodeName, 
    events,
    status 
  } = executionProgress

  const getStatusColor = () => {
    switch (status) {
      case 'running': return 'text-blue-400'
      case 'completed': return 'text-green-400'
      case 'failed': return 'text-red-400'
      case 'cancelled': return 'text-yellow-400'
      default: return 'text-slate-400'
    }
  }

  const getStatusText = () => {
    switch (status) {
      case 'running': return '执行中...'
      case 'completed': return '已完成'
      case 'failed': return '执行失败'
      case 'cancelled': return '已取消'
      default: return '就绪'
    }
  }

  return (
    <div className="h-full flex flex-col bg-slate-900 border-t border-slate-800">
      {/* Header with Tabs */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-slate-800">
        <div className="flex items-center gap-4">
          <button
            className={cn(
              "flex items-center gap-2 text-xs font-semibold uppercase tracking-wider transition-colors",
              activeTab === 'output' ? "text-slate-200" : "text-slate-500 hover:text-slate-300"
            )}
            onClick={() => setActiveTab('output')}
          >
            <Terminal className="w-4 h-4" />
            输出
            {outputMessages.length > 0 && (
              <span className="text-xs text-slate-500">({outputMessages.length})</span>
            )}
          </button>
          <button
            className={cn(
              "flex items-center gap-2 text-xs font-semibold uppercase tracking-wider transition-colors",
              activeTab === 'progress' ? "text-slate-200" : "text-slate-500 hover:text-slate-300"
            )}
            onClick={() => setActiveTab('progress')}
          >
            <Activity className={cn("w-4 h-4", getStatusColor())} />
            进度
            {isRunning && (
              <span className={cn("text-xs", getStatusColor())}>
                {progressPercent.toFixed(0)}%
              </span>
            )}
          </button>
        </div>
        <div className="flex items-center gap-2">
          {activeTab === 'output' ? (
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-6 text-xs"
              onClick={clearOutput}
            >
              <Trash2 className="w-3 h-3 mr-1" />
              清空
            </Button>
          ) : isRunning ? (
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-6 text-xs text-red-400 hover:text-red-300 hover:bg-red-950/30"
              onClick={cancelExecution}
            >
              <Square className="w-3 h-3 mr-1" />
              停止
            </Button>
          ) : null}
        </div>
      </div>

      {/* Progress Bar (visible in both tabs when running) */}
      {(isRunning || status !== 'idle') && (
        <div className="px-3 py-2 border-b border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400">
              进度: {completedNodes}/{totalNodes} 节点
            </span>
            <span className={cn("font-medium", getStatusColor())}>
              {getStatusText()} {progressPercent.toFixed(0)}%
            </span>
          </div>
          <Progress value={progressPercent} className="h-1.5" />
          {currentNodeName && isRunning && (
            <div className="text-xs text-slate-500 truncate">
              当前: {currentNodeName}
            </div>
          )}
        </div>
      )}

      {/* Tab Content */}
      {activeTab === 'output' ? (
        <ScrollArea ref={outputScrollRef} className="flex-1">
          <div className="p-3 space-y-3">
            {outputMessages.length === 0 ? (
              <div className="text-center text-sm text-slate-500 py-8">
                暂无输出
              </div>
            ) : (
              outputMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    "p-3 rounded-lg border",
                    msg.type === 'error'
                      ? "bg-red-950/30 border-red-900/50"
                      : msg.type === 'image'
                      ? "bg-purple-950/30 border-purple-900/50"
                      : "bg-slate-800/50 border-slate-700"
                  )}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-slate-300">
                        {msg.nodeName}
                      </span>
                      <span className="text-xs text-slate-500">({msg.nodeId.slice(0, 8)})</span>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-slate-500">
                      <Clock className="w-3 h-3" />
                      {new Date(msg.timestamp).toLocaleTimeString('zh-CN')}
                    </div>
                  </div>
                  {msg.type === 'image' ? (
                    <div className="space-y-2">
                      <img
                        src={msg.content}
                        alt="Generated"
                        className="max-w-full max-h-64 rounded border border-slate-700"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none'
                        }}
                      />
                      <a
                        href={msg.content}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-blue-400 hover:text-blue-300 break-all"
                      >
                        {msg.content}
                      </a>
                    </div>
                  ) : (
                    <div className="text-sm text-slate-200 whitespace-pre-wrap font-mono">
                      {msg.content}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      ) : (
        <ScrollArea ref={progressScrollRef} className="flex-1">
          <div className="p-3 space-y-2">
            {events.length === 0 ? (
              <div className="text-center text-sm text-slate-500 py-8">
                等待执行...
              </div>
            ) : (
              events.map((event: ExecutionProgressEvent, index: number) => (
                <div
                  key={`${event.execution_id}-${index}`}
                  className={cn(
                    "p-2.5 rounded-lg border text-sm",
                    getEventStyles(event.event)
                  )}
                >
                  <div className="flex items-start gap-2">
                    <div className="mt-0.5 flex-shrink-0">
                      {getStatusIcon(event.event, isRunning)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-slate-200">
                          {getEventTypeName(event.event)}
                        </span>
                        <span className="text-xs text-slate-500 flex-shrink-0">
                          {new Date(event.timestamp * 1000).toLocaleTimeString('zh-CN')}
                        </span>
                      </div>
                      
                      {event.node_name && (
                        <div className="text-xs text-slate-400 mt-0.5">
                          {event.node_name}
                        </div>
                      )}
                      
                      {event.message && (
                        <div className="text-xs text-slate-500 mt-1">
                          {event.message}
                        </div>
                      )}
                      
                      {event.error && (
                        <div className="text-xs text-red-400 mt-1">
                          {event.error}
                        </div>
                      )}
                      
                      {event.outputs && Object.keys(event.outputs).length > 0 && (
                        <div className="mt-2 space-y-1">
                          {Object.entries(event.outputs).slice(0, 2).map(([key, value]) => {
                            const strValue = String(value)
                            const isImage = strValue.startsWith('http') || strValue.startsWith('data:')
                            return (
                              <div key={key} className="text-xs">
                                <span className="text-slate-500">{key}:</span>
                                {isImage ? (
                                  <span className="text-purple-400 ml-1">[图片]</span>
                                ) : (
                                  <span className="text-slate-300 ml-1 break-words whitespace-pre-wrap">
                                    {strValue}
                                  </span>
                                )}
                              </div>
                            )
                          })}
                          {Object.keys(event.outputs).length > 2 && (
                            <div className="text-xs text-slate-500">
                              +{Object.keys(event.outputs).length - 2} 更多输出...
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      )}
    </div>
  )
}
