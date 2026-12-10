import React from 'react';

const ALLOWED_TAGS = new Set(['P', 'BR', 'STRONG', 'B', 'EM', 'I', 'U', 'H2', 'H3', 'BLOCKQUOTE']);

export function sanitizeRichHtml(input: string): string {
  if (!input || typeof input !== 'string') return '';
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return input.replace(/<[^>]*>/g, '');
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(input, 'text/html');

  function cleanNode(node: Node): string {
    if (node.nodeType === Node.TEXT_NODE) {
      return (node.textContent || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    }
    if (node.nodeType !== Node.ELEMENT_NODE) {
      return '';
    }
    const el = node as Element;
    const tag = el.tagName.toUpperCase();
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'IFRAME' || tag === 'OBJECT') {
      return '';
    }
    const inner = Array.from(el.childNodes).map(cleanNode).join('');
    if (!ALLOWED_TAGS.has(tag)) {
      if (tag === 'DIV') {
        return `<p>${inner}</p>`;
      }
      return inner;
    }
    const lower = tag.toLowerCase();
    if (lower === 'br') {
      return '<br />';
    }
    return `<${lower}>${inner}</${lower}>`;
  }

  const result = Array.from(doc.body.childNodes).map(cleanNode).join('');
  return result.trim() || `<p>${input.replace(/<[^>]*>/g, '')}</p>`;
}

export function renderSafeRichNodes(html: string): React.ReactNode[] {
  if (!html) return [];
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return [<p key="fallback">{html.replace(/<[^>]*>/g, '')}</p>];
  }
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  let keyCounter = 0;
  function toReact(node: Node): React.ReactNode {
    const key = `n-${keyCounter++}`;
    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) {
      return null;
    }
    const el = node as Element;
    const tag = el.tagName.toUpperCase();
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'IFRAME') {
      return null;
    }
    const children = Array.from(el.childNodes).map(toReact);
    switch (tag) {
      case 'P':
        return (
          <p key={key} className="mb-5 leading-[1.85] text-white/90">
            {children}
          </p>
        );
      case 'BR':
        return <br key={key} />;
      case 'STRONG':
      case 'B':
        return (
          <strong key={key} className="font-semibold text-white">
            {children}
          </strong>
        );
      case 'EM':
      case 'I':
        return (
          <em key={key} className="italic text-[#F06AB4]/95">
            {children}
          </em>
        );
      case 'U':
        return (
          <u key={key} className="underline decoration-[#DA1884]/70 underline-offset-4">
            {children}
          </u>
        );
      case 'H2':
        return (
          <h2 key={key} className="font-display text-xl font-bold text-white mt-7 mb-3">
            {children}
          </h2>
        );
      case 'H3':
        return (
          <h3 key={key} className="font-display text-lg font-semibold text-white mt-6 mb-2">
            {children}
          </h3>
        );
      case 'BLOCKQUOTE':
        return (
          <blockquote
            key={key}
            className="my-6 rounded-[12px] bg-[#18181C] border border-white/10 px-5 py-4 italic text-white/85"
          >
            {children}
          </blockquote>
        );
      case 'DIV':
        return (
          <div key={key} className="mb-4 leading-[1.85] text-white/90">
            {children}
          </div>
        );
      default:
        return <React.Fragment key={key}>{children}</React.Fragment>;
    }
  }

  const nodes = Array.from(doc.body.childNodes).map(toReact).filter(Boolean);
  return nodes.length > 0 ? nodes : [<p key="plain">{html.replace(/<[^>]*>/g, '')}</p>];
}

export async function compressCoverImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Görsel okunamadı.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Geçersiz görsel dosyası.'));
      img.onload = () => {
        const maxWidth = 720;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Görsel işlenemedi.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
