import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from '@/context/AuthContext'
import App from '@/App'
import { initTelemetry } from '@/lib/telemetry'
import '@/index.css'

// 启用最小化可观测埋点（仅上报用户点击与路由跳转，不改任何 UI/路由/业务逻辑）
initTelemetry()

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
)
