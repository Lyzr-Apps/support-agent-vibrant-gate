import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  AlertCircle,
  CheckCircle,
  Search,
  Trash2,
  ArrowLeft,
  RefreshCw,
  Clock,
  MessageCircle,
  TrendingUp,
  Users
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface UnansweredQuestion {
  id: string;
  question: string;
  user_id: string;
  session_id: string;
  timestamp: string;
  confidence: number;
  agent_response: string;
  resolved: boolean;
}

interface ConversationHistory {
  session_id: string;
  user_id: string;
  messages: number;
  last_message: string;
  timestamp: string;
}

export default function Admin() {
  const [unansweredQuestions, setUnansweredQuestions] = useState<UnansweredQuestion[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [stats, setStats] = useState({
    total_queries: 0,
    unanswered_count: 0,
    resolved_count: 0,
    avg_confidence: 0
  })

  // Load unanswered questions from localStorage
  useEffect(() => {
    loadData()
  }, [])

  const loadData = () => {
    const stored = localStorage.getItem('unanswered_questions')
    if (stored) {
      const questions: UnansweredQuestion[] = JSON.parse(stored)
      setUnansweredQuestions(questions)

      // Calculate stats
      const total = questions.length
      const unanswered = questions.filter(q => !q.resolved).length
      const resolved = questions.filter(q => q.resolved).length
      const avgConf = questions.reduce((sum, q) => sum + q.confidence, 0) / (total || 1)

      setStats({
        total_queries: total,
        unanswered_count: unanswered,
        resolved_count: resolved,
        avg_confidence: avgConf
      })
    }
  }

  const markAsResolved = (id: string) => {
    const updated = unansweredQuestions.map(q =>
      q.id === id ? { ...q, resolved: true } : q
    )
    setUnansweredQuestions(updated)
    localStorage.setItem('unanswered_questions', JSON.stringify(updated))
    loadData()
  }

  const deleteQuestion = (id: string) => {
    const updated = unansweredQuestions.filter(q => q.id !== id)
    setUnansweredQuestions(updated)
    localStorage.setItem('unanswered_questions', JSON.stringify(updated))
    loadData()
  }

  const clearAll = () => {
    if (confirm('Are you sure you want to clear all questions?')) {
      setUnansweredQuestions([])
      localStorage.removeItem('unanswered_questions')
      loadData()
    }
  }

  const filteredQuestions = unansweredQuestions.filter(q =>
    q.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
    q.agent_response.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const pendingQuestions = filteredQuestions.filter(q => !q.resolved)
  const resolvedQuestions = filteredQuestions.filter(q => q.resolved)

  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp)
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getConfidenceColor = (confidence: number) => {
    if (confidence < 0.3) return 'text-red-600 bg-red-50 border-red-300'
    if (confidence < 0.7) return 'text-amber-600 bg-amber-50 border-amber-300'
    return 'text-green-600 bg-green-50 border-green-300'
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Admin Dashboard</h1>
              <p className="text-gray-600">Review and manage customer support interactions</p>
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={loadData}
                className="flex items-center gap-2"
              >
                <RefreshCw className="h-4 w-4" />
                Refresh
              </Button>
              <a href="/">
                <Button variant="outline" className="flex items-center gap-2">
                  <ArrowLeft className="h-4 w-4" />
                  Back to Chat
                </Button>
              </a>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium text-gray-600">
                    Total Queries
                  </CardTitle>
                  <MessageCircle className="h-4 w-4 text-blue-600" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">{stats.total_queries}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium text-gray-600">
                    Pending Review
                  </CardTitle>
                  <AlertCircle className="h-4 w-4 text-amber-600" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-amber-600">{stats.unanswered_count}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium text-gray-600">
                    Resolved
                  </CardTitle>
                  <CheckCircle className="h-4 w-4 text-green-600" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">{stats.resolved_count}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium text-gray-600">
                    Avg Confidence
                  </CardTitle>
                  <TrendingUp className="h-4 w-4 text-blue-600" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {(stats.avg_confidence * 100).toFixed(0)}%
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Search and Actions */}
        <div className="flex items-center gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search questions or responses..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          {unansweredQuestions.length > 0 && (
            <Button
              variant="outline"
              onClick={clearAll}
              className="text-red-600 hover:text-red-700"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Clear All
            </Button>
          )}
        </div>

        {/* Questions List */}
        <Tabs defaultValue="pending" className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="pending" className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              Pending ({pendingQuestions.length})
            </TabsTrigger>
            <TabsTrigger value="resolved" className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4" />
              Resolved ({resolvedQuestions.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pending" className="mt-6">
            {pendingQuestions.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <CheckCircle className="h-12 w-12 text-green-600 mx-auto mb-4" />
                  <p className="text-lg font-semibold text-gray-900 mb-2">All caught up!</p>
                  <p className="text-gray-600">No pending questions to review</p>
                </CardContent>
              </Card>
            ) : (
              <ScrollArea className="h-[600px]">
                <div className="space-y-4">
                  {pendingQuestions.map((question) => (
                    <Card key={question.id} className="border-l-4 border-l-amber-500">
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge variant="outline" className={cn("text-xs", getConfidenceColor(question.confidence))}>
                                {(question.confidence * 100).toFixed(0)}% Confidence
                              </Badge>
                              <Badge variant="outline" className="text-xs">
                                <Clock className="h-3 w-3 mr-1" />
                                {formatDate(question.timestamp)}
                              </Badge>
                            </div>
                            <CardTitle className="text-lg mb-1">Customer Question</CardTitle>
                            <p className="text-gray-700 font-medium">{question.question}</p>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="mb-4">
                          <p className="text-sm font-semibold text-gray-700 mb-1">Agent Response:</p>
                          <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded border border-gray-200">
                            {question.agent_response}
                          </p>
                        </div>

                        <Separator className="my-4" />

                        <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                          <div>
                            <p className="text-gray-500">User ID:</p>
                            <p className="font-mono text-xs text-gray-700">{question.user_id}</p>
                          </div>
                          <div>
                            <p className="text-gray-500">Session ID:</p>
                            <p className="font-mono text-xs text-gray-700">{question.session_id}</p>
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <Button
                            onClick={() => markAsResolved(question.id)}
                            className="flex-1 bg-green-600 hover:bg-green-700"
                          >
                            <CheckCircle className="h-4 w-4 mr-2" />
                            Mark as Resolved
                          </Button>
                          <Button
                            variant="outline"
                            onClick={() => deleteQuestion(question.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </ScrollArea>
            )}
          </TabsContent>

          <TabsContent value="resolved" className="mt-6">
            {resolvedQuestions.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-lg font-semibold text-gray-900 mb-2">No resolved questions yet</p>
                  <p className="text-gray-600">Resolved questions will appear here</p>
                </CardContent>
              </Card>
            ) : (
              <ScrollArea className="h-[600px]">
                <div className="space-y-4">
                  {resolvedQuestions.map((question) => (
                    <Card key={question.id} className="border-l-4 border-l-green-500 opacity-75">
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-300">
                                <CheckCircle className="h-3 w-3 mr-1" />
                                Resolved
                              </Badge>
                              <Badge variant="outline" className="text-xs">
                                <Clock className="h-3 w-3 mr-1" />
                                {formatDate(question.timestamp)}
                              </Badge>
                            </div>
                            <CardTitle className="text-lg mb-1">Customer Question</CardTitle>
                            <p className="text-gray-700 font-medium">{question.question}</p>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="mb-4">
                          <p className="text-sm font-semibold text-gray-700 mb-1">Agent Response:</p>
                          <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded border border-gray-200">
                            {question.agent_response}
                          </p>
                        </div>

                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            onClick={() => deleteQuestion(question.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </ScrollArea>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
