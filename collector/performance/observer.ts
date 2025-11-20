/**
 * Performance Observer
 * 
 * Observa e coleta métricas de performance
 */

export interface PerformanceMetric {
  name: string;
  value: number;
  unit: string;
  timestamp: number;
  details?: Record<string, any>;
}

export interface PerformanceData {
  navigation: NavigationTimingData;
  paint: PaintTimingData;
  resources: ResourceTimingData[];
  interactions: InteractionTimingData[];
}

export interface NavigationTimingData {
  dns: number;
  tcp: number;
  request: number;
  response: number;
  domProcessing: number;
  loadComplete: number;
  total: number;
}

export interface PaintTimingData {
  firstPaint?: number;
  firstContentfulPaint?: number;
  largestContentfulPaint?: number;
}

export interface ResourceTimingData {
  name: string;
  type: string;
  duration: number;
  size: number;
  startTime: number;
}

export interface InteractionTimingData {
  type: string;
  duration: number;
  timestamp: number;
}

/**
 * Coleta métricas de performance
 */
export function collectPerformanceMetrics(): PerformanceData {
  const navigation = collectNavigationTiming();
  const paint = collectPaintTiming();
  const resources = collectResourceTiming();
  const interactions = collectInteractionTiming();

  return {
    navigation,
    paint,
    resources,
    interactions
  };
}

/**
 * Coleta Navigation Timing
 */
function collectNavigationTiming(): NavigationTimingData {
  if (!window.performance || !window.performance.timing) {
    return {
      dns: 0,
      tcp: 0,
      request: 0,
      response: 0,
      domProcessing: 0,
      loadComplete: 0,
      total: 0
    };
  }

  const timing = window.performance.timing;
  const navigation = timing.navigationStart;

  return {
    dns: timing.domainLookupEnd - timing.domainLookupStart,
    tcp: timing.connectEnd - timing.connectStart,
    request: timing.responseStart - timing.requestStart,
    response: timing.responseEnd - timing.responseStart,
    domProcessing: timing.loadEventStart - timing.domLoading,
    loadComplete: timing.loadEventEnd - timing.navigationStart,
    total: timing.loadEventEnd - navigation
  };
}

/**
 * Coleta Paint Timing
 */
function collectPaintTiming(): PaintTimingData {
  if (!window.performance || !window.performance.getEntriesByType) {
    return {};
  }

  const paintEntries = window.performance.getEntriesByType('paint') as PerformancePaintTiming[];
  const data: PaintTimingData = {};

  paintEntries.forEach((entry) => {
    if (entry.name === 'first-paint') {
      data.firstPaint = entry.startTime;
    } else if (entry.name === 'first-contentful-paint') {
      data.firstContentfulPaint = entry.startTime;
    }
  });

  // Largest Contentful Paint
  const lcpEntries = window.performance.getEntriesByType('largest-contentful-paint') as any[];
  if (lcpEntries.length > 0) {
    const lastEntry = lcpEntries[lcpEntries.length - 1];
    data.largestContentfulPaint = lastEntry.renderTime || lastEntry.loadTime;
  }

  return data;
}

/**
 * Coleta Resource Timing
 */
function collectResourceTiming(): ResourceTimingData[] {
  if (!window.performance || !window.performance.getEntriesByType) {
    return [];
  }

  const resourceEntries = window.performance.getEntriesByType('resource') as PerformanceResourceTiming[];
  
  return resourceEntries.map((entry) => ({
    name: entry.name,
    type: getResourceType(entry.name),
    duration: entry.duration,
    size: (entry as any).transferSize || 0,
    startTime: entry.startTime
  }));
}

/**
 * Determina tipo de recurso baseado na URL
 */
function getResourceType(url: string): string {
  const extension = url.split('.').pop()?.toLowerCase() || '';
  
  if (url.includes('api/') || url.includes('/api/')) {
    return 'api';
  }
  
  const imageTypes = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'];
  if (imageTypes.includes(extension)) {
    return 'image';
  }
  
  const scriptTypes = ['js', 'mjs'];
  if (scriptTypes.includes(extension)) {
    return 'script';
  }
  
  const styleTypes = ['css'];
  if (styleTypes.includes(extension)) {
    return 'stylesheet';
  }
  
  const fontTypes = ['woff', 'woff2', 'ttf', 'otf'];
  if (fontTypes.includes(extension)) {
    return 'font';
  }
  
  return 'other';
}

/**
 * Coleta Interaction Timing
 */
function collectInteractionTiming(): InteractionTimingData[] {
  if (!window.performance || !window.performance.getEntriesByType) {
    return [];
  }

  const interactionEntries = window.performance.getEntriesByType('event') as any[];
  
  return interactionEntries
    .filter((entry) => ['click', 'keydown', 'touchstart'].includes(entry.name))
    .map((entry) => ({
      type: entry.name,
      duration: entry.duration || 0,
      timestamp: entry.startTime
    }));
}

/**
 * Observa Performance Observer API (se disponível)
 */
export function observePerformance(callback: (metric: PerformanceMetric) => void): () => void {
  const observers: PerformanceObserver[] = [];

  // Observer para Paint Timing
  if ('PerformanceObserver' in window) {
    try {
      const paintObserver = new PerformanceObserver((list) => {
        list.getEntries().forEach((entry) => {
          callback({
            name: entry.name,
            value: (entry as any).startTime || 0,
            unit: 'ms',
            timestamp: Date.now(),
            details: {
              type: 'paint',
              entryType: entry.entryType
            }
          });
        });
      });
      
      paintObserver.observe({ entryTypes: ['paint', 'largest-contentful-paint'] });
      observers.push(paintObserver);
    } catch (e) {
      // PerformanceObserver não suportado ou erro
    }
  }

  // Cleanup function
  return () => {
    observers.forEach((observer) => observer.disconnect());
  };
}

