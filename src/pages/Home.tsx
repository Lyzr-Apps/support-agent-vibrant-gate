import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  MessageCircle,
  X,
  Minus,
  Send,
  Loader2,
  Bot,
  User,
  AlertCircle,
  CheckCircle,
  Calendar,
  Phone,
  Mail
} from 'lucide-react'
import { callAIAgent } from '@/utils/aiAgent'
import { cn } from '@/lib/utils'

// TypeScript interfaces from actual test response
interface AgentResult {
  answer: string;
  confidence: number;
  sources_used: any[];
  requires_followup: boolean;
  suggested_actions: string[];
  unanswered_question: string;
}

interface AgentResponse {
  status: 'success' | 'error';
  result: AgentResult;
  metadata?: {
    agent_name?: string;
    timestamp?: string;
  };
}

interface Message {
  id: string;
  type: 'user' | 'agent';
  content: string;
  timestamp: Date;
  confidence?: number;
  requires_followup?: boolean;
  suggested_actions?: string[];
  sources_used?: any[];
}

// Agent ID from workflow
const AGENT_ID = "69846e401324d3e7032dd765"

// Quick action buttons component
function QuickActionButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={onClick}
      className="text-xs whitespace-nowrap"
    >
      {label}
    </Button>
  )
}

// Message bubble component
function MessageBubble({ message }: { message: Message }) {
  const isUser = message.type === 'user'

  return (
    <div className={cn("flex gap-2 mb-4", isUser && "flex-row-reverse")}>
      <Avatar className="h-8 w-8 flex-shrink-0">
        <AvatarFallback className={cn(
          "text-xs",
          isUser ? "bg-blue-600 text-white" : "bg-gray-700 text-white"
        )}>
          {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
        </AvatarFallback>
      </Avatar>

      <div className={cn("flex flex-col gap-2 max-w-[80%]", isUser && "items-end")}>
        <div className={cn(
          "rounded-lg px-4 py-2",
          isUser
            ? "bg-blue-600 text-white"
            : "bg-gray-100 text-gray-900 border border-gray-200"
        )}>
          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
        </div>

        {/* Confidence indicator for agent messages */}
        {!isUser && message.confidence !== undefined && (
          <div className="flex items-center gap-2">
            {message.confidence < 0.5 ? (
              <Badge variant="outline" className="text-xs bg-amber-50 text-amber-700 border-amber-300">
                <AlertCircle className="h-3 w-3 mr-1" />
                I'll check on this
              </Badge>
            ) : (
              <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-300">
                <CheckCircle className="h-3 w-3 mr-1" />
                Confident
              </Badge>
            )}
          </div>
        )}

        {/* Suggested actions */}
        {!isUser && message.suggested_actions && message.suggested_actions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {message.suggested_actions.map((action, idx) => (
              <Badge key={idx} variant="secondary" className="text-xs">
                {action}
              </Badge>
            ))}
          </div>
        )}

        <span className="text-xs text-gray-400">
          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </div>
  )
}

// Typing indicator component
function TypingIndicator() {
  return (
    <div className="flex gap-2 mb-4">
      <Avatar className="h-8 w-8 flex-shrink-0">
        <AvatarFallback className="bg-gray-700 text-white text-xs">
          <Bot className="h-4 w-4" />
        </AvatarFallback>
      </Avatar>
      <div className="bg-gray-100 border border-gray-200 rounded-lg px-4 py-2">
        <div className="flex gap-1">
          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    </div>
  )
}

