import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import './index.css'
import mainRoute from './routes/mainRoute.ts'
import { AuthProvider } from './context/AuthContext'
import { Provider } from 'react-redux'
import store from "./redux/store/store.ts"
import { Toaster, toast } from "sonner"
import { errorText } from "./utils/friendlyError"
import { Analytics } from "@vercel/analytics/react"
import { ConfirmDialogHost } from "./component/Popup/ConfirmDialogHost"

// Clicks whose handler has no catch of its own would otherwise fail without a word.
window.addEventListener("unhandledrejection", (event) => {
  const text = errorText(event.reason)
  toast.error(text, { id: text })
})

const router = createBrowserRouter(mainRoute)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <Provider store={store}>
        <RouterProvider router={router} />
        <Analytics />
        <Toaster duration={4000} position='top-right' richColors closeButton />
        <ConfirmDialogHost />
      </Provider>
    </AuthProvider>
  </StrictMode>,
)
