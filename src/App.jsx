import { Routes, Route } from 'react-router-dom'
import Dashboard from './pages/Dashboard.jsx'
import DownloadPage from './pages/DownloadPage.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/f/:fileId" element={<DownloadPage />} />
      <Route path="*" element={<Dashboard />} />
    </Routes>
  )
}
