import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Settings, Save, Plus, X, Database, Mail, MessageSquare, Key } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'

interface ConfigurationProps {
  apiUrl: string
}

export default function Configuration({ apiUrl }: ConfigurationProps) {
  const [config, setConfig] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)

  const [newSource, setNewSource] = useState('')
  const [newKeyword, setNewKeyword] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newWhatsApp, setNewWhatsApp] = useState('')

  useEffect(() => {
    fetchConfig()
  }, [])

  const fetchConfig = async () => {
    setLoading(true)
    try {
      const response = await fetch(`${apiUrl}/api/config`)
      const data = await response.json()
      setConfig(data)
    } catch (error) {
      console.error('Error fetching config:', error)
      setMessage({ type: 'error', text: 'Failed to load configuration' })
    } finally {
      setLoading(false)
    }
  }

  const saveConfig = async () => {
    setSaving(true)
    setMessage(null)
    try {
      await fetch(`${apiUrl}/api/config`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(config),
      })
      setMessage({ type: 'success', text: 'Configuration saved successfully!' })
      setTimeout(() => setMessage(null), 3000)
    } catch (error) {
      console.error('Error saving config:', error)
      setMessage({ type: 'error', text: 'Failed to save configuration' })
    } finally {
      setSaving(false)
    }
  }

  const addSource = () => {
    if (newSource.trim()) {
      setConfig({ ...config, sources: [...config.sources, newSource.trim()] })
      setNewSource('')
    }
  }

  const removeSource = (index: number) => {
    setConfig({ ...config, sources: config.sources.filter((_: any, i: number) => i !== index) })
  }

  const addKeyword = () => {
    if (newKeyword.trim()) {
      setConfig({ ...config, keywords: [...config.keywords, newKeyword.trim()] })
      setNewKeyword('')
    }
  }

  const removeKeyword = (index: number) => {
    setConfig({ ...config, keywords: config.keywords.filter((_: any, i: number) => i !== index) })
  }

  const addEmail = () => {
    if (newEmail.trim()) {
      setConfig({ ...config, emails: [...config.emails, newEmail.trim()] })
      setNewEmail('')
    }
  }

  const removeEmail = (index: number) => {
    setConfig({ ...config, emails: config.emails.filter((_: any, i: number) => i !== index) })
  }

  const addWhatsApp = () => {
    if (newWhatsApp.trim()) {
      setConfig({ ...config, whatsapp_numbers: [...config.whatsapp_numbers, newWhatsApp.trim()] })
      setNewWhatsApp('')
    }
  }

  const removeWhatsApp = (index: number) => {
    setConfig({ ...config, whatsapp_numbers: config.whatsapp_numbers.filter((_: any, i: number) => i !== index) })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500">Loading configuration...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Admin Control Panel</h2>
          <p className="text-gray-500 mt-1">Configure system settings and monitoring parameters</p>
        </div>
        <Button onClick={saveConfig} disabled={saving} className="bg-green-600 hover:bg-green-700">
          <Save className="h-4 w-4 mr-2" />
          {saving ? 'Saving...' : 'Save Configuration'}
        </Button>
      </div>

      {message && (
        <Alert variant={message.type === 'error' ? 'destructive' : 'default'}>
          <AlertDescription>{message.text}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Database className="h-5 w-5" />
              <span>News Sources</span>
            </CardTitle>
            <CardDescription>Configure RSS feeds and news websites to monitor</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex space-x-2">
                <Input
                  placeholder="Enter news source URL"
                  value={newSource}
                  onChange={(e) => setNewSource(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addSource()}
                />
                <Button onClick={addSource} size="sm">
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {config.sources.map((source: string, index: number) => (
                  <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                    <span className="text-sm truncate flex-1">{source}</span>
                    <Button
                      onClick={() => removeSource(index)}
                      variant="ghost"
                      size="sm"
                      className="ml-2"
                    >
                      <X className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                ))}
              </div>
              <p className="text-xs text-gray-500">{config.sources.length} sources configured</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Key className="h-5 w-5" />
              <span>Keywords</span>
            </CardTitle>
            <CardDescription>Risk-related keywords to scan for in news articles</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex space-x-2">
                <Input
                  placeholder="Enter keyword"
                  value={newKeyword}
                  onChange={(e) => setNewKeyword(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addKeyword()}
                />
                <Button onClick={addKeyword} size="sm">
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-2 max-h-64 overflow-y-auto">
                {config.keywords.map((keyword: string, index: number) => (
                  <Badge key={index} variant="secondary" className="flex items-center space-x-1">
                    <span>{keyword}</span>
                    <button
                      onClick={() => removeKeyword(index)}
                      className="ml-1 hover:text-red-500"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
              <p className="text-xs text-gray-500">{config.keywords.length} keywords tracked</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Settings className="h-5 w-5" />
              <span>Industry Settings</span>
            </CardTitle>
            <CardDescription>Configure the industry to monitor</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label htmlFor="industry">Industry</Label>
                <Input
                  id="industry"
                  value={config.industry}
                  onChange={(e) => setConfig({ ...config, industry: e.target.value })}
                  placeholder="e.g., Automobile, Technology, Healthcare"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Mail className="h-5 w-5" />
              <span>Email Notifications</span>
            </CardTitle>
            <CardDescription>Email addresses for daily/weekly reports and alerts</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex space-x-2">
                <Input
                  type="email"
                  placeholder="Enter email address"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addEmail()}
                />
                <Button onClick={addEmail} size="sm">
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {config.emails.map((email: string, index: number) => (
                  <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                    <span className="text-sm">{email}</span>
                    <Button
                      onClick={() => removeEmail(index)}
                      variant="ghost"
                      size="sm"
                      className="ml-2"
                    >
                      <X className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                ))}
              </div>
              {config.emails.length === 0 && (
                <p className="text-xs text-gray-500">No email addresses configured</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <MessageSquare className="h-5 w-5" />
              <span>WhatsApp Notifications</span>
            </CardTitle>
            <CardDescription>Phone numbers for real-time WhatsApp alerts</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex space-x-2">
                <Input
                  placeholder="Enter phone number (e.g., +1234567890)"
                  value={newWhatsApp}
                  onChange={(e) => setNewWhatsApp(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addWhatsApp()}
                />
                <Button onClick={addWhatsApp} size="sm">
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {config.whatsapp_numbers.map((number: string, index: number) => (
                  <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                    <span className="text-sm">{number}</span>
                    <Button
                      onClick={() => removeWhatsApp(index)}
                      variant="ghost"
                      size="sm"
                      className="ml-2"
                    >
                      <X className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                ))}
              </div>
              {config.whatsapp_numbers.length === 0 && (
                <p className="text-xs text-gray-500">No WhatsApp numbers configured</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Google Sheets Integration</CardTitle>
            <CardDescription>Configure Google Sheets for data backup</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label htmlFor="sheets_id">Google Sheets ID</Label>
                <Input
                  id="sheets_id"
                  value={config.google_sheets_id}
                  onChange={(e) => setConfig({ ...config, google_sheets_id: e.target.value })}
                  placeholder="Enter Google Sheets ID from URL"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Find this in your sheet URL: docs.google.com/spreadsheets/d/[SHEET_ID]/edit
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>API Keys & Credentials</CardTitle>
          <CardDescription>Configure third-party service credentials (stored securely)</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="sendgrid_key">SendGrid API Key</Label>
              <Input
                id="sendgrid_key"
                type="password"
                placeholder={config.has_sendgrid_key ? '••••••••••••' : 'Enter SendGrid API key'}
                onChange={(e) => setConfig({ ...config, sendgrid_api_key: e.target.value })}
              />
              <p className="text-xs text-gray-500 mt-1">
                {config.has_sendgrid_key ? 'Key configured ✓' : 'Not configured'}
              </p>
            </div>
            <div>
              <Label htmlFor="twilio_sid">Twilio Account SID</Label>
              <Input
                id="twilio_sid"
                type="password"
                placeholder={config.has_twilio_credentials ? '••••••••••••' : 'Enter Twilio Account SID'}
                onChange={(e) => setConfig({ ...config, twilio_account_sid: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="twilio_token">Twilio Auth Token</Label>
              <Input
                id="twilio_token"
                type="password"
                placeholder={config.has_twilio_credentials ? '••••••••••••' : 'Enter Twilio Auth Token'}
                onChange={(e) => setConfig({ ...config, twilio_auth_token: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="twilio_whatsapp">Twilio WhatsApp Number</Label>
              <Input
                id="twilio_whatsapp"
                placeholder="e.g., +14155238886"
                onChange={(e) => setConfig({ ...config, twilio_whatsapp_number: e.target.value })}
              />
            </div>
            <div className="md:col-span-2">
              <Label htmlFor="google_creds">Google Sheets Credentials (JSON)</Label>
              <Textarea
                id="google_creds"
                placeholder={config.has_google_credentials ? 'Credentials configured' : 'Paste service account JSON credentials'}
                className="font-mono text-xs"
                rows={4}
                onChange={(e) => setConfig({ ...config, google_sheets_credentials: e.target.value })}
              />
              <p className="text-xs text-gray-500 mt-1">
                {config.has_google_credentials ? 'Credentials configured ✓' : 'Not configured'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={saveConfig} disabled={saving} size="lg" className="bg-green-600 hover:bg-green-700">
          <Save className="h-5 w-5 mr-2" />
          {saving ? 'Saving Configuration...' : 'Save All Changes'}
        </Button>
      </div>
    </div>
  )
}
