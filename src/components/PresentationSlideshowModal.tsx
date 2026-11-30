import React, { useEffect, useState } from 'react';
import type { JSONContent } from '@tiptap/core';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { splitSlidesFromJson } from './PresentationToolbar';

interface PresentationSlideshowModalProps {
  isOpen: boolean;
  title: string;
  content: JSONContent;
  pageColor: string;
  aspectRatio?: '16:9' | '4:3';
  transition?: 'none' | 'fade' | 'slide';
  onClose: () => void;
}

function renderSlideNode(node: JSONContent, idx: number): React.ReactNode {
  const extractText = (n: JSONContent): React.ReactNode => {
    if (n.type === 'text') {
      let el: React.ReactNode = n.text || '';
      for (const m of n.marks || []) {
        if (m.type === 'bold') el = <strong key={m.type}>{el}</strong>;
        else if (m.type === 'italic') el = <em key={m.type}>{el}</em>;
        else if (m.type === 'underline') el = <u key={m.type}>{el}</u>;
        else if (m.type === 'strike') el = <s key={m.type}>{el}</s>;
        else if (m.type === 'textStyle' && m.attrs?.color) {
          el = <span style={{ color: m.attrs.color }}>{el}</span>;
        }
      }
      return el;
    }
    return Array.isArray(n.content) ? n.content.map((c, i) => <React.Fragment key={i}>{extractText(c)}</React.Fragment>) : null;
  };

  if (node.type === 'heading') {
    const level = Number(node.attrs?.level || 1);
    const sizeCls =
      level === 1 ? 'text-4xl font-bold mb-4' : level === 2 ? 'text-2xl font-semibold mb-3' : 'text-xl font-semibold mb-2';
    return <div key={idx} className={sizeCls}>{extractText(node)}</div>;
  }
  if (node.type === 'bulletList') {
    return (
      <ul key={idx} className="mb-4 list-disc space-y-2 pl-7 text-xl">
        {(node.content || []).map((li, i) => (
          <li key={i}>{extractText(li)}</li>
        ))}
      </ul>
    );
  }
  if (node.type === 'orderedList') {
    return (
      <ol key={idx} className="mb-4 list-decimal space-y-2 pl-7 text-xl">
        {(node.content || []).map((li, i) => (
          <li key={i}>{extractText(li)}</li>
        ))}
      </ol>
    );
  }
  if (node.type === 'callout') {
    return (
      <div key={idx} className="my-4 rounded-lg border-l-4 border-blue-500 bg-blue-500/10 p-4 text-lg">
        {(node.content || []).map((c, i) => renderSlideNode(c, i))}
      </div>
    );
  }
  if (node.type === 'image' && node.attrs?.src) {
    return <img key={idx} src={node.attrs.src} alt="" className="my-3 max-h-80 rounded object-contain" />;
  }
  return <p key={idx} className="mb-3 text-xl leading-relaxed">{extractText(node)}</p>;
}

export const PresentationSlideshowModal: React.FC<PresentationSlideshowModalProps> = ({
  isOpen,
  title,
  content,
  pageColor,
  aspectRatio = '16:9',
  transition = 'fade',
  onClose,
}) => {
  const [slideIdx, setSlideIdx] = useState(0);
  const slides = splitSlidesFromJson(content);

  useEffect(() => {
    if (!isOpen) return;
    setSlideIdx(0);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        setSlideIdx((i) => Math.min(slides.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        setSlideIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, slides.length, onClose]);

  if (!isOpen) return null;

  const isDarkSlide =
    pageColor.toLowerCase() === '#0f172a' || pageColor.toLowerCase() === '#1e293b';
  const currentNodes = slides[slideIdx] || [];

  return (
    <div
      data-testid="presentation-slideshow-modal"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/95 p-6"
    >
      <div className="mb-3 flex w-full max-w-5xl items-center justify-between text-xs text-slate-300">
        <span className="font-medium">{title}</span>
        <div className="flex items-center gap-3">
          <span className="font-mono">
            Slide {slideIdx + 1} / {slides.length}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded bg-white/10 px-2.5 py-1 text-white hover:bg-white/20"
          >
            <X className="h-3.5 w-3.5" /> Tutup (Esc)
          </button>
        </div>
      </div>

      <div
        key={slideIdx}
        style={{
          backgroundColor: pageColor || '#FFFFFF',
          color: isDarkSlide ? '#F8FAFC' : '#111827',
          aspectRatio: aspectRatio === '4:3' ? '4 / 3' : '16 / 9',
        }}
        className={`w-full max-w-5xl overflow-auto rounded-md p-12 shadow-2xl ${
          transition === 'fade' ? 'animate-fadeIn' : ''
        }`}
      >
        {currentNodes.length > 0 ? currentNodes.map((n, i) => renderSlideNode(n, i)) : null}
      </div>

      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          disabled={slideIdx <= 0}
          onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
          className="inline-flex items-center gap-1 rounded-full bg-white/10 px-4 py-1.5 text-xs text-white hover:bg-white/20 disabled:opacity-30"
        >
          <ChevronLeft className="h-4 w-4" /> Sebelumnya
        </button>
        <button
          type="button"
          disabled={slideIdx >= slides.length - 1}
          onClick={() => setSlideIdx((i) => Math.min(slides.length - 1, i + 1))}
          className="inline-flex items-center gap-1 rounded-full bg-white/10 px-4 py-1.5 text-xs text-white hover:bg-white/20 disabled:opacity-30"
        >
          Berikutnya <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
