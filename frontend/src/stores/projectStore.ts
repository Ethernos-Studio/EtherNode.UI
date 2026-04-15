import { create } from 'zustand'
import type { Project, ProjectFile } from '@/types'
import { projectApi, fileApi } from '@/lib/api'

interface ProjectState {
  projects: Project[]
  currentProject: Project | null
  projectFiles: ProjectFile[]
  isLoading: boolean
  error: string | null
  
  // Actions
  loadProjects: () => Promise<void>
  createProject: (name: string, description?: string) => Promise<Project>
  setCurrentProject: (project: Project | null) => void
  deleteProject: (id: string) => Promise<void>
  loadProjectFiles: () => Promise<void>
  uploadFile: (file: File, path?: string) => Promise<void>
  deleteFile: (filePath: string) => Promise<void>
  createDirectory: (dirPath: string) => Promise<void>
  refreshFiles: () => Promise<void>
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  projects: [],
  currentProject: null,
  projectFiles: [],
  isLoading: false,
  error: null,

  loadProjects: async () => {
    set({ isLoading: true, error: null })
    try {
      const projects = await projectApi.list()
      set({ projects, isLoading: false })
    } catch (err) {
      set({ error: '加载项目失败', isLoading: false })
    }
  },

  createProject: async (name: string, description?: string) => {
    set({ isLoading: true, error: null })
    try {
      const project = await projectApi.create(name, description)
      set(state => ({ 
        projects: [...state.projects, project],
        currentProject: project,
        isLoading: false 
      }))
      return project
    } catch (err) {
      set({ error: '创建项目失败', isLoading: false })
      throw err
    }
  },

  setCurrentProject: (project: Project | null) => {
    set({ currentProject: project, projectFiles: [] })
    if (project) {
      get().loadProjectFiles()
    }
  },

  deleteProject: async (id: string) => {
    set({ isLoading: true, error: null })
    try {
      await projectApi.delete(id)
      set(state => ({
        projects: state.projects.filter(p => p.id !== id),
        currentProject: state.currentProject?.id === id ? null : state.currentProject,
        isLoading: false
      }))
    } catch (err) {
      set({ error: '删除项目失败', isLoading: false })
      throw err
    }
  },

  loadProjectFiles: async () => {
    const { currentProject } = get()
    if (!currentProject) return
    
    set({ isLoading: true, error: null })
    try {
      const files = await projectApi.getFiles(currentProject.id)
      set({ projectFiles: files, isLoading: false })
    } catch (err) {
      set({ error: '加载文件失败', isLoading: false })
    }
  },

  uploadFile: async (file: File, path?: string) => {
    const { currentProject } = get()
    if (!currentProject) return
    
    set({ isLoading: true, error: null })
    try {
      await fileApi.upload(currentProject.id, file, path)
      await get().loadProjectFiles()
      set({ isLoading: false })
    } catch (err) {
      set({ error: '上传文件失败', isLoading: false })
      throw err
    }
  },

  deleteFile: async (filePath: string) => {
    const { currentProject } = get()
    if (!currentProject) return
    
    set({ isLoading: true, error: null })
    try {
      await fileApi.delete(currentProject.id, filePath)
      await get().loadProjectFiles()
      set({ isLoading: false })
    } catch (err) {
      set({ error: '删除文件失败', isLoading: false })
      throw err
    }
  },

  createDirectory: async (dirPath: string) => {
    const { currentProject } = get()
    if (!currentProject) return
    
    set({ isLoading: true, error: null })
    try {
      await fileApi.mkdir(currentProject.id, dirPath)
      await get().loadProjectFiles()
      set({ isLoading: false })
    } catch (err) {
      set({ error: '创建目录失败', isLoading: false })
      throw err
    }
  },

  refreshFiles: async () => {
    await get().loadProjectFiles()
  }
}))
