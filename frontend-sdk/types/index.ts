/**
 * ForgeLogs Types
 */

export type LogType = 
  | 'ui_snapshot'
  | 'ui_element'
  | 'ui_issue'
  | 'performance'
  | 'error'
  | 'network_error'
  | 'accessibility'
  | 'security'
  | 'custom';

export type LogSeverity = 'low' | 'medium' | 'high' | 'critical';
export type LogCategory = 'ui' | 'performance' | 'error' | 'accessibility' | 'security' | 'custom';

export interface ForgeLogsConfig {
  applicationId: string;
  backendUrl: string;
  sessionId?: string;
  enabled?: boolean;
  logTypes?: LogType[];
  batchSize?: number;
  batchInterval?: number;
  captureInterval?: number; // Para UI snapshots automáticos
  onError?: (error: Error) => void;
}

export interface LogEntry {
  session_id: string;
  application_id: string;
  page_url: string;
  log_type: LogType;
  severity: LogSeverity;
  category: LogCategory;
  data: Record<string, any>;
  metadata?: {
    user_agent?: string;
    viewport?: { width: number; height: number };
    user_id?: string;
  };
  timestamp?: string;
}

