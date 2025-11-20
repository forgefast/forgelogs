/**
 * Element Inspector
 * 
 * Inspeciona elementos individuais (dimensões, estilos, posição)
 */

import { ElementData, ElementPosition, ElementDimensions, ComputedStyles } from './snapshot';

export interface InspectionResult {
  element: ElementData;
  issues: InspectionIssue[];
}

export interface InspectionIssue {
  type: string;
  severity: 'low' | 'medium' | 'high';
  message: string;
  details: Record<string, any>;
  suggestion?: string;
}

/**
 * Inspeciona um elemento específico
 */
export function inspectElement(element: HTMLElement): InspectionResult {
  const elementData = extractElementData(element);
  const issues = analyzeElement(element, elementData);

  return {
    element: elementData,
    issues
  };
}

/**
 * Extrai dados de um elemento
 */
function extractElementData(element: HTMLElement): ElementData {
  const style = window.getComputedStyle(element);
  const rect = element.getBoundingClientRect();

  const isVisible = style.display !== 'none' &&
                   style.visibility !== 'hidden' &&
                   style.opacity !== '0' &&
                   rect.width > 0 &&
                   rect.height > 0;

  const viewport = {
    width: window.innerWidth,
    height: window.innerHeight
  };

  const isInViewport = rect.right >= 0 &&
                      rect.bottom >= 0 &&
                      rect.left <= viewport.width &&
                      rect.top <= viewport.height;

  const zIndex = parseInt(style.zIndex) || 0;

  const parent = element.parentElement ? getElementId(element.parentElement) : undefined;
  const children = Array.from(element.children)
    .map(child => getElementId(child as HTMLElement))
    .filter((id): id is string => id !== undefined);

  return {
    tag: element.tagName.toLowerCase(),
    id: element.id || undefined,
    classes: Array.from(element.classList),
    text: element.textContent?.substring(0, 200) || undefined,
    position: {
      x: rect.left,
      y: rect.top
    },
    dimensions: {
      width: rect.width,
      height: rect.height
    },
    styles: {
      backgroundColor: style.backgroundColor,
      color: style.color,
      fontSize: style.fontSize,
      fontFamily: style.fontFamily,
      padding: style.padding,
      margin: style.margin,
      border: style.border,
      display: style.display,
      visibility: style.visibility,
      opacity: style.opacity,
      zIndex: style.zIndex,
      position: style.position
    },
    computedStyles: {
      width: style.width,
      height: style.height,
      top: style.top,
      left: style.left,
      right: style.right,
      bottom: style.bottom,
      flexDirection: style.flexDirection,
      justifyContent: style.justifyContent,
      alignItems: style.alignItems,
      gap: style.gap
    },
    parent,
    children: children.length > 0 ? children : undefined,
    zIndex,
    isVisible,
    isInViewport
  };
}

/**
 * Analisa elemento e detecta problemas
 */
function analyzeElement(element: HTMLElement, elementData: ElementData): InspectionIssue[] {
  const issues: InspectionIssue[] = [];

  // Verificar dimensões zero
  if (elementData.dimensions.width === 0 && elementData.dimensions.height === 0 && elementData.isVisible) {
    issues.push({
      type: 'zero_dimensions',
      severity: 'high',
      message: 'Elemento visível com dimensões zero',
      details: {
        tag: elementData.tag,
        id: elementData.id,
        classes: elementData.classes
      },
      suggestion: 'Verificar CSS que pode estar causando dimensões zero (width: 0, height: 0, display: none, etc.)'
    });
  }

  // Verificar se está fora da viewport
  if (!elementData.isInViewport && elementData.isVisible) {
    issues.push({
      type: 'out_of_viewport',
      severity: 'medium',
      message: 'Elemento visível fora da viewport',
      details: {
        position: elementData.position,
        dimensions: elementData.dimensions,
        viewport: {
          width: window.innerWidth,
          height: window.innerHeight
        }
      },
      suggestion: 'Verificar se elemento deve estar visível ou se precisa de scroll para ser acessado'
    });
  }

  // Verificar overflow
  if (element.scrollWidth > element.clientWidth || element.scrollHeight > element.clientHeight) {
    const style = window.getComputedStyle(element);
    if (style.overflow === 'visible' || style.overflowX === 'visible' || style.overflowY === 'visible') {
      issues.push({
        type: 'overflow',
        severity: 'medium',
        message: 'Overflow não tratado',
        details: {
          scrollWidth: element.scrollWidth,
          clientWidth: element.clientWidth,
          scrollHeight: element.scrollHeight,
          clientHeight: element.clientHeight,
          horizontalOverflow: element.scrollWidth - element.clientWidth,
          verticalOverflow: element.scrollHeight - element.clientHeight
        },
        suggestion: 'Adicionar overflow: hidden, scroll ou auto para evitar conteúdo saindo do container'
      });
    }
  }

  // Verificar contraste (básico)
  if (elementData.tag === 'button' || elementData.tag === 'a' || ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'span'].includes(elementData.tag)) {
    const contrastIssue = checkContrast(element, elementData);
    if (contrastIssue) {
      issues.push(contrastIssue);
    }
  }

  // Verificar tamanho mínimo de toque para botões
  if (elementData.tag === 'button' || element.getAttribute('role') === 'button') {
    const minTouchTarget = 44; // pixels
    if (elementData.dimensions.width < minTouchTarget || elementData.dimensions.height < minTouchTarget) {
      issues.push({
        type: 'small_touch_target',
        severity: 'high',
        message: 'Botão abaixo do tamanho mínimo de toque (44x44px)',
        details: {
          width: elementData.dimensions.width,
          height: elementData.dimensions.height,
          minSize: minTouchTarget
        },
        suggestion: `Aumentar tamanho do botão para pelo menos ${minTouchTarget}x${minTouchTarget}px para melhor usabilidade em dispositivos touch`
      });
    }
  }

  return issues;
}

/**
 * Verifica contraste de cores (básico)
 */
function checkContrast(element: HTMLElement, elementData: ElementData): InspectionIssue | null {
  const style = window.getComputedStyle(element);
  const color = style.color;
  const bgColor = style.backgroundColor;

  // Verificar se cores são válidas
  if (color === 'rgba(0, 0, 0, 0)' || bgColor === 'rgba(0, 0, 0, 0)') {
    // Tentar obter cor do elemento pai
    let parent = element.parentElement;
    let parentBgColor = bgColor;
    while (parent && parentBgColor === 'rgba(0, 0, 0, 0)') {
      parentBgColor = window.getComputedStyle(parent).backgroundColor;
      parent = parent.parentElement;
    }

    if (parentBgColor === 'rgba(0, 0, 0, 0)' || color === 'rgba(0, 0, 0, 0)') {
      return {
        type: 'contrast_issue',
        severity: 'medium',
        message: 'Possível problema de contraste (cores transparentes)',
        details: {
          color,
          backgroundColor: parentBgColor,
          text: elementData.text?.substring(0, 50)
        },
        suggestion: 'Verificar se há contraste suficiente entre texto e fundo para acessibilidade'
      };
    }
  }

  return null;
}

/**
 * Obtém ID único do elemento
 */
function getElementId(element: HTMLElement): string | undefined {
  if (element.id) {
    return element.id;
  }
  // Tentar gerar ID baseado em atributos
  const dataId = element.getAttribute('data-id');
  if (dataId) {
    return dataId;
  }
  return undefined;
}

