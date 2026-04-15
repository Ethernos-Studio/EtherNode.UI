import { useEffect, useRef, useState } from 'react'
import { Type, ImageIcon, Bot, Monitor, Wand2, Sparkles, Zap, Link2, FileText, Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useWorkflowStore } from '@/stores/workflowStore'

interface NodeContextMenuProps {
  x: number
  y: number
  flowPosition: { x: number; y: number }
  onClose: () => void
  onAddNode: (nodeType: string, position: { x: number; y: number }) => void
}

export function NodeContextMenu({ x, y, flowPosition, onClose, onAddNode }: NodeContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null)
  const nodeDefinitions = useWorkflowStore(state => state.nodeDefinitions)
  const [searchQuery, setSearchQuery] = useState('')

  // 点击外部关闭菜单
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose()
      }
    }

    // 使用 click 事件替代 mousedown，确保左键点击能关闭
    document.addEventListener('click', handleClickOutside, true)

    return () => {
      document.removeEventListener('click', handleClickOutside, true)
    }
  }, [onClose])

  // 键盘 ESC 关闭
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const getIcon = (type: string) => {
    switch (type) {
      case 'text': return <Type className="w-4 h-4" />
      case 'image': return <ImageIcon className="w-4 h-4" />
      case 'ai_chat': return <Bot className="w-4 h-4" />
      case 'ai_image': return <Wand2 className="w-4 h-4" />
      case 'gemini_image': return <Sparkles className="w-4 h-4" />
      case 'grsai_image': return <Zap className="w-4 h-4" />
      case 'string_join': return <Link2 className="w-4 h-4" />
      case 'prompt_template': return <FileText className="w-4 h-4" />
      case 'output': return <Monitor className="w-4 h-4" />
      default: return <div className="w-4 h-4 rounded-full bg-slate-500" />
    }
  }

  const getNodeColor = (type: string) => {
    switch (type) {
      case 'text': return 'border-blue-500/50 bg-blue-950/30 hover:bg-blue-900/40'
      case 'image': return 'border-amber-500/50 bg-amber-950/30 hover:bg-amber-900/40'
      case 'ai_chat': return 'border-purple-500/50 bg-purple-950/30 hover:bg-purple-900/40'
      case 'ai_image': return 'border-pink-500/50 bg-pink-950/30 hover:bg-pink-900/40'
      case 'gemini_image': return 'border-cyan-500/50 bg-cyan-950/30 hover:bg-cyan-900/40'
      case 'grsai_image': return 'border-indigo-500/50 bg-indigo-950/30 hover:bg-indigo-900/40'
      case 'string_join': return 'border-orange-500/50 bg-orange-950/30 hover:bg-orange-900/40'
      case 'prompt_template': return 'border-teal-500/50 bg-teal-950/30 hover:bg-teal-900/40'
      case 'output': return 'border-green-500/50 bg-green-950/30 hover:bg-green-900/40'
      default: return 'border-slate-500/50 bg-slate-800 hover:bg-slate-700'
    }
  }

  const filteredNodes = nodeDefinitions.filter(node =>
    node.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    node.description.toLowerCase().includes(searchQuery.toLowerCase())
  )

  // 按类别分组
  const groupedNodes = filteredNodes.reduce((acc, node) => {
    if (!acc[node.category]) {
      acc[node.category] = []
    }
    acc[node.category].push(node)
    return acc
  }, {} as Record<string, typeof nodeDefinitions>)

  // 计算菜单位置，确保不超出视口
  const menuWidth = 280
  const menuHeight = Math.min(400, window.innerHeight - 100)
  const adjustedX = Math.min(x, window.innerWidth - menuWidth - 10)
  const adjustedY = Math.min(y, window.innerHeight - menuHeight - 10)

  return (
    <div
      ref={menuRef}
      className="fixed z-[9999] w-72 bg-slate-900/95 backdrop-blur-sm border border-slate-700 rounded-lg shadow-2xl flex flex-col"
      style={{
        left: adjustedX,
        top: adjustedY,
        maxHeight: menuHeight
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-slate-800">
        <span className="text-sm font-semibold text-slate-200">添加节点</span>
        <button
          onClick={onClose}
          className="p-1 rounded hover:bg-slate-800 text-slate-400 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Search */}
      <div className="px-3 py-2 border-b border-slate-800">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="搜索节点..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            autoFocus
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-800 border border-slate-700 rounded text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Node Categories */}
      <div className="flex-1 overflow-y-auto py-2 px-2">
        {Object.entries(groupedNodes).map(([category, nodes]) => (
          <div key={category} className="mb-2">
            <div className="px-2 py-1 text-[11px] font-medium text-slate-500 uppercase tracking-wider">
              {category}
            </div>
            <div className="space-y-1">
              {nodes.map(node => (
                <button
                  key={node.type}
                  onClick={() => onAddNode(node.type, flowPosition)}
                  className={cn(
                    "w-full flex items-center gap-2 p-2 rounded border transition-all text-left",
                    getNodeColor(node.type)
                  )}
                >
                  <div className="shrink-0 text-slate-300">
                    {getIcon(node.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium text-slate-200 truncate">
                      {node.name}
                    </div>
                    <div className="text-[10px] text-slate-500 truncate">
                      {node.description}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ))}

        {filteredNodes.length === 0 && (
          <div className="text-center py-4 text-slate-500 text-xs">
            没有找到匹配的节点
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-3 py-1.5 border-t border-slate-800 text-[10px] text-slate-500 text-center">
        点击节点添加到画布
      </div>
    </div>
  )
}
