import { useState } from 'react'
import './App.css'
import AuthScreen from './modules/auth/AuthScreen'
import Dashboard from './modules/dashboard/Dashboard'
import { getToken } from './modules/api/api'

function App() {
  const [authenticated, setAuthenticated] = useState(Boolean(getToken()))

  return authenticated
    ? <Dashboard onLogout={() => setAuthenticated(false)} />
    : <AuthScreen onAuthenticated={() => setAuthenticated(true)} />
}

export default App
