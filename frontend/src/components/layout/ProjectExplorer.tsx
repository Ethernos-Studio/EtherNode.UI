import { useState, useRef, useEffect, useCallback } from 'react'
import {
  ChevronRight,
  ChevronDown,
  Folder,
  FolderOpen,
  FileText,
  Image,
  File,
  Upload,
  Trash2,
  ChevronLeft,
  RefreshCw,
  Workflow,
  Save,
  Eye,
  Download,
  X,
  Plus
} from 'lucide-react'
import { cn, formatFileSize } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useProjectStore } from '@/stores/projectStore'
import { useWorkflowStore } from '@/stores/workflowStore'
import { workflowApi } from '@/lib/api'
import type { ProjectFile } from '@/types'

// 右键菜单组件
interface ContextMenuProps {
  x: number
  y: number
  file?: ProjectFile
  onClose: () => void
  onUpload: () => void
  onDelete: (path: string) => void
  onPreview: (file: ProjectFile) => void
  onDownload: (file: ProjectFile) => void
}

function ContextMenu({ x, y, file, onClose, onUpload, onDelete, onPreview, onDownload }: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose()
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [onClose])

  const isImage = file?.name.match(/\.(jpg|jpeg|png|gif|webp|svg)$/i)

  return (
    <div
      ref={menuRef}
      className="fixed z-50 min-w-[160px] bg-slate-800 border border-slate-700 rounded-lg shadow-xl py-1"
      style={{ left: x, top: y }}
    >
      {file ? (
        <>
          {isImage && (
            <button
              className="w-full px-3 py-2 text-left text-sm text-slate-300 hover:bg-slate-700 flex items-center gap-2"
              onClick={() => { onPreview(file); onClose() }}
            >
              <Eye className="w-4 h-4" />
              预览
            </button>
          )}
          <button
            className="w-full px-3 py-2 text-left text-sm text-slate-300 hover:bg-slate-700 flex items-center gap-2"
            onClick={() => { onDownload(file); onClose() }}
          >
            <Download className="w-4 h-4" />
            下载
          </button>
          <div className="h-px bg-slate-700 my-1" />
          <button
            className="w-full px-3 py-2 text-left text-sm text-red-400 hover:bg-slate-700 flex items-center gap-2"
            onClick={() => { onDelete(file.path); onClose() }}
          >
            <Trash2 className="w-4 h-4" />
            删除
          </button>
        </>
      ) : (
        <button
          className="w-full px-3 py-2 text-left text-sm text-slate-300 hover:bg-slate-700 flex items-center gap-2"
          onClick={() => { onUpload(); onClose() }}
        >
          <Upload className="w-4 h-4" />
          上传文件
        </button>
      )}
    </div>
  )
}

// 图片预览对话框
interface ImagePreviewProps {
  file: ProjectFile | null
  projectId: string | null
  onClose: () => void
}

function ImagePreview({ file, projectId, onClose }: ImagePreviewProps) {
  if (!file || !projectId) return null

  const imageUrl = `/api/files/download/${projectId}/files/${file.name}`

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80" onClick={onClose}>
      <div className="relative max-w-[90vw] max-h-[90vh]" onClick={e => e.stopPropagation()}>
        <button
          className="absolute -top-10 right-0 p-2 text-white hover:text-slate-300"
          onClick={onClose}
        >
          <X className="w-6 h-6" />
        </button>
        <img
          src={imageUrl}
          alt={file.name}
          className="max-w-full max-h-[85vh] object-contain rounded-lg"
        />
        <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/80 to-transparent rounded-b-lg">
          <p className="text-white text-sm font-medium">{file.name}</p>
          <p className="text-slate-400 text-xs">{formatFileSize(file.size)}</p>
        </div>
      </div>
    </div>
  )
}

interface FileTreeItemProps {
  file: ProjectFile
  level: number
  onDelete: (path: string) => void
  onClick?: () => void
  onContextMenu: (e: React.MouseEvent, file: ProjectFile) => void
}

function FileTreeItem({ file, level, onDelete, onClick, onContextMenu }: FileTreeItemProps) {
  const isImage = file.name.match(/\.(jpg|jpeg|png|gif|webp|svg)$/i)
  const isText = file.name.match(/\.(txt|md|json|js|ts|jsx|tsx|py|html|css)$/i)
  const isWorkflow = file.path.startsWith('workflows/')

  const getIcon = () => {
    if (isWorkflow) return <Workflow className="w-4 h-4 text-purple-400" />
    if (isImage) return <Image className="w-4 h-4 text-purple-400" />
    if (isText) return <FileText className="w-4 h-4 text-blue-400" />
    return <File className="w-4 h-4 text-slate-400" />
  }

  return (
    <div
      className="flex items-center gap-2 px-2 py-1.5 hover:bg-slate-800/50 rounded cursor-pointer group"
      style={{ paddingLeft: `${level * 12 + 8}px` }}
      onClick={onClick}
      onContextMenu={(e) => onContextMenu(e, file)}
    >
      {getIcon()}
      <span className="flex-1 text-sm truncate text-slate-300">{file.name}</span>
      <Button
        variant="ghost"
        size="icon"
        className="w-6 h-6 opacity-0 group-hover:opacity-100"
        onClick={(e) => {
          e.stopPropagation()
          onDelete(file.path)
        }}
      >
        <Trash2 className="w-3 h-3 text-red-400" />
      </Button>
    </div>
  )
}

