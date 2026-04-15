import { useEffect } from 'react'
import { ReactFlowProvider } from 'reactflow'
import 'reactflow/dist/style.css'

import { Layout } from './components/layout/Layout'
import { useProjectStore } from './stores/projectStore'
import { useWorkflowStore } from './stores/workflowStore'

function App() {
  const loadProjects = useProjectStore(state => state.loadProjects)
  const loadNodeDefinitions = useWorkflowStore(state => state.loadNodeDefinitions)

  useEffect(() => {
    loadProjects()
    loadNodeDefinitions()
  }, [loadProjects, loadNodeDefinitions])

  return (
    <ReactFlowProvider>
      <Layout />
    </ReactFlowProvider>
  )
}

export default App
