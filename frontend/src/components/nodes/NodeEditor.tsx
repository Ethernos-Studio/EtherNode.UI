import { useCallback, useRef, useState, useEffect } from 'react'
import ReactFlow, {
  Background,
  MiniMap,
  Connection,
  Edge,
  ReactFlowInstance,
  Node,
  BackgroundVariant,
  ReactFlowProvider,
  SelectionMode,
  useReactFlow,
  Panel
} from 'reactflow'
import 'reactflow/dist/style.css'
import { ZoomIn, ZoomOut, Maximize } from 'lucide-react'

import { useWorkflowStore } from '@/stores/workflowStore'
import { TextNode } from './TextNode'
import { ImageNode } from './ImageNode'
import { AIChatNode } from './AIChatNode'
import { AIImageNode } from './AIImageNode'
import { GeminiImageNode } from './GeminiImageNode'
import { GrsaiImageNode } from './GrsaiImageNode'
import { StringJoinNode } from './StringJoinNode'
import { PromptTemplateNode } from './PromptTemplateNode'
import { OutputNode } from './OutputNode'
import { NodeContextMenu } from './NodeContextMenu'
import { useShallow } from 'zustand/react/shallow'
import { generateId } from '@/lib/utils'

const nodeTypes = {
  text: TextNode,
  image: ImageNode,
  ai_chat: AIChatNode,
  ai_image: AIImageNode,
  gemini_image: GeminiImageNode,
  grsai_image: GrsaiImageNode,
  string_join: StringJoinNode,
  prompt_template: PromptTemplateNode,
  output: OutputNode
}

