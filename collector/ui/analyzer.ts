/**
 * UI Analyzer
 * 
 * Analisa problemas de UI/UX automaticamente
 */

import { SnapshotData } from './snapshot';
import { InspectionIssue } from './inspector';

export interface AnalysisResult {
  timestamp: string;
  url: string;
  viewport: { width: number; height: number };
  issues: AnalysisIssue[];
  metrics: {
    totalElements: number;
    visibleElements: number;
    hiddenElements: number;
    zeroDimensions: number;
    outOfViewport: number;
    overlapping: number;
    smallButtons: number;
    contrastIssues: number;
  };
}

export interface AnalysisIssue {
  type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  element?: string;
  details: Record<string, any>;
  suggestion?: string;
}

/**
 * Analisa snapshot e detecta problemas
 */
export function analyzeSnapshot(snapshot: SnapshotData): AnalysisResult {
  const issues: AnalysisIssue[] = [];
  const metrics = {
    totalElements: snapshot.elements.length,
    visibleElements: 0,
    hiddenElements: 0,
    zeroDimensions: 0,
    outOfViewport: 0,
    overlapping: 0,
    smallButtons: 0,
    contrastIssues: 0
  };

  // Analisar elementos
  snapshot.elements.forEach((element) => {
    if (element.isVisible) {
      metrics.visibleElements++;
    } else {
      metrics.hiddenElements++;
    }

    // Dimensões zero
    if (element.dimensions.width === 0 && element.dimensions.height === 0 && element.isVisible) {
      metrics.zeroDimensions++;
      issues.push({
        type: 'zero_dimensions',
        severity: 'high',
        message: 'Elemento visível com dimensões zero',
        element: element.id || element.tag,
        details: {
          tag: element.tag,
          id: element.id,
          classes: element.classes
        },
        suggestion: 'Verificar CSS que pode estar causando dimensões zero'
      });
    }

    // Fora da viewport
    if (!element.isInViewport && element.isVisible) {
      metrics.outOfViewport++;
      issues.push({
        type: 'out_of_viewport',
        severity: 'medium',
        message: 'Elemento visível fora da viewport',
        element: element.id || element.tag,
        details: {
          position: element.position,
          dimensions: element.dimensions
        }
      });
    }
  });

  // Verificar sobreposição
  const overlapping = detectOverlapping(snapshot.elements);
  metrics.overlapping = overlapping.length;
  issues.push(...overlapping);

  // Analisar botões
  snapshot.buttons.forEach((button) => {
    const minTouchTarget = 44;
    if (button.dimensions.width < minTouchTarget || button.dimensions.height < minTouchTarget) {
      metrics.smallButtons++;
      issues.push({
        type: 'small_touch_target',
        severity: 'high',
        message: 'Botão abaixo do tamanho mínimo de toque',
        element: button.text || 'button',
        details: {
          width: button.dimensions.width,
          height: button.dimensions.height,
          minSize: minTouchTarget
        },
        suggestion: `Aumentar tamanho do botão para pelo menos ${minTouchTarget}x${minTouchTarget}px`
      });
    }
  });

  // Verificar overflow no body
  const body = document.body;
  if (body.scrollWidth > body.clientWidth || body.scrollHeight > body.clientHeight) {
    issues.push({
      type: 'body_overflow',
      severity: 'high',
      message: 'Overflow detectado no body',
      element: 'body',
      details: {
        scrollWidth: body.scrollWidth,
        clientWidth: body.clientWidth,
        scrollHeight: body.scrollHeight,
        clientHeight: body.clientHeight,
        horizontalOverflow: body.scrollWidth - body.clientWidth,
        verticalOverflow: body.scrollHeight - body.clientHeight
      },
      suggestion: 'Verificar CSS do body e containers principais para evitar overflow'
    });
  }

  return {
    timestamp: new Date().toISOString(),
    url: snapshot.url,
    viewport: snapshot.viewport,
    issues,
    metrics
  };
}

/**
 * Detecta elementos sobrepostos
 */
function detectOverlapping(elements: any[]): AnalysisIssue[] {
  const issues: AnalysisIssue[] = [];
  const elementRects: Array<{ element: any; rect: { left: number; top: number; right: number; bottom: number } }> = [];

  // Criar retângulos para elementos visíveis
  elements.forEach((element) => {
    if (element.isVisible && element.dimensions.width > 0 && element.dimensions.height > 0) {
      elementRects.push({
        element,
        rect: {
          left: element.position.x,
          top: element.position.y,
          right: element.position.x + element.dimensions.width,
          bottom: element.position.y + element.dimensions.height
        }
      });
    }
  });

  // Verificar sobreposição
  for (let i = 0; i < elementRects.length; i++) {
    for (let j = i + 1; j < elementRects.length; j++) {
      const rect1 = elementRects[i].rect;
      const rect2 = elementRects[j].rect;

      const overlap = calculateOverlap(rect1, rect2);
      if (overlap.area > 0 && overlap.ratio > 0.3) {
        issues.push({
          type: 'overlapping',
          severity: 'medium',
          message: 'Elementos sobrepostos',
          element: `${elementRects[i].element.tag} e ${elementRects[j].element.tag}`,
          details: {
            element1: {
              tag: elementRects[i].element.tag,
              id: elementRects[i].element.id
            },
            element2: {
              tag: elementRects[j].element.tag,
              id: elementRects[j].element.id
            },
            overlap: {
              area: overlap.area,
              ratio: overlap.ratio,
              x: overlap.x,
              y: overlap.y,
              width: overlap.width,
              height: overlap.height
            }
          },
          suggestion: 'Verificar z-index e posicionamento dos elementos para evitar sobreposição indesejada'
        });
      }
    }
  }

  return issues;
}

/**
 * Calcula sobreposição entre dois retângulos
 */
function calculateOverlap(
  rect1: { left: number; top: number; right: number; bottom: number },
  rect2: { left: number; top: number; right: number; bottom: number }
): {
  area: number;
  ratio: number;
  x: number;
  y: number;
  width: number;
  height: number;
} {
  const x1 = Math.max(rect1.left, rect2.left);
  const y1 = Math.max(rect1.top, rect2.top);
  const x2 = Math.min(rect1.right, rect2.right);
  const y2 = Math.min(rect1.bottom, rect2.bottom);

  if (x2 <= x1 || y2 <= y1) {
    return { area: 0, ratio: 0, x: 0, y: 0, width: 0, height: 0 };
  }

  const width = x2 - x1;
  const height = y2 - y1;
  const area = width * height;

  const area1 = (rect1.right - rect1.left) * (rect1.bottom - rect1.top);
  const area2 = (rect2.right - rect2.left) * (rect2.bottom - rect2.top);
  const ratio = area / Math.min(area1, area2);

  return { area, ratio, x: x1, y: y1, width, height };
}

