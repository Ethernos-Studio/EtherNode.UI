import { create } from 'zustand'
import type { NodeDefinition, NodeInstance, Connection, NodeExecutionResult, OutputMessage } from '@/types'
import { nodeApi, workflowApi, ExecutionWebSocket, ExecutionProgressEvent } from '@/lib/api'
import { generateId } from '@/lib/utils'

// 执行进度状态
export interface ExecutionProgress {
  executionId: string | null
  isRunning: boolean
  totalNodes: number
  completedNodes: number
  progressPercent: number
  currentNodeId: string | null
  currentNodeName: string | null
  events: ExecutionProgressEvent[]
  status: 'idle' | 'running' | 'completed' | 'failed' | 'cancelled'
}

interface WorkflowState {
  nodeDefinitions: NodeDefinition[]
  nodes: NodeInstance[]
  connections: Connection[]
  currentWorkflowId: string | null
  currentWorkflowName: string
  isExecuting: boolean
  executionResults: NodeExecutionResult[]
  outputMessages: OutputMessage[]
  selectedNodeId: string | null
  nodePreviewValues: Record<string, Record<string, unknown>> // 节点实时预览值
  
  // 执行进度
  executionProgress: ExecutionProgress
  wsConnection: ExecutionWebSocket | null

  // Actions
  loadNodeDefinitions: () => Promise<void>
  addNode: (type: string, position: { x: number; y: number }) => void
  updateNode: (nodeId: string, updates: Partial<NodeInstance>) => void
  updateNodeConfig: (nodeId: string, config: Record<string, unknown>) => void
  removeNode: (nodeId: string) => void
  addConnection: (connection: Omit<Connection, 'id'>) => void
  removeConnection: (connectionId: string) => void
  setSelectedNode: (nodeId: string | null) => void

  // Workflow actions
  saveWorkflow: (projectId: string, name?: string) => Promise<void>
  loadWorkflow: (projectId: string, workflowId: string) => Promise<void>
  newWorkflow: () => void
  executeWorkflow: (projectId: string) => Promise<void>
  cancelExecution: () => void
  executeNode: (nodeId: string, inputs: Record<string, unknown>) => Promise<NodeExecutionResult | null>
  clearWorkflow: () => void
  addOutputMessage: (message: Omit<OutputMessage, 'id' | 'timestamp'>) => void
  clearOutput: () => void
  setWorkflowName: (name: string) => void

  // 实时预览
  setNodePreviewValue: (nodeId: string, key: string, value: unknown) => void
  getNodePreviewValue: (nodeId: string, key: string) => unknown
  getNodeInputValue: (nodeId: string, inputKey: string) => unknown
  getNodeExecutionResult: (nodeId: string) => NodeInstance['executionResult']
  computeNodePreview: (nodeId: string) => void
  
  // 执行进度
  setExecutionProgress: (progress: Partial<ExecutionProgress>) => void
  handleExecutionEvent: (event: ExecutionProgressEvent) => void
  resetExecutionProgress: () => void
}