export function NodeEditor() {
  const [rfInstance, setRfInstance] = useState<ReactFlowInstance | null>(null)

  // 切割状态
  const [isCutting, setIsCutting] = useState(false)
  const [cutStart, setCutStart] = useState<{ x: number; y: number } | null>(null)
  const [cutEnd, setCutEnd] = useState<{ x: number; y: number } | null>(null)

  // 画布拖拽
  const [isDraggingCanvas, setIsDraggingCanvas] = useState(false)
  const canvasDragStartViewport = useRef<{ x: number; y: number; zoom: number } | null>(null)
  const canvasDragStartMouse = useRef<{ x: number; y: number } | null>(null)
  // 当前视口状态，用于缩放时计算
  const currentViewportRef = useRef<{ x: number; y: number; zoom: number }>({ x: 0, y: 0, zoom: 1 })

  // 上下文菜单
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; flowX: number; flowY: number } | null>(null)

  // 剪贴板
  const clipboardRef = useRef<{ nodes: typeof nodes; connections: typeof connections } | null>(null)

  // 多选状态
  const [selectedNodeIds, setSelectedNodeIds] = useState<Set<string>>(new Set())

  const containerRef = useRef<HTMLDivElement>(null)
  const mouseDownPosRef = useRef<{ x: number; y: number; button: number } | null>(null)
  const hasDraggedRef = useRef(false)
  const isMouseDownRef = useRef(false)

  const {
    nodes,
    connections,
    addNode,
    updateNode,
    removeNode,
    addConnection,
    removeConnection,
    setSelectedNode
  } = useWorkflowStore(useShallow(state => ({
    nodes: state.nodes,
    connections: state.connections,
    addNode: state.addNode,
    updateNode: state.updateNode,
    removeNode: state.removeNode,
    addConnection: state.addConnection,
    removeConnection: state.removeConnection,
    setSelectedNode: state.setSelectedNode
  })))

  // 转换为ReactFlow格式
  const rfNodes: Node[] = nodes.map(n => ({
    id: n.id,
    type: n.type,
    position: n.position,
    data: {
      config: n.config,
      onConfigChange: (config: Record<string, unknown>) => {
        useWorkflowStore.getState().updateNodeConfig(n.id, config)
      }
    },
    selected: selectedNodeIds.has(n.id)
  }))

  const rfEdges: Edge[] = connections.map(c => ({
    id: c.id,
    source: c.source_node,
    target: c.target_node,
    sourceHandle: c.source_port,
    targetHandle: c.target_port,
    type: 'default',
    animated: true
  }))

  const onNodesChange = useCallback((changes: unknown[]) => {
    changes.forEach((change: unknown) => {
      const c = change as { type: string; id?: string; position?: { x: number; y: number }; selected?: boolean }
      if (c.type === 'position' && c.id && c.position) {
        updateNode(c.id, { position: c.position })
      } else if (c.type === 'select' && c.id) {
        setSelectedNodeIds(prev => {
          const next = new Set(prev)
          if (c.selected) {
            next.add(c.id!)
          } else {
            next.delete(c.id!)
          }
          return next
        })
        if (c.selected) {
          setSelectedNode(c.id)
        }
      } else if (c.type === 'remove' && c.id) {
        removeNode(c.id)
        setSelectedNodeIds(prev => {
          const next = new Set(prev)
          next.delete(c.id!)
          return next
        })
      }
    })
  }, [updateNode, setSelectedNode, removeNode])

  const onEdgesChange = useCallback((changes: unknown[]) => {
    changes.forEach((change: unknown) => {
      const c = change as { type: string; id?: string }
      if (c.type === 'remove' && c.id) {
        const removedConn = connections.find(conn => conn.id === c.id)
        removeConnection(c.id)
        if (removedConn?.target_node) {
          setTimeout(() => {
            useWorkflowStore.getState().computeNodePreview(removedConn.target_node)
          }, 0)
        }
      }
    })
  }, [removeConnection, connections])

  const onConnect = useCallback((connection: Connection) => {
    if (connection.source && connection.target &&
        connection.sourceHandle && connection.targetHandle) {

      const existingConnection = connections.find(
        c => c.target_node === connection.target && c.target_port === connection.targetHandle
      )

      if (existingConnection) {
        removeConnection(existingConnection.id)
      }

      addConnection({
        source_node: connection.source,
        target_node: connection.target,
        source_port: connection.sourceHandle,
        target_port: connection.targetHandle
      })
      setTimeout(() => {
        useWorkflowStore.getState().computeNodePreview(connection.target!)
      }, 0)
    }
  }, [addConnection, connections, removeConnection])

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
  }, [])

  const onDrop = useCallback((event: React.DragEvent) => {
    event.preventDefault()

    const type = event.dataTransfer.getData('application/reactflow')
    if (!type || !rfInstance) return

    const position = rfInstance.screenToFlowPosition({
      x: event.clientX,
      y: event.clientY
    })

    addNode(type, position)
  }, [addNode, rfInstance])

  // 计算点到线段的距离
  const pointToLineDistance = (px: number, py: number, x1: number, y1: number, x2: number, y2: number): number => {
    const A = px - x1
    const B = py - y1
    const C = x2 - x1
    const D = y2 - y1

    const dot = A * C + B * D
    const lenSq = C * C + D * D
    let param = -1

    if (lenSq !== 0) {
      param = dot / lenSq
    }

    let xx, yy

    if (param < 0) {
      xx = x1
      yy = y1
    } else if (param > 1) {
      xx = x2
      yy = y2
    } else {
      xx = x1 + param * C
      yy = y1 + param * D
    }

    const dx = px - xx
    const dy = py - yy

    return Math.sqrt(dx * dx + dy * dy)
  }

  // 切割连接
  const cutConnections = useCallback((screenStart: { x: number; y: number }, screenEnd: { x: number; y: number }) => {
    if (!rfInstance) return

    const edgesToRemove: string[] = []
    const threshold = 15

    const pathElements = document.querySelectorAll('.react-flow__edge-path')

    if (pathElements.length === 0) return

    const flowStart = rfInstance.screenToFlowPosition(screenStart)
    const flowEnd = rfInstance.screenToFlowPosition(screenEnd)

    pathElements.forEach((pathEl, index) => {
      if (index >= rfEdges.length) return

      const edge = rfEdges[index]
      if (!edge) return

      try {
        const totalLength = (pathEl as SVGPathElement).getTotalLength()
        if (totalLength === 0) return

        const samples = Math.min(100, Math.max(20, Math.floor(totalLength / 5)))
        for (let i = 0; i <= samples; i++) {
          const point = (pathEl as SVGPathElement).getPointAtLength((totalLength * i) / samples)
          const dist = pointToLineDistance(point.x, point.y, flowStart.x, flowStart.y, flowEnd.x, flowEnd.y)

          if (dist < threshold) {
            edgesToRemove.push(edge.id)
            break
          }
        }
      } catch (err) {
        console.warn('获取路径长度失败:', edge.id, err)
      }
    })

    if (edgesToRemove.length > 0) {
      edgesToRemove.forEach(id => {
        const removedConn = connections.find(c => c.id === id)
        removeConnection(id)
        if (removedConn?.target_node) {
          setTimeout(() => {
            useWorkflowStore.getState().computeNodePreview(removedConn.target_node)
          }, 0)
        }
      })
    }
  }, [rfEdges, connections, rfInstance, removeConnection])

  // 全局鼠标移动处理 - 解决移出画布问题
  useEffect(() => {
    const handleGlobalMouseMove = (event: MouseEvent) => {
      if (!isMouseDownRef.current) return

      const currentX = event.clientX
      const currentY = event.clientY

      // 标记已经拖拽过
      if (mouseDownPosRef.current) {
        const dist = Math.sqrt(
          Math.pow(currentX - mouseDownPosRef.current.x, 2) +
          Math.pow(currentY - mouseDownPosRef.current.y, 2)
        )
        if (dist > 3) {
          hasDraggedRef.current = true
        }
      }

      if (isDraggingCanvas && canvasDragStartViewport.current && canvasDragStartMouse.current && rfInstance) {
        // 中键拖拽画布
        // viewport.x/y 是屏幕坐标系的偏移（已经包含了zoom的影响）
        // 所以直接用屏幕像素差即可
        const dx = currentX - canvasDragStartMouse.current.x
        const dy = currentY - canvasDragStartMouse.current.y

        const newViewport = {
          x: canvasDragStartViewport.current.x + dx,
          y: canvasDragStartViewport.current.y + dy,
          zoom: canvasDragStartViewport.current.zoom
        }

        rfInstance.setViewport(newViewport)
        currentViewportRef.current = newViewport

        // 更新起始位置为当前位置
        canvasDragStartMouse.current = { x: currentX, y: currentY }
        canvasDragStartViewport.current = { x: newViewport.x, y: newViewport.y, zoom: newViewport.zoom }
      }

      if (isCutting && cutStart) {
        setCutEnd({ x: currentX, y: currentY })
      }
    }

    const handleGlobalMouseUp = (_event: MouseEvent) => {
      if (!isMouseDownRef.current) return

      isMouseDownRef.current = false

      if (isDraggingCanvas) {
        setIsDraggingCanvas(false)
        canvasDragStartViewport.current = null
        canvasDragStartMouse.current = null
      } else if (isCutting && cutStart && cutEnd) {
        const dragDistance = Math.sqrt(
          Math.pow(cutEnd.x - cutStart.x, 2) + Math.pow(cutEnd.y - cutStart.y, 2)
        )

        if (dragDistance > 5) {
          cutConnections(cutStart, cutEnd)
        } else if (rfInstance) {
          const flowPos = rfInstance.screenToFlowPosition({ x: cutStart.x, y: cutStart.y })
          setContextMenu({
            x: cutStart.x,
            y: cutStart.y,
            flowX: flowPos.x,
            flowY: flowPos.y
          })
        }

        setIsCutting(false)
        setCutStart(null)
        setCutEnd(null)
      }

      mouseDownPosRef.current = null
      hasDraggedRef.current = false
    }

    window.addEventListener('mousemove', handleGlobalMouseMove)
    window.addEventListener('mouseup', handleGlobalMouseUp)

    return () => {
      window.removeEventListener('mousemove', handleGlobalMouseMove)
      window.removeEventListener('mouseup', handleGlobalMouseUp)
    }
  }, [isDraggingCanvas, isCutting, cutStart, cutEnd, cutConnections, rfInstance])

  // 鼠标按下处理
  const handleMouseDown = useCallback((event: React.MouseEvent) => {
    const startX = event.clientX
    const startY = event.clientY

    isMouseDownRef.current = true
    mouseDownPosRef.current = { x: startX, y: startY, button: event.button }
    hasDraggedRef.current = false

    if (event.button === 1) {
      // 中键 - 开始拖拽画布
      event.preventDefault()
      setIsDraggingCanvas(true)
      if (rfInstance) {
        const viewport = rfInstance.getViewport()
        canvasDragStartViewport.current = { x: viewport.x, y: viewport.y, zoom: viewport.zoom }
        canvasDragStartMouse.current = { x: startX, y: startY }
      }
    } else if (event.button === 2) {
      // 右键 - 开始切割模式
      event.preventDefault()
      setContextMenu(null)
      setIsCutting(true)
      setCutStart({ x: startX, y: startY })
      setCutEnd({ x: startX, y: startY })
    }
  }, [rfInstance])

  // 阻止默认右键菜单
  const handleContextMenu = useCallback((event: React.MouseEvent) => {
    event.preventDefault()
  }, [])

  // 关闭上下文菜单
  const closeContextMenu = useCallback(() => {
    setContextMenu(null)
  }, [])

  // 添加节点到指定位置
  const handleAddNode = useCallback((nodeType: string, position: { x: number; y: number }) => {
    addNode(nodeType, position)
    closeContextMenu()
  }, [addNode, closeContextMenu])

  // 复制选中节点
  const copySelected = useCallback(() => {
    if (selectedNodeIds.size === 0) return

    const selectedNodes = nodes.filter(n => selectedNodeIds.has(n.id))

    const connectedConns = connections.filter(
      c => selectedNodeIds.has(c.source_node) && selectedNodeIds.has(c.target_node)
    )

    clipboardRef.current = {
      nodes: selectedNodes,
      connections: connectedConns
    }

    console.log('已复制节点:', Array.from(selectedNodeIds))
  }, [selectedNodeIds, nodes, connections])

  // 剪切选中节点
  const cutSelected = useCallback(() => {
    if (selectedNodeIds.size === 0) return

    const selectedNodes = nodes.filter(n => selectedNodeIds.has(n.id))
    const selectedNodeIdList = Array.from(selectedNodeIds)

    const connectedConns = connections.filter(
      c => selectedNodeIds.has(c.source_node) && selectedNodeIds.has(c.target_node)
    )

    clipboardRef.current = {
      nodes: selectedNodes,
      connections: connectedConns
    }

    selectedNodeIdList.forEach(id => removeNode(id))
    setSelectedNodeIds(new Set())
    setSelectedNode(null)

    console.log('已剪切节点:', selectedNodeIdList)
  }, [selectedNodeIds, nodes, connections, removeNode, setSelectedNode])

  // 粘贴节点
  const paste = useCallback(() => {
    if (!clipboardRef.current || !rfInstance) return

    const { nodes: clipboardNodes, connections: clipboardConns } = clipboardRef.current
    if (clipboardNodes.length === 0) return

    const idMapping: Record<string, string> = {}
    clipboardNodes.forEach(node => {
      idMapping[node.id] = generateId()
    })

    const viewport = rfInstance.getViewport()
    const centerX = -viewport.x / viewport.zoom + window.innerWidth / 2 / viewport.zoom
    const centerY = -viewport.y / viewport.zoom + window.innerHeight / 2 / viewport.zoom

    const newIds: string[] = []

    clipboardNodes.forEach(node => {
      const newId = idMapping[node.id]
      newIds.push(newId)
      addNode(node.type, {
        x: centerX + node.position.x - clipboardNodes[0].position.x + 50,
        y: centerY + node.position.y - clipboardNodes[0].position.y + 50
      })

      setTimeout(() => {
        useWorkflowStore.getState().updateNodeConfig(newId, node.config)
      }, 0)
    })

    clipboardConns.forEach(conn => {
      const newSourceId = idMapping[conn.source_node]
      const newTargetId = idMapping[conn.target_node]

      if (newSourceId && newTargetId) {
        addConnection({
          source_node: newSourceId,
          target_node: newTargetId,
          source_port: conn.source_port,
          target_port: conn.target_port
        })
      }
    })

    setSelectedNodeIds(new Set(newIds))
    if (newIds.length > 0) {
      setSelectedNode(newIds[0])
    }

    console.log('已粘贴节点:', newIds)
  }, [rfInstance, addNode, addConnection, setSelectedNode])

  // 键盘快捷键
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'c') {
        event.preventDefault()
        copySelected()
      } else if ((event.ctrlKey || event.metaKey) && event.key === 'v') {
        event.preventDefault()
        paste()
      } else if ((event.ctrlKey || event.metaKey) && event.key === 'x') {
        event.preventDefault()
        cutSelected()
      } else if (event.key === 'Delete' && selectedNodeIds.size > 0) {
        Array.from(selectedNodeIds).forEach(id => removeNode(id))
        setSelectedNodeIds(new Set())
        setSelectedNode(null)
      } else if (event.key === 'Escape') {
        setSelectedNodeIds(new Set())
        setSelectedNode(null)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [copySelected, paste, cutSelected, selectedNodeIds, removeNode, setSelectedNode])

  return (
    <div
      ref={containerRef}
      className="w-full h-full relative"
      onMouseDown={handleMouseDown}
      onContextMenu={handleContextMenu}
    >
      <ReactFlow
        nodes={rfNodes}
        edges={rfEdges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onInit={setRfInstance}
        onDragOver={onDragOver}
        onDrop={onDrop}
        onMove={(_, viewport) => {
          currentViewportRef.current = viewport
        }}
        nodeTypes={nodeTypes}
        fitView
        attributionPosition="bottom-right"
        minZoom={0.2}
        maxZoom={4}
        defaultEdgeOptions={{
          type: 'default',
          animated: true
        }}
        proOptions={{ hideAttribution: true }}
        // 使用ReactFlow原生框选功能
        selectionMode={SelectionMode.Full}
        selectionOnDrag={true}
        panOnDrag={false}
        panOnScroll={false}
        multiSelectionKeyCode={['Control', 'Meta']}
        selectNodesOnDrag={true}
        // 缩放时以鼠标位置为中心
        zoomOnScroll={true}
        zoomOnPinch={true}
        zoomOnDoubleClick={true}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1}
          color="#334155"
        />
        <CustomControls />
        <MiniMap
          className="bg-slate-800 border-slate-700"
          nodeColor={(node) => {
            switch (node.type) {
              case 'text': return '#3b82f6'
              case 'ai_chat': return '#8b5cf6'
              case 'output': return '#10b981'
              default: return '#64748b'
            }
          }}
          maskColor="rgba(15, 23, 42, 0.8)"
        />
      </ReactFlow>

      {/* 切割线视觉效果 */}
      {isCutting && cutStart && cutEnd && (
        <svg
          className="fixed inset-0 pointer-events-none z-[9999]"
          style={{ width: '100vw', height: '100vh' }}
        >
          <line
            x1={cutStart.x}
            y1={cutStart.y}
            x2={cutEnd.x}
            y2={cutEnd.y}
            stroke="#ef4444"
            strokeWidth="2"
            strokeDasharray="5,5"
          />
        </svg>
      )}

      {/* 右键上下文菜单 */}
      {contextMenu && (
        <NodeContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          flowPosition={{ x: contextMenu.flowX, y: contextMenu.flowY }}
          onClose={closeContextMenu}
          onAddNode={handleAddNode}
        />
      )}

      {/* 模式指示器 */}
      {isCutting && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-red-500/90 text-white px-3 py-1 rounded text-sm font-medium z-50">
          切割模式 - 拖动切割连接线
        </div>
      )}
      {isDraggingCanvas && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-slate-500/90 text-white px-3 py-1 rounded text-sm font-medium z-50">
          拖拽画布中
        </div>
      )}

      {/* 选中节点计数 */}
      {selectedNodeIds.size > 0 && (
        <div className="absolute bottom-4 left-4 bg-slate-800/90 text-slate-300 px-3 py-1.5 rounded text-sm z-50 border border-slate-700">
          已选择 {selectedNodeIds.size} 个节点
        </div>
      )}
    </div>
  )
}

