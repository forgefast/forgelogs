/**
 * UI Snapshot Collector
 * 
 * Captura snapshot completo da página com todos os elementos visíveis
 */

export interface Viewport {
  width: number;
  height: number;
}

export interface ElementPosition {
  x: number;
  y: number;
}

export interface ElementDimensions {
  width: number;
  height: number;
}

export interface ComputedStyles {
  backgroundColor: string;
  color: string;
  fontSize: string;
  fontFamily: string;
  padding: string;
  margin: string;
  border: string;
  display: string;
  visibility: string;
  opacity: string;
  zIndex: string;
  position: string;
}

export interface ElementData {
  tag: string;
  id?: string;
  classes: string[];
  text?: string;
  position: ElementPosition;
  dimensions: ElementDimensions;
  styles: ComputedStyles;
  computedStyles: Record<string, string>;
  parent?: string;
  children?: string[];
  zIndex: number;
  isVisible: boolean;
  isInViewport: boolean;
}

export interface ImageData {
  src: string;
  alt?: string;
  naturalWidth: number;
  naturalHeight: number;
  renderedWidth: number;
  renderedHeight: number;
  aspectRatio: number;
  loading: 'lazy' | 'eager' | 'auto';
}

export interface ButtonData {
  text: string;
  type: 'button' | 'submit' | 'reset';
  disabled: boolean;
  dimensions: ElementDimensions;
  minTouchTarget: boolean; // 44x44px mínimo
  styles: ComputedStyles;
}

export interface MenuData {
  type: 'dropdown' | 'context' | 'navigation';
  items: Array<{
    text: string;
    href?: string;
    disabled?: boolean;
  }>;
  position: ElementPosition;
  dimensions: ElementDimensions;
  isOpen: boolean;
}

export interface SnapshotData {
  viewport: Viewport;
  url: string;
  timestamp: string;
  elements: ElementData[];
  images: ImageData[];
  buttons: ButtonData[];
  menus: MenuData[];
}

/**
 * Captura snapshot completo da página
 */
export function captureSnapshot(): SnapshotData {
  const viewport: Viewport = {
    width: window.innerWidth,
    height: window.innerHeight
  };

  const url = window.location.href;
  const timestamp = new Date().toISOString();

  // Capturar todos os elementos visíveis
  const elements = captureElements();
  const images = captureImages();
  const buttons = captureButtons();
  const menus = captureMenus();

  return {
    viewport,
    url,
    timestamp,
    elements,
    images,
    buttons,
    menus
  };
}

/**
 * Captura dados de todos os elementos visíveis
 */
function captureElements(): ElementData[] {
  const elements: ElementData[] = [];
  const allElements = document.querySelectorAll('*');
  const elementMap = new Map<HTMLElement, string>();

  // Primeiro, criar mapa de IDs para elementos
  allElements.forEach((el, index) => {
    const htmlEl = el as HTMLElement;
    const id = htmlEl.id || `element-${index}`;
    elementMap.set(htmlEl, id);
  });

  allElements.forEach((el) => {
    const htmlEl = el as HTMLElement;
    const style = window.getComputedStyle(htmlEl);
    const rect = htmlEl.getBoundingClientRect();

    // Verificar se elemento está visível
    const isVisible = style.display !== 'none' &&
                     style.visibility !== 'hidden' &&
                     style.opacity !== '0' &&
                     rect.width > 0 &&
                     rect.height > 0;

    if (!isVisible) return;

    const isInViewport = rect.right >= 0 &&
                        rect.bottom >= 0 &&
                        rect.left <= viewport.width &&
                        rect.top <= viewport.height;

    const elementId = elementMap.get(htmlEl) || '';
    const parent = htmlEl.parentElement ? elementMap.get(htmlEl.parentElement) : undefined;
    const children = Array.from(htmlEl.children)
      .map(child => elementMap.get(child as HTMLElement))
      .filter((id): id is string => id !== undefined);

    const zIndex = parseInt(style.zIndex) || 0;

    const elementData: ElementData = {
      tag: htmlEl.tagName.toLowerCase(),
      id: htmlEl.id || undefined,
      classes: Array.from(htmlEl.classList),
      text: htmlEl.textContent?.substring(0, 200) || undefined,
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
        // Capturar estilos computados importantes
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
      isVisible: true,
      isInViewport
    };

    elements.push(elementData);
  });

  return elements;
}

