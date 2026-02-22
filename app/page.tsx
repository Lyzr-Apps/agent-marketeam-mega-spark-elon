'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { copyToClipboard } from '@/lib/clipboard'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Progress } from '@/components/ui/progress'
import {
  FiFileText,
  FiImage,
  FiSearch,
  FiCopy,
  FiDownload,
  FiRefreshCw,
  FiTrendingUp,
  FiTarget,
  FiLayout,
  FiBarChart2,
  FiAlertTriangle,
  FiCheckCircle,
  FiLoader,
  FiClock,
  FiChevronRight,
  FiExternalLink,
  FiZap,
  FiLink,
  FiList,
  FiArrowRight,
  FiChevronDown,
  FiChevronUp,
  FiGlobe,
} from 'react-icons/fi'

// ─── Theme ───
const THEME_VARS = {
  '--background': '270 30% 98%',
  '--foreground': '270 30% 10%',
  '--card': '270 30% 96%',
  '--card-foreground': '270 30% 10%',
  '--popover': '270 30% 96%',
  '--popover-foreground': '270 30% 10%',
  '--primary': '262 83% 58%',
  '--primary-foreground': '270 30% 98%',
  '--secondary': '270 25% 92%',
  '--secondary-foreground': '270 30% 10%',
  '--accent': '280 70% 50%',
  '--accent-foreground': '270 30% 98%',
  '--muted': '270 20% 90%',
  '--muted-foreground': '270 20% 45%',
  '--border': '270 25% 88%',
  '--input': '270 25% 88%',
  '--ring': '262 83% 58%',
  '--radius': '0.75rem',
  '--destructive': '0 84% 60%',
  '--destructive-foreground': '270 30% 98%',
  '--chart-1': '262 83% 58%',
  '--chart-2': '280 70% 50%',
  '--chart-3': '250 65% 55%',
  '--chart-4': '290 60% 55%',
  '--chart-5': '240 55% 60%',
} as React.CSSProperties

// ─── Agent IDs ───
const CONTENT_COORDINATOR_ID = '699b29c3952ac769d7566f48'
const GRAPHIC_AGENT_ID = '699b29e30f2baa7d103206dc'
const SEO_AUDIT_AGENT_ID = '699b29e40f2baa7d103206de'

// ─── TypeScript Interfaces ───
interface TopKeyword {
  keyword: string
  volume: string
  difficulty: string
}

interface SeoInsights {
  top_keywords: TopKeyword[]
  competitor_gaps: string[]
  search_intent: string
  backlink_opportunities: string[]
}

interface ContentResponse {
  content_type: string
  title: string
  meta_description: string
  content: string
  keywords_used: string[]
  seo_score: number
  word_count: number
  seo_insights: SeoInsights
  suggestions: string[]
  summary: string
}

interface GraphicResponse {
  prompt_used: string
  format: string
  description: string
  design_notes: string
}

interface KeywordOpportunity {
  keyword: string
  search_volume: string
  difficulty: string
  priority: string
  estimated_traffic: string
}

interface CompetitorAnalysis {
  name: string
  domain: string
  strengths: string[]
  weaknesses: string[]
  estimated_traffic: string
}

interface BacklinkOpportunity {
  source: string
  authority: string
  relevance: string
}

interface BacklinkAnalysis {
  current_profile: string
  opportunities: BacklinkOpportunity[]
}

interface ContentGap {
  topic: string
  priority: string
  recommended_content_type: string
  estimated_impact: string
}

interface TechnicalIssue {
  issue: string
  severity: string
  recommendation: string
}

interface ActionPlanItem {
  action: string
  priority: string
  effort: string
  impact: string
}

interface SeoAuditResponse {
  executive_summary: string
  keyword_opportunities: KeywordOpportunity[]
  competitor_analysis: CompetitorAnalysis[]
  backlink_analysis: BacklinkAnalysis
  content_gaps: ContentGap[]
  technical_issues: TechnicalIssue[]
  action_plan: ActionPlanItem[]
  overall_score: number
}

interface HistoryItem {
  id: string
  type: 'content' | 'graphic' | 'seo'
  summary: string
  timestamp: string
}

// ─── Parse Response Helper ───
function parseResponse(result: any): any {
  try {
    let response = result?.response
    if (typeof response === 'string') {
      response = JSON.parse(response)
    }
    return response?.result || response || {}
  } catch {
    return {}
  }
}

// ─── Markdown Renderer ───
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

// ─── Severity / Priority Color Helper ───
function severityColor(severity: string): string {
  const s = (severity ?? '').toLowerCase()
  if (s === 'high' || s === 'critical') return 'bg-red-100 text-red-700 border-red-200'
  if (s === 'medium' || s === 'moderate') return 'bg-yellow-100 text-yellow-700 border-yellow-200'
  if (s === 'low') return 'bg-green-100 text-green-700 border-green-200'
  return 'bg-muted text-muted-foreground'
}

function priorityColor(priority: string): string {
  const p = (priority ?? '').toLowerCase()
  if (p === 'high' || p === 'critical') return 'bg-red-100 text-red-700 border-red-200'
  if (p === 'medium') return 'bg-amber-100 text-amber-700 border-amber-200'
  if (p === 'low') return 'bg-emerald-100 text-emerald-700 border-emerald-200'
  return 'bg-muted text-muted-foreground'
}

// ─── Sample Data ───
const SAMPLE_CONTENT: ContentResponse = {
  content_type: 'Blog Post',
  title: '10 Proven Strategies to Boost Your SaaS Conversion Rate in 2025',
  meta_description: 'Discover 10 data-driven strategies to increase your SaaS conversion rate. Learn from industry leaders and implement proven tactics for measurable growth.',
  content: '# 10 Proven Strategies to Boost Your SaaS Conversion Rate in 2025\n\nIn the competitive landscape of SaaS, conversion rate optimization is not just a nice-to-have -- it is the difference between sustainable growth and stagnation.\n\n## 1. Optimize Your Onboarding Flow\n\nA streamlined onboarding experience can increase trial-to-paid conversions by up to **40%**. Focus on delivering value within the first five minutes of signup.\n\n## 2. Implement Behavioral Email Sequences\n\nTriggered emails based on user actions see **3x higher engagement** than batch-and-blast campaigns.\n\n## 3. Leverage Social Proof\n\n- Display real-time customer counts\n- Feature case studies with measurable results\n- Showcase industry-specific testimonials\n\n## 4. A/B Test Your Pricing Page\n\nYour pricing page is your most critical conversion point. Test different layouts, anchoring strategies, and feature presentations.\n\n## 5. Reduce Friction in Signup\n\nEvery additional form field reduces conversions by **11%**. Only ask for what you truly need at signup.',
  keywords_used: ['SaaS conversion rate', 'conversion optimization', 'onboarding flow', 'A/B testing pricing', 'behavioral emails', 'social proof SaaS'],
  seo_score: 87,
  word_count: 1842,
  seo_insights: {
    top_keywords: [
      { keyword: 'SaaS conversion rate', volume: '2,400/mo', difficulty: 'Medium' },
      { keyword: 'conversion rate optimization SaaS', volume: '1,800/mo', difficulty: 'High' },
      { keyword: 'improve trial to paid conversion', volume: '880/mo', difficulty: 'Low' },
    ],
    competitor_gaps: [
      'No competitor covers behavioral email best practices for SaaS specifically',
      'Limited content on mobile-first onboarding optimization',
      'Opportunity to rank for "SaaS pricing page best practices"',
    ],
    search_intent: 'Informational with transactional undertone -- users seeking actionable strategies',
    backlink_opportunities: [
      'Guest post on SaaStr blog',
      'Contribute to Product-Led Growth Collective',
      'Partner with CRO tool vendors for co-marketing',
    ],
  },
  suggestions: [
    'Add more specific data points and case study references',
    'Include a downloadable CRO checklist as a lead magnet',
    'Add internal links to related product features',
  ],
  summary: 'Comprehensive blog post covering 10 actionable strategies for SaaS conversion optimization, targeting medium-competition keywords with strong commercial intent.',
}

