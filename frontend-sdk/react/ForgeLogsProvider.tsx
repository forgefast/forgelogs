/**
 * React Provider for ForgeLogs
 */

import React, { createContext, useContext, useEffect, useRef, ReactNode } from 'react';
import { ForgeLogsConfig } from '../types';
import ForgeLogsClient from '../core/client';

interface ForgeLogsContextValue {
  client: ForgeLogsClient | null;
}

const ForgeLogsContext = createContext<ForgeLogsContextValue>({ client: null });

export interface ForgeLogsProviderProps {
  config: ForgeLogsConfig;
  children: ReactNode;
}

/**
 * Provider component for ForgeLogs
 */
export function ForgeLogsProvider({ config, children }: ForgeLogsProviderProps) {
  const clientRef = useRef<ForgeLogsClient | null>(null);

  useEffect(() => {
    if (!config.enabled) {
      return;
    }

    // Criar cliente
    const client = new ForgeLogsClient(config);
    clientRef.current = client;

    // Inicializar
    client.init();

    // Cleanup
    return () => {
      client.destroy();
    };
  }, [
    config.applicationId,
    config.backendUrl,
    config.enabled
  ]);

  const value: ForgeLogsContextValue = {
    client: clientRef.current
  };

  return (
    <ForgeLogsContext.Provider value={value}>
      {children}
    </ForgeLogsContext.Provider>
  );
}

/**
 * Hook para acessar cliente ForgeLogs do contexto
 */
export function useForgeLogsClient(): ForgeLogsClient | null {
  const context = useContext(ForgeLogsContext);
  return context.client;
}

