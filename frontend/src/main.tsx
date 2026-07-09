import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import './index.css'
import Landing from './routes/Landing.tsx'

// Everything outside the landing/join critical path is lazy-loaded: the
// audience view must stay light (3G budget).
const Login = lazy(() => import('./routes/Login.tsx'))
const Join = lazy(() => import('./routes/Join.tsx'))
const AppLayout = lazy(() => import('./routes/AppLayout.tsx'))
const Dashboard = lazy(() => import('./routes/Dashboard.tsx'))
const Editor = lazy(() => import('./routes/Editor.tsx'))
const Present = lazy(() => import('./routes/Present.tsx'))

function PageFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center text-sm text-faint">
      Cargando…
    </div>
  )
}

const router = createBrowserRouter([
  { path: '/', element: <Landing /> },
  { path: '/login', element: <Login /> },
  { path: '/join/:code', element: <Join /> },
  {
    path: '/app',
    element: <AppLayout />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: 'editor/:presentationId', element: <Editor /> },
      { path: 'present/:sessionId', element: <Present /> },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={<PageFallback />}>
      <RouterProvider router={router} />
    </Suspense>
  </StrictMode>,
)