const SAMPLE_SEO: SeoAuditResponse = {
  executive_summary: 'The domain shows moderate SEO health with significant opportunities in content marketing and backlink acquisition. Technical foundation is solid but several on-page optimization gaps exist that can be addressed with focused effort.',
  keyword_opportunities: [
    { keyword: 'marketing automation tools', search_volume: '12,100/mo', difficulty: 'High', priority: 'High', estimated_traffic: '1,200 visits/mo' },
    { keyword: 'email marketing best practices 2025', search_volume: '6,600/mo', difficulty: 'Medium', priority: 'High', estimated_traffic: '800 visits/mo' },
    { keyword: 'content marketing ROI calculator', search_volume: '3,200/mo', difficulty: 'Low', priority: 'Medium', estimated_traffic: '450 visits/mo' },
    { keyword: 'social media scheduling tools comparison', search_volume: '4,400/mo', difficulty: 'Medium', priority: 'Medium', estimated_traffic: '550 visits/mo' },
  ],
  competitor_analysis: [
    { name: 'HubSpot', domain: 'hubspot.com', strengths: ['Massive content library', 'Strong domain authority (93)', 'Comprehensive tool integrations'], weaknesses: ['Content can feel generic', 'Slow page load times'], estimated_traffic: '38M visits/mo' },
    { name: 'Mailchimp', domain: 'mailchimp.com', strengths: ['Strong brand recognition', 'Excellent landing pages'], weaknesses: ['Limited advanced SEO content', 'Fewer backlinks in email niche'], estimated_traffic: '12M visits/mo' },
  ],
  backlink_analysis: {
    current_profile: 'Domain has 1,247 referring domains with DA 45. 68% of backlinks are from relevant industry sources. Link velocity has increased 15% over the last quarter.',
    opportunities: [
      { source: 'MarketingProfs.com', authority: 'DA 78', relevance: 'High' },
      { source: 'ContentMarketingInstitute.com', authority: 'DA 82', relevance: 'High' },
      { source: 'SearchEngineJournal.com', authority: 'DA 91', relevance: 'Medium' },
    ],
  },
  content_gaps: [
    { topic: 'AI-powered content creation workflow', priority: 'High', recommended_content_type: 'Pillar Page', estimated_impact: 'High' },
    { topic: 'Marketing attribution models comparison', priority: 'Medium', recommended_content_type: 'Blog Post', estimated_impact: 'Medium' },
    { topic: 'B2B lead scoring frameworks', priority: 'Medium', recommended_content_type: 'Guide', estimated_impact: 'High' },
  ],
  technical_issues: [
    { issue: 'Missing alt tags on 23% of images', severity: 'Medium', recommendation: 'Add descriptive alt tags to all product and blog images' },
    { issue: 'Core Web Vitals: LCP exceeds 2.5s on mobile', severity: 'High', recommendation: 'Optimize hero images and implement lazy loading' },
    { issue: 'Duplicate meta descriptions on 12 pages', severity: 'Low', recommendation: 'Create unique meta descriptions for each page' },
  ],
  action_plan: [
    { action: 'Fix Core Web Vitals issues on mobile', priority: 'High', effort: 'Medium', impact: 'High' },
    { action: 'Create pillar content for AI marketing workflows', priority: 'High', effort: 'High', impact: 'High' },
    { action: 'Acquire 5 backlinks from DA 70+ domains', priority: 'Medium', effort: 'High', impact: 'Medium' },
    { action: 'Optimize all image alt tags', priority: 'Medium', effort: 'Low', impact: 'Medium' },
  ],
  overall_score: 72,
}

const SAMPLE_HISTORY: HistoryItem[] = [
  { id: '1', type: 'content', summary: 'Blog Post: SaaS Conversion Strategies', timestamp: '2025-02-20T14:30:00Z' },
  { id: '2', type: 'graphic', summary: 'Social Post: Product Launch Banner', timestamp: '2025-02-19T10:15:00Z' },
  { id: '3', type: 'seo', summary: 'SEO Audit: acme-marketing.com', timestamp: '2025-02-18T16:45:00Z' },
  { id: '4', type: 'content', summary: 'Email Campaign: Re-engagement Series', timestamp: '2025-02-17T09:20:00Z' },
]

