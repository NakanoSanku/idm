import { useState, useEffect } from 'react';
import { listen } from '@tauri-apps/api/event';
import Layout from './components/Layout';
import AddTaskModal from './components/AddTaskModal';
import SettingsModal from './components/SettingsModal';
import { ToastContainer } from './components/Toast';
import { useDownloadStore } from './stores/downloadStore';
import { useSettingsStore } from './stores/settingsStore';
import { useToastStore } from './stores/toastStore';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import './i18n';

interface ProgressPayload {
  task_id: string;
  downloaded_size: number;
  total_size: number | null;
  speed: number;
  eta: number | null;
}

function App() {
  const fetchDownloads = useDownloadStore((s) => s.fetchDownloads);
  const updateDownload = useDownloadStore((s) => s.updateDownload);
  const fetchSettings = useSettingsStore((s) => s.fetchSettings);
  const settings = useSettingsStore((s) => s.settings);
  const toasts = useToastStore((s) => s.toasts);
  const removeToast = useToastStore((s) => s.removeToast);

  const [addTaskOpen, setAddTaskOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useKeyboardShortcuts({
    onNewDownload: () => setAddTaskOpen(true),
    onSettings: () => setSettingsOpen(true),
  });

  useEffect(() => {
    fetchDownloads();
    fetchSettings();

    const unlistenProgress = listen<ProgressPayload>('download-progress', (event) => {
      const { task_id, downloaded_size, speed, eta } = event.payload;
      updateDownload(task_id, { downloaded_size, speed, eta });
    });

    const unlistenStatus = listen('download-status-changed', () => {
      fetchDownloads();
    });

    const unlistenCompleted = listen('download-completed', () => {
      fetchDownloads();
    });

    return () => {
      unlistenProgress.then((fn) => fn());
      unlistenStatus.then((fn) => fn());
      unlistenCompleted.then((fn) => fn());
    };
  }, [fetchDownloads, fetchSettings, updateDownload]);

  useEffect(() => {
    if (settings?.theme === 'light') {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.remove('light');
      document.documentElement.classList.add('dark');
    }
  }, [settings?.theme]);

  return (
    <>
      <Layout
        onAddDownload={() => setAddTaskOpen(true)}
        onSettings={() => setSettingsOpen(true)}
      />
      <AddTaskModal open={addTaskOpen} onOpenChange={setAddTaskOpen} />
      <SettingsModal open={settingsOpen} onOpenChange={setSettingsOpen} />
      <ToastContainer toasts={toasts} onClose={removeToast} />
    </>
  );
}

export default App;
