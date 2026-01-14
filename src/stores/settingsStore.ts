import { create } from 'zustand';
import { invoke } from '@tauri-apps/api/core';
import type { Settings } from '../types';

interface SettingsStore {
  settings: Settings | null;
  isLoading: boolean;
  
  fetchSettings: () => Promise<void>;
  updateSettings: (settings: Settings) => Promise<void>;
}

export const useSettingsStore = create<SettingsStore>((set) => ({
  settings: null,
  isLoading: false,
  
  fetchSettings: async () => {
    set({ isLoading: true });
    try {
      const settings = await invoke<Settings>('get_settings');
      set({ settings });
    } finally {
      set({ isLoading: false });
    }
  },
  
  updateSettings: async (settings) => {
    await invoke('update_settings', { settings });
    set({ settings });
  },
}));
