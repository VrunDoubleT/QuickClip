import { create } from 'zustand';
import type { Snippet } from '@shared/index';

interface Toast {
  id: number;
  message: string;
  undo?: () => void;
}

interface SnippetState {
  snippets: Snippet[];
  totalCount: number;
  query: string;
  selectedIndex: number;
  expandedId: string | null;
  loading: boolean;
  error: string | null;
  toast: Toast | null;

  load: () => Promise<void>;
  setQuery: (query: string) => Promise<void>;
  moveSelection: (delta: number) => void;
  setSelectedIndex: (index: number) => void;
  toggleExpanded: (id: string) => void;
  copy: (id: string) => Promise<boolean>;
  remove: (id: string) => Promise<void>;
  clearAll: () => Promise<void>;
  dismissToast: (id: number) => void;
}

let loadSeq = 0;
let toastSeq = 0;
let toastTimer: ReturnType<typeof setTimeout> | null = null;

function showToast(set: (partial: Partial<SnippetState>) => void, toast: Omit<Toast, 'id'>, ms: number) {
  const id = ++toastSeq;
  if (toastTimer) clearTimeout(toastTimer);
  set({ toast: { id, ...toast } });
  toastTimer = setTimeout(() => {
    set({ toast: null });
  }, ms);
}

export const useSnippetStore = create<SnippetState>((set, get) => ({
  snippets: [],
  totalCount: 0,
  query: '',
  selectedIndex: 0,
  expandedId: null,
  loading: true,
  error: null,
  toast: null,

  async load() {
    const request = ++loadSeq;
    const { query } = get();
    const result = query.trim()
      ? await window.quickClip.searchSnippets(query)
      : await window.quickClip.getSnippets();

    const count = await window.quickClip.getSnippetCount();
    if (request !== loadSeq) return;
    if (count.ok) set({ totalCount: count.data });
    if (!result.ok) {
      set({ loading: false, error: result.error });
      return;
    }
    const snippets = result.data;
    set((state) => ({
      snippets,
      loading: false,
      error: null,
      selectedIndex: Math.min(state.selectedIndex, Math.max(snippets.length - 1, 0)),
    }));
  },

  async setQuery(query) {
    set({ query, selectedIndex: 0 });
    await get().load();
  },

  moveSelection(delta) {
    const { snippets, selectedIndex } = get();
    if (snippets.length === 0) return;
    const next = Math.min(Math.max(selectedIndex + delta, 0), snippets.length - 1);
    set({ selectedIndex: next });
  },

  setSelectedIndex(index) {
    set({ selectedIndex: index });
  },

  toggleExpanded(id) {
    set((state) => ({ expandedId: state.expandedId === id ? null : id }));
  },

  async copy(id) {
    const result = await window.quickClip.copySnippet(id);
    if (!result.ok || !result.data) {
      showToast(set, { message: result.ok ? 'Snippet not found' : result.error }, 2000);
      return false;
    }
    showToast(set, { message: 'Copied' }, 700);
    return true;
  },

  async remove(id) {
    const snippet = get().snippets.find((s) => s.id === id);
    const result = await window.quickClip.deleteSnippet(id);
    if (!result.ok) {
      showToast(set, { message: result.error }, 2500);
      return;
    }

    set((state) => {
      const snippets = state.snippets.filter((s) => s.id !== id);
      return {
        snippets,
        totalCount: Math.max(0, state.totalCount - 1),
        selectedIndex: Math.min(state.selectedIndex, Math.max(snippets.length - 1, 0)),
      };
    });

    if (snippet) {
      showToast(
        set,
        {
          message: 'Deleted',
          undo: async () => {
            const restored = await window.quickClip.restoreSnippet(snippet);
            if (!restored.ok) { showToast(set, { message: restored.error }, 2500); return; }
            set({ toast: null });
            await get().load();
          },
        },
        5000,
      );
    }
  },

  async clearAll() {
    const result = await window.quickClip.clearSnippets();
    if (!result.ok) {
      showToast(set, { message: result.error }, 2500);
      return;
    }
    ++loadSeq;
    set({ snippets: [], totalCount: 0, selectedIndex: 0, expandedId: null, query: '' });
    showToast(
      set,
      { message: result.data === 1 ? '1 snippet cleared' : `${result.data} snippets cleared` },
      1800,
    );
  },

  dismissToast(id) {
    set((state) => (state.toast?.id === id ? { toast: null } : state));
  },
}));
