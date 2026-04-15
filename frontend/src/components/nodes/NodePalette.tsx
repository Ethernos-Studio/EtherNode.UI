import { Type, ImageIcon, Bot, Monitor, X, Search, Wand2, Sparkles, Link2, FileText, Zap, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useWorkflowStore } from '@/stores/workflowStore'
import { useState } from 'react'

interface FloatingNodePaletteProps {
  isOpen: boolean
  onClose: () => void
}

function FloatingNodePalette({ isOpen, onClose }: FloatingNodePaletteProps) {
  const nodeDefinitions = useWorkflowStore(state => state.nodeDefinitions)
  const [searchQuery, setSearchQuery] = useState('')

  const onDragStart = (event: React.DragEvent, nodeType: string) => {
    event.dataTransfer.setData('application/reactflow', nodeType)
    event.dataTransfer.effectAllowed = 'move'
  }

  const getIcon = (type: string) => {
    switch (type) {
      case 'text': return <Type className="w-5 h-5" />
      case 'image': return <ImageIcon className="w-5 h-5" />
      case 'ai_chat': return <Bot className="w-5 h-5" />
      case 'ai_image': return <Wand2 className="w-5 h-5" />
      case 'gemini_image': return <Sparkles className="w-5 h-5" />
      case 'grsai_image': return <Zap className="w-5 h-5" />
      case 'string_join': return <Link2 className="w-5 h-5" />
      case 'prompt_template': return <FileText className="w-5 h-5" />
      case 'output': return <Monitor className="w-5 h-5" />
      default: return <div className="w-5 h-5 rounded-full bg-slate-500" />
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

  if (!isOpen) return null

  return (
    <div className="absolute top-12 left-0 w-72 bg-slate-900/95 backdrop-blur-sm border border-slate-700 rounded-lg shadow-2xl z-50 max-h-[calc(100vh-140px)] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
        <span className="text-sm font-semibold text-slate-200">节点库</span>
        <button
          onClick={onClose}
          className="p-1 rounded hover:bg-slate-800 text-slate-400 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Search */}
      <div className="px-4 py-3 border-b border-slate-800">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="搜索节点..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-800 border border-slate-700 rounded text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Node Categories */}
      <div className="flex-1 overflow-y-auto py-2 px-2">
        {Object.entries(groupedNodes).map(([category, nodes]) => (
          <div key={category} className="mb-3">
            <div className="px-2 py-1.5 text-[11px] font-medium text-slate-500 uppercase tracking-wider">
              {category}
            </div>
            <div className="space-y-1">
              {nodes.map(node => (
                <div
                  key={node.type}
                  draggable
                  onDragStart={(e) => onDragStart(e, node.type)}
                  className={cn(
                    "flex items-center gap-3 p-2.5 rounded-lg cursor-move border transition-all",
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
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="px-4 py-2 border-t border-slate-800 text-[10px] text-slate-500 text-center">
        拖拽节点到画布
      </div>
    </div>
  )
}

interface NodePaletteButtonProps {
  isOpen: boolean
  onClick: () => void
}

function NodePaletteButton({ isOpen, onClick }: NodePaletteButtonProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-10 h-10 flex items-center justify-center rounded-lg transition-all",
        isOpen
          ? "bg-blue-600 text-white"
          : "bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200"
      )}
      title="节点库"
    >
      <Plus className="w-5 h-5" />
    </button>
  )
}

interface LeftSidebarProps {
  isOpen: boolean
  onToggle: () => void
  sidebarWidth?: number
}

export function LeftSidebar({ isOpen, onToggle, sidebarWidth = 0 }: LeftSidebarProps) {
  return (
    <div
      className="absolute top-20 z-50 flex flex-col gap-2 transition-all duration-200"
      style={{ left: `${sidebarWidth + 16}px` }}
    >
      <NodePaletteButton isOpen={isOpen} onClick={onToggle} />
      <FloatingNodePalette isOpen={isOpen} onClose={onToggle} />
    </div>
  )
}

// Legacy export for compatibility
export function NodePalette() {
  const nodeDefinitions = useWorkflowStore(state => state.nodeDefinitions)

  const onDragStart = (event: React.DragEvent, nodeType: string) => {
    event.dataTransfer.setData('application/reactflow', nodeType)
    event.dataTransfer.effectAllowed = 'move'
  }

  const getIcon = (type: string) => {
    switch (type) {
      case 'text': return <Type className="w-4 h-4" />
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
      case 'text': return 'border-blue-500/50 bg-blue-950/30'
      case 'ai_chat': return 'border-purple-500/50 bg-purple-950/30'
      case 'ai_image': return 'border-pink-500/50 bg-pink-950/30'
      case 'gemini_image': return 'border-cyan-500/50 bg-cyan-950/30'
      case 'grsai_image': return 'border-indigo-500/50 bg-indigo-950/30'
      case 'string_join': return 'border-orange-500/50 bg-orange-950/30'
      case 'prompt_template': return 'border-teal-500/50 bg-teal-950/30'
      case 'output': return 'border-green-500/50 bg-green-950/30'
      default: return 'border-slate-500/50 bg-slate-800'
    }
  }

  // 按类别分组
  const groupedNodes = nodeDefinitions.reduce((acc, node) => {
    if (!acc[node.category]) {
      acc[node.category] = []
    }
    acc[node.category].push(node)
    return acc
  }, {} as Record<string, typeof nodeDefinitions>)

  return (
    <div className="h-full flex flex-col bg-slate-900">
      <div className="flex items-center justify-between px-3 py-2 border-b border-slate-800">
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">节点库</span>
      </div>
      <div className="flex-1 overflow-y-auto py-2">
        {Object.entries(groupedNodes).map(([category, nodes]) => (
          <div key={category} className="mb-2">
            <div className="px-2 py-1.5 text-[11px] font-medium text-slate-500 uppercase tracking-wider">
              {category}
            </div>
            <div className="space-y-1 px-2">
              {nodes.map(node => (
                <div
                  key={node.type}
                  draggable
                  onDragStart={(e) => onDragStart(e, node.type)}
                  className={cn(
                    "flex items-center gap-2 p-2 rounded cursor-move border transition-colors hover:opacity-80",
                    getNodeColor(node.type)
                  )}
                >
                  {getIcon(node.type)}
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium text-slate-200 truncate">
                      {node.name}
                    </div>
                    <div className="text-[10px] text-slate-500 truncate">
                      {node.description}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
