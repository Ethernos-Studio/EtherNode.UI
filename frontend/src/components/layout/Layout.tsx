import { useState, useRef, useEffect } from 'react'
import { Play, Save, FolderOpen, Settings, FolderTree, PanelBottom, Check, Edit2, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable'
import { ProjectExplorer } from './ProjectExplorer'
import { NodeEditorWrapper } from '../nodes/NodeEditor'
import { OutputPanel } from './OutputPanel'
import { LeftSidebar } from '../nodes/NodePalette'
import { ProjectDialog } from './ProjectDialog'
import { useProjectStore } from '@/stores/projectStore'
import { useWorkflowStore } from '@/stores/workflowStore'

function Logo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 753.21 269.49"
      className={cn("fill-current", className)}
      aria-label="EtherNode.UI"
    >
      <g>
        <path d="M14.53,93.87h36.01v9.08H0V7.23h49.07v9.08H14.53v32.32h28.22v9.08H14.53v36.16Z"/>
        <path d="M99.4,37.4h-14.53v50.94c0,1.95.42,3.23,1.26,3.85.84.62,2.6.92,5.27.92h8v9.85h-12.43c-11.09,0-16.64-4.05-16.64-12.16v-53.4h-9.27v-9.08h9.27v-12.16h14.53v12.16h14.53v9.08Z"/>
        <path d="M142.36,28.32h8.42c11.09,0,16.64,4.05,16.64,12.16v62.48h-14.53v-60.79c0-1.95-.39-3.23-1.16-3.85-.77-.62-2.56-.92-5.37-.92h-8.42c-2.53,0-4.35.41-5.48,1.23-1.12.82-1.68,2.26-1.68,4.31v60.02h-14.53V0h14.53v33.39c1.54-3.39,5.4-5.08,11.58-5.08Z"/>
        <path d="M208.28,28.32h19.38c11.09,0,16.64,4.05,16.64,12.16v28.78h-38.12v19.85c0,2.05.42,3.36,1.26,3.92.84.56,2.6.85,5.26.85h9.9c2.81,0,4.6-.28,5.37-.85.77-.56,1.16-1.87,1.16-3.92v-6.77h14.53v8.46c0,8.11-5.55,12.16-16.64,12.16h-18.74c-11.09,0-16.64-4.05-16.64-12.16v-50.32c0-8.1,5.54-12.16,16.64-12.16ZM206.17,60.17h23.59v-18c0-1.95-.42-3.23-1.26-3.85-.84-.62-2.6-.92-5.26-.92h-10.53c-2.67,0-4.42.31-5.26.92-.84.62-1.26,1.9-1.26,3.85v18Z"/>
        <path d="M296.09,28.32h4.42v9.23h-6.32c-8.85,0-13.27,3.85-13.27,11.54v53.86h-14.53V28.32h14.53v8.62c1.12-2.36,2.98-4.39,5.58-6.08,2.6-1.69,5.79-2.54,9.58-2.54Z"/>
      </g>
      <g>
        <path d="M104.51,266.54L23.51,149.16h-.89v117.38H4.09V113.01h19.64l79.89,114.7h.89v-114.7h18.3v153.53h-18.3Z"/>
        <path d="M181.95,262.3c-8.48-4.02-13.87-11.05-16.18-21.09-2.31-10.04-3.46-27.19-3.46-51.44s1.15-41.4,3.46-51.44c2.31-10.04,7.7-17.07,16.18-21.09,8.48-4.02,22.91-6.03,43.29-6.03s34.62,2.01,43.18,6.03c8.55,4.02,13.98,11.05,16.29,21.09,2.3,10.04,3.46,27.19,3.46,51.44s-1.15,41.4-3.46,51.44c-2.31,10.04-7.74,17.07-16.29,21.09-8.56,4.02-22.95,6.03-43.18,6.03s-34.81-2.01-43.29-6.03ZM256.04,247.57c5.36-1.93,8.85-6.77,10.49-14.5,1.64-7.73,2.45-22.17,2.45-43.29s-.82-35.56-2.45-43.29c-1.64-7.73-5.13-12.57-10.49-14.51-5.36-1.93-15.62-2.9-30.8-2.9s-25.48.97-30.91,2.9c-5.43,1.94-8.96,6.77-10.6,14.51-1.64,7.74-2.45,22.17-2.45,43.29s.82,35.56,2.45,43.29c1.64,7.74,5.17,12.57,10.6,14.5,5.43,1.94,15.73,2.9,30.91,2.9s25.44-.97,30.8-2.9Z"/>
        <path d="M327.67,113.01h48.87c21.27,0,36.3,1.9,45.08,5.69,8.78,3.79,14.36,10.6,16.74,20.42,2.38,9.82,3.57,26.71,3.57,50.66s-1.19,40.84-3.57,50.66c-2.38,9.82-7.96,16.63-16.74,20.42-8.78,3.79-23.81,5.69-45.08,5.69h-48.87V113.01ZM373.42,248.69c17.41,0,29.12-.93,35.15-2.79,6.03-1.86,9.93-6.47,11.72-13.84,1.79-7.37,2.68-21.46,2.68-42.29s-.93-34.74-2.79-42.18c-1.86-7.44-5.8-12.09-11.83-13.95-6.03-1.86-17.67-2.79-34.93-2.79h-26.56v117.83h26.56Z"/>
        <path d="M481.42,266.54V113.01h99.97v17.85h-80.78v49.32h70.07v17.85h-70.07v50.66h80.78v17.85h-99.97Z"/>
      </g>
      <g>
        <path d="M611.95,269.49c-3.27,0-5.89-.99-7.88-2.98-1.98-1.98-2.98-4.57-2.98-7.76s.99-5.8,2.98-7.82c1.99-2.02,4.61-3.04,7.88-3.04s5.9,1.01,7.88,3.04c1.99,2.03,2.98,4.63,2.98,7.82s-.99,5.78-2.98,7.76c-1.98,1.98-4.61,2.98-7.88,2.98Z"/>
        <path d="M670.32,269.49c-8.33,0-14.85-2.28-19.55-6.83-4.71-4.55-7.06-10.76-7.06-18.62v-60.94h14.71v60.82c0,4.05,1.01,7.2,3.04,9.46,2.02,2.26,4.98,3.39,8.87,3.39s6.75-1.13,8.81-3.39c2.06-2.26,3.09-5.41,3.09-9.46v-60.82h14.71v60.94c0,7.86-2.33,14.07-7,18.62-4.67,4.55-11.21,6.83-19.61,6.83Z"/>
        <path d="M704.18,268.33v-13.19h17.16v-58.84h-17.16v-13.19h49.03v13.19h-17.16v58.84h17.16v13.19h-49.03Z"/>
      </g>
    </svg>
  )
}

