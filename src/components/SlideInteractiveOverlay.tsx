import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import type { JSONContent } from '@tiptap/core';
import type { Node as PmNode } from '@tiptap/pm/model';
import {
  Copy,
  GripVertical,
  Minus,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { SLIDE_TRANSFORM_NODE_TYPES } from '../editor/extensions/SlideTransform';

export type SlideDraggableElementKind =
  | 'text'
  | 'heading'
  | 'card'
  | 'list'
  | 'table'
  | 'image';

export const SLIDE_DRAG_ELEMENT_MIME = 'application/x-cakrawala-slide-element';

interface SlideInteractiveOverlayProps {
  editor: Editor | null;
  editorTick: number;
  scale: number;
  paperRef: React.RefObject<HTMLDivElement | null>;
  activeTool: 'select' | 'text';
  onSwitchToTextTool: () => void;
  onRequestImageUpload: () => void;
  notify: (msg: string) => void;
}

interface SelectedElementState {
  pos: number;
  nodeName: string;
  dom: HTMLElement;
}

interface BoxRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

type ResizeDirection = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

const TRANSFORM_TYPE_SET = new Set<string>(SLIDE_TRANSFORM_NODE_TYPES);

/** Finds exact ProseMirror node + position matching a rendered DOM element inside `.ProseMirror`. */
function findPmNodeByDom(
  editor: Editor,
  targetDom: HTMLElement
): { pos: number; node: PmNode; dom: HTMLElement } | null {
  let matched: { pos: number; node: PmNode; dom: HTMLElement } | null = null;
  editor.state.doc.descendants((node, pos) => {
    if (!TRANSFORM_TYPE_SET.has(node.type.name)) return true;
    const nd = editor.view.nodeDOM(pos);
    if (!(nd instanceof HTMLElement)) return true;
    if (nd === targetDom) {
      matched = { pos, node, dom: nd };
      return false;
    }
    if (node.type.name === 'table' && nd.querySelector('table') === targetDom) {
      matched = { pos, node, dom: targetDom };
      return false;
    }
    return true;
  });
  return matched;
}

/** Resolves the clickable visual block or image inside a slide's `.ProseMirror` DOM tree. */
function resolveSlideTargetDom(editor: Editor, rawTarget: EventTarget | null): HTMLElement | null {
  if (!(rawTarget instanceof HTMLElement || rawTarget instanceof SVGElement)) return null;
  const pmRoot = editor.view.dom;
  if (!pmRoot.contains(rawTarget)) return null;
  if (rawTarget === pmRoot) return null;

  // Prefer selecting an individual image/chart inside a card or slide cleanly when clicked.
  const closestImg = (rawTarget instanceof Element ? rawTarget.closest('img') : null) as HTMLElement | null;
  if (closestImg && pmRoot.contains(closestImg)) {
    return closestImg;
  }

  let cur: HTMLElement | null =
    rawTarget instanceof HTMLElement ? rawTarget : (rawTarget.parentElement as HTMLElement | null);
  while (cur && cur.parentElement && cur.parentElement !== pmRoot) {
    cur = cur.parentElement;
  }
  if (!cur || cur === pmRoot) return null;

  if (cur.classList.contains('tableWrapper')) {
    const tbl = cur.querySelector('table');
    return tbl instanceof HTMLElement ? tbl : cur;
  }
  return cur;
}

export function buildInsertedSlideNodeJson(kind: SlideDraggableElementKind): JSONContent {
  if (kind === 'heading') {
    return {
      type: 'heading',
      attrs: { level: 2, slideW: '420px' },
      content: [{ type: 'text', text: 'Judul Bagian Baru' }],
    };
  }
  if (kind === 'card') {
    return {
      type: 'callout',
      attrs: {
        variant: 'info',
        shape: 'card',
        bgColor: '#EFF6FF',
        borderColor: '#2563EB',
        textColor: '#0F172A',
        slideW: '360px',
      },
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'text', marks: [{ type: 'bold' }], text: 'Kartu Sorotan' },
          ],
        },
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'Seret untuk menggeser atau tarik sudut untuk ubah ukuran.' }],
        },
      ],
    };
  }
  if (kind === 'list') {
    return {
      type: 'bulletList',
      attrs: { slideW: '340px' },
      content: [
        {
          type: 'listItem',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Poin pembahasan utama' }] }],
        },
        {
          type: 'listItem',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Poin pendukung berikutnya' }] }],
        },
      ],
    };
  }
  if (kind === 'table') {
    return {
      type: 'table',
      attrs: { slideW: '420px' },
      content: [
        {
          type: 'tableRow',
          content: [
            { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Aspek' }] }] },
            { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Target' }] }] },
          ],
        },
        {
          type: 'tableRow',
          content: [
            { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Kualitas' }] }] },
            { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '100%' }] }] },
          ],
        },
      ],
    };
  }
  return {
    type: 'callout',
    attrs: {
      variant: 'note',
      shape: 'frame',
      borderColor: '#94A3B8',
      slideW: '320px',
    },
    content: [
      {
        type: 'paragraph',
        content: [{ type: 'text', text: 'Kotak teks — klik 2x untuk mengedit, seret untuk pindah.' }],
      },
    ],
  };
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function applyLiveSlideTransformDom(
  dom: HTMLElement,
  tx: number,
  ty: number,
  scaleVal: number,
  widthCss: string | null
) {
  if (tx !== 0) {
    dom.setAttribute('data-slide-x', String(Math.round(tx)));
    dom.style.setProperty('--slide-tx', `${Math.round(tx)}px`);
  } else {
    dom.removeAttribute('data-slide-x');
    dom.style.removeProperty('--slide-tx');
  }
  if (ty !== 0) {
    dom.setAttribute('data-slide-y', String(Math.round(ty)));
    dom.style.setProperty('--slide-ty', `${Math.round(ty)}px`);
  } else {
    dom.removeAttribute('data-slide-y');
    dom.style.removeProperty('--slide-ty');
  }
  if (scaleVal !== 1) {
    const cleanS = Number(scaleVal.toFixed(3));
    dom.setAttribute('data-slide-scale', String(cleanS));
    dom.style.setProperty('--slide-scale', String(cleanS));
  } else {
    dom.removeAttribute('data-slide-scale');
    dom.style.removeProperty('--slide-scale');
  }
  if (widthCss) {
    dom.setAttribute('data-slide-w', widthCss);
    dom.style.setProperty('--slide-w', widthCss);
  } else {
    dom.removeAttribute('data-slide-w');
    dom.style.removeProperty('--slide-w');
  }
}

