import axios from 'axios'

const apiClient = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

export interface LogEntry {
  id: string
  session_id: string
  application_id: string
  page_url: string
  timestamp: string
  log_type: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  category: string
  data: Record<string, any>
  metadata?: Record<string, any>
}

export interface LogsQueryParams {
  application_id?: string
  session_id?: string
  log_type?: string
  severity?: string
  category?: string
  page_url?: string
  start_date?: string
  end_date?: string
  limit?: number
  offset?: number
}

export const api = {
  async getLogs(params: LogsQueryParams = {}): Promise<LogEntry[]> {
    const response = await apiClient.get('/logs', { params })
    return response.data
  },

  async getLog(id: string): Promise<LogEntry> {
    const response = await apiClient.get(`/logs/${id}`)
    return response.data
  },

  async getUIIssues(params: {
    application_id?: string
    severity?: string
    limit?: number
    offset?: number
  } = {}): Promise<LogEntry[]> {
    const response = await apiClient.get('/logs/ui-issues', { params })
    return response.data
  },

  async getAnalytics(params: {
    application_id?: string
    start_date?: string
    end_date?: string
  } = {}): Promise<any> {
    const response = await apiClient.get('/analytics', { params })
    return response.data
  },

  async getAIAnalysis(params: {
    application_id?: string
    start_date?: string
    end_date?: string
    limit?: number
  } = {}): Promise<any> {
    const response = await apiClient.get('/analytics/ai-analysis', { params })
    return response.data
  },

  async getHealth(): Promise<any> {
    const response = await apiClient.get('/health')
    return response.data
  },
}

