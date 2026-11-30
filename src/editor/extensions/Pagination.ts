import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet, type EditorView } from '@tiptap/pm/view';

export interface PaginationConfig {
  enabled: boolean;
  pageHeightPx: number;
  padTopPx: number;
  padBottomPx: number;
  pageGapPx: number;
}

export interface PaginationStorage extends PaginationConfig {
  pageCount: number;
  signature: string;
  needsRecalc?: boolean;
  onPageCountChange?: (count: number) => void;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    pagination: {
      updatePaginationConfig: (config: Partial<PaginationConfig>) => ReturnType;
    };
  }
}

export const paginationPluginKey = new PluginKey<DecorationSet>('pagination');

function createSpacerElement(heightPx: number): HTMLElement {
  const el = document.createElement('div');
  el.className = 'doc-auto-page-spacer';
  el.contentEditable = 'false';
  el.style.height = `${Math.max(0, Math.round(heightPx))}px`;
  el.style.pointerEvents = 'none';
  el.style.userSelect = 'none';
  return el;
}

function createInlineSplitElement(heightPx: number): HTMLElement {
  const el = document.createElement('span');
  el.setAttribute('data-page-split-spacer', 'true');
  el.contentEditable = 'false';
  el.style.display = 'block';
  el.style.height = `${Math.max(0, Math.round(heightPx))}px`;
  el.style.pointerEvents = 'none';
  el.style.userSelect = 'none';
  return el;
}

export const Pagination = Extension.create<
  { onPageCountChange?: (count: number) => void },
  PaginationStorage