/**
 * Captura dados de todas as imagens
 */
function captureImages(): ImageData[] {
  const images: ImageData[] = [];
  const imgElements = document.querySelectorAll('img');

  imgElements.forEach((img) => {
    const imageData: ImageData = {
      src: img.src,
      alt: img.alt || undefined,
      naturalWidth: img.naturalWidth,
      naturalHeight: img.naturalHeight,
      renderedWidth: img.width,
      renderedHeight: img.height,
      aspectRatio: img.naturalWidth > 0 ? img.naturalHeight / img.naturalWidth : 0,
      loading: (img.loading as 'lazy' | 'eager' | 'auto') || 'auto'
    };

    images.push(imageData);
  });

  return images;
}

/**
 * Captura dados de todos os botões
 */
function captureButtons(): ButtonData[] {
  const buttons: ButtonData[] = [];
  const buttonElements = document.querySelectorAll('button, input[type="button"], input[type="submit"], input[type="reset"], [role="button"]');

  buttonElements.forEach((btn) => {
    const htmlEl = btn as HTMLElement;
    const style = window.getComputedStyle(htmlEl);
    const rect = htmlEl.getBoundingClientRect();

    const minTouchTarget = rect.width >= 44 && rect.height >= 44;

    const buttonData: ButtonData = {
      text: htmlEl.textContent?.trim() || (btn as HTMLInputElement).value || '',
      type: (btn as HTMLButtonElement).type || 'button',
      disabled: (btn as HTMLButtonElement).disabled || false,
      dimensions: {
        width: rect.width,
        height: rect.height
      },
      minTouchTarget,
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
      }
    };

    buttons.push(buttonData);
  });

  return buttons;
}

/**
 * Captura dados de menus
 */
function captureMenus(): MenuData[] {
  const menus: MenuData[] = [];
  
  // Procurar por elementos com role="menu", "menubar", ou estruturas de menu comuns
  const menuSelectors = [
    '[role="menu"]',
    '[role="menubar"]',
    'nav',
    '.menu',
    '.dropdown-menu',
    '[class*="menu"]'
  ];

  menuSelectors.forEach(selector => {
    const menuElements = document.querySelectorAll(selector);
    
    menuElements.forEach((menu) => {
      const htmlEl = menu as HTMLElement;
      const rect = htmlEl.getBoundingClientRect();
      const style = window.getComputedStyle(htmlEl);
      const isVisible = style.display !== 'none' && style.visibility !== 'hidden';
      
      if (!isVisible) return;

      const items: Array<{ text: string; href?: string; disabled?: boolean }> = [];
      const menuItems = htmlEl.querySelectorAll('a, button, [role="menuitem"]');
      
      menuItems.forEach((item) => {
        const itemEl = item as HTMLElement;
        items.push({
          text: itemEl.textContent?.trim() || '',
          href: (item as HTMLAnchorElement).href || undefined,
          disabled: (item as HTMLButtonElement).disabled || false
        });
      });

      const menuData: MenuData = {
        type: htmlEl.getAttribute('role') === 'menubar' ? 'navigation' : 
              htmlEl.classList.contains('dropdown') ? 'dropdown' : 'context',
        items,
        position: {
          x: rect.left,
          y: rect.top
        },
        dimensions: {
          width: rect.width,
          height: rect.height
        },
        isOpen: style.display !== 'none'
      };

      menus.push(menuData);
    });
  });

  return menus;
}