export default function Home() {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const [sessionId] = useState(() => `session-${Date.now()}`)
  const [userId] = useState(() => `user-${Date.now()}`)

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, loading])

  // Welcome message on first open
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      const welcomeMessage: Message = {
        id: 'welcome',
        type: 'agent',
        content: "Hi! I'm your support assistant. How can I help you today?",
        timestamp: new Date(),
        confidence: 1,
        requires_followup: false,
        suggested_actions: []
      }
      setMessages([welcomeMessage])
    }
  }, [isOpen, messages.length])

  const handleSendMessage = async () => {
    if (!input.trim() || loading) return

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      type: 'user',
      content: input.trim(),
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setLoading(true)

    try {
      const result = await callAIAgent(
        input.trim(),
        AGENT_ID,
        { user_id: userId, session_id: sessionId }
      )

      if (result.success && result.response) {
        const response = result.response as AgentResponse

        const agentMessage: Message = {
          id: `agent-${Date.now()}`,
          type: 'agent',
          content: response.result.answer,
          timestamp: new Date(),
          confidence: response.result.confidence,
          requires_followup: response.result.requires_followup,
          suggested_actions: response.result.suggested_actions,
          sources_used: response.result.sources_used
        }

        setMessages(prev => [...prev, agentMessage])

        // Store unanswered questions in localStorage for admin review
        if (response.result.requires_followup && response.result.confidence < 0.5) {
          const unansweredQuestions = JSON.parse(localStorage.getItem('unanswered_questions') || '[]')
          unansweredQuestions.push({
            id: `unanswered-${Date.now()}`,
            question: response.result.unanswered_question || input.trim(),
            user_id: userId,
            session_id: sessionId,
            timestamp: new Date().toISOString(),
            confidence: response.result.confidence,
            agent_response: response.result.answer,
            resolved: false
          })
          localStorage.setItem('unanswered_questions', JSON.stringify(unansweredQuestions))
        }
      } else {
        const errorMessage: Message = {
          id: `error-${Date.now()}`,
          type: 'agent',
          content: "I'm having trouble connecting right now. Please try again in a moment.",
          timestamp: new Date(),
          confidence: 0,
          requires_followup: true,
          suggested_actions: ['retry']
        }
        setMessages(prev => [...prev, errorMessage])
      }
    } catch (error) {
      const errorMessage: Message = {
        id: `error-${Date.now()}`,
        type: 'agent',
        content: "I apologize, but I encountered an error. Please try again.",
        timestamp: new Date(),
        confidence: 0,
        requires_followup: true,
        suggested_actions: ['retry']
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setLoading(false)
    }
  }

  const handleQuickAction = (action: string) => {
    setInput(action)
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Page Header */}
      <div className="container mx-auto px-4 py-8">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Customer Support System
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Get instant answers to your questions. Our AI-powered support assistant is here to help 24/7.
          </p>
        </div>

        {/* Quick Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto mb-12">
          <Card className="text-center">
            <CardHeader>
              <Calendar className="h-8 w-8 text-blue-600 mx-auto mb-2" />
              <CardTitle className="text-lg">Book Consultation</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">Schedule a call with our team</p>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <Phone className="h-8 w-8 text-blue-600 mx-auto mb-2" />
              <CardTitle className="text-lg">Services</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">Learn about what we offer</p>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <Mail className="h-8 w-8 text-blue-600 mx-auto mb-2" />
              <CardTitle className="text-lg">Contact</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">Get in touch directly</p>
            </CardContent>
          </Card>
        </div>

        {/* Admin Link */}
        <div className="text-center">
          <a
            href="/admin"
            className="inline-flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 underline"
          >
            Admin Dashboard (Review Unanswered Questions)
          </a>
        </div>
      </div>

      {/* Floating Chat Widget Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 bg-blue-600 hover:bg-blue-700 text-white rounded-full p-4 shadow-lg transition-all hover:scale-110 z-50"
          aria-label="Open chat"
        >
          <MessageCircle className="h-6 w-6" />
        </button>
      )}

      {/* Chat Widget Panel */}
      {isOpen && (
        <div className="fixed bottom-6 right-6 w-96 h-[600px] bg-white rounded-lg shadow-2xl flex flex-col z-50 border border-gray-200">
          {/* Chat Header */}
          <div className="bg-gradient-to-r from-blue-700 to-blue-600 text-white px-4 py-3 rounded-t-lg flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10">
                <AvatarFallback className="bg-blue-800 text-white">
                  <Bot className="h-5 w-5" />
                </AvatarFallback>
              </Avatar>
              <div>
                <h3 className="font-semibold text-sm">Support Assistant</h3>
                <p className="text-xs text-blue-100">Online now</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setIsOpen(false)}
                className="hover:bg-blue-800 rounded p-1 transition-colors"
                aria-label="Minimize chat"
              >
                <Minus className="h-4 w-4" />
              </button>
              <button
                onClick={() => {
                  setIsOpen(false)
                  setMessages([])
                }}
                className="hover:bg-blue-800 rounded p-1 transition-colors"
                aria-label="Close chat"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <ScrollArea className="flex-1 p-4" ref={scrollRef}>
            <div>
              {messages.map((message) => (
                <MessageBubble key={message.id} message={message} />
              ))}
              {loading && <TypingIndicator />}
            </div>
          </ScrollArea>

          {/* Quick Action Chips */}
          <div className="px-4 py-2 border-t border-gray-200 bg-gray-50">
            <div className="flex flex-wrap gap-2">
              <QuickActionButton
                label="Book Consultation"
                onClick={() => handleQuickAction("How do I book a consultation?")}
              />
              <QuickActionButton
                label="Services"
                onClick={() => handleQuickAction("What services do you offer?")}
              />
              <QuickActionButton
                label="Contact"
                onClick={() => handleQuickAction("How can I contact you?")}
              />
            </div>
          </div>

          {/* Input Bar */}
          <div className="p-4 border-t border-gray-200">
            <div className="flex gap-2">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Ask me anything..."
                disabled={loading}
                className="flex-1"
              />
              <Button
                onClick={handleSendMessage}
                disabled={loading || !input.trim()}
                size="icon"
                className="bg-blue-600 hover:bg-blue-700"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