interface ProjectExplorerProps {
  onCollapse: () => void
}

export function ProjectExplorer({ onCollapse }: ProjectExplorerProps) {
  const [expandedDirs, setExpandedDirs] = useState<Set<string>>(new Set(['files', 'workflows']))
  const [_workflows, setWorkflows] = useState<{ id: string; name: string }[]>([])
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; file?: ProjectFile } | null>(null)
  const [previewFile, setPreviewFile] = useState<ProjectFile | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const currentProject = useProjectStore(state => state.currentProject)
  const projectFiles = useProjectStore(state => state.projectFiles)
  const isLoading = useProjectStore(state => state.isLoading)
  const refreshFiles = useProjectStore(state => state.refreshFiles)
  const uploadFile = useProjectStore(state => state.uploadFile)
  const deleteFile = useProjectStore(state => state.deleteFile)
  const currentWorkflowId = useWorkflowStore(state => state.currentWorkflowId)
  const loadWorkflow = useWorkflowStore(state => state.loadWorkflow)
  const saveWorkflow = useWorkflowStore(state => state.saveWorkflow)
  const newWorkflow = useWorkflowStore(state => state.newWorkflow)

  // 加载工作流列表
  useEffect(() => {
    if (currentProject) {
      loadWorkflowList()
    }
  }, [currentProject])

  const loadWorkflowList = async () => {
    if (!currentProject) return
    try {
      const list = await workflowApi.list(currentProject.id)
      setWorkflows(list)
    } catch (err) {
      console.error('加载工作流列表失败:', err)
    }
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file && currentProject) {
      await uploadFile(file)
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleDeleteFile = async (path: string) => {
    if (confirm('确定要删除这个文件吗？')) {
      await deleteFile(path)
    }
  }

  const handleSaveWorkflow = async () => {
    if (!currentProject) return
    const name = prompt('请输入工作流名称:', currentWorkflowId ? undefined : '未命名工作流')
    if (!name) return

    try {
      await saveWorkflow(currentProject.id, name)
      await loadWorkflowList()
      alert('工作流已保存')
    } catch (err) {
      alert('保存失败')
    }
  }

  const handleNewWorkflow = () => {
    if (confirm('确定要创建新工作流吗？当前未保存的更改将丢失。')) {
      newWorkflow()
    }
  }

  const handleLoadWorkflow = async (workflowId: string) => {
    if (!currentProject) return
    try {
      await loadWorkflow(currentProject.id, workflowId)
    } catch (err) {
      alert('加载失败')
    }
  }

  // 右键菜单处理
  const handleContextMenu = useCallback((e: React.MouseEvent, file?: ProjectFile) => {
    e.preventDefault()
    setContextMenu({ x: e.clientX, y: e.clientY, file })
  }, [])

  // 图片预览
  const handlePreview = (file: ProjectFile) => {
    setPreviewFile(file)
  }

  // 下载文件
  const handleDownload = (file: ProjectFile) => {
    if (!currentProject) return
    const downloadUrl = `/api/files/download/${currentProject.id}?file_path=${encodeURIComponent(file.path.replace('files/', ''))}`
    const link = document.createElement('a')
    link.href = downloadUrl
    link.download = file.name
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // 空白处右键
  const handleExplorerContextMenu = useCallback((e: React.MouseEvent) => {
    // 只处理空白区域
    if ((e.target as HTMLElement).closest('.file-tree-item')) return
    handleContextMenu(e)
  }, [handleContextMenu])

  // 分离 files 和 workflows
  const filesList = projectFiles.filter(f => f.path.startsWith('files/'))
  const workflowsList = projectFiles.filter(f => f.path.startsWith('workflows/'))

  return (
    <div className="h-full flex flex-col" onContextMenu={handleExplorerContextMenu}>
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-slate-800">
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">资源管理器</span>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="w-6 h-6" onClick={refreshFiles}>
            <RefreshCw className="w-3.5 h-3.5" />
          </Button>
          <Button variant="ghost" size="icon" className="w-6 h-6" onClick={onCollapse}>
            <ChevronLeft className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {/* Project Name */}
      {currentProject && (
        <div className="px-3 py-2 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <FolderOpen className="w-4 h-4 text-blue-400" />
            <span className="text-sm font-medium text-slate-200">{currentProject.name}</span>
          </div>
        </div>
      )}

      {/* Toolbar */}
      {currentProject && (
        <div className="flex items-center gap-1 px-2 py-1.5 border-b border-slate-800">
          <Button
            variant="ghost"
            size="sm"
            className="h-7 gap-1 text-xs"
            onClick={handleNewWorkflow}
          >
            <Plus className="w-3.5 h-3.5" />
            新建
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 gap-1 text-xs"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="w-3.5 h-3.5" />
            上传
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 gap-1 text-xs"
            onClick={handleSaveWorkflow}
          >
            <Save className="w-3.5 h-3.5" />
            保存
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={handleFileUpload}
          />
        </div>
      )}

      {/* File Tree */}
      <ScrollArea className="flex-1">
        {!currentProject ? (
          <div className="p-4 text-center text-sm text-slate-500">
            请先选择或创建一个项目
          </div>
        ) : isLoading ? (
          <div className="p-4 text-center text-sm text-slate-500">
            加载中...
          </div>
        ) : (
          <div className="py-1 file-tree">
            {/* Workflows Directory */}
            <div>
              <div
                className="flex items-center gap-1 px-2 py-1.5 hover:bg-slate-800/50 cursor-pointer"
                onClick={() => {
                  const newExpanded = new Set(expandedDirs)
                  if (newExpanded.has('workflows')) {
                    newExpanded.delete('workflows')
                  } else {
                    newExpanded.add('workflows')
                  }
                  setExpandedDirs(newExpanded)
                }}
              >
                {expandedDirs.has('workflows') ? (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                )}
                {expandedDirs.has('workflows') ? (
                  <FolderOpen className="w-4 h-4 text-purple-400" />
                ) : (
                  <Folder className="w-4 h-4 text-purple-400" />
                )}
                <span className="text-sm text-slate-300">工作流</span>
                <span className="text-xs text-slate-500 ml-1">({workflowsList.length})</span>
              </div>

              {expandedDirs.has('workflows') && (
                <div>
                  {workflowsList.length === 0 ? (
                    <div className="px-2 py-1 text-xs text-slate-500 pl-8">
                      暂无工作流
                    </div>
                  ) : (
                    workflowsList.map(file => {
                      const workflowId = file.path.replace('workflows/', '').replace('.json', '')
                      const isActive = workflowId === currentWorkflowId
                      return (
                        <div
                          key={file.path}
                          className={cn(
                            "flex items-center gap-2 px-2 py-1.5 hover:bg-slate-800/50 rounded cursor-pointer group file-tree-item",
                            isActive && "bg-blue-900/30"
                          )}
                          style={{ paddingLeft: '28px' }}
                          onClick={() => handleLoadWorkflow(workflowId)}
                        >
                          <Workflow className={cn("w-4 h-4", isActive ? "text-blue-400" : "text-purple-400")} />
                          <span className={cn("flex-1 text-sm truncate", isActive ? "text-blue-300" : "text-slate-300")}>
                            {file.name.replace('.json', '')}
                          </span>
                          {isActive && <div className="w-2 h-2 rounded-full bg-blue-500" />}
                        </div>
                      )
                    })
                  )}
                </div>
              )}
            </div>

            {/* Files Directory */}
            <div>
              <div
                className="flex items-center gap-1 px-2 py-1.5 hover:bg-slate-800/50 cursor-pointer"
                onClick={() => {
                  const newExpanded = new Set(expandedDirs)
                  if (newExpanded.has('files')) {
                    newExpanded.delete('files')
                  } else {
                    newExpanded.add('files')
                  }
                  setExpandedDirs(newExpanded)
                }}
              >
                {expandedDirs.has('files') ? (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                )}
                {expandedDirs.has('files') ? (
                  <FolderOpen className="w-4 h-4 text-blue-400" />
                ) : (
                  <Folder className="w-4 h-4 text-blue-400" />
                )}
                <span className="text-sm text-slate-300">文件</span>
                <span className="text-xs text-slate-500 ml-1">({filesList.length})</span>
              </div>

              {expandedDirs.has('files') && (
                <div>
                  {filesList.length === 0 ? (
                    <div className="px-2 py-1 text-xs text-slate-500 pl-8">
                      暂无文件
                    </div>
                  ) : (
                    filesList.map(file => (
                      <div key={file.path} className="file-tree-item">
                        <FileTreeItem
                          file={file}
                          level={1}
                          onDelete={handleDeleteFile}
                          onContextMenu={handleContextMenu}
                        />
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </ScrollArea>

      {/* Context Menu */}
      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          file={contextMenu.file}
          onClose={() => setContextMenu(null)}
          onUpload={() => fileInputRef.current?.click()}
          onDelete={handleDeleteFile}
          onPreview={handlePreview}
          onDownload={handleDownload}
        />
      )}

      {/* Image Preview */}
      <ImagePreview
        file={previewFile}
        projectId={currentProject?.id || null}
        onClose={() => setPreviewFile(null)}
      />
    </div>
  )
}
