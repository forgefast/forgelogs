/**
 * ForgeLogs Vanilla JavaScript SDK
 * 
 * SDK para uso sem frameworks
 */

// Importar tipos e classes (será compilado/bundled)
// Por enquanto, vamos criar uma versão standalone

class ForgeLogs {
  constructor(config) {
    this.config = {
      enabled: true,
      batchSize: 10,
      batchInterval: 30000,
      captureInterval: 10000,
      ...config
    };

    this.sessionId = this.config.sessionId || this.generateSessionId();
    this.logQueue = [];
    this.batchTimer = null;
    this.captureInterval = null;
    this.errorCleanup = null;

    if (this.config.enabled) {
      this.init();
    }
  }

  generateSessionId() {
    return `session-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  }

  init() {
    // Inicializar captura de erros
    this.initErrorHandling();

    // Iniciar captura automática
    if (this.shouldCaptureType('ui_snapshot')) {
      this.startUISnapshotCapture();
    }

    // Capturar performance inicial
    if (this.shouldCaptureType('performance')) {
      this.capturePerformanceMetrics();
    }
  }

  shouldCaptureType(logType) {
    if (!this.config.logTypes || this.config.logTypes.length === 0) {
      return true;
    }
    return this.config.logTypes.includes(logType);
  }

  initErrorHandling() {
    // JavaScript errors
    const jsErrorHandler = (event) => {
      this.log('error', 'high', 'error', {
        message: event.message,
        stack: event.error?.stack,
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
        type: 'javascript'
      });
    };

    window.addEventListener('error', jsErrorHandler);

    // Promise rejections
    const unhandledRejectionHandler = (event) => {
      this.log('error', 'high', 'error', {
        message: event.reason?.message || String(event.reason),
        stack: event.reason?.stack,
        type: 'promise'
      });
    };

    window.addEventListener('unhandledrejection', unhandledRejectionHandler);

    this.errorCleanup = () => {
      window.removeEventListener('error', jsErrorHandler);
      window.removeEventListener('unhandledrejection', unhandledRejectionHandler);
    };
  }

  startUISnapshotCapture() {
    if (this.captureInterval) {
      clearInterval(this.captureInterval);
    }

    this.captureInterval = setInterval(() => {
      this.captureUISnapshot();
    }, this.config.captureInterval);
  }

  captureUISnapshot() {
    // Implementação simplificada - em produção, usar módulos TypeScript compilados
    try {
      const viewport = {
        width: window.innerWidth,
        height: window.innerHeight
      };

      this.log('ui_snapshot', 'low', 'ui', {
        viewport,
        url: window.location.href,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      if (this.config.onError) {
        this.config.onError(error);
      }
    }
  }

  capturePerformanceMetrics() {
    try {
      if (!window.performance || !window.performance.timing) {
        return;
      }

      const timing = window.performance.timing;
      const navigation = timing.navigationStart;

      const metrics = {
        navigation: {
          dns: timing.domainLookupEnd - timing.domainLookupStart,
          tcp: timing.connectEnd - timing.connectStart,
          request: timing.responseStart - timing.requestStart,
          response: timing.responseEnd - timing.responseStart,
          domProcessing: timing.loadEventStart - timing.domLoading,
          loadComplete: timing.loadEventEnd - timing.navigationStart,
          total: timing.loadEventEnd - navigation
        }
      };

      this.log('performance', 'low', 'performance', metrics);
    } catch (error) {
      if (this.config.onError) {
        this.config.onError(error);
      }
    }
  }

  log(logType, severity, category, data) {
    if (!this.config.enabled) {
      return;
    }

    const logEntry = {
      session_id: this.sessionId,
      application_id: this.config.applicationId,
      page_url: window.location.href,
      log_type: logType,
      severity,
      category,
      data,
      metadata: {
        user_agent: navigator.userAgent,
        viewport: {
          width: window.innerWidth,
          height: window.innerHeight
        }
      },
      timestamp: new Date().toISOString()
    };

    this.logQueue.push(logEntry);

    // Enviar imediatamente se for crítico ou se fila atingir batch size
    if (severity === 'critical' || this.logQueue.length >= this.config.batchSize) {
      this.flush();
    } else {
      // Iniciar timer se não estiver rodando
      if (!this.batchTimer) {
        this.batchTimer = setTimeout(() => {
          this.flush();
        }, this.config.batchInterval);
      }
    }
  }

  async flush() {
    if (this.logQueue.length === 0) {
      return;
    }

    const logsToSend = [...this.logQueue];
    this.logQueue = [];

    if (this.batchTimer) {
      clearTimeout(this.batchTimer);
      this.batchTimer = null;
    }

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

  getSessionId() {
    return this.sessionId;
  }

  setEnabled(enabled) {
    this.config.enabled = enabled;
    if (enabled) {
      this.init();
    } else {
      this.destroy();
    }
  }

  destroy() {
    if (this.captureInterval) {
      clearInterval(this.captureInterval);
      this.captureInterval = null;
    }

    if (this.batchTimer) {
      clearTimeout(this.batchTimer);
      this.batchTimer = null;
    }

    if (this.errorCleanup) {
      this.errorCleanup();
      this.errorCleanup = null;
    }

    this.flush(); // Enviar logs pendentes
    this.logQueue = [];
  }
}

// Exportar para uso global ou módulo
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ForgeLogs;
} else if (typeof window !== 'undefined') {
  window.ForgeLogs = ForgeLogs;
}

