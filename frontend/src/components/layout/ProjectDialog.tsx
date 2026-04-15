import { useState } from 'react'
import { Folder, Plus, Trash2, FileCode } from 'lucide-react'
import { cn, formatDate } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useProjectStore } from '@/stores/projectStore'

interface ProjectDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ProjectDialog({ open, onOpenChange }: ProjectDialogProps) {
  const [activeTab, setActiveTab] = useState<'list' | 'create'>('list')
  const [newProjectName, setNewProjectName] = useState('')
  const [newProjectDesc, setNewProjectDesc] = useState('')
  
  const projects = useProjectStore(state => state.projects)
  const currentProject = useProjectStore(state => state.currentProject)
  const isLoading = useProjectStore(state => state.isLoading)
  const createProject = useProjectStore(state => state.createProject)
  const setCurrentProject = useProjectStore(state => state.setCurrentProject)
  const deleteProject = useProjectStore(state => state.deleteProject)

  const handleCreate = async () => {
    if (!newProjectName.trim()) return
    await createProject(newProjectName.trim(), newProjectDesc)
    setNewProjectName('')
    setNewProjectDesc('')
    setActiveTab('list')
  }

  const handleSelect = (project: typeof projects[0]) => {
    setCurrentProject(project)
    onOpenChange(false)
  }

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    if (confirm('确定要删除这个项目吗？此操作不可恢复。')) {
      await deleteProject(id)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl bg-slate-900 border-slate-700 text-slate-200">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileCode className="w-5 h-5 text-blue-400" />
            项目管理
          </DialogTitle>
        </DialogHeader>

        <div className="flex gap-2 mb-4">
          <Button
            variant={activeTab === 'list' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('list')}
          >
            <Folder className="w-4 h-4 mr-2" />
            项目列表
          </Button>
          <Button
            variant={activeTab === 'create' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('create')}
          >
            <Plus className="w-4 h-4 mr-2" />
            新建项目
          </Button>
        </div>

        {activeTab === 'list' ? (
          <ScrollArea className="h-[400px]">
            {projects.length === 0 ? (
              <div className="text-center py-12 text-slate-500">
                <Folder className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>暂无项目</p>
                <Button 
                  variant="link" 
                  onClick={() => setActiveTab('create')}
                  className="mt-2"
                >
                  创建一个新项目
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                {projects.map(project => (
                  <div
                    key={project.id}
                    onClick={() => handleSelect(project)}
                    className={cn(
                      "p-4 rounded-lg border cursor-pointer transition-colors group",
                      currentProject?.id === project.id
                        ? "bg-blue-950/30 border-blue-800"
                        : "bg-slate-800/50 border-slate-700 hover:border-slate-600"
                    )}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <Folder className={cn(
                          "w-8 h-8",
                          currentProject?.id === project.id ? "text-blue-400" : "text-slate-400"
                        )} />
                        <div>
                          <h3 className="font-medium text-slate-200">{project.name}</h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            创建于 {formatDate(project.created_at)}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="w-8 h-8 opacity-0 group-hover:opacity-100"
                        onClick={(e) => handleDelete(e, project.id)}
                      >
                        <Trash2 className="w-4 h-4 text-red-400" />
                      </Button>
                    </div>
                    {project.description && (
                      <p className="mt-2 text-sm text-slate-400 line-clamp-2">
                        {project.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-slate-300 mb-2 block">
                项目名称 <span className="text-red-400">*</span>
              </label>
              <Input
                placeholder="输入项目名称"
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                className="bg-slate-800 border-slate-700"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-300 mb-2 block">
                项目描述
              </label>
              <Textarea
                placeholder="输入项目描述（可选）"
                value={newProjectDesc}
                onChange={(e) => setNewProjectDesc(e.target.value)}
                className="bg-slate-800 border-slate-700 min-h-[100px]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setActiveTab('list')}>
                取消
              </Button>
              <Button 
                onClick={handleCreate}
                disabled={!newProjectName.trim() || isLoading}
              >
                {isLoading ? '创建中...' : '创建项目'}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
