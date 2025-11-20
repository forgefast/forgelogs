/**
 * React Hook for ForgeLogs
 */

import { useEffect, useRef } from 'react';
import { ForgeLogsConfig } from '../types';
import ForgeLogsClient from '../core/client';

let globalClient: ForgeLogsClient | null = null;

/**
 * Hook para usar ForgeLogs em componentes React
 */
export function useForgeLogs(config: ForgeLogsConfig) {
  const clientRef = useRef<ForgeLogsClient | null>(null);

  useEffect(() => {
    if (!config.enabled) {
      return;
    }

    // Criar ou reutilizar cliente
    if (!globalClient || globalClient.getApplicationId() !== config.applicationId) {
      globalClient = new ForgeLogsClient(config);
      clientRef.current = globalClient;
    } else {
      clientRef.current = globalClient;
    }

    const client = clientRef.current;

    // Inicializar client
    client.init();

    // Cleanup
    return () => {
      // Não destruir cliente global, apenas parar capturas
      if (config.enabled === false) {
        client.destroy();
      }
    };
  }, [
    config.applicationId,
    config.backendUrl,
    config.enabled,
    config.logTypes?.join(','),
    config.captureInterval
  ]);

  return clientRef.current;
}

