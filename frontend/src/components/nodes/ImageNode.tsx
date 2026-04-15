import { memo, useCallback, useEffect, useRef, useState } from 'react'
import type { NodeProps } from 'reactflow'
import { ImageIcon, Upload, X } from 'lucide-react'
import { useWorkflowStore } from '@/stores/workflowStore'
import { useProjectStore } from '@/stores/projectStore'
import {
  NodeContainer,
  NodeHeader,
  NodeContent,
  NodeOutputItem,
  NodeExecutionResult,
  type NodeType,
} from './NodeBase'

interface ImageNodeData {
  config: { image_path?: string }
  onConfigChange: (config: Record<string, unknown>) => void
}

const NODE_TYPE: NodeType = 'image'

// 磁盘IO复杂度: O(1) 上传操作
// 时间复杂度: O(1) 状态更新
function ImageNodeComponent({ id, data, selected }: NodeProps<ImageNodeData>) {
  const imagePath = data.config?.image_path || ''
  const computeNodePreview = useWorkflowStore(state => state.computeNodePreview)
  const getNodePreviewValue = useWorkflowStore(state => state.getNodePreviewValue)
  const getNodeExecutionResult = useWorkflowStore(state => state.getNodeExecutionResult)
  const currentProject = useProjectStore(state => state.currentProject)
  const executionResult = getNodeExecutionResult(id)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)

  // 获取实时输出值
  const outputImageUrl = getNodePreviewValue(id, 'image') || ''
  const outputPath = getNodePreviewValue(id, 'path') || ''

  // 图片路径变化时重新计算
  useEffect(() => {
    computeNodePreview(id)
  }, [imagePath, id, computeNodePreview])

  // 处理文件选择
  const handleFileSelect = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !currentProject) return

    // 验证文件类型
    if (!file.type.startsWith('image/')) {
      setUploadError('请选择图片文件')
      return
    }

    // 验证文件大小 (最大 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('图片大小不能超过 10MB')
      return
    }

    setIsUploading(true)
    setUploadError(null)

    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch(`/api/files/upload/${currentProject.id}`, {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        throw new Error('上传失败')
      }

      const result = await response.json()
      if (result.success) {
        // 存储相对路径: {project_id}/files/{filename}
        const fullPath = `${currentProject.id}/files/${result.filename}`
        data.onConfigChange({ image_path: fullPath })
      } else {
        throw new Error(result.message || '上传失败')
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : '上传失败')
    } finally {
      setIsUploading(false)
      // 重置文件输入
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }, [currentProject, data])

  // 清除图片
  const handleClear = useCallback(() => {
    data.onConfigChange({ image_path: '' })
    setUploadError(null)
  }, [data])

  // 触发文件选择
  const handleUploadClick = useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  // 构建预览URL
  const previewUrl = imagePath ? `/api/files/download/${imagePath}` : ''

  return (
    <NodeContainer type={NODE_TYPE} selected={selected} width="w-56">
      <NodeHeader
        icon={<ImageIcon className="w-4 h-4 text-amber-400" />}
        title="图片节点"
        type={NODE_TYPE}
      />

      <NodeContent
        outputs={
          <>
            <NodeOutputItem
              id="image"
              label="图片"
              nodeType={NODE_TYPE}
            />
            <NodeOutputItem
              id="path"
              label="文件路径"
              nodeType={NODE_TYPE}
            />
          </>
        }
      >
        {/* 隐藏的文件输入 */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileSelect}
          className="hidden"
        />

        {/* 图片预览或上传区域 */}
        {previewUrl ? (
          <div className="relative group">
            <img
              src={previewUrl}
              alt="预览"
              className="w-full h-32 object-cover rounded border border-slate-700"
            />
            {/* 悬停遮罩 */}
            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded flex items-center justify-center gap-2">
              <button
                onClick={handleUploadClick}
                className="p-1.5 bg-slate-700 hover:bg-slate-600 rounded text-slate-200"
                title="更换图片"
              >
                <Upload className="w-4 h-4" />
              </button>
              <button
                onClick={handleClear}
                className="p-1.5 bg-red-900/80 hover:bg-red-800 rounded text-red-200"
                title="删除图片"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={handleUploadClick}
            disabled={isUploading || !currentProject}
            className="w-full h-32 border-2 border-dashed border-slate-700 rounded flex flex-col items-center justify-center gap-2 text-slate-500 hover:text-slate-400 hover:border-slate-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isUploading ? (
              <>
                <div className="w-6 h-6 border-2 border-slate-600 border-t-amber-500 rounded-full animate-spin" />
                <span className="text-xs">上传中...</span>
              </>
            ) : (
              <>
                <Upload className="w-6 h-6" />
                <span className="text-xs">
                  {!currentProject ? '请先选择项目' : '点击上传图片'}
                </span>
              </>
            )}
          </button>
        )}

        {/* 错误提示 */}
        {uploadError && (
          <div className="text-xs text-red-400 bg-red-950/30 px-2 py-1 rounded">
            {uploadError}
          </div>
        )}

        {/* 文件信息 */}
        {imagePath && (
          <div className="text-[10px] text-slate-500 truncate" title={imagePath}>
            {imagePath.split('/').pop()}
          </div>
        )}

        {/* 实时输出预览 */}
        {outputImageUrl && (
          <div className="pt-2 border-t border-slate-800">
            <div className="flex items-center justify-between mb-1">
              <label className="text-[10px] text-amber-400">输出预览</label>
            </div>
            <img
              src={String(outputImageUrl)}
              alt="输出预览"
              className="w-full h-20 object-cover rounded border border-slate-700"
            />
            {outputPath && (
              <div className="text-[9px] text-slate-500 mt-1 truncate" title={String(outputPath)}>
                {String(outputPath)}
              </div>
            )}
          </div>
        )}
        
        {/* 执行结果 */}
        <NodeExecutionResult result={executionResult} />
      </NodeContent>
    </NodeContainer>
  )
}

export const ImageNode = memo(ImageNodeComponent)
