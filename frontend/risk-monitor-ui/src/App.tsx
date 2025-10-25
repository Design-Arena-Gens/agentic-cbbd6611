import { useState, useEffect } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { TrendingUp, Shield, Settings, FileText, Bell, Play } from 'lucide-react'
import Dashboard from './components/Dashboard'
import Reports from './components/Reports'
import Alerts from './components/Alerts'
import Configuration from './components/Configuration'
import './App.css'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

function App() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [stats, setStats] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  const fetchStats = async () => {
    try {
      const response = await fetch(`${API_URL}/api/dashboard/stats`)
      const data = await response.json()
      setStats(data)
    } catch (error) {
      console.error('Error fetching stats:', error)
    }
  }

  const triggerManualScan = async () => {
    setLoading(true)
    try {
      const response = await fetch(`${API_URL}/api/scan/manual`, {
        method: 'POST'
      })
      const data = await response.json()
      alert(data.message)
      setTimeout(fetchStats, 3000)
    } catch (error) {
      console.error('Error triggering scan:', error)
      alert('Error triggering scan')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStats()
    const interval = setInterval(fetchStats, 30000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Shield className="h-8 w-8 text-blue-600" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Risk Monitor AI</h1>
                <p className="text-sm text-gray-500">Automobile Industry Risk Intelligence</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              {stats && (
                <div className="flex items-center space-x-4 text-sm">
                  <div className="flex items-center space-x-2">
                    <Badge variant="destructive">{stats.critical_risks_recent || 0}</Badge>
                    <span className="text-gray-600">Critical</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant="default">{stats.high_risks_recent || 0}</Badge>
                    <span className="text-gray-600">High</span>
                  </div>
                </div>
              )}
              <Button 
                onClick={triggerManualScan} 
                disabled={loading}
                className="bg-blue-600 hover:bg-blue-700"
              >
                <Play className="h-4 w-4 mr-2" />
                {loading ? 'Scanning...' : 'Manual Scan'}
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 lg:w-auto">
            <TabsTrigger value="dashboard" className="flex items-center space-x-2">
              <TrendingUp className="h-4 w-4" />
              <span>Dashboard</span>
            </TabsTrigger>
            <TabsTrigger value="reports" className="flex items-center space-x-2">
              <FileText className="h-4 w-4" />
              <span>Reports</span>
            </TabsTrigger>
            <TabsTrigger value="alerts" className="flex items-center space-x-2">
              <Bell className="h-4 w-4" />
              <span>Alerts</span>
            </TabsTrigger>
            <TabsTrigger value="config" className="flex items-center space-x-2">
              <Settings className="h-4 w-4" />
              <span>Admin</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="space-y-6">
            <Dashboard stats={stats} onRefresh={fetchStats} />
          </TabsContent>

          <TabsContent value="reports" className="space-y-6">
            <Reports apiUrl={API_URL} />
          </TabsContent>

          <TabsContent value="alerts" className="space-y-6">
            <Alerts apiUrl={API_URL} />
          </TabsContent>

          <TabsContent value="config" className="space-y-6">
            <Configuration apiUrl={API_URL} />
          </TabsContent>
        </Tabs>
      </main>

      <footer className="bg-white border-t border-gray-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <p className="text-center text-sm text-gray-500">
            Risk Monitor AI - Powered by Advanced News Intelligence
          </p>
        </div>
      </footer>
    </div>
  )
}

export default App