export const useWorkflowStore = create<WorkflowState>((set, get) => ({
  nodeDefinitions: [],
  nodes: [],
  connections: [],
  currentWorkflowId: null,
  currentWorkflowName: '未命名工作流',
  isExecuting: false,
  executionResults: [],
  outputMessages: [],
  selectedNodeId: null,
  nodePreviewValues: {},
  
  executionProgress: {
    executionId: null,
    isRunning: false,
    totalNodes: 0,
    completedNodes: 0,
    progressPercent: 0,
    currentNodeId: null,
    currentNodeName: null,
    events: [],
    status: 'idle'
  },
  wsConnection: null,

  loadNodeDefinitions: async () => {
    try {
      const definitions = await nodeApi.getDefinitions()
      set({ nodeDefinitions: definitions })
    } catch (err) {
      console.error('加载节点定义失败:', err)
    }
  },

  addNode: (type: string, position: { x: number; y: number }) => {
    const { nodeDefinitions } = get()
    const definition = nodeDefinitions.find(d => d.type === type)
    if (!definition) return

    const newNode: NodeInstance = {
      id: generateId(),
      type,
      position,
      config: Object.fromEntries(
        Object.entries(definition.config_schema).map(([key, schema]: [string, unknown]) => {
          const s = schema as { default?: unknown }
          return [key, s.default ?? '']
        })
      )
    }

    set(state => ({ nodes: [...state.nodes, newNode] }))
  },

  updateNode: (nodeId: string, updates: Partial<NodeInstance>) => {
    set(state => ({
      nodes: state.nodes.map(n => n.id === nodeId ? { ...n, ...updates } : n)
    }))
  },

  updateNodeConfig: (nodeId: string, config: Record<string, unknown>) => {
    set(state => ({
      nodes: state.nodes.map(n => 
        n.id === nodeId ? { ...n, config: { ...n.config, ...config } } : n
      )
    }))
    // 配置更新后重新计算预览
    setTimeout(() => get().computeNodePreview(nodeId), 0)
  },

  removeNode: (nodeId: string) => {
    set(state => ({
      nodes: state.nodes.filter(n => n.id !== nodeId),
      connections: state.connections.filter(
        c => c.source_node !== nodeId && c.target_node !== nodeId
      ),
      selectedNodeId: state.selectedNodeId === nodeId ? null : state.selectedNodeId
    }))
  },

  addConnection: (connection: Omit<Connection, 'id'>) => {
    const newConnection: Connection = {
      ...connection,
      id: generateId()
    }
    set(state => ({ connections: [...state.connections, newConnection] }))
    // 连接添加后重新计算下游节点预览
    setTimeout(() => get().computeNodePreview(connection.target_node), 0)
  },

  removeConnection: (connectionId: string) => {
    set(state => ({
      connections: state.connections.filter(c => c.id !== connectionId)
    }))
  },

  setSelectedNode: (nodeId: string | null) => {
    set({ selectedNodeId: nodeId })
  },

  saveWorkflow: async (projectId: string, name?: string) => {
    const { currentWorkflowId, currentWorkflowName, nodes, connections } = get()
    const workflowId = currentWorkflowId || generateId()
    const workflowName = name || currentWorkflowName

    try {
      await workflowApi.save({
        project_id: projectId,
        workflow_id: workflowId,
        name: workflowName,
        nodes,
        connections
      })
      set({ 
        currentWorkflowId: workflowId,
        currentWorkflowName: workflowName 
      })
    } catch (err) {
      console.error('保存工作流失败:', err)
      throw err
    }
  },

  loadWorkflow: async (projectId: string, workflowId: string) => {
    try {
      const data = await workflowApi.load(projectId, workflowId)
      set({
        currentWorkflowId: data.id,
        currentWorkflowName: data.name,
        nodes: data.nodes,
        connections: data.connections,
        nodePreviewValues: {}
      })
      // 加载后计算所有节点预览值
      setTimeout(() => {
        data.nodes.forEach((node: NodeInstance) => {
          get().computeNodePreview(node.id)
        })
      }, 0)
    } catch (err) {
      console.error('加载工作流失败:', err)
      throw err
    }
  },

  newWorkflow: () => {
    // 断开WebSocket
    const { wsConnection } = get()
    if (wsConnection) {
      wsConnection.disconnect()
    }
    
    set({
      nodes: [],
      connections: [],
      currentWorkflowId: null,
      currentWorkflowName: '未命名工作流',
      executionResults: [],
      outputMessages: [],
      selectedNodeId: null,
      nodePreviewValues: {},
      executionProgress: {
        executionId: null,
        isRunning: false,
        totalNodes: 0,
        completedNodes: 0,
        progressPercent: 0,
        currentNodeId: null,
        currentNodeName: null,
        events: [],
        status: 'idle'
      },
      wsConnection: null
    })
  },

  executeWorkflow: async (projectId: string) => {
    const { nodes, connections, currentWorkflowId } = get()
    
    // 重置执行状态
    get().resetExecutionProgress()
    
    // 清空所有节点的执行结果
    set(state => ({
      isExecuting: true,
      executionResults: [],
      outputMessages: [],
      nodes: state.nodes.map(n => ({ ...n, executionResult: undefined }))
    }))

    try {
      // 启动执行，获取execution_id
      const response = await workflowApi.execute({
        project_id: projectId,
        workflow_id: currentWorkflowId || generateId(),
        nodes,
        connections
      })

      const executionId = response.execution_id
      
      // 先建立WebSocket连接，再更新状态
      // 建立WebSocket连接
      const ws = new ExecutionWebSocket()
      
      ws.onMessage((event) => {
        get().handleExecutionEvent(event)
      })
      
      ws.onClose(() => {
        set(state => ({
          wsConnection: null,
          isExecuting: false,
          executionProgress: {
            ...state.executionProgress,
            isRunning: false
          }
        }))
      })
      
      ws.onError((error) => {
        console.error('WebSocket错误:', error)
        get().addOutputMessage({
          nodeId: 'system',
          nodeName: '系统',
          content: '连接执行进度服务失败',
          type: 'error'
        })
      })

      await ws.connect(executionId)
      
      // WebSocket连接成功后，更新执行进度状态
      set(state => ({
        wsConnection: ws,
        executionProgress: {
          ...state.executionProgress,
          executionId,
          isRunning: true,
          totalNodes: nodes.length,
          status: 'running'
        }
      }))

    } catch (err) {
      console.error('执行工作流失败:', err)
      set({ isExecuting: false })
      get().addOutputMessage({
        nodeId: 'system',
        nodeName: '系统',
        content: `执行失败: ${err}`,
        type: 'error'
      })
      throw err
    }
  },

  cancelExecution: () => {
    const { wsConnection } = get()
    if (wsConnection) {
      wsConnection.cancel()
      wsConnection.disconnect()
    }
    set(state => ({
      wsConnection: null,
      isExecuting: false,
      executionProgress: {
        ...state.executionProgress,
        isRunning: false,
        status: 'cancelled'
      }
    }))
  },

  executeNode: async (nodeId: string, inputs: Record<string, unknown>) => {
    const { nodes } = get()
    const node = nodes.find(n => n.id === nodeId)
    if (!node) return null

    try {
      const result = await workflowApi.executeNode(node, inputs)
      
      if (node.type === 'output' && result.success && result.outputs.display !== undefined) {
        get().addOutputMessage({
          nodeId,
          nodeName: '输出节点',
          content: String(result.outputs.display),
          type: 'text'
        })
      }
      
      return result
    } catch (err) {
      console.error('执行节点失败:', err)
      return null
    }
  },

  clearWorkflow: () => {
    // 断开WebSocket
    const { wsConnection } = get()
    if (wsConnection) {
      wsConnection.disconnect()
    }
    
    set({
      nodes: [],
      connections: [],
      currentWorkflowId: null,
      currentWorkflowName: '未命名工作流',
      executionResults: [],
      outputMessages: [],
      selectedNodeId: null,
      nodePreviewValues: {},
      executionProgress: {
        executionId: null,
        isRunning: false,
        totalNodes: 0,
        completedNodes: 0,
        progressPercent: 0,
        currentNodeId: null,
        currentNodeName: null,
        events: [],
        status: 'idle'
      },
      wsConnection: null
    })
  },

  addOutputMessage: (message: Omit<OutputMessage, 'id' | 'timestamp'>) => {
    const newMessage: OutputMessage = {
      ...message,
      id: generateId(),
      timestamp: Date.now()
    }
    set(state => ({
      outputMessages: [...state.outputMessages, newMessage]
    }))
  },

  clearOutput: () => {
    set({ outputMessages: [] })
  },

  setWorkflowName: (name: string) => {
    set({ currentWorkflowName: name })
  },

  // 设置节点预览值
  setNodePreviewValue: (nodeId: string, key: string, value: unknown) => {
    set(state => {
      // 确保 nodePreviewValues 存在
      const currentValues = state.nodePreviewValues || {}
      return {
        nodePreviewValues: {
          ...currentValues,
          [nodeId]: {
            ...currentValues[nodeId],
            [key]: value
          }
        }
      }
    })
  },

  // 获取节点预览值
  getNodePreviewValue: (nodeId: string, key: string) => {
    const state = get()
    if (!state.nodePreviewValues) return undefined
    return state.nodePreviewValues[nodeId]?.[key]
  },

  // 获取节点输入值（从连接的源节点获取）
  getNodeInputValue: (nodeId: string, inputKey: string) => {
    const state = get()
    if (!state.nodePreviewValues) return undefined
    const { connections, nodePreviewValues } = state

    // 查找连接到该输入的连接
    const connection = connections.find(
      c => c.target_node === nodeId && c.target_port === inputKey
    )

    if (!connection) return undefined

    // 获取源节点的预览值
    return nodePreviewValues[connection.source_node]?.[connection.source_port]
  },

  getNodeExecutionResult: (nodeId: string) => {
    const state = get()
    const node = state.nodes.find(n => n.id === nodeId)
    return node?.executionResult
  },

  // 计算节点预览值（前端实时计算）
  computeNodePreview: (nodeId: string) => {
    const state = get()
    if (!state.nodePreviewValues) return
    const { nodes, connections } = state
    const node = nodes.find(n => n.id === nodeId)
    if (!node) return

    const config = node.config || {}

    // 字符串拼接节点 - 实时计算
    if (node.type === 'string_join') {
      const str1 = get().getNodeInputValue(nodeId, 'str1') || config.str1 || ''
      const str2 = get().getNodeInputValue(nodeId, 'str2') || config.str2 || ''
      const separator = config.separator || ''

      const result = `${str1}${separator}${str2}`
      get().setNodePreviewValue(nodeId, 'result', result)
    }

    // 预设提示词节点 - 直接输出模板
    if (node.type === 'prompt_template') {
      const template = config.template || ''
      get().setNodePreviewValue(nodeId, 'text', template)
    }

    // 文本节点 - 输出内容
    if (node.type === 'text') {
      const content = config.text || ''
      get().setNodePreviewValue(nodeId, 'text_out', content)
    }

    // 图片节点 - 输出图片路径
    if (node.type === 'image') {
      const imagePath = config.image_path || ''
      if (imagePath) {
        const imageUrl = `/api/files/download/${imagePath}`
        get().setNodePreviewValue(nodeId, 'image', imageUrl)
        get().setNodePreviewValue(nodeId, 'path', imagePath)
      }
    }

    // 触发下游节点重新计算
    const downstreamConnections = connections.filter(c => c.source_node === nodeId)
    downstreamConnections.forEach(conn => {
      // 延迟执行以确保状态已更新
      setTimeout(() => get().computeNodePreview(conn.target_node), 0)
    })
  },
  
  // 设置执行进度
  setExecutionProgress: (progress: Partial<ExecutionProgress>) => {
    set(state => ({
      executionProgress: {
        ...state.executionProgress,
        ...progress
      }
    }))
  },
  
  // 处理执行事件
  handleExecutionEvent: (event: ExecutionProgressEvent) => {
    const { nodes, nodeDefinitions } = get()
    
    // 更新进度状态
    set(state => ({
      executionProgress: {
        ...state.executionProgress,
        events: [...state.executionProgress.events, event],
        totalNodes: event.total_nodes,
        completedNodes: event.completed_nodes,
        progressPercent: event.progress_percent,
        currentNodeId: event.node_id || state.executionProgress.currentNodeId,
        currentNodeName: event.node_name || state.executionProgress.currentNodeName
      }
    }))
    
    // 根据事件类型处理
    switch (event.event) {
      case 'workflow_started':
        get().addOutputMessage({
          nodeId: 'system',
          nodeName: '系统',
          content: `开始执行工作流 (${event.total_nodes}个节点)`,
          type: 'text'
        })
        break
        
      case 'node_started':
        // 节点开始执行
        break
        
      case 'node_completed':
        // 节点执行完成，存储结果到节点
        if (event.node_id && event.outputs) {
          const node = nodes.find(n => n.id === event.node_id)
          const nodeDef = node ? nodeDefinitions.find(d => d.type === node.type) : null
          const nodeName = event.node_name || nodeDef?.name || '未知节点'
          
          // 更新节点的执行结果
          set(state => ({
            nodes: state.nodes.map(n => 
              n.id === event.node_id 
                ? {
                    ...n,
                    executionResult: {
                      success: true,
                      outputs: event.outputs || {},
                      executionTimeMs: event.execution_time_ms || 0,
                      timestamp: Date.now()
                    }
                  }
                : n
            )
          }))
          
          // 处理不同类型的输出到输出面板
          if (event.outputs.display !== undefined) {
            get().addOutputMessage({
              nodeId: event.node_id,
              nodeName,
              content: String(event.outputs.display),
              type: 'text'
            })
          }
          
          if (event.outputs.response !== undefined) {
            get().addOutputMessage({
              nodeId: event.node_id,
              nodeName,
              content: String(event.outputs.response),
              type: 'text'
            })
          }
          
          if (event.outputs.text_out !== undefined) {
            get().addOutputMessage({
              nodeId: event.node_id,
              nodeName,
              content: String(event.outputs.text_out),
              type: 'text'
            })
          }
          
          if (event.outputs.image !== undefined) {
            get().addOutputMessage({
              nodeId: event.node_id,
              nodeName,
              content: String(event.outputs.image),
              type: 'image'
            })
          }
          
          if (event.outputs.result !== undefined) {
            get().addOutputMessage({
              nodeId: event.node_id,
              nodeName,
              content: String(event.outputs.result),
              type: 'text'
            })
          }
          
          if (event.outputs.text !== undefined) {
            get().addOutputMessage({
              nodeId: event.node_id,
              nodeName,
              content: String(event.outputs.text),
              type: 'text'
            })
          }
        }
        break
        
      case 'node_failed':
        // 节点执行失败，存储错误结果到节点
        if (event.node_id) {
          set(state => ({
            nodes: state.nodes.map(n => 
              n.id === event.node_id 
                ? {
                    ...n,
                    executionResult: {
                      success: false,
                      outputs: {},
                      error: event.error || '执行失败',
                      executionTimeMs: event.execution_time_ms || 0,
                      timestamp: Date.now()
                    }
                  }
                : n
            )
          }))
        }
        
        get().addOutputMessage({
          nodeId: event.node_id || 'system',
          nodeName: event.node_name || '未知节点',
          content: `错误: ${event.error || '执行失败'}`,
          type: 'error'
        })
        break
        
      case 'workflow_completed':
        // 工作流完成
        set(state => ({
          isExecuting: false,
          executionProgress: {
            ...state.executionProgress,
            isRunning: false,
            status: event.status === 'success' ? 'completed' : 'failed'
          }
        }))
        
        get().addOutputMessage({
          nodeId: 'system',
          nodeName: '系统',
          content: `工作流执行完成 (${event.completed_nodes}/${event.total_nodes})`,
          type: 'text'
        })
        
        // 断开WebSocket
        if (get().wsConnection) {
          get().wsConnection!.disconnect()
          set({ wsConnection: null })
        }
        break
        
      case 'workflow_cancelled':
        set(state => ({
          isExecuting: false,
          executionProgress: {
            ...state.executionProgress,
            isRunning: false,
            status: 'cancelled'
          }
        }))
        
        get().addOutputMessage({
          nodeId: 'system',
          nodeName: '系统',
          content: '工作流已取消',
          type: 'text'
        })
        break
    }
  },
  
  // 重置执行进度
  resetExecutionProgress: () => {
    set({
      executionProgress: {
        executionId: null,
        isRunning: false,
        totalNodes: 0,
        completedNodes: 0,
        progressPercent: 0,
        currentNodeId: null,
        currentNodeName: null,
        events: [],
        status: 'idle'
      }
    })
  }
}))
