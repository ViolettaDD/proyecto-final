import { RouterProvider } from 'react-router'
import { AuthProvider } from './AuthProvider'
import { crearRouter } from './router'

const router = crearRouter()

export function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  )
}
