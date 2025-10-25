import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Bell, ExternalLink, Calendar, AlertTriangle } from 'lucide-react'

interface AlertsProps {
  apiUrl: string
}

export default function Alerts({ apiUrl }: AlertsProps) {
  const [alerts, setAlerts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchAlerts()
    const interval = setInterval(fetchAlerts, 30000)
    return () => clearInterval(interval)
  }, [])

  const fetchAlerts = async () => {
    setLoading(true)
    try {
      const response = await fetch(`${apiUrl}/api/alerts?limit=50`)
      const data = await response.json()
      setAlerts(data.reverse())
    } catch (error) {
      console.error('Error fetching alerts:', error)
    } finally {
      setLoading(false)
    }
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'CRITICAL': return 'destructive'
      case 'HIGH': return 'default'
      case 'MEDIUM': return 'secondary'
      case 'LOW': return 'outline'
      default: return 'outline'
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500">Loading alerts...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Alerts</h2>
          <p className="text-gray-500 mt-1">Critical and high-priority risk notifications</p>
        </div>
        <Button onClick={fetchAlerts} variant="outline">
          Refresh
        </Button>
      </div>

      {alerts.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center h-64">
            <Bell className="h-12 w-12 text-gray-400 mb-4" />
            <p className="text-gray-500">No alerts at this time</p>
            <p className="text-sm text-gray-400 mt-2">Alerts will appear when critical or high-priority risks are detected</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {alerts.map((alert) => (
            <Card key={alert.id} className="border-l-4 border-l-red-500">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <AlertTriangle className="h-5 w-5 text-red-500" />
                    <div>
                      <CardTitle className="text-lg">Alert Report</CardTitle>
                      <CardDescription>
                        {new Date(alert.timestamp).toLocaleString()}
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant="destructive">{alert.critical_count} Critical</Badge>
                    <Badge variant="default">{alert.high_count} High</Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                    <pre className="text-sm text-red-900 whitespace-pre-wrap">
                      {alert.summary}
                    </pre>
                  </div>

                  <div>
                    <h4 className="font-semibold mb-3 flex items-center space-x-2">
                      <span>Risk Details</span>
                      <Badge variant="outline">{alert.total_risks} total</Badge>
                    </h4>
                    <ScrollArea className="h-96">
                      <div className="space-y-3">
                        {alert.risks.map((risk: any, index: number) => (
                          <div
                            key={index}
                            className="border border-gray-200 rounded-lg p-4 bg-white hover:shadow-md transition-shadow"
                          >
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex-1">
                                <div className="flex items-center space-x-2 mb-2">
                                  <Badge variant={getSeverityColor(risk.severity)}>
                                    {risk.severity}
                                  </Badge>
                                  <Badge variant="outline">{risk.risk_category}</Badge>
                                  <span className="text-xs text-gray-500">Rank: {risk.risk_rank}</span>
                                </div>
                                <h5 className="font-semibold text-gray-900 mb-2">
                                  {risk.news_item.title}
                                </h5>
                              </div>
                            </div>
                            <p className="text-sm text-gray-600 mb-3">
                              {risk.news_item.summary}
                            </p>
                            <div className="space-y-2 text-sm">
                              <div className="bg-yellow-50 p-3 rounded border border-yellow-200">
                                <span className="font-medium text-yellow-900">Potential Impact: </span>
                                <span className="text-yellow-800">{risk.potential_impact}</span>
                              </div>
                              <div className="bg-blue-50 p-3 rounded border border-blue-200">
                                <span className="font-medium text-blue-900">Analysis: </span>
                                <span className="text-blue-800">{risk.analysis}</span>
                              </div>
                              <div className="flex items-center justify-between pt-2">
                                <div className="flex items-center space-x-2 text-xs text-gray-500">
                                  <Calendar className="h-3 w-3" />
                                  <span>{risk.news_item.published}</span>
                                </div>
                                <a
                                  href={risk.news_item.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-sm text-blue-600 hover:text-blue-800 flex items-center space-x-1"
                                >
                                  <span>Source</span>
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
