/**
 * Log Sender
 * 
 * Envia logs para o backend
 */

import { LogEntry } from './logger';

export interface SendResult {
  success: boolean;
  error?: string;
  sentCount?: number;
}

/**
 * Envia log único
 */
export async function sendLog(
  backendUrl: string,
  logEntry: LogEntry
): Promise<SendResult> {
  try {
    const response = await fetch(`${backendUrl}/api/logs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(logEntry)
    });

    if (!response.ok) {
      return {
        success: false,
        error: `HTTP ${response.status}: ${response.statusText}`
      };
    }

    return {
      success: true,
      sentCount: 1
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error)
    };
  }
}

/**
 * Envia múltiplos logs em batch
 */
export async function sendLogsBatch(
  backendUrl: string,
  logEntries: LogEntry[]
): Promise<SendResult> {
  if (logEntries.length === 0) {
    return {
      success: true,
      sentCount: 0
    };
  }

  try {
    const response = await fetch(`${backendUrl}/api/logs/batch`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        entries: logEntries
      })
    });

    if (!response.ok) {
      return {
        success: false,
        error: `HTTP ${response.status}: ${response.statusText}`
      };
    }

    return {
      success: true,
      sentCount: logEntries.length
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error)
    };
  }
}