export function Layout() {
  const [showProjectDialog, setShowProjectDialog] = useState(false)
  const [showNodePalette, setShowNodePalette] = useState(false)
  const [showFilesPanel, setShowFilesPanel] = useState(false)
  const [showBottomPanel, setShowBottomPanel] = useState(true)
  const [sidebarWidth, setSidebarWidth] = useState(0)
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [isEditingName, setIsEditingName] = useState(false)
  const [editName, setEditName] = useState('')
  const leftPanelRef = useRef<HTMLDivElement>(null)
  const nameInputRef = useRef<HTMLInputElement>(null)

  const currentProject = useProjectStore(state => state.currentProject)
  const currentWorkflowName = useWorkflowStore(state => state.currentWorkflowName)
  const saveWorkflow = useWorkflowStore(state => state.saveWorkflow)
  const executeWorkflow = useWorkflowStore(state => state.executeWorkflow)
  const isExecuting = useWorkflowStore(state => state.isExecuting)
  const setWorkflowName = useWorkflowStore(state => state.setWorkflowName)

  // 监听资源管理器面板宽度变化
  useEffect(() => {
    if (showFilesPanel && leftPanelRef.current) {
      const observer = new ResizeObserver((entries) => {
        for (const entry of entries) {
          setSidebarWidth(entry.contentRect.width)
        }
      })
      observer.observe(leftPanelRef.current)
      return () => observer.disconnect()
    } else {
      setSidebarWidth(0)
    }
  }, [showFilesPanel])

  const handleSave = async () => {
    if (!currentProject) {
      setShowProjectDialog(true)
      return
    }
    try {
      await saveWorkflow(currentProject.id)
      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 2000)
    } catch (err) {
      console.error('保存失败:', err)
    }
  }

  const handleExecute = async () => {
    if (!currentProject) {
      setShowProjectDialog(true)
      return
    }
    await executeWorkflow(currentProject.id)
  }

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-950 text-slate-200 overflow-hidden">
      {/* Header */}
      <header className="h-12 border-b border-slate-800 bg-slate-900 flex items-center px-4 justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Logo className="w-24 h-6 text-slate-100" />
          </div>

          <div className="h-6 w-px bg-slate-700 mx-2" />

          <Button
            variant="ghost"
            size="sm"
            className="gap-2"
            onClick={() => setShowProjectDialog(true)}
          >
            <FolderOpen className="w-4 h-4" />
            {currentProject ? currentProject.name : '选择项目'}
          </Button>

          <span className="text-slate-500">/</span>
          {isEditingName ? (
            <input
              ref={nameInputRef}
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              onBlur={() => {
                if (editName.trim()) {
                  setWorkflowName(editName.trim())
                }
                setIsEditingName(false)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  if (editName.trim()) {
                    setWorkflowName(editName.trim())
                  }
                  setIsEditingName(false)
                } else if (e.key === 'Escape') {
                  setIsEditingName(false)
                }
              }}
              className="text-sm bg-slate-800 border border-slate-600 rounded px-2 py-0.5 text-slate-200 focus:outline-none focus:border-blue-500 w-40"
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              autoFocus
            />
          ) : (
            <div className="flex items-center gap-1 group">
              <span className="text-sm text-slate-400">{currentWorkflowName}</span>
              <Button
                variant="ghost"
                size="icon"
                className="w-5 h-5 opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={() => {
                  setEditName(currentWorkflowName)
                  setIsEditingName(true)
                }}
              >
                <Edit2 className="w-3 h-3 text-slate-500" />
              </Button>
            </div>
          )}
        </div>

        {/* VSCode Style Panel Toggles */}
        <div className="flex items-center gap-1">
          <Button
            variant={showFilesPanel ? 'secondary' : 'ghost'}
            size="sm"
            className="gap-1.5"
            onClick={() => setShowFilesPanel(!showFilesPanel)}
          >
            <FolderTree className="w-4 h-4" />
            资源管理器
          </Button>
          <div className="w-px h-4 bg-slate-700 mx-1" />
          <Button
            variant={showBottomPanel ? 'secondary' : 'ghost'}
            size="sm"
            className="gap-1.5"
            onClick={() => setShowBottomPanel(!showBottomPanel)}
          >
            <PanelBottom className="w-4 h-4" />
            输出
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            className="gap-2"
            onClick={handleSave}
          >
            {saveSuccess ? <Check className="w-4 h-4 text-green-500" /> : <Save className="w-4 h-4" />}
            {saveSuccess ? '已保存' : '保存'}
          </Button>
          <Button
            size="sm"
            className="gap-2 bg-green-600 hover:bg-green-700"
            onClick={handleExecute}
            disabled={isExecuting}
          >
            {isExecuting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            {isExecuting ? '执行中...' : '运行'}
          </Button>
          <Button variant="ghost" size="icon" className="ml-2">
            <Settings className="w-4 h-4" />
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Floating Node Palette Button */}
        <LeftSidebar isOpen={showNodePalette} onToggle={() => setShowNodePalette(!showNodePalette)} sidebarWidth={sidebarWidth} />

        <ResizablePanelGroup className="z-10">
          {/* Left Sidebar - Project Explorer */}
          {showFilesPanel && (
            <>
              <ResizablePanel
                defaultSize={15}
                minSize={10}
                className="bg-slate-900 border-r border-slate-800"
              >
                <div ref={leftPanelRef} className="h-full w-full">
                  <ProjectExplorer onCollapse={() => setShowFilesPanel(false)} />
                </div>
              </ResizablePanel>
              <ResizableHandle withHandle />
            </>
          )}

          {/* Center - Node Editor */}
          <ResizablePanel 
            defaultSize={85}
            className="bg-slate-950"
          >
            <ResizablePanelGroup>
              <ResizablePanel defaultSize={showBottomPanel ? 70 : 100} minSize={30}>
                <NodeEditorWrapper />
              </ResizablePanel>

              {showBottomPanel && (
                <>
                  <ResizableHandle withHandle />
                  <ResizablePanel
                    defaultSize={30}
                    minSize={10}
                    className="bg-slate-900 border-t border-slate-800"
                  >
                    <OutputPanel collapsed={false} onExpand={() => setShowBottomPanel(true)} />
                  </ResizablePanel>
                </>
              )}
            </ResizablePanelGroup>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>

      {/* Project Dialog */}
      <ProjectDialog open={showProjectDialog} onOpenChange={setShowProjectDialog} />
    </div>
  )
}
