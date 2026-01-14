import { create } from 'zustand';
import { invoke } from '@tauri-apps/api/core';
import type { DownloadTask, DownloadStatus, FileCategory } from '../types';
import { toast } from './toastStore';

interface DownloadFilter {
  status?: DownloadStatus;
  category?: FileCategory;
}

export type SortBy = 'created_at' | 'file_name' | 'total_size' | 'status';
export type SortOrder = 'asc' | 'desc';

interface DownloadStore {
  downloads: DownloadTask[];
  filter: DownloadFilter;
  isLoading: boolean;
  searchQuery: string;
  sortBy: SortBy;
  sortOrder: SortOrder;
  selectedIds: string[];
  
  fetchDownloads: () => Promise<void>;
  setFilter: (filter: DownloadFilter) => void;
  setSearchQuery: (query: string) => void;
  setSortBy: (sortBy: SortBy) => void;
  toggleSortOrder: () => void;
  addDownload: (url: string, savePath: string, fileName: string) => Promise<string>;
  pauseDownload: (id: string) => Promise<void>;
  resumeDownload: (id: string) => Promise<void>;
  cancelDownload: (id: string) => Promise<void>;
  deleteDownload: (id: string, deleteFile: boolean) => Promise<void>;
  updateDownload: (id: string, updates: Partial<DownloadTask>) => void;
  pauseAll: () => Promise<void>;
  resumeAll: () => Promise<void>;
  toggleSelect: (id: string) => void;
  selectAll: () => void;
  clearSelection: () => void;
  deleteSelected: (deleteFiles: boolean) => Promise<void>;
  pauseSelected: () => Promise<void>;
  resumeSelected: () => Promise<void>;
  clearCompleted: () => Promise<void>;
}

export const useDownloadStore = create<DownloadStore>((set, get) => ({
  downloads: [],
  filter: {},
  isLoading: false,
  searchQuery: '',
  sortBy: 'created_at' as SortBy,
  sortOrder: 'desc' as SortOrder,
  selectedIds: [] as string[],
  
  fetchDownloads: async () => {
    set({ isLoading: true });
    try {
      const downloads = await invoke<DownloadTask[]>('get_downloads');
      set({ downloads });
    } finally {
      set({ isLoading: false });
    }
  },
  
  setFilter: (filter) => {
    set({ filter });
  },
  
  setSearchQuery: (query) => {
    set({ searchQuery: query });
  },
  
  setSortBy: (sortBy) => set({ sortBy }),
  
  toggleSortOrder: () => set((state) => ({ 
    sortOrder: state.sortOrder === 'asc' ? 'desc' : 'asc' 
  })),
  
  addDownload: async (url, savePath, fileName) => {
    try {
      const id = await invoke<string>('add_download', { 
        url, 
        savePath: savePath || null, 
        fileName: fileName || null 
      });
      toast.success('Download started', fileName || 'New download added');
      await get().fetchDownloads();
      return id;
    } catch (e) {
      toast.error('Failed to add download', String(e));
      throw e;
    }
  },
  
  pauseDownload: async (id) => {
    await invoke('pause_download', { id });
    await get().fetchDownloads();
  },
  
  resumeDownload: async (id) => {
    await invoke('resume_download', { id });
    await get().fetchDownloads();
  },
  
  cancelDownload: async (id) => {
    await invoke('cancel_download', { id });
    await get().fetchDownloads();
  },
  
  deleteDownload: async (id, deleteFile) => {
    await invoke('delete_download', { id, deleteFile });
    await get().fetchDownloads();
  },
  
  updateDownload: (id, updates) => {
    set((state) => ({
      downloads: state.downloads.map((d) =>
        d.id === id ? { ...d, ...updates } : d
      ),
    }));
  },
  
  pauseAll: async () => {
    const { downloads, pauseDownload } = get();
    const downloading = downloads.filter(d => d.status === 'downloading');
    await Promise.all(downloading.map(d => pauseDownload(d.id)));
  },
  
  resumeAll: async () => {
    const { downloads, resumeDownload } = get();
    const paused = downloads.filter(d => d.status === 'paused');
    await Promise.all(paused.map(d => resumeDownload(d.id)));
  },

  toggleSelect: (id) => set((state) => {
    const exists = state.selectedIds.includes(id);
    return {
      selectedIds: exists
        ? state.selectedIds.filter(i => i !== id)
        : [...state.selectedIds, id]
    };
  }),

  selectAll: () => set((state) => ({
    selectedIds: state.downloads.map(d => d.id)
  })),

  clearSelection: () => set({ selectedIds: [] }),

  deleteSelected: async (deleteFiles) => {
    const { selectedIds, clearSelection, fetchDownloads } = get();
    await Promise.all(selectedIds.map(id => 
      invoke('delete_download', { id, deleteFile: deleteFiles })
    ));
    clearSelection();
    await fetchDownloads();
  },

  pauseSelected: async () => {
    const { selectedIds, downloads, fetchDownloads } = get();
    const toPause = downloads.filter(d => 
      selectedIds.includes(d.id) && d.status === 'downloading'
    );
    await Promise.all(toPause.map(d => invoke('pause_download', { id: d.id })));
    await fetchDownloads();
  },

  resumeSelected: async () => {
    const { selectedIds, downloads, fetchDownloads } = get();
    const toResume = downloads.filter(d => 
      selectedIds.includes(d.id) && (d.status === 'paused' || d.status === 'failed')
    );
    await Promise.all(toResume.map(d => invoke('resume_download', { id: d.id })));
    await fetchDownloads();
  },

  clearCompleted: async () => {
    const count = await invoke<number>('clear_completed');
    await get().fetchDownloads();
    toast.success(`Cleared ${count} downloads`);
  },
}));
