export interface NodePort {
  id: string
  name: string
  type: 'string' | 'number' | 'boolean' | 'image' | 'any'
  required: boolean
  default?: unknown
}

export interface NodeDefinition {
  type: string
  name: string
  description: string
  category: string
  inputs: NodePort[]
  outputs: NodePort[]
  config_schema: Record<string, unknown>
}

export interface NodeInstance {
  id: string
  type: string
  position: { x: number; y: number }
  config: Record<string, unknown>
  // 执行结果（仅在执行完成后填充）
  executionResult?: {
    success: boolean
    outputs: Record<string, unknown>
    error?: string
    executionTimeMs: number
    timestamp: number
  }
}

export interface Connection {
  id: string
  source_node: string
  source_port: string
  target_node: string
  target_port: string
}

export interface Workflow {
  id: string
  name: string
  nodes: NodeInstance[]
  connections: Connection[]
}

export interface Project {
  id: string
  name: string
  description: string
  created_at: string
  updated_at: string
  path: string
}

export interface ProjectFile {
  name: string
  path: string
  size: number
  modified: string
}

export interface NodeExecutionResult {
  node_id: string
  success: boolean
  outputs: Record<string, unknown>
  error?: string
  execution_time_ms: number
}

export interface OutputMessage {
  id: string
  nodeId: string
  nodeName: string
  content: string
  timestamp: number
  type: 'text' | 'image' | 'error'
}
