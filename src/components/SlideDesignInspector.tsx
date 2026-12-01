import React, { useMemo, useState } from 'react';
import { Check, ChevronDown, Layers, LayoutTemplate, Search, Sliders, X } from 'lucide-react';
import {
  CURATED_SLIDE_SWATCHES,
  SLIDE_DESIGN_TEMPLATES,
  SLIDE_TEMPLATE_CATEGORIES,
  type SlideDesignTemplate,
  type SlideTemplateCategory,
} from '../data/slideTemplates';
import type { DocumentRecord, PageSetup, PresentationMeta } from '../types/document';
import { SlideMiniature } from './SlidePreviewRenderer';

interface SlideDesignInspectorProps {
  width: number;
  canEdit: boolean;
  doc: DocumentRecord;
  activeSlideIndex: number;
  slideCount: number;
  onUpdatePageSetup: (next: PageSetup) => void;
  onUpdatePresentationMeta?: (next: PresentationMeta) => void;
  onApplySlideTemplateDeck?: (tpl: SlideDesignTemplate) => void;
  onApplySingleSlidePreset?: (tpl: SlideDesignTemplate, templateSlideIdx: number) => void;
}

export const SlideDesignInspector: React.FC<SlideDesignInspectorProps> = ({
  width,
  canEdit,
  doc,
  activeSlideIndex,
  slideCount,
  onUpdatePageSetup,
  onUpdatePresentationMeta,
  onApplySlideTemplateDeck,
  onApplySingleSlidePreset,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'Semua' | SlideTemplateCategory>('Semua');
  const [previewSlideMap, setPreviewSlideMap] = useState<Record<string, number>>({});

  const ratio = doc.presentationMeta?.aspectRatio || '16:9';
  const transition = doc.presentationMeta?.transition || 'fade';
  const currentBg = (doc.pageSetup.pageColor || '#FFFFFF').toUpperCase();
  const activeSwatchLabel =
    CURATED_SLIDE_SWATCHES.find((s) => s.value.toUpperCase() === currentBg)?.label || currentBg;

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SLIDE_DESIGN_TEMPLATES.filter((tpl) => {
      if (selectedCategory !== 'Semua' && tpl.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        tpl.name.toLowerCase().includes(q) ||
        tpl.category.toLowerCase().includes(q) ||
        tpl.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [searchQuery, selectedCategory]);

  const cardThumbWidth = Math.max(180, width - 52);

  const handleChangeRatio = (nextRatio: '16:9' | '4:3') => {
    if (!canEdit) return;
    onUpdatePresentationMeta?.({ ...(doc.presentationMeta || {}), aspectRatio: nextRatio });
    onUpdatePageSetup({
      ...doc.pageSetup,
      paperSize: 'custom',
      orientation: 'landscape',
      customSize:
        nextRatio === '16:9'
          ? { widthIn: 10, heightIn: 5.625, unit: 'in' }
          : { widthIn: 10, heightIn: 7.5, unit: 'in' },
    });
  };

  return (
    <div
      data-testid="slide-design-inspector"
      className="flex-1 space-y-4 overflow-y-auto p-3 text-[11.5px]"
    >
      {/* 1. Slide Format & Theme Settings */}
      <div className="space-y-2.5 rounded-[6px] border border-[var(--ide-border)] bg-[var(--ide-bg-elevated)]/50 p-2.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.06em] text-[var(--ide-text-muted)] uppercase">
            <Sliders className="h-3 w-3 text-[var(--ide-accent)]" />
            Pengaturan Slide
          </span>
          <span className="rounded bg-[var(--ide-bg-input)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ide-text-secondary)]">
            Slide {activeSlideIndex + 1} / {slideCount}
          </span>
        </div>

        {/* Aspect Ratio */}
        <div>
          <label className="mb-1 block text-[10.5px] text-[var(--ide-text-secondary)]">
            Rasio Layar
          </label>
          <div className="grid grid-cols-2 gap-1 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] p-0.5">
            {(
              [
                { id: '16:9', label: '16:9 Lebar' },
                { id: '4:3', label: '4:3 Standar' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                disabled={!canEdit}
                data-testid={`slide-ratio-${item.id.replace(':', '-')}`}
                onClick={() => handleChangeRatio(item.id)}
                className={`rounded-[3px] py-1 text-[10.5px] font-medium transition ${
                  ratio === item.id
                    ? 'bg-[var(--ide-bg-active)] text-[var(--ide-accent)]'
                    : 'text-[var(--ide-text-muted)] hover:text-[var(--ide-text)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Slide Transition */}
        <div>
          <label className="mb-1 block text-[10.5px] text-[var(--ide-text-secondary)]">
            Transisi Putar (Play)
          </label>
          <div className="grid grid-cols-3 gap-1 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] p-0.5">
            {(
              [
                { id: 'none', label: 'Tanpa' },
                { id: 'fade', label: 'Fade' },
                { id: 'slide', label: 'Slide' },
              ] as const
            ).map((tr) => (
              <button
                key={tr.id}
                type="button"
                disabled={!canEdit}
                onClick={() =>
                  onUpdatePresentationMeta?.({
                    ...(doc.presentationMeta || {}),
                    transition: tr.id,
                  })
                }
                className={`rounded-[3px] py-1 text-[10.5px] font-medium transition ${
                  transition === tr.id
                    ? 'bg-[var(--ide-bg-active)] text-[var(--ide-accent)]'
                    : 'text-[var(--ide-text-muted)] hover:text-[var(--ide-text)]'
                }`}
              >
                {tr.label}
              </button>
            ))}
          </div>
        </div>

        {/* Curated Canvas Swatches */}
        <div>
          <div className="mb-1.5 flex items-center justify-between text-[10.5px] text-[var(--ide-text-secondary)]">
            <span>Latar Kertas Slide</span>
            <span className="font-mono text-[9.5px] text-[var(--ide-text-muted)]">
              {activeSwatchLabel}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CURATED_SLIDE_SWATCHES.map((sw) => {
              const isSelected = sw.value.toUpperCase() === currentBg;
              return (
                <button
                  key={sw.value}
                  type="button"
                  disabled={!canEdit}
                  title={sw.label}
                  data-testid={`slide-bg-swatch-${sw.value.slice(1).toLowerCase()}`}
                  onClick={() => onUpdatePageSetup({ ...doc.pageSetup, pageColor: sw.value })}
                  style={{ backgroundColor: sw.value }}
                  className={`flex h-6 w-6 items-center justify-center rounded border transition ${
                    isSelected
                      ? 'scale-110 border-[var(--ide-accent)] ring-2 ring-[var(--ide-accent)]/40'
                      : 'border-[var(--ide-border-strong)] hover:scale-105'
                  }`}
                >
                  {isSelected && (
                    <Check
                      className={`h-3 w-3 ${
                        sw.tone === 'dark' ? 'text-white' : 'text-slate-900'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2. Slide Templates Gallery */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.06em] text-[var(--ide-text-muted)] uppercase">
            <LayoutTemplate className="h-3 w-3 text-[var(--ide-accent)]" />
            Templates
          </span>
          <span className="font-mono text-[9.5px] text-[var(--ide-text-muted)]">
            {filteredTemplates.length} desain
          </span>
        </div>

        {/* Search Input + Category Dropdown */}
        <div className="space-y-1.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ide-text-muted)]" />
            <input
              type="text"
              data-testid="slide-template-search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari template (akademik, kerja...)"
              className="h-8 w-full rounded-[5px] border border-[var(--ide-border)] bg-[var(--ide-bg-input)] pr-7 pl-8 text-[11.5px] text-[var(--ide-text)] outline-none placeholder:text-[var(--ide-text-muted)] focus:border-[var(--ide-accent)]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus pencarian template"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-[var(--ide-text-muted)] hover:text-[var(--ide-text)]"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          <div className="relative">
            <select
              aria-label="Kategori template slide"
              data-testid="slide-tpl-category-select"
              value={selectedCategory}
              onChange={(e) =>
                setSelectedCategory(e.target.value as 'Semua' | SlideTemplateCategory)
              }
              className="h-8 w-full appearance-none rounded-[5px] border border-[var(--ide-border)] bg-[var(--ide-bg-input)] pl-2.5 pr-8 text-[11.5px] font-medium text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)]"
            >
              {SLIDE_TEMPLATE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  Kategori: {cat}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ide-text-muted)]" />
          </div>
        </div>

        {/* Curated Designer Cards */}
        {filteredTemplates.length === 0 ? (
          <div className="rounded-[6px] border border-[var(--ide-border)] bg-[var(--ide-bg-elevated)]/40 px-3 py-5 text-center">
            <p className="text-[11px] text-[var(--ide-text-muted)]">
              Tidak ditemukan template untuk "{searchQuery}".
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('Semua');
              }}
              className="mt-2 rounded bg-[var(--ide-bg-input)] px-2.5 py-1 text-[10.5px] font-medium text-[var(--ide-accent)] hover:bg-[var(--ide-bg-hover)]"
            >
              Tampilkan Semua
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredTemplates.map((tpl) => {
              const previewIdx = Math.min(
                tpl.slides.length - 1,
                Math.max(0, previewSlideMap[tpl.id] ?? 0)
              );
              const previewNodes = tpl.slides[previewIdx] || tpl.slides[0];
              return (
                <div
                  key={tpl.id}
                  data-testid={`slide-tpl-card-${tpl.id}`}
                  className="overflow-hidden rounded-[6px] border border-[var(--ide-border)] bg-[var(--ide-bg-elevated)]/60 transition hover:border-[var(--ide-accent)]/60"
                >
                  {/* Visual True Slide Canvas Preview */}
                  <div className="flex flex-col items-center border-b border-[var(--ide-border)] bg-[var(--ide-bg-desk)]/60 p-2">
                    <div className="overflow-hidden border border-[var(--ide-border-strong)]">
                      <SlideMiniature
                        nodes={previewNodes}
                        aspectRatio={tpl.aspectRatio}
                        pageColor={tpl.pageColor}
                        decorTheme={tpl.decorTheme}
                        slideIndex={previewIdx}
                        thumbWidth={cardThumbWidth}
                        paddingCss="42px 54px"
                      />
                    </div>

                    {/* Slide selector strip inside preview (1..4) */}
                    <div className="mt-1.5 flex w-full items-center justify-between px-0.5">
                      <span className="inline-flex items-center gap-1 font-mono text-[9.5px] text-[var(--ide-text-muted)]">
                        <Layers className="h-2.5 w-2.5" />
                        Halaman {previewIdx + 1}/{tpl.slides.length}
                      </span>
                      <div className="flex items-center gap-0.5">
                        {tpl.slides.map((_, sIdx) => (
                          <button
                            key={`${tpl.id}-p-${sIdx}`}
                            type="button"
                            onClick={() =>
                              setPreviewSlideMap((prev) => ({ ...prev, [tpl.id]: sIdx }))
                            }
                            title={`Lihat pratinjau halaman ${sIdx + 1}`}
                            className={`h-4 min-w-[16px] rounded px-1 font-mono text-[9px] font-semibold transition ${
                              previewIdx === sIdx
                                ? 'bg-[var(--ide-accent)] text-white'
                                : 'bg-[var(--ide-bg-input)] text-[var(--ide-text-muted)] hover:text-[var(--ide-text)]'
                            }`}
                          >
                            {sIdx + 1}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Title, Halaman Count & Apply Controls (Zero Description) */}
                  <div className="space-y-2 p-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="h-2 w-2 shrink-0 rounded-full border border-black/15"
                            style={{ backgroundColor: tpl.accentColor }}
                          />
                          <h4 className="truncate text-[11.5px] font-semibold text-[var(--ide-text-bright)]">
                            {tpl.name}
                          </h4>
                        </div>
                        <div className="mt-0.5 font-mono text-[10px] text-[var(--ide-text-muted)]">
                          {tpl.slides.length} Halaman
                        </div>
                      </div>
                      <span className="shrink-0 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-1.5 py-0.5 text-[9.5px] font-medium text-[var(--ide-text-secondary)]">
                        {tpl.category}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={!canEdit}
                        data-testid={`slide-tpl-apply-${tpl.id}`}
                        onClick={() => onApplySlideTemplateDeck?.(tpl)}
                        className="flex-1 rounded-[4px] bg-[var(--ide-accent)] px-2 py-1 text-[10.5px] font-semibold text-white transition hover:brightness-110 disabled:opacity-45"
                      >
                        Pakai
                      </button>
                      <button
                        type="button"
                        disabled={!canEdit}
                        data-testid={`slide-tpl-apply-single-${tpl.id}`}
                        onClick={() => onApplySingleSlidePreset?.(tpl, previewIdx)}
                        title={`Terapkan tata letak pratinjau ${previewIdx + 1} hanya ke slide aktif saat ini`}
                        className="rounded-[4px] border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2 py-1 text-[10.5px] font-medium text-[var(--ide-text-secondary)] transition hover:border-[var(--ide-accent)] hover:text-[var(--ide-text)] disabled:opacity-45"
                      >
                        Slide Ini
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
