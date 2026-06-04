import { useGit } from './hooks/useGit'
import { useToast } from './hooks/useToast'
import { useKeyboard } from './hooks/useKeyboard'
import { ToastContainer } from './components/Toast'
import ErrorBoundary from './components/ErrorBoundary'
import Welcome from './components/Welcome'
import Layout from './components/Layout'

export default function App() {
  const git = useGit()
  const toast = useToast()
  useKeyboard(git, toast)

  return (
    <ErrorBoundary>
      {git.currentRepo ? (
        <Layout git={git} toast={toast} onHome={git.closeRepo} />
      ) : (
        <Welcome git={git} toast={toast} />
      )}
      <ToastContainer toast={toast} />
    </ErrorBoundary>
  )
}
