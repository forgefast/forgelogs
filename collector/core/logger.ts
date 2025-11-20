/**
 * Core Logger
 * 
 * Logger centralizado para ForgeLogs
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

export interface LoggerConfig {
  applicationId: string;
  backendUrl: string;
  sessionId?: string;
  enabled?: boolean;
  batchSize?: number;
  batchInterval?: number; // milliseconds
}

class ForgeLogger {
  private config: LoggerConfig;
  private logQueue: LogEntry[] = [];
  private batchTimer: number | null = null;
  private sessionId: string;

  constructor(config: LoggerConfig) {
    this.config = {
      enabled: true,
      batchSize: 10,
      batchInterval: 30000, // 30 seconds
      ...config
    };

    // Gerar session ID se não fornecido
    this.sessionId = this.config.sessionId || this.generateSessionId();

    // Iniciar batch timer se habilitado
    if (this.config.enabled) {
      this.startBatchTimer();
    }
  }

  /**
   * Gera ID de sessão único
   */
  private generateSessionId(): string {
    return `session-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  }

  /**
   * Inicia timer para envio em batch
   */
  private startBatchTimer(): void {
    if (this.batchTimer) {
      clearInterval(this.batchTimer);
    }

    this.batchTimer = window.setInterval(() => {
      this.flush();
    }, this.config.batchInterval);
  }

  /**
   * Para timer de batch
   */
  private stopBatchTimer(): void {
    if (this.batchTimer) {
      clearInterval(this.batchTimer);
      this.batchTimer = null;
    }
  }

  /**
   * Adiciona log à fila
   */
  log(
    logType: LogType,
    severity: LogSeverity,
    category: LogCategory,
    data: Record<string, any>,
    metadata?: LogEntry['metadata']
  ): void {
    if (!this.config.enabled) {
      return;
    }

    const logEntry: LogEntry = {
      session_id: this.sessionId,
      application_id: this.config.applicationId,
      page_url: window.location.href,
      log_type: logType,
      severity,
      category,
      data,
      metadata: metadata || {
        user_agent: navigator.userAgent,
        viewport: {
          width: window.innerWidth,
          height: window.innerHeight
        }
      },
      timestamp: new Date().toISOString()
    };

    this.logQueue.push(logEntry);

    // Enviar imediatamente se for erro crítico ou se fila atingir batch size
    if (severity === 'critical' || this.logQueue.length >= this.config.batchSize!) {
      this.flush();
    }
  }

  /**
   * Envia logs em batch
   */
  async flush(): Promise<void> {
    if (this.logQueue.length === 0) {
      return;
    }

    const logsToSend = [...this.logQueue];
    this.logQueue = [];

    try {
      const response = await fetch(`${this.config.backendUrl}/api/logs/batch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          entries: logsToSend
        })
      });

      if (!response.ok) {
        // Recolocar logs na fila se falhar
        this.logQueue.unshift(...logsToSend);
        console.error('Failed to send logs:', response.statusText);
      }
    } catch (error) {
      // Recolocar logs na fila se falhar
      this.logQueue.unshift(...logsToSend);
      console.error('Error sending logs:', error);
    }
  }

  /**
   * Obtém session ID atual
   */
  getSessionId(): string {
    return this.sessionId;
  }

  /**
   * Habilita/desabilita logger
   */
  setEnabled(enabled: boolean): void {
    this.config.enabled = enabled;
    if (enabled) {
      this.startBatchTimer();
    } else {
      this.stopBatchTimer();
    }
  }

  /**
   * Limpa fila de logs
   */
  clear(): void {
    this.logQueue = [];
  }

  /**
   * Destrói logger (limpa timers)
   */
  destroy(): void {
    this.stopBatchTimer();
    this.flush(); // Enviar logs pendentes
    this.clear();
  }
}

export default ForgeLogger;

