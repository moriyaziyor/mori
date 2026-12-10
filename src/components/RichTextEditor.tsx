import React, { useEffect, useRef } from 'react';
import { Bold, Heading2, Italic, Quote, Underline } from 'lucide-react';
import { sanitizeRichHtml } from '../utils/sanitizeHtml';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
}

export function RichTextEditor({ value, onChange }: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const lastExternalValue = useRef<string>(value);

  useEffect(() => {
    if (!editorRef.current) return;
    if (value !== lastExternalValue.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = sanitizeRichHtml(value);
      lastExternalValue.current = value;
    }
  }, [value]);

  useEffect(() => {
    if (editorRef.current && !editorRef.current.innerHTML && value) {
      editorRef.current.innerHTML = sanitizeRichHtml(value);
    }
  }, []);

  const exec = (command: string, arg?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, arg);
    if (editorRef.current) {
      const cleaned = sanitizeRichHtml(editorRef.current.innerHTML);
      lastExternalValue.current = cleaned;
      onChange(cleaned);
    }
  };

  const handleInput = () => {
    if (!editorRef.current) return;
    const cleaned = sanitizeRichHtml(editorRef.current.innerHTML);
    lastExternalValue.current = cleaned;
    onChange(cleaned);
  };

  return (
    <div className="rounded-[12px] bg-[#0D0D0F] border border-white/10 overflow-hidden focus-within:border-[#DA1884]">
      <div className="flex flex-wrap items-center gap-1 p-2 border-b border-white/[0.08] bg-[#141418]">
        <button
          type="button"
          onClick={() => exec('bold')}
          title="Kalın"
          className="px-2.5 py-1.5 rounded-[8px] hover:bg-white/10 text-white/80 text-xs inline-flex items-center gap-1"
        >
          <Bold className="w-3.5 h-3.5" />
          <span>Kalın</span>
        </button>
        <button
          type="button"
          onClick={() => exec('italic')}
          title="İtalik"
          className="px-2.5 py-1.5 rounded-[8px] hover:bg-white/10 text-white/80 text-xs inline-flex items-center gap-1"
        >
          <Italic className="w-3.5 h-3.5" />
          <span>İtalik</span>
        </button>
        <button
          type="button"
          onClick={() => exec('underline')}
          title="Altı Çizili"
          className="px-2.5 py-1.5 rounded-[8px] hover:bg-white/10 text-white/80 text-xs inline-flex items-center gap-1"
        >
          <Underline className="w-3.5 h-3.5" />
          <span>Altı Çizili</span>
        </button>
        <button
          type="button"
          onClick={() => exec('formatBlock', 'H2')}
          title="Başlık"
          className="px-2.5 py-1.5 rounded-[8px] hover:bg-white/10 text-white/80 text-xs inline-flex items-center gap-1"
        >
          <Heading2 className="w-3.5 h-3.5" />
          <span>Başlık</span>
        </button>
        <button
          type="button"
          onClick={() => exec('formatBlock', 'BLOCKQUOTE')}
          title="Alıntı"
          className="px-2.5 py-1.5 rounded-[8px] hover:bg-white/10 text-white/80 text-xs inline-flex items-center gap-1"
        >
          <Quote className="w-3.5 h-3.5" />
          <span>Alıntı</span>
        </button>
      </div>

      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={handleInput}
        className="min-h-[240px] max-h-[420px] overflow-y-auto p-4 text-sm sm:text-base text-white/90 font-reader-serif leading-relaxed focus:outline-none [&_p]:mb-3 [&_blockquote]:border-l [&_blockquote]:border-[#DA1884] [&_blockquote]:pl-3 [&_blockquote]:italic [&_h2]:font-display [&_h2]:text-lg [&_h2]:font-bold [&_h2]:my-3"
      />
    </div>
  );
}