>({
  name: 'pagination',

  addOptions() {
    return {
      onPageCountChange: undefined,
    };
  },

  addStorage() {
    return {
      enabled: true,
      pageHeightPx: 1123,
      padTopPx: 96,
      padBottomPx: 96,
      pageGapPx: 24,
      pageCount: 1,
      signature: '',
      onPageCountChange: this.options.onPageCountChange,
    };
  },

  addCommands() {
    return {
      updatePaginationConfig:
        (config) =>
        ({ tr, dispatch }) => {
          Object.assign(this.storage, config);
          this.storage.needsRecalc = true;
          if (dispatch) {
            dispatch(tr.setMeta(paginationPluginKey, { forceRecalc: true }));
          }
          return true;
        },
    };
  },

  addProseMirrorPlugins() {
    const storage = this.storage;
    let rafId: number | null = null;

    const runLayoutPass = (view: EditorView) => {
      if (view.isDestroyed) return;

      if (!storage.enabled) {
        if (storage.signature !== 'off' || storage.pageCount !== 1) {
          storage.signature = 'off';
          storage.pageCount = 1;
          storage.onPageCountChange?.(1);
          const tr = view.state.tr.setMeta(paginationPluginKey, {
            decorations: DecorationSet.empty,
          });
          view.dispatch(tr);
        }
        return;
      }

      const bodyHeight = Math.max(120, storage.pageHeightPx - storage.padTopPx - storage.padBottomPx);
      const gapTotal = storage.padBottomPx + storage.pageGapPx + storage.padTopPx;

      const decorations: Decoration[] = [];
      const sigParts: string[] = [
        `${storage.pageHeightPx}:${storage.padTopPx}:${storage.padBottomPx}`,
      ];

      let pageCount = 1;
      let cursorY = 0;
      let prevMb = 0;
      let afterBreak = false;

      view.state.doc.forEach((node, offset, index) => {
        const dom = view.nodeDOM(offset);
        if (!(dom instanceof HTMLElement)) return;

        if (node.type.name === 'pageBreak' && node.attrs?.breakKind !== 'section-continuous') {
          const remaining = Math.max(0, bodyHeight - cursorY);
          const spacerH = Math.round(remaining + gapTotal);
          decorations.push(
            Decoration.node(offset, offset + node.nodeSize, {
              style: `height: ${spacerH}px; margin: 0;`,
            })
          );
          sigParts.push(`pb@${offset}=${spacerH}`);
          pageCount += 1;
          cursorY = 0;
          prevMb = 0;
          afterBreak = true;
          return;
        }

        const cs = window.getComputedStyle(dom);
        const mt = parseFloat(cs.marginTop) || 0;
        const mb = parseFloat(cs.marginBottom) || 0;

        // Subtract any existing inline page-split spacers inside this block before measuring natural height
        let existingSplitH = 0;
        dom.querySelectorAll('[data-page-split-spacer="true"]').forEach((sp) => {
          existingSplitH += (sp as HTMLElement).getBoundingClientRect().height;
        });

        const rectH = Math.max(0, dom.getBoundingClientRect().height - existingSplitH);
        const topGap = index === 0 || cursorY === 0 ? 0 : afterBreak ? mt : Math.max(prevMb, mt);

        if (cursorY > 0 && cursorY + topGap + rectH > bodyHeight) {
          // If this block is a list, try breaking between list items when list is taller than remaining space
          if (
            (node.type.name === 'bulletList' ||
              node.type.name === 'orderedList' ||
              node.type.name === 'taskList') &&
            node.childCount > 1
          ) {
            let listY = cursorY + topGap;
            let brokeInsideList = false;
            let itemPos = offset + 1;
            for (let cIdx = 0; cIdx < node.childCount; cIdx++) {
              const liNode = node.child(cIdx);
              const liDom = view.nodeDOM(itemPos);
              if (liDom instanceof HTMLElement) {
                const liCs = window.getComputedStyle(liDom);
                const liMb = parseFloat(liCs.marginBottom) || 0;
                const liH = liDom.getBoundingClientRect().height;
                if (listY > 0 && listY + liH > bodyHeight) {
                  const remaining = Math.max(0, bodyHeight - listY);
                  const spacerH = Math.round(remaining + gapTotal);
                  if (cIdx === 0) {
                    decorations.push(
                      Decoration.widget(offset, () => createSpacerElement(spacerH), {
                        key: `sp-${offset}`,
                        side: -1,
                      })
                    );
                    sigParts.push(`w@${offset}=${spacerH}`);
                  } else {
                    decorations.push(
                      Decoration.node(itemPos, itemPos + liNode.nodeSize, {
                        style: `margin-top: ${spacerH}px;`,
                      })
                    );
                    sigParts.push(`li@${itemPos}=${spacerH}`);
                  }
                  pageCount += 1;
                  listY = liH + liMb;
                  brokeInsideList = true;
                } else {
                  listY += liH + liMb;
                }
              }
              itemPos += liNode.nodeSize;
            }
            if (brokeInsideList) {
              cursorY = listY;
              prevMb = mb;
              afterBreak = false;
              return;
            }
          }

          // Standard whole-block push onto next page
          const remaining = Math.max(0, bodyHeight - cursorY);
          const spacerH = Math.round(remaining + gapTotal);
          decorations.push(
            Decoration.widget(offset, () => createSpacerElement(spacerH), {
              key: `sp-${offset}`,
              side: -1,
            })
          );
          sigParts.push(`w@${offset}=${spacerH}`);
          pageCount += 1;
          cursorY = rectH;
          prevMb = mb;
          afterBreak = false;
        } else {
          cursorY += topGap + rectH;
          prevMb = mb;
          afterBreak = false;
        }

        // If a single block itself (e.g. a 60-line giant paragraph without Enter) exceeds one page
        if (rectH > bodyHeight && node.type.name === 'paragraph' && node.textContent.length > 40) {
          const lineHeightPx = parseFloat(cs.lineHeight) || 22;
          const approxLinesPerPage = Math.max(4, Math.floor((bodyHeight - 8) / lineHeightPx));
          const totalTextLen = node.textContent.length;
          const totalApproxLines = Math.max(1, Math.round(rectH / lineHeightPx));

          if (totalApproxLines > approxLinesPerPage) {
            const pagesInBlock = Math.floor((totalApproxLines - 1) / approxLinesPerPage);
            const fullText = node.textContent;
            for (let p = 1; p <= pagesInBlock; p++) {
              const targetRatio = (p * approxLinesPerPage) / totalApproxLines;
              let charIdx = Math.min(totalTextLen - 1, Math.max(1, Math.floor(targetRatio * totalTextLen)));
              // Snap back to nearest whitespace so we never split inside a word
              const spaceBack = fullText.lastIndexOf(' ', charIdx);
              if (spaceBack > charIdx - 25 && spaceBack > 0) charIdx = spaceBack + 1;

              const splitPos = offset + 1 + charIdx;
              const spacerH = Math.round(gapTotal + (bodyHeight - approxLinesPerPage * lineHeightPx));
              if (splitPos < offset + node.nodeSize - 1) {
                decorations.push(
                  Decoration.widget(splitPos, () => createInlineSplitElement(spacerH), {
                    key: `isp-${splitPos}`,
                    side: -1,
                  })
                );
                sigParts.push(`isp@${splitPos}=${spacerH}`);
                pageCount += 1;
              }
            }
            cursorY = (totalApproxLines % approxLinesPerPage) * lineHeightPx;
          }
        } else if (cursorY > bodyHeight) {
          const extra = Math.floor(cursorY / bodyHeight);
          pageCount += extra;
          cursorY = cursorY % bodyHeight;
        }
      });

      const newSig = `${pageCount}|${sigParts.join(';')}`;
      if (newSig !== storage.signature) {
        storage.signature = newSig;
        if (storage.pageCount !== pageCount) {
          storage.pageCount = pageCount;
          storage.onPageCountChange?.(pageCount);
        }
        const decoSet = DecorationSet.create(view.state.doc, decorations);
        const tr = view.state.tr.setMeta(paginationPluginKey, { decorations: decoSet });
        view.dispatch(tr);
      }
    };

    const scheduleLayout = (view: EditorView) => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        runLayoutPass(view);
      });
    };

    return [
      new Plugin({
        key: paginationPluginKey,
        state: {
          init: () => DecorationSet.empty,
          apply: (tr, oldSet) => {
            const meta = tr.getMeta(paginationPluginKey);
            if (meta?.decorations) {
              return meta.decorations as DecorationSet;
            }
            if (tr.docChanged) {
              return oldSet.map(tr.mapping, tr.doc);
            }
            return oldSet;
          },
        },
        props: {
          decorations(state) {
            return this.getState(state);
          },
        },
        view(editorView) {
          storage.signature = '';
          storage.needsRecalc = true;
          scheduleLayout(editorView);
          const ro = new ResizeObserver(() => scheduleLayout(editorView));
          ro.observe(editorView.dom);
          return {
            update(view, prevState) {
              if (!view.state.doc.eq(prevState.doc) || storage.needsRecalc) {
                storage.needsRecalc = false;
                scheduleLayout(view);
              }
            },
            destroy() {
              if (rafId !== null) window.cancelAnimationFrame(rafId);
              ro.disconnect();
            },
          };
        },
      }),
    ];
  },
});
