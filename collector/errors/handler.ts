/**
 * Error Handler
 * 
 * Captura e processa erros JavaScript, React e de rede
 */

export interface ErrorData {
  message: string;
  stack?: string;
  filename?: string;
  lineno?: number;
  colno?: number;
  type: 'javascript' | 'react' | 'network' | 'promise';
  url: string;
  userAgent: string;
  timestamp: string;
  details?: Record<string, any>;
}

/**
 * Inicializa captura de erros
 */
export function initErrorHandling(onError: (error: ErrorData) => void): () => void {
  const cleanupFunctions: Array<() => void> = [];

  // JavaScript errors
  const jsErrorHandler = (event: ErrorEvent) => {
    onError({
      message: event.message,
      stack: event.error?.stack,
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno,
      type: 'javascript',
      url: window.location.href,
      userAgent: navigator.userAgent,
      timestamp: new Date().toISOString(),
      details: {
        error: event.error?.toString()
      }
    });
  };

  window.addEventListener('error', jsErrorHandler);
  cleanupFunctions.push(() => window.removeEventListener('error', jsErrorHandler));

  // Promise rejections
  const unhandledRejectionHandler = (event: PromiseRejectionEvent) => {
    onError({
      message: event.reason?.message || String(event.reason),
      stack: event.reason?.stack,
      type: 'promise',
      url: window.location.href,
      userAgent: navigator.userAgent,
      timestamp: new Date().toISOString(),
      details: {
        reason: event.reason?.toString() || String(event.reason)
      }
    });
  };

  window.addEventListener('unhandledrejection', unhandledRejectionHandler);
  cleanupFunctions.push(() => window.removeEventListener('unhandledrejection', unhandledRejectionHandler));

  // Network errors (via fetch)
  const originalFetch = window.fetch;
  window.fetch = async (...args) => {
    try {
      const response = await originalFetch(...args);
      
      if (!response.ok) {
        onError({
          message: `Network error: ${response.status} ${response.statusText}`,
          type: 'network',
          url: args[0] instanceof Request ? args[0].url : String(args[0]),
          userAgent: navigator.userAgent,
          timestamp: new Date().toISOString(),
          details: {
            status: response.status,
            statusText: response.statusText,
            method: args[0] instanceof Request ? args[0].method : 'GET'
          }
        });
      }
      
      return response;
    } catch (error) {
      onError({
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        type: 'network',
        url: args[0] instanceof Request ? args[0].url : String(args[0]),
        userAgent: navigator.userAgent,
        timestamp: new Date().toISOString(),
        details: {
          error: error instanceof Error ? error.toString() : String(error)
        }
      });
      
      throw error;
    }
  };

  cleanupFunctions.push(() => {
    window.fetch = originalFetch;
  });

  // React Error Boundaries (se React estiver disponível)
  if (typeof window !== 'undefined' && (window as any).React) {
    // React Error Boundaries são tratados no componente, não aqui
    // Mas podemos adicionar listener para erros do React DevTools
  }

  // Cleanup function
  return () => {
    cleanupFunctions.forEach((cleanup) => cleanup());
  };
}

/**
 * Captura erro manualmente
 */
export function captureError(
  error: Error | string,
  type: ErrorData['type'] = 'javascript',
  details?: Record<string, any>
): ErrorData {
  const errorObj = error instanceof Error ? error : new Error(error);

  return {
    message: errorObj.message,
    stack: errorObj.stack,
    type,
    url: window.location.href,
    userAgent: navigator.userAgent,
    timestamp: new Date().toISOString(),
    details
  };
}

/**
 * Captura console errors/warnings
 */
export function captureConsoleErrors(onError: (error: ErrorData) => void): () => void {
  const originalError = console.error;
  const originalWarn = console.warn;

  console.error = (...args) => {
    originalError.apply(console, args);
    
    const message = args.map(arg => 
      typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
    ).join(' ');

    onError({
      message: `Console Error: ${message}`,
      type: 'javascript',
      url: window.location.href,
      userAgent: navigator.userAgent,
      timestamp: new Date().toISOString(),
      details: {
        args: args.map(arg => typeof arg === 'object' ? arg.toString() : String(arg))
      }
    });
  };

  console.warn = (...args) => {
    originalWarn.apply(console, args);
    
    const message = args.map(arg => 
      typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
    ).join(' ');

    onError({
      message: `Console Warning: ${message}`,
      type: 'javascript',
      url: window.location.href,
      userAgent: navigator.userAgent,
      timestamp: new Date().toISOString(),
      details: {
        args: args.map(arg => typeof arg === 'object' ? arg.toString() : String(arg))
      }
    });
  };

  return () => {
    console.error = originalError;
    console.warn = originalWarn;
  };
}

