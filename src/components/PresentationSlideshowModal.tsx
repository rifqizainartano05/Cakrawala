import React, { useEffect, useState } from 'react';
import type { JSONContent } from '@tiptap/core';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { splitSlidesFromJson } from './PresentationToolbar';
import {
  SlideDecorLayer,
  getSlideTransitionMeta,
  isDarkHexColor,
  renderMiniBlocks,
} from './SlidePreviewRenderer';
import type { SlideDecorTheme, SlideTransitionEffect } from '../types/document';

interface PresentationSlideshowModalProps {
  isOpen: boolean;
  title: string;
  content: JSONContent;
  pageColor: string;
  aspectRatio?: '16:9' | '4:3';
  transition?: SlideTransitionEffect;
  slideTransitions?: SlideTransitionEffect[];
  decorTheme?: SlideDecorTheme;
  slideDecorThemes?: SlideDecorTheme[];
  onClose: () => void;
}

export const PresentationSlideshowModal: React.FC<PresentationSlideshowModalProps> = ({
  isOpen,
  title,
  content,
  pageColor,
  aspectRatio = '16:9',
  transition = 'fade',
  slideTransitions,
  decorTheme = 'none',
  slideDecorThemes,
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

  const isDarkSlide = isDarkHexColor(pageColor);
  const currentNodes = slides[slideIdx] || [];
  const activeEffect = slideTransitions?.[slideIdx] ?? transition;
  const activeAnimMeta = getSlideTransitionMeta(activeEffect);

  return (
    <div
      data-testid="presentation-slideshow-modal"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/95 p-6"
    >
      <div className="mb-3 flex w-full max-w-5xl items-center justify-between text-xs text-slate-300">
        <span className="font-medium">{title}</span>
        <div className="flex items-center gap-3">
          {activeEffect !== 'none' && (
            <span className="rounded bg-white/10 px-2 py-0.5 font-mono text-[10px] text-slate-200">
              {activeAnimMeta.label}
            </span>
          )}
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
        key={`${slideIdx}-${activeEffect}`}
        style={{
          backgroundColor: pageColor || '#FFFFFF',
          color: isDarkSlide ? '#F8FAFC' : '#111827',
          aspectRatio: aspectRatio === '4:3' ? '4 / 3' : '16 / 9',
        }}
        className={`relative flex w-full max-w-5xl flex-col justify-start overflow-auto rounded-md p-12 shadow-2xl ${activeAnimMeta.animClass}`}
      >
        <SlideDecorLayer
          decorTheme={slideDecorThemes?.[slideIdx] ?? decorTheme}
          slideIndex={slideIdx}
          totalSlides={slides.length}
        />
        <div className="relative z-10 my-auto w-full">
          {currentNodes.length > 0 ? renderMiniBlocks(currentNodes, isDarkSlide) : null}
        </div>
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
