/**
 * ForgeLogs Client
 * 
 * Cliente principal para integração com ForgeLogs
 */

import { ForgeLogsConfig, LogType, LogSeverity, LogCategory } from '../types';
import ForgeLogger from '../../collector/core/logger';
import { captureSnapshot } from '../../collector/ui/snapshot';
import { analyzeSnapshot } from '../../collector/ui/analyzer';
import { collectPerformanceMetrics } from '../../collector/performance/observer';
import { initErrorHandling, captureError } from '../../collector/errors/handler';

export default class ForgeLogsClient {
  private config: ForgeLogsConfig;
  private logger: ForgeLogger;
  private captureInterval: number | null = null;
  private errorCleanup: (() => void) | null = null;

  constructor(config: ForgeLogsConfig) {
    this.config = {
      enabled: true,
      batchSize: 10,
      batchInterval: 30000,
      captureInterval: 10000, // 10 segundos
      ...config
    };

    this.logger = new ForgeLogger({
      applicationId: this.config.applicationId,
      backendUrl: this.config.backendUrl,
      sessionId: this.config.sessionId,
      enabled: this.config.enabled,
      batchSize: this.config.batchSize,
      batchInterval: this.config.batchInterval
    });
  }

  /**
   * Inicializa cliente
   */
  init(): void {
    if (!this.config.enabled) {
      return;
    }

    // Inicializar captura de erros
    this.errorCleanup = initErrorHandling((error) => {
      this.logger.log(
        error.type === 'network' ? 'network_error' : 'error',
        'high',
        'error',
        {
          message: error.message,
          stack: error.stack,
          filename: error.filename,
          lineno: error.lineno,
          colno: error.colno,
          type: error.type,
          details: error.details
        },
        {
          user_agent: error.userAgent,
          viewport: {
            width: window.innerWidth,
            height: window.innerHeight
          }
        }
      );
    });

    // Iniciar captura automática de UI snapshots
    if (this.shouldCaptureType('ui_snapshot')) {
      this.startUISnapshotCapture();
    }

    // Capturar métricas de performance iniciais
    if (this.shouldCaptureType('performance')) {
      this.capturePerformanceMetrics();
    }
  }

  /**
   * Verifica se deve capturar tipo de log
   */
  private shouldCaptureType(logType: LogType): boolean {
    if (!this.config.logTypes || this.config.logTypes.length === 0) {
      return true; // Capturar todos se não especificado
    }
    return this.config.logTypes.includes(logType);
  }

  /**
   * Inicia captura automática de UI snapshots
   */
  private startUISnapshotCapture(): void {
    if (this.captureInterval) {
      clearInterval(this.captureInterval);
    }

    this.captureInterval = window.setInterval(() => {
      this.captureUISnapshot();
    }, this.config.captureInterval);
  }

  /**
   * Captura snapshot de UI
   */
  captureUISnapshot(): void {
    try {
      const snapshot = captureSnapshot();
      const analysis = analyzeSnapshot(snapshot);

      // Enviar snapshot
      this.logger.log(
        'ui_snapshot',
        'low',
        'ui',
        {
          snapshot: {
            viewport: snapshot.viewport,
            elements: snapshot.elements,
            images: snapshot.images,
            buttons: snapshot.buttons,
            menus: snapshot.menus
          }
        }
      );

      // Enviar issues detectados
      analysis.issues.forEach((issue) => {
        this.logger.log(
          'ui_issue',
          issue.severity,
          'ui',
          {
            type: issue.type,
            message: issue.message,
            element: issue.element,
            details: issue.details,
            suggestion: issue.suggestion
          }
        );
      });
    } catch (error) {
      if (this.config.onError) {
        this.config.onError(error instanceof Error ? error : new Error(String(error)));
      }
    }
  }

  /**
   * Captura métricas de performance
   */
  capturePerformanceMetrics(): void {
    try {
      const metrics = collectPerformanceMetrics();

      this.logger.log(
        'performance',
        'low',
        'performance',
        {
          navigation: metrics.navigation,
          paint: metrics.paint,
          resources: metrics.resources,
          interactions: metrics.interactions
        }
      );
    } catch (error) {
      if (this.config.onError) {
        this.config.onError(error instanceof Error ? error : new Error(String(error)));
      }
    }
  }

  /**
   * Log customizado
   */
  log(
    logType: LogType,
    severity: LogSeverity,
    category: LogCategory,
    data: Record<string, any>
  ): void {
    this.logger.log(logType, severity, category, data);
  }

  /**
   * Obtém session ID
   */
  getSessionId(): string {
    return this.logger.getSessionId();
  }

  /**
   * Obtém application ID
   */
  getApplicationId(): string {
    return this.config.applicationId;
  }

  /**
   * Habilita/desabilita cliente
   */
  setEnabled(enabled: boolean): void {
    this.config.enabled = enabled;
    this.logger.setEnabled(enabled);

    if (enabled) {
      this.init();
    } else {
      this.destroy();
    }
  }

  /**
   * Força envio de logs pendentes
   */
  async flush(): Promise<void> {
    await this.logger.flush();
  }

  /**
   * Destrói cliente
   */
  destroy(): void {
    if (this.captureInterval) {
      clearInterval(this.captureInterval);
      this.captureInterval = null;
    }

    if (this.errorCleanup) {
      this.errorCleanup();
      this.errorCleanup = null;
    }

    this.logger.destroy();
  }
}

