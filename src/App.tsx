import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import PlayScreen from '@/ui/screens/PlayScreen'
import SettingsScreen from '@/ui/screens/SettingsScreen'

// Strategy Lab is lazy-loaded: it pulls in charts and the simulation worker client.
const LabScreen = lazy(() => import('@/ui/screens/LabScreen'))

/** App shell placeholder (Kai). Nova owns this file from here on. */
export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<p className="p-6 text-muted-foreground">Loading...</p>}>
        <Routes>
          <Route path="/" element={<PlayScreen />} />
          <Route path="/lab" element={<LabScreen />} />
          <Route path="/settings" element={<SettingsScreen />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