// ─── Error Boundary ───
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── Dashboard Screen ───
function DashboardScreen({
  onNavigate,
  history,
  totalGenerations,
  showSample,
}: {
  onNavigate: (tab: string) => void
  history: HistoryItem[]
  totalGenerations: number
  showSample: boolean
}) {
  const displayHistory = showSample && history.length === 0 ? SAMPLE_HISTORY : history

  return (
    <div className="space-y-6">
      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-gradient-to-br from-purple-500/10 to-purple-600/5 border-purple-200/50">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <FiZap className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{showSample ? 47 : totalGenerations}</p>
              <p className="text-xs text-muted-foreground">Total Generations</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-violet-500/10 to-violet-600/5 border-violet-200/50">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-purple-500/10 flex items-center justify-center">
              <FiFileText className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{showSample ? 23 : 0}</p>
              <p className="text-xs text-muted-foreground">Content Pieces</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-fuchsia-500/10 to-fuchsia-600/5 border-fuchsia-200/50">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-fuchsia-500/10 flex items-center justify-center">
              <FiImage className="h-5 w-5 text-fuchsia-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{showSample ? 18 : 0}</p>
              <p className="text-xs text-muted-foreground">Graphics Created</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Workspace Cards */}
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="group hover:shadow-lg transition-all duration-300 hover:border-primary/30 cursor-pointer" onClick={() => onNavigate('content')}>
            <CardContent className="p-6 flex flex-col items-center text-center space-y-3">
              <div className="h-14 w-14 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                <FiFileText className="h-7 w-7 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Content Studio</h3>
                <p className="text-xs text-muted-foreground mt-1">SEO-optimized blog posts, emails, and social content</p>
              </div>
              <Button size="sm" variant="outline" className="mt-2 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                Open Studio <FiChevronRight className="ml-1 h-3 w-3" />
              </Button>
            </CardContent>
          </Card>

          <Card className="group hover:shadow-lg transition-all duration-300 hover:border-purple-400/30 cursor-pointer" onClick={() => onNavigate('graphics')}>
            <CardContent className="p-6 flex flex-col items-center text-center space-y-3">
              <div className="h-14 w-14 rounded-xl bg-purple-500/10 flex items-center justify-center group-hover:bg-purple-500/20 transition-colors">
                <FiImage className="h-7 w-7 text-purple-600" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Graphics Studio</h3>
                <p className="text-xs text-muted-foreground mt-1">Marketing banners, social visuals, and hero images</p>
              </div>
              <Button size="sm" variant="outline" className="mt-2 group-hover:bg-purple-600 group-hover:text-white transition-colors">
                Open Studio <FiChevronRight className="ml-1 h-3 w-3" />
              </Button>
            </CardContent>
          </Card>

          <Card className="group hover:shadow-lg transition-all duration-300 hover:border-fuchsia-400/30 cursor-pointer" onClick={() => onNavigate('seo')}>
            <CardContent className="p-6 flex flex-col items-center text-center space-y-3">
              <div className="h-14 w-14 rounded-xl bg-fuchsia-500/10 flex items-center justify-center group-hover:bg-fuchsia-500/20 transition-colors">
                <FiSearch className="h-7 w-7 text-fuchsia-600" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">SEO Dashboard</h3>
                <p className="text-xs text-muted-foreground mt-1">Comprehensive audits, keyword research, and competitor analysis</p>
              </div>
              <Button size="sm" variant="outline" className="mt-2 group-hover:bg-fuchsia-600 group-hover:text-white transition-colors">
                Open Dashboard <FiChevronRight className="ml-1 h-3 w-3" />
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Activity Sidebar */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <FiClock className="h-4 w-4 text-muted-foreground" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            {displayHistory.length === 0 ? (
              <div className="text-center py-8">
                <FiClock className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No activity yet</p>
                <p className="text-xs text-muted-foreground/70 mt-1">Your generations will appear here</p>
              </div>
            ) : (
              <ScrollArea className="h-[280px]">
                <div className="space-y-2">
                  {displayHistory.map((item) => (
                    <div key={item.id} className="flex items-start gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="h-7 w-7 rounded-md bg-muted flex items-center justify-center flex-shrink-0 mt-0.5">
                        {item.type === 'content' && <FiFileText className="h-3.5 w-3.5 text-primary" />}
                        {item.type === 'graphic' && <FiImage className="h-3.5 w-3.5 text-purple-600" />}
                        {item.type === 'seo' && <FiSearch className="h-3.5 w-3.5 text-fuchsia-600" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-foreground truncate">{item.summary}</p>
                        <p className="text-[10px] text-muted-foreground mt-0.5">
                          {new Date(item.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

// ─── Content Studio Screen ───
function ContentStudioScreen({
  showSample,
  addHistory,
  setActiveAgent,
}: {
  showSample: boolean
  addHistory: (item: Omit<HistoryItem, 'id' | 'timestamp'>) => void
  setActiveAgent: (id: string | null) => void
}) {
  const [contentType, setContentType] = useState<string>('Blog Post')
  const [topic, setTopic] = useState('')
  const [audience, setAudience] = useState('')
  const [tone, setTone] = useState('Professional')
  const [keywords, setKeywords] = useState('')
  const [wordCount, setWordCount] = useState([1200])
  const [loading, setLoading] = useState(false)
  const [loadingPhase, setLoadingPhase] = useState('')
  const [result, setResult] = useState<ContentResponse | null>(showSample ? SAMPLE_CONTENT : null)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [outputTab, setOutputTab] = useState('content')

  useEffect(() => {
    if (showSample && !result) {
      setResult(SAMPLE_CONTENT)
    }
  }, [showSample, result])

  const handleGenerate = async () => {
    if (!topic.trim()) {
      setError('Please enter a topic')
      return
    }
    setLoading(true)
    setError(null)
    setResult(null)
    setActiveAgent(CONTENT_COORDINATOR_ID)

    setLoadingPhase('Analyzing SEO landscape...')
    const phaseTimer = setTimeout(() => {
      setLoadingPhase('Writing optimized content...')
    }, 8000)

    try {
      const message = `Create a ${contentType} about "${topic.trim()}"${audience ? ` targeting ${audience}` : ''}. Tone: ${tone}. ${keywords ? `Focus keywords: ${keywords}.` : ''} Target word count: ~${wordCount[0]} words.`
      const res = await callAIAgent(message, CONTENT_COORDINATOR_ID)

      clearTimeout(phaseTimer)

      if (res.success) {
        const data = parseResponse(res)
        setResult({
          content_type: data?.content_type ?? contentType,
          title: data?.title ?? 'Generated Content',
          meta_description: data?.meta_description ?? '',
          content: data?.content ?? '',
          keywords_used: Array.isArray(data?.keywords_used) ? data.keywords_used : [],
          seo_score: typeof data?.seo_score === 'number' ? data.seo_score : 0,
          word_count: typeof data?.word_count === 'number' ? data.word_count : 0,
          seo_insights: {
            top_keywords: Array.isArray(data?.seo_insights?.top_keywords) ? data.seo_insights.top_keywords : [],
            competitor_gaps: Array.isArray(data?.seo_insights?.competitor_gaps) ? data.seo_insights.competitor_gaps : [],
            search_intent: data?.seo_insights?.search_intent ?? '',
            backlink_opportunities: Array.isArray(data?.seo_insights?.backlink_opportunities) ? data.seo_insights.backlink_opportunities : [],
          },
          suggestions: Array.isArray(data?.suggestions) ? data.suggestions : [],
          summary: data?.summary ?? '',
        })
        addHistory({ type: 'content', summary: `${contentType}: ${data?.title ?? topic}` })
      } else {
        setError(res.error ?? 'Failed to generate content. Please try again.')
      }
    } catch {
      clearTimeout(phaseTimer)
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setLoading(false)
      setActiveAgent(null)
      setLoadingPhase('')
    }
  }

  const handleCopy = async () => {
    if (!result) return
    const text = `# ${result.title}\n\n${result.meta_description}\n\n${result.content}`
    const success = await copyToClipboard(text)
    if (success) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const contentTypes = ['Blog Post', 'Social Media', 'Email Campaign']

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      {/* Left Panel - Input Form */}
      <div className="lg:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <FiFileText className="h-4 w-4 text-primary" />
              Content Brief
            </CardTitle>
            <CardDescription className="text-xs">Configure your content generation settings</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Content Type Selector */}
            <div className="space-y-2">
              <Label className="text-xs font-medium">Content Type</Label>
              <div className="flex gap-2 flex-wrap">
                {contentTypes.map((ct) => (
                  <button
                    key={ct}
                    onClick={() => setContentType(ct)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-all ${contentType === ct ? 'bg-primary text-primary-foreground border-primary' : 'bg-background text-foreground border-border hover:border-primary/40'}`}
                  >
                    {ct}
                  </button>
                ))}
              </div>
            </div>

            {/* Topic */}
            <div className="space-y-2">
              <Label htmlFor="topic" className="text-xs font-medium">Topic *</Label>
              <Input
                id="topic"
                placeholder="e.g., SaaS conversion optimization strategies"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
              />
            </div>

            {/* Target Audience */}
            <div className="space-y-2">
              <Label htmlFor="audience" className="text-xs font-medium">
                <span className="flex items-center gap-1"><FiTarget className="h-3 w-3" /> Target Audience</span>
              </Label>
              <Input
                id="audience"
                placeholder="e.g., SaaS founders and growth marketers"
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
              />
            </div>

            {/* Tone */}
            <div className="space-y-2">
              <Label className="text-xs font-medium">Tone</Label>
              <Select value={tone} onValueChange={setTone}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Professional">Professional</SelectItem>
                  <SelectItem value="Casual">Casual</SelectItem>
                  <SelectItem value="Persuasive">Persuasive</SelectItem>
                  <SelectItem value="Educational">Educational</SelectItem>
                  <SelectItem value="Friendly">Friendly</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Keywords */}
            <div className="space-y-2">
              <Label htmlFor="keywords" className="text-xs font-medium">Keywords (optional, comma-separated)</Label>
              <Textarea
                id="keywords"
                placeholder="e.g., conversion rate, SaaS growth, onboarding"
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                rows={2}
              />
            </div>

            {/* Word Count */}
            <div className="space-y-2">
              <Label className="text-xs font-medium">Word Count: {wordCount[0]}</Label>
              <Slider
                min={300}
                max={3000}
                step={100}
                value={wordCount}
                onValueChange={setWordCount}
              />
              <div className="flex justify-between text-[10px] text-muted-foreground">
                <span>300</span>
                <span>3000</span>
              </div>
            </div>

            {/* Generate Button */}
            <Button
              onClick={handleGenerate}
              disabled={loading || !topic.trim()}
              className="w-full bg-primary hover:bg-primary/90"
            >
              {loading ? (
                <>
                  <FiLoader className="mr-2 h-4 w-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <FiZap className="mr-2 h-4 w-4" />
                  Generate Content
                </>
              )}
            </Button>

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
                <FiAlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                <div>
                  <p>{error}</p>
                  <button onClick={handleGenerate} className="text-red-800 underline mt-1 text-[10px]">Try again</button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Right Panel - Output */}
      <div className="lg:col-span-3">
        {loading && (
          <Card>
            <CardContent className="p-12 flex flex-col items-center justify-center">
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <FiLoader className="h-6 w-6 text-primary animate-spin" />
              </div>
              <p className="text-sm font-medium text-foreground">{loadingPhase || 'Generating...'}</p>
              <p className="text-xs text-muted-foreground mt-1">This may take a minute</p>
              <div className="w-48 mt-4">
                <Progress value={loadingPhase === 'Writing optimized content...' ? 65 : 30} className="h-1.5" />
              </div>
            </CardContent>
          </Card>
        )}

        {!loading && !result && (
          <Card>
            <CardContent className="p-12 flex flex-col items-center justify-center text-center">
              <div className="h-16 w-16 rounded-xl bg-muted flex items-center justify-center mb-4">
                <FiFileText className="h-8 w-8 text-muted-foreground/40" />
              </div>
              <h3 className="font-semibold text-foreground mb-1">No Content Yet</h3>
              <p className="text-sm text-muted-foreground max-w-xs">Fill in the brief on the left and click Generate to create SEO-optimized content</p>
            </CardContent>
          </Card>
        )}

        {!loading && result && (
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="text-[10px]">{result.content_type ?? 'Content'}</Badge>
                  {(result.word_count ?? 0) > 0 && (
                    <span className="text-[10px] text-muted-foreground">{result.word_count} words</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {(result.seo_score ?? 0) > 0 && (
                    <Badge className={`text-xs ${(result.seo_score ?? 0) >= 80 ? 'bg-emerald-100 text-emerald-700' : (result.seo_score ?? 0) >= 60 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>
                      SEO: {result.seo_score}/100
                    </Badge>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Tabs value={outputTab} onValueChange={setOutputTab}>
                <TabsList className="mb-4">
                  <TabsTrigger value="content" className="text-xs">Content</TabsTrigger>
                  <TabsTrigger value="seo" className="text-xs">SEO Insights</TabsTrigger>
                </TabsList>

                <TabsContent value="content">
                  <ScrollArea className="h-[480px] pr-4">
                    <div className="space-y-4">
                      {result.title && (
                        <h2 className="text-xl font-bold text-foreground">{result.title}</h2>
                      )}
                      {result.meta_description && (
                        <div className="p-3 bg-muted/50 rounded-lg border border-border">
                          <p className="text-[10px] uppercase font-semibold text-muted-foreground mb-1">Meta Description</p>
                          <p className="text-xs text-foreground">{result.meta_description}</p>
                        </div>
                      )}
                      <Separator />
                      <div className="prose prose-sm max-w-none">
                        {renderMarkdown(result.content ?? '')}
                      </div>
                      {Array.isArray(result.keywords_used) && result.keywords_used.length > 0 && (
                        <div className="pt-4 border-t border-border">
                          <p className="text-[10px] uppercase font-semibold text-muted-foreground mb-2">Keywords Used</p>
                          <div className="flex flex-wrap gap-1.5">
                            {result.keywords_used.map((kw, i) => (
                              <Badge key={i} variant="outline" className="text-[10px]">{kw}</Badge>
                            ))}
                          </div>
                        </div>
                      )}
                      {Array.isArray(result.suggestions) && result.suggestions.length > 0 && (
                        <div className="pt-4 border-t border-border">
                          <p className="text-[10px] uppercase font-semibold text-muted-foreground mb-2">Suggestions</p>
                          <ul className="space-y-1.5">
                            {result.suggestions.map((s, i) => (
                              <li key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                                <FiCheckCircle className="h-3.5 w-3.5 text-emerald-500 mt-0.5 flex-shrink-0" />
                                {s}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {result.summary && (
                        <div className="pt-4 border-t border-border">
                          <p className="text-[10px] uppercase font-semibold text-muted-foreground mb-2">Summary</p>
                          <p className="text-xs text-muted-foreground">{result.summary}</p>
                        </div>
                      )}
                    </div>
                  </ScrollArea>
                </TabsContent>

                <TabsContent value="seo">
                  <ScrollArea className="h-[480px] pr-4">
                    <div className="space-y-5">
                      {/* SEO Score */}
                      {(result.seo_score ?? 0) > 0 && (
                        <div className="flex items-center gap-4 p-4 bg-muted/50 rounded-lg">
                          <div className={`h-16 w-16 rounded-full flex items-center justify-center text-lg font-bold ${(result.seo_score ?? 0) >= 80 ? 'bg-emerald-100 text-emerald-700' : (result.seo_score ?? 0) >= 60 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>
                            {result.seo_score}
                          </div>
                          <div>
                            <p className="font-semibold text-sm text-foreground">SEO Score</p>
                            <p className="text-xs text-muted-foreground">
                              {(result.seo_score ?? 0) >= 80 ? 'Excellent optimization' : (result.seo_score ?? 0) >= 60 ? 'Good, with room for improvement' : 'Needs improvement'}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Top Keywords */}
                      {Array.isArray(result.seo_insights?.top_keywords) && result.seo_insights.top_keywords.length > 0 && (
                        <div>
                          <h4 className="text-xs font-semibold text-foreground mb-2 flex items-center gap-1.5">
                            <FiTrendingUp className="h-3.5 w-3.5 text-primary" /> Top Keywords
                          </h4>
                          <div className="space-y-2">
                            {result.seo_insights.top_keywords.map((kw, i) => (
                              <div key={i} className="flex items-center justify-between p-2.5 bg-background rounded-lg border border-border">
                                <span className="text-xs font-medium text-foreground">{kw?.keyword ?? ''}</span>
                                <div className="flex items-center gap-2">
                                  <Badge variant="outline" className="text-[10px]">{kw?.volume ?? ''}</Badge>
                                  <Badge className={`text-[10px] ${(kw?.difficulty ?? '').toLowerCase() === 'low' ? 'bg-emerald-100 text-emerald-700' : (kw?.difficulty ?? '').toLowerCase() === 'high' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
                                    {kw?.difficulty ?? ''}
                                  </Badge>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Search Intent */}
                      {result.seo_insights?.search_intent && (
                        <div>
                          <h4 className="text-xs font-semibold text-foreground mb-2 flex items-center gap-1.5">
                            <FiTarget className="h-3.5 w-3.5 text-primary" /> Search Intent
                          </h4>
                          <p className="text-xs text-muted-foreground p-3 bg-background rounded-lg border border-border">{result.seo_insights.search_intent}</p>
                        </div>
                      )}

                      {/* Competitor Gaps */}
                      {Array.isArray(result.seo_insights?.competitor_gaps) && result.seo_insights.competitor_gaps.length > 0 && (
                        <div>
                          <h4 className="text-xs font-semibold text-foreground mb-2 flex items-center gap-1.5">
                            <FiBarChart2 className="h-3.5 w-3.5 text-primary" /> Competitor Gaps
                          </h4>
                          <ul className="space-y-1.5">
                            {result.seo_insights.competitor_gaps.map((gap, i) => (
                              <li key={i} className="flex items-start gap-2 text-xs text-muted-foreground p-2 bg-background rounded-lg border border-border">
                                <FiChevronRight className="h-3.5 w-3.5 text-primary mt-0.5 flex-shrink-0" />
                                {gap}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Backlink Opportunities */}
                      {Array.isArray(result.seo_insights?.backlink_opportunities) && result.seo_insights.backlink_opportunities.length > 0 && (
                        <div>
                          <h4 className="text-xs font-semibold text-foreground mb-2 flex items-center gap-1.5">
                            <FiLink className="h-3.5 w-3.5 text-primary" /> Backlink Opportunities
                          </h4>
                          <ul className="space-y-1.5">
                            {result.seo_insights.backlink_opportunities.map((link, i) => (
                              <li key={i} className="flex items-start gap-2 text-xs text-muted-foreground p-2 bg-background rounded-lg border border-border">
                                <FiExternalLink className="h-3.5 w-3.5 text-primary mt-0.5 flex-shrink-0" />
                                {link}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </ScrollArea>
                </TabsContent>
              </Tabs>

              {/* Action Bar */}
              <div className="flex items-center gap-2 mt-4 pt-4 border-t border-border">
                <Button variant="outline" size="sm" onClick={handleCopy} className="text-xs">
                  {copied ? <FiCheckCircle className="mr-1.5 h-3.5 w-3.5 text-emerald-500" /> : <FiCopy className="mr-1.5 h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </Button>
                <Button variant="outline" size="sm" onClick={handleGenerate} disabled={loading || !topic.trim()} className="text-xs">
                  <FiRefreshCw className="mr-1.5 h-3.5 w-3.5" />
                  Regenerate
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}

// ─── Graphics Studio Screen ───
function GraphicsStudioScreen({
  showSample,
  addHistory,
  setActiveAgent,
}: {
  showSample: boolean
  addHistory: (item: Omit<HistoryItem, 'id' | 'timestamp'>) => void
  setActiveAgent: (id: string | null) => void
}) {
  const [prompt, setPrompt] = useState('')
  const [format, setFormat] = useState('Banner')
  const [context, setContext] = useState('')
  const [loading, setLoading] = useState(false)
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [graphicData, setGraphicData] = useState<GraphicResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  const formats = ['Banner', 'Social Post', 'Hero Image', 'Email Header']

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError('Please describe the graphic you want')
      return
    }
    setLoading(true)
    setError(null)
    setImageUrl(null)
    setGraphicData(null)
    setActiveAgent(GRAPHIC_AGENT_ID)

    try {
      const message = `Generate a ${format} graphic: ${prompt.trim()}${context ? `. Content context: ${context}` : ''}`
      const res = await callAIAgent(message, GRAPHIC_AGENT_ID)

      if (res.success) {
        const data = parseResponse(res)
        setGraphicData({
          prompt_used: data?.prompt_used ?? '',
          format: data?.format ?? format,
          description: data?.description ?? '',
          design_notes: data?.design_notes ?? '',
        })

        // Extract image from module_outputs at TOP LEVEL
        const files = Array.isArray(res?.module_outputs?.artifact_files)
          ? res.module_outputs.artifact_files
          : []
        const url = files[0]?.file_url ?? ''
        if (url) {
          setImageUrl(url)
        }

        addHistory({ type: 'graphic', summary: `${format}: ${prompt.trim().substring(0, 40)}` })
      } else {
        setError(res.error ?? 'Failed to generate graphic. Please try again.')
      }
    } catch {
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setLoading(false)
      setActiveAgent(null)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Input Form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <FiImage className="h-4 w-4 text-purple-600" />
            Graphic Generation
          </CardTitle>
          <CardDescription className="text-xs">Describe the marketing graphic you want to create</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Visual Prompt */}
          <div className="space-y-2">
            <Label htmlFor="graphic-prompt" className="text-xs font-medium">Visual Prompt *</Label>
            <Textarea
              id="graphic-prompt"
              placeholder="Describe the marketing graphic you want... e.g., A modern minimalist banner for a SaaS product launch featuring abstract geometric shapes in purple and blue gradient"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={3}
            />
          </div>

          {/* Format Selector */}
          <div className="space-y-2">
            <Label className="text-xs font-medium">Format</Label>
            <div className="flex gap-2 flex-wrap">
              {formats.map((f) => (
                <button
                  key={f}
                  onClick={() => setFormat(f)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-all ${format === f ? 'bg-purple-600 text-white border-purple-600' : 'bg-background text-foreground border-border hover:border-purple-400/40'}`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {/* Optional Context */}
          <div className="space-y-2">
            <Label htmlFor="graphic-context" className="text-xs font-medium">Content Context (optional)</Label>
            <Textarea
              id="graphic-context"
              placeholder="Paste content context for visual alignment..."
              value={context}
              onChange={(e) => setContext(e.target.value)}
              rows={2}
            />
          </div>

          {/* Generate Button */}
          <Button
            onClick={handleGenerate}
            disabled={loading || !prompt.trim()}
            className="w-full bg-purple-600 hover:bg-purple-700 text-white"
          >
            {loading ? (
              <>
                <FiLoader className="mr-2 h-4 w-4 animate-spin" />
                Generating Graphic...
              </>
            ) : (
              <>
                <FiImage className="mr-2 h-4 w-4" />
                Generate Graphic
              </>
            )}
          </Button>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
              <FiAlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" />
              <div>
                <p>{error}</p>
                <button onClick={handleGenerate} className="text-red-800 underline mt-1 text-[10px]">Try again</button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Loading State */}
      {loading && (
        <Card>
          <CardContent className="p-12 flex flex-col items-center justify-center">
            <div className="h-12 w-12 rounded-full bg-purple-100 flex items-center justify-center mb-4">
              <FiLoader className="h-6 w-6 text-purple-600 animate-spin" />
            </div>
            <p className="text-sm font-medium text-foreground">Creating your graphic...</p>
            <p className="text-xs text-muted-foreground mt-1">This may take a moment</p>
          </CardContent>
        </Card>
      )}

      {/* Output Area */}
      {!loading && (imageUrl || graphicData) && (
        <Card>
          <CardContent className="p-6 space-y-4">
            {/* Generated Image */}
            {imageUrl && (
              <div className="rounded-lg overflow-hidden border border-border bg-muted/30">
                <img
                  src={imageUrl}
                  alt={graphicData?.description ?? 'Generated marketing graphic'}
                  className="w-full h-auto object-contain max-h-[500px]"
                />
              </div>
            )}

            {/* Graphic Metadata */}
            {graphicData && (
              <div className="space-y-3">
                {graphicData.format && (
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="text-[10px]">{graphicData.format}</Badge>
                  </div>
                )}
                {graphicData.description && (
                  <div>
                    <p className="text-[10px] uppercase font-semibold text-muted-foreground mb-1">Description</p>
                    <p className="text-xs text-foreground">{graphicData.description}</p>
                  </div>
                )}
                {graphicData.design_notes && (
                  <div>
                    <p className="text-[10px] uppercase font-semibold text-muted-foreground mb-1">Design Notes</p>
                    <div className="text-xs text-muted-foreground">{renderMarkdown(graphicData.design_notes)}</div>
                  </div>
                )}
                {graphicData.prompt_used && (
                  <div>
                    <p className="text-[10px] uppercase font-semibold text-muted-foreground mb-1">Prompt Used</p>
                    <p className="text-xs text-muted-foreground italic">{graphicData.prompt_used}</p>
                  </div>
                )}
              </div>
            )}

            {/* Action Bar */}
            <div className="flex items-center gap-2 pt-3 border-t border-border">
              {imageUrl && (
                <Button variant="outline" size="sm" asChild className="text-xs">
                  <a href={imageUrl} target="_blank" rel="noopener noreferrer">
                    <FiDownload className="mr-1.5 h-3.5 w-3.5" />
                    Download
                  </a>
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={handleGenerate} disabled={loading || !prompt.trim()} className="text-xs">
                <FiRefreshCw className="mr-1.5 h-3.5 w-3.5" />
                Regenerate
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Empty State */}
      {!loading && !imageUrl && !graphicData && (
        <Card>
          <CardContent className="p-12 flex flex-col items-center justify-center text-center">
            <div className="h-16 w-16 rounded-xl bg-muted flex items-center justify-center mb-4">
              <FiImage className="h-8 w-8 text-muted-foreground/40" />
            </div>
            <h3 className="font-semibold text-foreground mb-1">No Graphic Yet</h3>
            <p className="text-sm text-muted-foreground max-w-xs">Describe your desired graphic above and click Generate</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// ─── SEO Dashboard Screen ───
function SeoDashboardScreen({
  showSample,
  addHistory,
  setActiveAgent,
}: {
  showSample: boolean
  addHistory: (item: Omit<HistoryItem, 'id' | 'timestamp'>) => void
  setActiveAgent: (id: string | null) => void
}) {
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<SeoAuditResponse | null>(showSample ? SAMPLE_SEO : null)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [expandedCompetitor, setExpandedCompetitor] = useState<number | null>(null)

  useEffect(() => {
    if (showSample && !result) {
      setResult(SAMPLE_SEO)
    }
  }, [showSample, result])

  const handleAudit = async () => {
    if (!query.trim()) {
      setError('Please enter a URL or topic')
      return
    }
    setLoading(true)
    setError(null)
    setResult(null)
    setActiveAgent(SEO_AUDIT_AGENT_ID)

    try {
      const message = `Perform a comprehensive SEO audit for: ${query.trim()}`
      const res = await callAIAgent(message, SEO_AUDIT_AGENT_ID)

      if (res.success) {
        const data = parseResponse(res)
        setResult({
          executive_summary: data?.executive_summary ?? '',
          keyword_opportunities: Array.isArray(data?.keyword_opportunities) ? data.keyword_opportunities : [],
          competitor_analysis: Array.isArray(data?.competitor_analysis) ? data.competitor_analysis : [],
          backlink_analysis: {
            current_profile: data?.backlink_analysis?.current_profile ?? '',
            opportunities: Array.isArray(data?.backlink_analysis?.opportunities) ? data.backlink_analysis.opportunities : [],
          },
          content_gaps: Array.isArray(data?.content_gaps) ? data.content_gaps : [],
          technical_issues: Array.isArray(data?.technical_issues) ? data.technical_issues : [],
          action_plan: Array.isArray(data?.action_plan) ? data.action_plan : [],
          overall_score: typeof data?.overall_score === 'number' ? data.overall_score : 0,
        })
        addHistory({ type: 'seo', summary: `SEO Audit: ${query.trim().substring(0, 40)}` })
      } else {
        setError(res.error ?? 'Failed to run SEO audit. Please try again.')
      }
    } catch {
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setLoading(false)
      setActiveAgent(null)
    }
  }

  const handleExport = async () => {
    if (!result) return
    const lines: string[] = [
      'SEO AUDIT REPORT',
      '================',
      `Overall Score: ${result.overall_score}/100`,
      '',
      'EXECUTIVE SUMMARY',
      result.executive_summary,
      '',
      'KEYWORD OPPORTUNITIES',
      ...(Array.isArray(result.keyword_opportunities) ? result.keyword_opportunities.map(k => `- ${k?.keyword ?? ''} | Volume: ${k?.search_volume ?? ''} | Difficulty: ${k?.difficulty ?? ''} | Priority: ${k?.priority ?? ''}`) : []),
      '',
      'COMPETITOR ANALYSIS',
      ...(Array.isArray(result.competitor_analysis) ? result.competitor_analysis.map(c => `- ${c?.name ?? ''} (${c?.domain ?? ''}) | Traffic: ${c?.estimated_traffic ?? ''}`) : []),
      '',
      'BACKLINK ANALYSIS',
      `Profile: ${result.backlink_analysis?.current_profile ?? ''}`,
      ...(Array.isArray(result.backlink_analysis?.opportunities) ? result.backlink_analysis.opportunities.map(b => `- ${b?.source ?? ''} | Authority: ${b?.authority ?? ''} | Relevance: ${b?.relevance ?? ''}`) : []),
      '',
      'CONTENT GAPS',
      ...(Array.isArray(result.content_gaps) ? result.content_gaps.map(g => `- ${g?.topic ?? ''} | Priority: ${g?.priority ?? ''} | Type: ${g?.recommended_content_type ?? ''} | Impact: ${g?.estimated_impact ?? ''}`) : []),
      '',
      'TECHNICAL ISSUES',
      ...(Array.isArray(result.technical_issues) ? result.technical_issues.map(t => `- [${t?.severity ?? ''}] ${t?.issue ?? ''}: ${t?.recommendation ?? ''}`) : []),
      '',
      'ACTION PLAN',
      ...(Array.isArray(result.action_plan) ? result.action_plan.map((a, i) => `${i + 1}. ${a?.action ?? ''} | Priority: ${a?.priority ?? ''} | Effort: ${a?.effort ?? ''} | Impact: ${a?.impact ?? ''}`) : []),
    ]
    const success = await copyToClipboard(lines.join('\n'))
    if (success) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="space-y-6">
      {/* Search Bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex gap-3 items-center flex-col sm:flex-row">
            <div className="flex-1 w-full">
              <Input
                placeholder="Enter a URL or topic to audit (e.g., acme-marketing.com or 'content marketing')"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAudit()}
                className="h-10"
              />
            </div>
            <Button
              onClick={handleAudit}
              disabled={loading || !query.trim()}
              className="bg-fuchsia-600 hover:bg-fuchsia-700 text-white h-10 px-6 w-full sm:w-auto"
            >
              {loading ? (
                <>
                  <FiLoader className="mr-2 h-4 w-4 animate-spin" />
                  Auditing...
                </>
              ) : (
                <>
                  <FiSearch className="mr-2 h-4 w-4" />
                  Run SEO Audit
                </>
              )}
            </Button>
          </div>
          {error && (
            <div className="mt-3 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
              <FiAlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" />
              <div>
                <p>{error}</p>
                <button onClick={handleAudit} className="text-red-800 underline mt-1 text-[10px]">Try again</button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Loading State */}
      {loading && (
        <Card>
          <CardContent className="p-12 flex flex-col items-center justify-center">
            <div className="h-12 w-12 rounded-full bg-fuchsia-100 flex items-center justify-center mb-4">
              <FiLoader className="h-6 w-6 text-fuchsia-600 animate-spin" />
            </div>
            <p className="text-sm font-medium text-foreground">Running comprehensive SEO audit...</p>
            <p className="text-xs text-muted-foreground mt-1">Analyzing keywords, competitors, backlinks, and more</p>
            <div className="w-48 mt-4">
              <Progress value={45} className="h-1.5" />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Empty State */}
      {!loading && !result && (
        <Card>
          <CardContent className="p-12 flex flex-col items-center justify-center text-center">
            <div className="h-16 w-16 rounded-xl bg-muted flex items-center justify-center mb-4">
              <FiSearch className="h-8 w-8 text-muted-foreground/40" />
            </div>
            <h3 className="font-semibold text-foreground mb-1">No Audit Yet</h3>
            <p className="text-sm text-muted-foreground max-w-xs">Enter a URL or topic above and click Run SEO Audit to generate a comprehensive report</p>
          </CardContent>
        </Card>
      )}

      {/* Results */}
      {!loading && result && (
        <div className="space-y-6">
          {/* Top Row: Score + Executive Summary */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Overall Score */}
            <Card className="md:col-span-1">
              <CardContent className="p-6 flex flex-col items-center justify-center text-center">
                <div className={`h-20 w-20 rounded-full flex items-center justify-center text-2xl font-bold border-4 ${(result.overall_score ?? 0) >= 80 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : (result.overall_score ?? 0) >= 60 ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
                  {result.overall_score ?? 0}
                </div>
                <p className="text-sm font-semibold text-foreground mt-3">Overall SEO Score</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">out of 100</p>
              </CardContent>
            </Card>

            {/* Executive Summary */}
            <Card className="md:col-span-3">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <FiBarChart2 className="h-4 w-4 text-fuchsia-600" />
                  Executive Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-sm text-muted-foreground">
                  {renderMarkdown(result.executive_summary ?? '')}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Keyword Opportunities */}
          {Array.isArray(result.keyword_opportunities) && result.keyword_opportunities.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <FiTrendingUp className="h-4 w-4 text-primary" />
                  Keyword Opportunities
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-2 px-3 font-semibold text-foreground">Keyword</th>
                        <th className="text-left py-2 px-3 font-semibold text-foreground">Volume</th>
                        <th className="text-left py-2 px-3 font-semibold text-foreground">Difficulty</th>
                        <th className="text-left py-2 px-3 font-semibold text-foreground">Priority</th>
                        <th className="text-left py-2 px-3 font-semibold text-foreground">Est. Traffic</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.keyword_opportunities.map((kw, i) => (
                        <tr key={i} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                          <td className="py-2.5 px-3 font-medium text-foreground">{kw?.keyword ?? ''}</td>
                          <td className="py-2.5 px-3 text-muted-foreground">{kw?.search_volume ?? ''}</td>
                          <td className="py-2.5 px-3">
                            <Badge className={`text-[10px] ${severityColor(kw?.difficulty ?? '')}`}>{kw?.difficulty ?? ''}</Badge>
                          </td>
                          <td className="py-2.5 px-3">
                            <Badge className={`text-[10px] ${priorityColor(kw?.priority ?? '')}`}>{kw?.priority ?? ''}</Badge>
                          </td>
                          <td className="py-2.5 px-3 text-muted-foreground">{kw?.estimated_traffic ?? ''}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Competitor Analysis */}
          {Array.isArray(result.competitor_analysis) && result.competitor_analysis.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <FiGlobe className="h-4 w-4 text-primary" />
                  Competitor Analysis
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {result.competitor_analysis.map((comp, i) => (
                  <div key={i} className="border border-border rounded-lg overflow-hidden">
                    <button
                      onClick={() => setExpandedCompetitor(expandedCompetitor === i ? null : i)}
                      className="w-full flex items-center justify-between p-3 hover:bg-muted/30 transition-colors text-left"
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                          {(comp?.name ?? '?')[0]}
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-foreground">{comp?.name ?? ''}</p>
                          <p className="text-[10px] text-muted-foreground">{comp?.domain ?? ''}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {comp?.estimated_traffic && (
                          <span className="text-[10px] text-muted-foreground">{comp.estimated_traffic}</span>
                        )}
                        {expandedCompetitor === i ? <FiChevronUp className="h-4 w-4 text-muted-foreground" /> : <FiChevronDown className="h-4 w-4 text-muted-foreground" />}
                      </div>
                    </button>
                    {expandedCompetitor === i && (
                      <div className="px-3 pb-3 pt-1 border-t border-border bg-muted/20">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div>
                            <p className="text-[10px] uppercase font-semibold text-emerald-600 mb-1.5">Strengths</p>
                            <ul className="space-y-1">
                              {Array.isArray(comp?.strengths) && comp.strengths.map((s, j) => (
                                <li key={j} className="text-xs text-muted-foreground flex items-start gap-1.5">
                                  <FiCheckCircle className="h-3 w-3 text-emerald-500 mt-0.5 flex-shrink-0" />
                                  {s}
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <p className="text-[10px] uppercase font-semibold text-red-600 mb-1.5">Weaknesses</p>
                            <ul className="space-y-1">
                              {Array.isArray(comp?.weaknesses) && comp.weaknesses.map((w, j) => (
                                <li key={j} className="text-xs text-muted-foreground flex items-start gap-1.5">
                                  <FiAlertTriangle className="h-3 w-3 text-red-400 mt-0.5 flex-shrink-0" />
                                  {w}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Backlink Analysis & Content Gaps */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Backlink Analysis */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <FiLink className="h-4 w-4 text-primary" />
                  Backlink Analysis
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {result.backlink_analysis?.current_profile && (
                  <div className="p-3 bg-muted/50 rounded-lg text-xs text-muted-foreground">
                    {result.backlink_analysis.current_profile}
                  </div>
                )}
                {Array.isArray(result.backlink_analysis?.opportunities) && result.backlink_analysis.opportunities.length > 0 && (
                  <div>
                    <p className="text-[10px] uppercase font-semibold text-muted-foreground mb-2">Opportunities</p>
                    <div className="space-y-2">
                      {result.backlink_analysis.opportunities.map((b, i) => (
                        <div key={i} className="flex items-center justify-between p-2 bg-background rounded-lg border border-border">
                          <div>
                            <p className="text-xs font-medium text-foreground">{b?.source ?? ''}</p>
                            <p className="text-[10px] text-muted-foreground">Relevance: {b?.relevance ?? ''}</p>
                          </div>
                          <Badge variant="outline" className="text-[10px]">{b?.authority ?? ''}</Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Content Gaps */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <FiList className="h-4 w-4 text-primary" />
                  Content Gaps
                </CardTitle>
              </CardHeader>
              <CardContent>
                {Array.isArray(result.content_gaps) && result.content_gaps.length > 0 ? (
                  <div className="space-y-2">
                    {result.content_gaps.map((gap, i) => (
                      <div key={i} className="p-2.5 bg-background rounded-lg border border-border">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-medium text-foreground">{gap?.topic ?? ''}</p>
                          <Badge className={`text-[10px] flex-shrink-0 ${priorityColor(gap?.priority ?? '')}`}>{gap?.priority ?? ''}</Badge>
                        </div>
                        <div className="flex items-center gap-3 mt-1.5">
                          <span className="text-[10px] text-muted-foreground">Type: {gap?.recommended_content_type ?? ''}</span>
                          <span className="text-[10px] text-muted-foreground">Impact: {gap?.estimated_impact ?? ''}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground text-center py-4">No content gaps identified</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Technical Issues */}
          {Array.isArray(result.technical_issues) && result.technical_issues.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <FiAlertTriangle className="h-4 w-4 text-amber-500" />
                  Technical Issues
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {result.technical_issues.map((issue, i) => (
                    <div key={i} className="p-3 bg-background rounded-lg border border-border">
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <p className="text-xs font-medium text-foreground">{issue?.issue ?? ''}</p>
                        <Badge className={`text-[10px] flex-shrink-0 ${severityColor(issue?.severity ?? '')}`}>{issue?.severity ?? ''}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground flex items-start gap-1.5">
                        <FiArrowRight className="h-3 w-3 mt-0.5 flex-shrink-0 text-primary" />
                        {issue?.recommendation ?? ''}
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Action Plan */}
          {Array.isArray(result.action_plan) && result.action_plan.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <FiCheckCircle className="h-4 w-4 text-emerald-500" />
                  Action Plan
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {result.action_plan.map((action, i) => (
                    <div key={i} className="flex items-start gap-3 p-3 bg-background rounded-lg border border-border">
                      <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 text-[10px] font-bold text-primary">
                        {i + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-foreground">{action?.action ?? ''}</p>
                        <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                          <Badge className={`text-[10px] ${priorityColor(action?.priority ?? '')}`}>Priority: {action?.priority ?? ''}</Badge>
                          <span className="text-[10px] text-muted-foreground">Effort: {action?.effort ?? ''}</span>
                          <span className="text-[10px] text-muted-foreground">Impact: {action?.impact ?? ''}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Export */}
          <div className="flex justify-end">
            <Button variant="outline" size="sm" onClick={handleExport} className="text-xs">
              {copied ? <FiCheckCircle className="mr-1.5 h-3.5 w-3.5 text-emerald-500" /> : <FiCopy className="mr-1.5 h-3.5 w-3.5" />}
              {copied ? 'Copied to Clipboard' : 'Export Report'}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Agent Status Display ───
function AgentStatusBar({ activeAgentId }: { activeAgentId: string | null }) {
  const agents = [
    { id: CONTENT_COORDINATOR_ID, name: 'Content Coordinator', desc: 'Orchestrates SEO + content writing', icon: FiFileText },
    { id: GRAPHIC_AGENT_ID, name: 'Graphic Generation', desc: 'Creates marketing visuals', icon: FiImage },
    { id: SEO_AUDIT_AGENT_ID, name: 'SEO Audit Agent', desc: 'Comprehensive SEO analysis', icon: FiSearch },
  ]

  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-[10px] uppercase font-semibold text-muted-foreground mb-3">AI Agents</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {agents.map((agent) => {
            const isActive = activeAgentId === agent.id
            const IconComponent = agent.icon
            return (
              <div key={agent.id} className={`flex items-center gap-2.5 p-2.5 rounded-lg border transition-all ${isActive ? 'border-primary bg-primary/5' : 'border-border bg-background'}`}>
                <div className={`h-2 w-2 rounded-full flex-shrink-0 ${isActive ? 'bg-primary animate-pulse' : 'bg-muted-foreground/30'}`} />
                <IconComponent className={`h-3.5 w-3.5 flex-shrink-0 ${isActive ? 'text-primary' : 'text-muted-foreground'}`} />
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-foreground truncate">{agent.name}</p>
                  <p className="text-[9px] text-muted-foreground truncate">{agent.desc}</p>
                </div>
                {isActive && (
                  <FiLoader className="h-3 w-3 text-primary animate-spin ml-auto flex-shrink-0" />
                )}
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}

// ─── Main Page ───
export default function Page() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [showSample, setShowSample] = useState(false)
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [totalGenerations, setTotalGenerations] = useState(0)

  // Load history from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem('mcc_history')
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) {
          setHistory(parsed)
          setTotalGenerations(parsed.length)
        }
      }
    } catch {
      // ignore
    }
  }, [])

  const addHistory = useCallback((item: Omit<HistoryItem, 'id' | 'timestamp'>) => {
    setHistory((prev) => {
      const newItem: HistoryItem = {
        ...item,
        id: `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
        timestamp: new Date().toISOString(),
      }
      const updated = [newItem, ...prev].slice(0, 50)
      try {
        localStorage.setItem('mcc_history', JSON.stringify(updated))
      } catch {
        // ignore
      }
      return updated
    })
    setTotalGenerations((prev) => prev + 1)
  }, [])

  return (
    <ErrorBoundary>
      <div style={THEME_VARS} className="min-h-screen bg-background text-foreground font-sans">
        {/* Header */}
        <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-40">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-14">
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
                  <FiLayout className="h-4 w-4 text-primary-foreground" />
                </div>
                <div>
                  <h1 className="text-sm font-bold text-foreground leading-none">Marketing Command Center</h1>
                  <p className="text-[10px] text-muted-foreground">Content, Graphics, and SEO in one workspace</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer hidden sm:inline">Sample Data</Label>
                <Switch
                  id="sample-toggle"
                  checked={showSample}
                  onCheckedChange={setShowSample}
                />
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex gap-1 -mb-px overflow-x-auto">
              {[
                { id: 'dashboard', label: 'Dashboard', icon: FiLayout },
                { id: 'content', label: 'Content Studio', icon: FiFileText },
                { id: 'graphics', label: 'Graphics Studio', icon: FiImage },
                { id: 'seo', label: 'SEO Dashboard', icon: FiSearch },
              ].map((tab) => {
                const TabIcon = tab.icon
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${activeTab === tab.id ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'}`}
                  >
                    <TabIcon className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{tab.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {activeTab === 'dashboard' && (
            <DashboardScreen
              onNavigate={setActiveTab}
              history={history}
              totalGenerations={totalGenerations}
              showSample={showSample}
            />
          )}
          {activeTab === 'content' && (
            <ContentStudioScreen
              showSample={showSample}
              addHistory={addHistory}
              setActiveAgent={setActiveAgentId}
            />
          )}
          {activeTab === 'graphics' && (
            <GraphicsStudioScreen
              showSample={showSample}
              addHistory={addHistory}
              setActiveAgent={setActiveAgentId}
            />
          )}
          {activeTab === 'seo' && (
            <SeoDashboardScreen
              showSample={showSample}
              addHistory={addHistory}
              setActiveAgent={setActiveAgentId}
            />
          )}

          {/* Agent Status */}
          <div className="mt-6">
            <AgentStatusBar activeAgentId={activeAgentId} />
          </div>
        </main>
      </div>
    </ErrorBoundary>
  )
}