export const SlideInteractiveOverlay: React.FC<SlideInteractiveOverlayProps> = ({
  editor,
  editorTick,
  scale,
  paperRef,
  activeTool,
  onSwitchToTextTool,
  onRequestImageUpload,
  notify,
}) => {
  const [selected, setSelected] = useState<SelectedElementState | null>(null);
  const [boxRect, setBoxRect] = useState<BoxRect | null>(null);
  const [guideLines, setGuideLines] = useState<{ cx: boolean; cy: boolean }>({ cx: false, cy: false });
  const [isPaletteDropHover, setIsPaletteDropHover] = useState(false);
  const [liveBadge, setLiveBadge] = useState<string | null>(null);

  const selectedRef = useRef<SelectedElementState | null>(null);
  const isManipulatingRef = useRef(false);

  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  const measureDomBox = useCallback(
    (dom: HTMLElement | null): BoxRect | null => {
      const paperEl = paperRef.current;
      if (!paperEl || !dom || !dom.isConnected) return null;
      const pr = paperEl.getBoundingClientRect();
      const dr = dom.getBoundingClientRect();
      if (dr.width === 0 && dr.height === 0) return null;
      return {
        left: dr.left - pr.left + paperEl.scrollLeft,
        top: dr.top - pr.top + paperEl.scrollTop,
        width: dr.width,
        height: dr.height,
      };
    },
    [paperRef]
  );

  // Clear selection if document/editor resets or node gets deleted; resolve fresh DOM synchronously on re-render.
  useEffect(() => {
    const cur = selectedRef.current;
    if (!editor || !cur) {
      setBoxRect(null);
      return;
    }
    let liveDom: HTMLElement | null = cur.dom.isConnected ? cur.dom : null;
    if (!liveDom && cur.pos < editor.state.doc.content.size) {
      const nd = editor.view.nodeDOM(cur.pos);
      if (nd instanceof HTMLElement) {
        liveDom =
          cur.nodeName === 'table' && nd.classList.contains('tableWrapper')
            ? (nd.querySelector('table') as HTMLElement) || nd
            : nd;
      }
    }
    if (!liveDom || cur.pos >= editor.state.doc.content.size) {
      setSelected(null);
      setBoxRect(null);
      return;
    }
    if (liveDom !== cur.dom) {
      const updated = { ...cur, dom: liveDom };
      selectedRef.current = updated;
      setSelected(updated);
    }
    const rect = measureDomBox(liveDom);
    setBoxRect(rect);
  }, [editor, editorTick, scale, measureDomBox]);

  // Keep overlay hugged tightly on window/scroll resize.
  useEffect(() => {
    const onResize = () => {
      if (selectedRef.current) {
        setBoxRect(measureDomBox(selectedRef.current.dom));
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [measureDomBox]);

  // Esc clears element selection cleanly.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && selectedRef.current) {
        setSelected(null);
        setBoxRect(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /** Commits transform attributes onto the ProseMirror node at `pos` atomically and syncs DOM immediately. */
  const commitNodeAttrs = useCallback(
    (pos: number, patch: Record<string, unknown>) => {
      if (!editor) return;
      const node = editor.state.doc.nodeAt(pos);
      if (!node) return;
      const tr = editor.state.tr.setNodeMarkup(pos, undefined, {
        ...node.attrs,
        ...patch,
      });
      editor.view.dispatch(tr);

      const syncDom = () => {
        const updatedDom = editor.view.nodeDOM(pos);
        const resolved =
          updatedDom instanceof HTMLElement
            ? node.type.name === 'table' && updatedDom.classList.contains('tableWrapper')
              ? (updatedDom.querySelector('table') as HTMLElement) || updatedDom
              : updatedDom
            : null;
        if (resolved) {
          const nextSel = { pos, nodeName: node.type.name, dom: resolved };
          selectedRef.current = nextSel;
          setSelected(nextSel);
          setBoxRect(measureDomBox(resolved));
        }
      };
      syncDom();
      window.requestAnimationFrame(syncDom);
    },
    [editor, measureDomBox]
  );

  /** Inserts an element (from palette drag/drop or dropped image) positioned at client coordinates. */
  const insertElementAtClientPoint = useCallback(
    (kindOrJson: SlideDraggableElementKind | JSONContent, clientX: number, clientY: number) => {
      if (!editor || !paperRef.current) return;
      const nodeJson =
        typeof kindOrJson === 'string' ? buildInsertedSlideNodeJson(kindOrJson) : kindOrJson;
      const insertPos = editor.state.doc.content.size;
      const tr = editor.state.tr.insert(insertPos, editor.schema.nodeFromJSON(nodeJson));
      editor.view.dispatch(tr);

      window.requestAnimationFrame(() => {
        const paperEl = paperRef.current;
        if (!paperEl) return;
        const inserted = editor.view.nodeDOM(insertPos);
        const targetDom =
          inserted instanceof HTMLElement
            ? inserted.classList.contains('tableWrapper')
              ? (inserted.querySelector('table') as HTMLElement) || inserted
              : inserted
            : null;
        if (!targetDom) return;
        const elRect = targetDom.getBoundingClientRect();
        const paperRect = paperEl.getBoundingClientRect();
        const clampedClientX = clamp(clientX, paperRect.left + 40, paperRect.right - 40);
        const clampedClientY = clamp(clientY, paperRect.top + 28, paperRect.bottom - 28);
        const curCenterX = elRect.left + elRect.width / 2;
        const curCenterY = elRect.top + elRect.height / 2;
        const nextTx = Math.round(clampedClientX - curCenterX);
        const nextTy = Math.round(clampedClientY - curCenterY);

        const insertedNode = editor.state.doc.nodeAt(insertPos);
        if (insertedNode) {
          editor.view.dispatch(
            editor.state.tr.setNodeMarkup(insertPos, undefined, {
              ...insertedNode.attrs,
              slideX: nextTx,
              slideY: nextTy,
            })
          );
          window.requestAnimationFrame(() => {
            const refreshed = editor.view.nodeDOM(insertPos);
            const dom2 =
              refreshed instanceof HTMLElement
                ? refreshed.classList.contains('tableWrapper')
                  ? (refreshed.querySelector('table') as HTMLElement) || refreshed
                  : refreshed
                : null;
            if (dom2) {
              setSelected({ pos: insertPos, nodeName: insertedNode.type.name, dom: dom2 });
              setBoxRect(measureDomBox(dom2));
            }
          });
        }
      });
    },
    [editor, paperRef, scale, measureDomBox]
  );

  /** Starts free 2D drag-and-drop movement of an already-selected or newly-clicked element. */
  const startDragMove = useCallback(
    (
      target: { pos: number; nodeName: string; dom: HTMLElement },
      startClientX: number,
      startClientY: number
    ) => {
      if (!editor || !paperRef.current) return;
      const pmNode = editor.state.doc.nodeAt(target.pos);
      if (!pmNode) return;

      isManipulatingRef.current = true;
      const startTx = Number(pmNode.attrs?.slideX || 0);
      const startTy = Number(pmNode.attrs?.slideY || 0);
      const curScale = Number(pmNode.attrs?.slideScale || 1) || 1;
      const curW = typeof pmNode.attrs?.slideW === 'string' ? pmNode.attrs.slideW : null;

      const paperRect = paperRef.current.getBoundingClientRect();
      const startElRect = target.dom.getBoundingClientRect();
      const startElCenterX = startElRect.left + startElRect.width / 2;
      const startElCenterY = startElRect.top + startElRect.height / 2;
      const paperCenterX = paperRect.left + paperRect.width / 2;
      const paperCenterY = paperRect.top + paperRect.height / 2;

      let finalX = startTx;
      let finalY = startTy;
      let moved = false;

      const onMove = (ev: MouseEvent) => {
        const dx = ev.clientX - startClientX;
        const dy = ev.clientY - startClientY;
        if (!moved && Math.abs(dx) < 3 && Math.abs(dy) < 3) return;
        moved = true;

        let nextX = Math.round(startTx + dx);
        let nextY = Math.round(startTy + dy);

        const projectedCenterX = startElCenterX + (nextX - startTx);
        const projectedCenterY = startElCenterY + (nextY - startTy);
        const snapX = Math.abs(projectedCenterX - paperCenterX) <= 7;
        const snapY = Math.abs(projectedCenterY - paperCenterY) <= 7;
        if (snapX) {
          nextX = Math.round(startTx + (paperCenterX - startElCenterX));
        }
        if (snapY) {
          nextY = Math.round(startTy + (paperCenterY - startElCenterY));
        }

        finalX = nextX;
        finalY = nextY;
        setGuideLines({ cx: snapX, cy: snapY });
        setLiveBadge(`X: ${nextX >= 0 ? `+${nextX}` : nextX} · Y: ${nextY >= 0 ? `+${nextY}` : nextY}`);
        applyLiveSlideTransformDom(target.dom, nextX, nextY, curScale, curW);
        setBoxRect(measureDomBox(target.dom));
      };

      const onUp = () => {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        isManipulatingRef.current = false;
        setGuideLines({ cx: false, cy: false });
        setLiveBadge(null);
        if (moved) {
          commitNodeAttrs(target.pos, { slideX: finalX, slideY: finalY });
        }
      };

      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    },
    [editor, paperRef, scale, measureDomBox, commitNodeAttrs]
  );

  /** Starts 8-handle shrinking / enlarging (resize) of the selected slide element. */
  const startResize = useCallback(
    (dir: ResizeDirection, e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const target = selectedRef.current;
      if (!editor || !target || !paperRef.current) return;
      const pmNode = editor.state.doc.nodeAt(target.pos);
      if (!pmNode) return;

      isManipulatingRef.current = true;
      const startX = e.clientX;
      const startY = e.clientY;
      const startRect = target.dom.getBoundingClientRect();
      const paperRect = paperRef.current.getBoundingClientRect();
      const maxCanvasW = Math.max(240, Math.round(paperRect.width));

      const curTx = Number(pmNode.attrs?.slideX || 0);
      const curTy = Number(pmNode.attrs?.slideY || 0);
      const startScale = Number(pmNode.attrs?.slideScale || 1) || 1;
      const startWAttr = typeof pmNode.attrs?.slideW === 'string' ? pmNode.attrs.slideW : null;
      const startUnscaledW = Math.round(startRect.width / (target.nodeName === 'image' ? 1 : startScale));

      const isImage = target.nodeName === 'image';
      const isHorizontalSide = dir === 'e' || dir === 'w';
      const xSign = dir.includes('e') ? 1 : dir.includes('w') ? -1 : 0;
      const ySign = dir.includes('s') ? 1 : dir.includes('n') ? -1 : 0;

      let nextScale = startScale;
      let nextW: string | null = startWAttr;

      const onMove = (ev: MouseEvent) => {
        const dx = (ev.clientX - startX) * xSign;
        const dy = (ev.clientY - startY) * ySign;

        if (isImage) {
          // Resizing images directly adjusts clean responsive pixel width 1:1 while preserving aspect ratio.
          const deltaScreen = Math.abs(dx) >= Math.abs(dy) ? dx : dy * (startRect.width / Math.max(24, startRect.height));
          const candidatePx = clamp(
            Math.round(startRect.width + deltaScreen),
            44,
            maxCanvasW
          );
          nextW = `${candidatePx}px`;
          setLiveBadge(`${candidatePx}px`);
          applyLiveSlideTransformDom(target.dom, curTx, curTy, startScale, nextW);
          setBoxRect(measureDomBox(target.dom));
          return;
        }

        if (isHorizontalSide) {
          const candidatePx = clamp(
            Math.round(startUnscaledW + dx),
            110,
            maxCanvasW - 12
          );
          nextW = `${candidatePx}px`;
          setLiveBadge(`Lebar ${candidatePx}px`);
          applyLiveSlideTransformDom(target.dom, curTx, curTy, startScale, nextW);
          setBoxRect(measureDomBox(target.dom));
          return;
        }

        // Corners and top/bottom edge handles proportionally shrink or enlarge text, cards & tables.
        const dominantRatio =
          dir === 'n' || dir === 's'
            ? (startRect.height + dy) / Math.max(24, startRect.height)
            : Math.abs(dx) >= Math.abs(dy)
            ? (startRect.width + dx) / Math.max(36, startRect.width)
            : (startRect.height + dy) / Math.max(24, startRect.height);

        nextScale = Number(clamp(startScale * dominantRatio, 0.4, 2.4).toFixed(2));
        setLiveBadge(`${Math.round(nextScale * 100)}%`);
        applyLiveSlideTransformDom(target.dom, curTx, curTy, nextScale, nextW);
        setBoxRect(measureDomBox(target.dom));
      };

      const onUp = () => {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        isManipulatingRef.current = false;
        setLiveBadge(null);
        commitNodeAttrs(target.pos, {
          slideScale: nextScale,
          slideW: nextW,
        });
      };

      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    },
    [editor, paperRef, scale, measureDomBox, commitNodeAttrs]
  );

  // Wire canvas click-to-select, drag-to-move in Select mode, double-click-to-edit, and drag-and-drop dropzone!
  useEffect(() => {
    const paperEl = paperRef.current;
    if (!editor || !paperEl) return;

    const handleMouseDown = (ev: MouseEvent) => {
      if (isManipulatingRef.current) return;
      if (ev.target instanceof HTMLElement && ev.target.closest('[data-testid="slide-interactive-overlay"]')) {
        return;
      }
      const targetDom = resolveSlideTargetDom(editor, ev.target);
      if (!targetDom) {
        setSelected(null);
        setBoxRect(null);
        return;
      }
      const match = findPmNodeByDom(editor, targetDom);
      if (!match) {
        setSelected(null);
        setBoxRect(null);
        return;
      }

      const targetInfo: SelectedElementState = {
        pos: match.pos,
        nodeName: match.node.type.name,
        dom: match.dom,
      };
      const wasAlreadySelected = selectedRef.current?.dom === match.dom;
      setSelected(targetInfo);
      setBoxRect(measureDomBox(match.dom));

      // In Select tool mode, clicking+dragging an image, callout pill/card, or selected element drags immediately!
      const isDirectObject =
        match.node.type.name === 'image' ||
        match.node.type.name === 'callout' ||
        match.node.type.name === 'horizontalRule';

      if (activeTool === 'select' && (isDirectObject || wasAlreadySelected)) {
        if (isDirectObject) {
          ev.preventDefault();
        }
        startDragMove(targetInfo, ev.clientX, ev.clientY);
      }
    };

    const handleDblClick = (ev: MouseEvent) => {
      const targetDom = resolveSlideTargetDom(editor, ev.target);
      if (!targetDom) return;
      const match = findPmNodeByDom(editor, targetDom);
      if (match && match.node.type.name !== 'image' && match.node.type.name !== 'horizontalRule') {
        onSwitchToTextTool();
        editor.commands.focus();
      }
    };

    const handleDragOver = (ev: DragEvent) => {
      const hasPaletteItem = ev.dataTransfer?.types.includes(SLIDE_DRAG_ELEMENT_MIME);
      const hasFiles = ev.dataTransfer?.types.includes('Files');
      if (!hasPaletteItem && !hasFiles) return;
      ev.preventDefault();
      if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'copy';
      setIsPaletteDropHover(true);
    };

    const handleDragLeave = (ev: DragEvent) => {
      if (!paperEl.contains(ev.relatedTarget as Node | null)) {
        setIsPaletteDropHover(false);
      }
    };

    const handleDrop = (ev: DragEvent) => {
      const paletteKind = ev.dataTransfer?.getData(SLIDE_DRAG_ELEMENT_MIME) as
        | SlideDraggableElementKind
        | '';
      if (paletteKind) {
        ev.preventDefault();
        setIsPaletteDropHover(false);
        if (paletteKind === 'image') {
          onRequestImageUpload();
          return;
        }
        insertElementAtClientPoint(paletteKind, ev.clientX, ev.clientY);
        notify(`Elemen "${paletteKind}" diletakkan di slide`);
        return;
      }

      const file = ev.dataTransfer?.files?.[0];
      if (file && file.type.startsWith('image/')) {
        ev.preventDefault();
        setIsPaletteDropHover(false);
        const dropX = ev.clientX;
        const dropY = ev.clientY;
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            insertElementAtClientPoint(
              {
                type: 'image',
                attrs: { src: reader.result, alt: file.name, align: 'center', widthPct: '45%' },
              },
              dropX,
              dropY
            );
            notify(`Gambar "${file.name}" ditambahkan ke slide`);
          }
        };
        reader.readAsDataURL(file);
      } else {
        setIsPaletteDropHover(false);
      }
    };

    paperEl.addEventListener('mousedown', handleMouseDown);
    paperEl.addEventListener('dblclick', handleDblClick);
    paperEl.addEventListener('dragover', handleDragOver);
    paperEl.addEventListener('dragleave', handleDragLeave);
    paperEl.addEventListener('drop', handleDrop);
    return () => {
      paperEl.removeEventListener('mousedown', handleMouseDown);
      paperEl.removeEventListener('dblclick', handleDblClick);
      paperEl.removeEventListener('dragover', handleDragOver);
      paperEl.removeEventListener('dragleave', handleDragLeave);
      paperEl.removeEventListener('drop', handleDrop);
    };
  }, [
    editor,
    paperRef,
    activeTool,
    measureDomBox,
    startDragMove,
    insertElementAtClientPoint,
    onSwitchToTextTool,
    onRequestImageUpload,
    notify,
  ]);

  const adjustScaleStep = useCallback(
    (delta: number) => {
      const target = selectedRef.current;
      if (!editor || !target || !paperRef.current) return;
      const pmNode = editor.state.doc.nodeAt(target.pos);
      if (!pmNode) return;

      if (target.nodeName === 'image') {
        const attrPx = typeof pmNode.attrs?.slideW === 'string' ? parseFloat(pmNode.attrs.slideW) : NaN;
        const liveNodeDom = editor.view.nodeDOM(target.pos);
        const liveEl = liveNodeDom instanceof HTMLElement ? liveNodeDom : target.dom;
        const curPx =
          !Number.isNaN(attrPx) && attrPx > 0
            ? attrPx
            : Math.round(liveEl.getBoundingClientRect().width);
        const maxW = Math.round(paperRef.current.getBoundingClientRect().width);
        const nextPx = clamp(Math.round(curPx * (1 + delta)), 44, maxW);
        commitNodeAttrs(target.pos, { slideW: `${nextPx}px` });
        return;
      }

      const curScale = Number(pmNode.attrs?.slideScale || 1) || 1;
      const nextScale = Number(clamp(curScale + delta, 0.4, 2.4).toFixed(2));
      commitNodeAttrs(target.pos, { slideScale: nextScale });
    },
    [editor, paperRef, scale, commitNodeAttrs]
  );

  const handleResetTransform = useCallback(() => {
    const target = selectedRef.current;
    if (!target) return;
    commitNodeAttrs(target.pos, {
      slideX: 0,
      slideY: 0,
      slideW: null,
      slideScale: 1,
    });
  }, [commitNodeAttrs]);

  const handleDuplicateSelected = useCallback(() => {
    const target = selectedRef.current;
    if (!editor || !target) return;
    const pmNode = editor.state.doc.nodeAt(target.pos);
    if (!pmNode) return;
    const json = pmNode.toJSON() as JSONContent;
    const curX = Number(pmNode.attrs?.slideX || 0);
    const curY = Number(pmNode.attrs?.slideY || 0);
    const clonedJson: JSONContent = {
      ...json,
      attrs: {
        ...(json.attrs || {}),
        slideX: curX + 24,
        slideY: curY + 24,
      },
    };
    const insertAt = target.pos + pmNode.nodeSize;
    editor.view.dispatch(editor.state.tr.insert(insertAt, editor.schema.nodeFromJSON(clonedJson)));
    window.requestAnimationFrame(() => {
      const nd = editor.view.nodeDOM(insertAt);
      if (nd instanceof HTMLElement) {
        setSelected({ pos: insertAt, nodeName: pmNode.type.name, dom: nd });
        setBoxRect(measureDomBox(nd));
      }
    });
  }, [editor, measureDomBox]);

  const handleDeleteSelected = useCallback(() => {
    const target = selectedRef.current;
    if (!editor || !target) return;
    const pmNode = editor.state.doc.nodeAt(target.pos);
    if (!pmNode) return;
    if (editor.state.doc.childCount <= 1 && editor.state.doc.firstChild === pmNode) {
      // Clear instead of leaving ProseMirror completely empty without a paragraph.
      editor.chain().focus().clearContent().run();
    } else {
      editor.view.dispatch(
        editor.state.tr.delete(target.pos, target.pos + pmNode.nodeSize)
      );
    }
    setSelected(null);
    setBoxRect(null);
  }, [editor]);

  const pmNode = selected && editor ? editor.state.doc.nodeAt(selected.pos) : null;
  const currentScalePct = pmNode
    ? selected?.nodeName === 'image' && boxRect
      ? `${Math.round(boxRect.width)}px`
      : `${Math.round((Number(pmNode.attrs?.slideScale || 1) || 1) * 100)}%`
    : '100%';
  const isModified = Boolean(
    pmNode &&
      (Number(pmNode.attrs?.slideX || 0) !== 0 ||
        Number(pmNode.attrs?.slideY || 0) !== 0 ||
        Boolean(pmNode.attrs?.slideW) ||
        Number(pmNode.attrs?.slideScale || 1) !== 1)
  );

  const handleConfigs: Array<{ dir: ResizeDirection; cursor: string; style: React.CSSProperties }> = [
    { dir: 'nw', cursor: 'nwse-resize', style: { left: -5, top: -5 } },
    { dir: 'n', cursor: 'ns-resize', style: { left: '50%', top: -5, transform: 'translateX(-50%)' } },
    { dir: 'ne', cursor: 'nesw-resize', style: { right: -5, top: -5 } },
    { dir: 'e', cursor: 'ew-resize', style: { right: -5, top: '50%', transform: 'translateY(-50%)' } },
    { dir: 'se', cursor: 'nwse-resize', style: { right: -5, bottom: -5 } },
    { dir: 's', cursor: 'ns-resize', style: { left: '50%', bottom: -5, transform: 'translateX(-50%)' } },
    { dir: 'sw', cursor: 'nesw-resize', style: { left: -5, bottom: -5 } },
    { dir: 'w', cursor: 'ew-resize', style: { left: -5, top: '50%', transform: 'translateY(-50%)' } },
  ];

  return (
    <div
      data-testid="slide-interactive-overlay"
      className="no-print pointer-events-none absolute inset-0 z-30"
    >
      {/* Visual Dropzone Ring when dragging an element or image onto the slide */}
      {isPaletteDropHover && (
        <div className="absolute inset-1.5 flex items-center justify-center rounded-lg border-2 border-dashed border-sky-500 bg-sky-500/10">
          <span className="rounded-full bg-sky-600 px-3 py-1 text-xs font-semibold text-white shadow">
            Lepaskan di sini untuk meletakkan elemen
          </span>
        </div>
      )}

      {/* Magnetic Alignment Guides while dragging */}
      {guideLines.cx && (
        <div className="absolute inset-y-0 left-1/2 w-px border-l border-dashed border-sky-500/80" />
      )}
      {guideLines.cy && (
        <div className="absolute inset-x-0 top-1/2 h-px border-t border-dashed border-sky-500/80" />
      )}

      {/* Selected Element Selection Box + Drag Handle + 8 Resize Handles + Quick Actions */}
      {selected && boxRect && (
        <div
          data-testid="slide-selection-box"
          style={{
            left: boxRect.left,
            top: boxRect.top,
            width: Math.max(24, boxRect.width),
            height: Math.max(20, boxRect.height),
          }}
          className="pointer-events-none absolute border-2 border-blue-600 shadow-[0_0_0_1px_rgba(255,255,255,0.65)]"
        >
          {/* Top Move Handle Pill (Drag anywhere on slide) */}
          <button
            type="button"
            data-testid="slide-element-drag-handle"
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              startDragMove(selected, e.clientX, e.clientY);
            }}
            title="Seret untuk memindahkan elemen di slide (Drag & Drop)"
            className="pointer-events-auto absolute -top-7 left-0 inline-flex cursor-grab items-center gap-1 rounded-md bg-blue-600 px-2 py-0.5 text-[10.5px] font-semibold text-white shadow-md active:cursor-grabbing"
          >
            <GripVertical className="h-3 w-3" />
            <span>Geser</span>
            <span className="rounded bg-white/20 px-1 font-mono text-[9.5px]">
              {liveBadge || currentScalePct}
            </span>
          </button>

          {/* 8 Corner & Side Resize Handles */}
          {handleConfigs.map((h) => (
            <div
              key={h.dir}
              data-testid={`slide-resize-handle-${h.dir}`}
              onMouseDown={(e) => startResize(h.dir, e)}
              title={`Tarik untuk memperkecil / memperbesar (${h.dir})`}
              style={{ ...h.style, cursor: h.cursor }}
              className="pointer-events-auto absolute h-2.5 w-2.5 rounded-[2px] border-[1.5px] border-blue-600 bg-white shadow transition-transform hover:scale-125"
            />
          ))}

          {/* Floating Bottom Control Pill: Shrink (-), Enlarge (+), Reset, Duplicate, Delete */}
          <div
            data-testid="slide-element-actions"
            className="pointer-events-auto absolute -bottom-8 left-1/2 flex -translate-x-1/2 items-center gap-0.5 rounded-full border border-slate-700/40 bg-slate-900/95 px-1.5 py-0.5 text-[10.5px] text-white shadow-lg"
          >
            <button
              type="button"
              data-testid="slide-shrink-btn"
              onClick={(e) => {
                e.stopPropagation();
                adjustScaleStep(-0.15);
              }}
              title="Perkecil elemen"
              className="inline-flex h-5 w-5 items-center justify-center rounded-full hover:bg-white/15"
            >
              <Minus className="h-3 w-3" />
            </button>
            <span className="min-w-[38px] text-center font-mono text-[10px] text-sky-200">
              {currentScalePct}
            </span>
            <button
              type="button"
              data-testid="slide-enlarge-btn"
              onClick={(e) => {
                e.stopPropagation();
                adjustScaleStep(0.15);
              }}
              title="Perbesar elemen"
              className="inline-flex h-5 w-5 items-center justify-center rounded-full hover:bg-white/15"
            >
              <Plus className="h-3 w-3" />
            </button>
            <span className="mx-0.5 h-3 w-px bg-white/15" />
            <button
              type="button"
              data-testid="slide-reset-transform-btn"
              disabled={!isModified}
              onClick={(e) => {
                e.stopPropagation();
                handleResetTransform();
              }}
              title="Kembalikan posisi & ukuran awal"
              className="inline-flex h-5 items-center gap-0.5 rounded-full px-1.5 text-[10px] text-slate-200 hover:bg-white/15 disabled:opacity-35"
            >
              <RotateCcw className="h-2.5 w-2.5" /> Reset
            </button>
            <button
              type="button"
              data-testid="slide-duplicate-element-btn"
              onClick={(e) => {
                e.stopPropagation();
                handleDuplicateSelected();
              }}
              title="Duplikat elemen"
              className="inline-flex h-5 w-5 items-center justify-center rounded-full text-slate-200 hover:bg-white/15"
            >
              <Copy className="h-2.5 w-2.5" />
            </button>
            <button
              type="button"
              data-testid="slide-delete-element-btn"
              onClick={(e) => {
                e.stopPropagation();
                handleDeleteSelected();
              }}
              title="Hapus elemen dari slide"
              className="inline-flex h-5 w-5 items-center justify-center rounded-full text-rose-300 hover:bg-rose-500/25"
            >
              <Trash2 className="h-2.5 w-2.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
