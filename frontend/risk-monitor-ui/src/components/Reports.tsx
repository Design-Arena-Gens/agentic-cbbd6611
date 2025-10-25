import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { FileText, ExternalLink, Calendar, AlertTriangle } from 'lucide-react'

interface ReportsProps {
  apiUrl: string
}

export default function Reports({ apiUrl }: ReportsProps) {
  const [reports, setReports] = useState<any[]>([])
  const [selectedReport, setSelectedReport] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchReports()
  }, [])

  const fetchReports = async () => {
    setLoading(true)
    try {
      const response = await fetch(`${apiUrl}/api/reports?limit=50`)
      const data = await response.json()
      setReports(data.reverse())
    } catch (error) {
      console.error('Error fetching reports:', error)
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
        <p className="text-gray-500">Loading reports...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Reports</h2>
          <p className="text-gray-500 mt-1">View and analyze risk reports</p>
        </div>
        <Button onClick={fetchReports} variant="outline">
          Refresh
        </Button>
      </div>

      {reports.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center h-64">
            <FileText className="h-12 w-12 text-gray-400 mb-4" />
            <p className="text-gray-500">No reports available yet</p>
            <p className="text-sm text-gray-400 mt-2">Trigger a manual scan to generate your first report</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle>Report History</CardTitle>
                <CardDescription>{reports.length} reports generated</CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-96">
                  <div className="space-y-2">
                    {reports.map((report) => (
                      <div
                        key={report.id}
                        onClick={() => setSelectedReport(report)}
                        className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                          selectedReport?.id === report.id
                            ? 'bg-blue-50 border-blue-300'
                            : 'hover:bg-gray-50 border-gray-200'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <Badge variant="outline">{report.report_type}</Badge>
                          <span className="text-xs text-gray-500">
                            {new Date(report.timestamp).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="flex items-center space-x-2 text-sm">
                          <Badge variant="destructive" className="text-xs">
                            {report.critical_count}
                          </Badge>
                          <Badge variant="default" className="text-xs">
                            {report.high_count}
                          </Badge>
                          <span className="text-gray-600">{report.total_risks} risks</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-2">
            {selectedReport ? (
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Report Details</CardTitle>
                      <CardDescription>
                        {new Date(selectedReport.timestamp).toLocaleString()}
                      </CardDescription>
                    </div>
                    <Badge variant="outline">{selectedReport.report_type}</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    <div className="grid grid-cols-4 gap-4">
                      <div className="text-center p-4 bg-red-50 rounded-lg">
                        <div className="text-2xl font-bold text-red-600">
                          {selectedReport.critical_count}
                        </div>
                        <div className="text-xs text-red-700">Critical</div>
                      </div>
                      <div className="text-center p-4 bg-orange-50 rounded-lg">
                        <div className="text-2xl font-bold text-orange-600">
                          {selectedReport.high_count}
                        </div>
                        <div className="text-xs text-orange-700">High</div>
                      </div>
                      <div className="text-center p-4 bg-yellow-50 rounded-lg">
                        <div className="text-2xl font-bold text-yellow-600">
                          {selectedReport.medium_count}
                        </div>
                        <div className="text-xs text-yellow-700">Medium</div>
                      </div>
                      <div className="text-center p-4 bg-green-50 rounded-lg">
                        <div className="text-2xl font-bold text-green-600">
                          {selectedReport.low_count}
                        </div>
                        <div className="text-xs text-green-700">Low</div>
                      </div>
                    </div>

                    <div className="bg-gray-50 p-4 rounded-lg">
                      <h4 className="font-semibold mb-2">Summary</h4>
                      <pre className="text-sm text-gray-700 whitespace-pre-wrap">
                        {selectedReport.summary}
                      </pre>
                    </div>

                    <div>
                      <h4 className="font-semibold mb-4">Risk Details</h4>
                      <ScrollArea className="h-96">
                        <div className="space-y-4">
                          {selectedReport.risks.map((risk: any, index: number) => (
                            <div
                              key={index}
                              className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                            >
                              <div className="flex items-start justify-between mb-2">
                                <div className="flex-1">
                                  <div className="flex items-center space-x-2 mb-2">
                                    <Badge variant={getSeverityColor(risk.severity)}>
                                      {risk.severity}
                                    </Badge>
                                    <Badge variant="outline">{risk.risk_category}</Badge>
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
                                <div>
                                  <span className="font-medium">Impact: </span>
                                  <span className="text-gray-700">{risk.potential_impact}</span>
                                </div>
                                <div>
                                  <span className="font-medium">Analysis: </span>
                                  <span className="text-gray-700">{risk.analysis}</span>
                                </div>
                                <div className="flex items-center space-x-2 text-xs text-gray-500">
                                  <Calendar className="h-3 w-3" />
                                  <span>{risk.news_item.published}</span>
                                </div>
                              </div>
                              <div className="mt-3 pt-3 border-t border-gray-200">
                                <a
                                  href={risk.news_item.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-sm text-blue-600 hover:text-blue-800 flex items-center space-x-1"
                                >
                                  <span>Read full article</span>
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              </div>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="flex flex-col items-center justify-center h-96">
                  <AlertTriangle className="h-12 w-12 text-gray-400 mb-4" />
                  <p className="text-gray-500">Select a report to view details</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
