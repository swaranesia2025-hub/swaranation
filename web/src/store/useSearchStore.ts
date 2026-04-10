import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface SearchStore {
  history: string[];
  addHistory: (keyword: string) => void;
  removeHistory: (keyword: string) => void;
  clearHistory: () => void;
}

export const useSearchStore = create<SearchStore>()(
  persist(
    (set) => ({
      history: [],
      addHistory: (keyword) => {
        if (!keyword.trim()) return;
        set((state) => {
          const newHistory = [
            keyword.trim(),
            ...state.history.filter(
              (h) => h.toLowerCase() !== keyword.trim().toLowerCase()
            ),
          ].slice(0, 10); // Max 10 items
          return { history: newHistory };
        });
      },
      removeHistory: (keyword) =>
        set((state) => ({
          history: state.history.filter((h) => h !== keyword),
        })),
      clearHistory: () => set({ history: [] }),
    }),
    {
      name: 'search-history',
    }
  )
);