// 自定义 Controls 组件 - 以视口中心缩放
function CustomControls() {
  const { fitView, getViewport, setViewport } = useReactFlow()

  const handleZoomIn = useCallback(() => {
    const viewport = getViewport()
    // 以当前视口中心为基准放大
    const newZoom = Math.min(viewport.zoom * 1.2, 4)
    setViewport({
      x: viewport.x,
      y: viewport.y,
      zoom: newZoom
    })
  }, [getViewport, setViewport])

  const handleZoomOut = useCallback(() => {
    const viewport = getViewport()
    // 以当前视口中心为基准缩小
    const newZoom = Math.max(viewport.zoom / 1.2, 0.2)
    setViewport({
      x: viewport.x,
      y: viewport.y,
      zoom: newZoom
    })
  }, [getViewport, setViewport])

  return (
    <Panel position="bottom-left" className="bg-slate-800 border border-slate-700 rounded-md shadow-lg">
      <div className="flex flex-col">
        <button
          onClick={handleZoomIn}
          className="p-2 hover:bg-slate-700 text-slate-300 transition-colors border-b border-slate-700"
          title="放大"
        >
          <ZoomIn size={18} />
        </button>
        <button
          onClick={handleZoomOut}
          className="p-2 hover:bg-slate-700 text-slate-300 transition-colors border-b border-slate-700"
          title="缩小"
        >
          <ZoomOut size={18} />
        </button>
        <button
          onClick={() => fitView()}
          className="p-2 hover:bg-slate-700 text-slate-300 transition-colors"
          title="适应视图"
        >
          <Maximize size={18} />
        </button>
      </div>
    </Panel>
  )
}

// 包装组件，确保在 ReactFlowProvider 内使用
export function NodeEditorWrapper() {
  return (
    <ReactFlowProvider>
      <NodeEditor />
    </ReactFlowProvider>
  )
}
