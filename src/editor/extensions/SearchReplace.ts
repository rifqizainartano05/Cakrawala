import { Extension } from '@tiptap/core';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

export interface SearchMatch {
  from: number;
  to: number;
}

export interface SearchStorage {
  searchTerm: string;
  caseSensitive: boolean;
  matches: SearchMatch[];
  currentIndex: number;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    searchReplace: {
      setSearchTerm: (searchTerm: string) => ReturnType;
      setSearchCaseSensitive: (caseSensitive: boolean) => ReturnType;
      nextSearchMatch: () => ReturnType;
      prevSearchMatch: () => ReturnType;
      replaceCurrentMatch: (replaceText: string) => ReturnType;
      replaceAllMatches: (replaceText: string) => ReturnType;
      clearSearch: () => ReturnType;
    };
  }
}

const searchPluginKey = new PluginKey('searchAndReplace');

function findMatches(doc: ProseMirrorNode, searchTerm: string, caseSensitive: boolean): SearchMatch[] {
  if (!searchTerm) return [];
  const matches: SearchMatch[] = [];
  const needle = caseSensitive ? searchTerm : searchTerm.toLowerCase();

  doc.descendants((node, pos) => {
    if (!node.isText || !node.text) return;
    const haystack = caseSensitive ? node.text : node.text.toLowerCase();
    let idx = 0;
    while (idx <= haystack.length - needle.length) {
      const found = haystack.indexOf(needle, idx);
      if (found === -1) break;
      matches.push({
        from: pos + found,
        to: pos + found + searchTerm.length,
      });
      idx = found + Math.max(1, searchTerm.length);
    }
  });

  return matches;
}

function buildDecorations(doc: ProseMirrorNode, matches: SearchMatch[], currentIndex: number): DecorationSet {
  if (matches.length === 0) return DecorationSet.empty;
  const decorations = matches.map((m, idx) =>
    Decoration.inline(m.from, m.to, {
      class: idx === currentIndex ? 'search-match search-match-active' : 'search-match',
    })
  );
  return DecorationSet.create(doc, decorations);
}

export const SearchReplace = Extension.create<Record<string, never>, SearchStorage>({
  name: 'searchReplace',

  addStorage() {
    return {
      searchTerm: '',
      caseSensitive: false,
      matches: [],
      currentIndex: 0,
    };
  },

  addCommands() {
    const refreshAndScroll = (editor: any, tr: any, scrollToCurrent: boolean) => {
      const storage: SearchStorage = editor.storage.searchReplace;
      storage.matches = findMatches(tr.doc, storage.searchTerm, storage.caseSensitive);
      if (storage.matches.length === 0) {
        storage.currentIndex = 0;
      } else if (storage.currentIndex >= storage.matches.length) {
        storage.currentIndex = 0;
      } else if (storage.currentIndex < 0) {
        storage.currentIndex = storage.matches.length - 1;
      }

      if (scrollToCurrent && storage.matches.length > 0) {
        const match = storage.matches[storage.currentIndex];
        try {
          const coords = editor.view.coordsAtPos(match.from);
          const editorDom = editor.view.dom as HTMLElement;
          const scrollContainer = editorDom.closest('[data-editor-scroll="true"]');
          if (scrollContainer && coords) {
            const containerRect = scrollContainer.getBoundingClientRect();
            if (coords.top < containerRect.top + 80 || coords.bottom > containerRect.bottom - 80) {
              scrollContainer.scrollBy({
                top: coords.top - containerRect.top - containerRect.height / 3,
                behavior: 'smooth',
              });
            }
          }
        } catch {
          // ignore if view not mounted
        }
      }
    };

    return {
      setSearchTerm:
        (searchTerm: string) =>
        ({ editor, tr, dispatch }) => {
          const storage = this.storage;
          storage.searchTerm = searchTerm;
          storage.currentIndex = 0;
          refreshAndScroll(editor, tr, true);
          if (dispatch) dispatch(tr.setMeta(searchPluginKey, true));
          return true;
        },

      setSearchCaseSensitive:
        (caseSensitive: boolean) =>
        ({ editor, tr, dispatch }) => {
          const storage = this.storage;
          storage.caseSensitive = caseSensitive;
          storage.currentIndex = 0;
          refreshAndScroll(editor, tr, true);
          if (dispatch) dispatch(tr.setMeta(searchPluginKey, true));
          return true;
        },

      nextSearchMatch:
        () =>
        ({ editor, tr, dispatch }) => {
          const storage = this.storage;
          if (storage.matches.length === 0) return false;
          storage.currentIndex = (storage.currentIndex + 1) % storage.matches.length;
          refreshAndScroll(editor, tr, true);
          if (dispatch) dispatch(tr.setMeta(searchPluginKey, true));
          return true;
        },

      prevSearchMatch:
        () =>
        ({ editor, tr, dispatch }) => {
          const storage = this.storage;
          if (storage.matches.length === 0) return false;
          storage.currentIndex =
            (storage.currentIndex - 1 + storage.matches.length) % storage.matches.length;
          refreshAndScroll(editor, tr, true);
          if (dispatch) dispatch(tr.setMeta(searchPluginKey, true));
          return true;
        },

      replaceCurrentMatch:
        (replaceText: string) =>
        ({ editor, tr, dispatch }) => {
          const storage = this.storage;
          if (storage.matches.length === 0) return false;
          const match = storage.matches[storage.currentIndex];
          if (!match) return false;
          tr.insertText(replaceText, match.from, match.to);
          refreshAndScroll(editor, tr, true);
          if (dispatch) dispatch(tr.setMeta(searchPluginKey, true));
          return true;
        },

      replaceAllMatches:
        (replaceText: string) =>
        ({ editor, tr, dispatch }) => {
          const storage = this.storage;
          if (storage.matches.length === 0) return false;
          for (let i = storage.matches.length - 1; i >= 0; i--) {
            const m = storage.matches[i];
            tr.insertText(replaceText, m.from, m.to);
          }
          refreshAndScroll(editor, tr, false);
          if (dispatch) dispatch(tr.setMeta(searchPluginKey, true));
          return true;
        },

      clearSearch:
        () =>
        ({ tr, dispatch }) => {
          this.storage.searchTerm = '';
          this.storage.matches = [];
          this.storage.currentIndex = 0;
          if (dispatch) dispatch(tr.setMeta(searchPluginKey, true));
          return true;
        },
    };
  },

  addProseMirrorPlugins() {
    const extensionStorage = this.storage;
    return [
      new Plugin({
        key: searchPluginKey,
        state: {
          init: (_, state) => {
            extensionStorage.matches = findMatches(
              state.doc,
              extensionStorage.searchTerm,
              extensionStorage.caseSensitive
            );
            return buildDecorations(state.doc, extensionStorage.matches, extensionStorage.currentIndex);
          },
          apply: (tr, _, __, newState) => {
            if (tr.docChanged || tr.getMeta(searchPluginKey)) {
              extensionStorage.matches = findMatches(
                newState.doc,
                extensionStorage.searchTerm,
                extensionStorage.caseSensitive
              );
              if (extensionStorage.currentIndex >= extensionStorage.matches.length) {
                extensionStorage.currentIndex = 0;
              }
              return buildDecorations(
                newState.doc,
                extensionStorage.matches,
                extensionStorage.currentIndex
              );
            }
            return buildDecorations(
              newState.doc,
              extensionStorage.matches,
              extensionStorage.currentIndex
            );
          },
        },
        props: {
          decorations(state) {
            return this.getState(state);
          },
        },
      }),
    ];
  },
});
