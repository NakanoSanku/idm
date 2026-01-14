import { useEffect, useCallback } from 'react';
import { useDownloadStore } from '../stores/downloadStore';

interface UseKeyboardShortcutsProps {
  onNewDownload: () => void;
  onSettings: () => void;
}

export function useKeyboardShortcuts({ onNewDownload, onSettings }: UseKeyboardShortcutsProps) {
  const { pauseAll, resumeAll, fetchDownloads } = useDownloadStore();

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    const target = e.target as HTMLElement;
    const isInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable;
    
    if (isInput) return;

    // Ctrl/Cmd + N: New download
    if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
      e.preventDefault();
      onNewDownload();
    }
    
    // Ctrl/Cmd + ,: Open settings
    if ((e.ctrlKey || e.metaKey) && e.key === ',') {
      e.preventDefault();
      onSettings();
    }
    
    // Ctrl/Cmd + Shift + P: Pause all
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'P') {
      e.preventDefault();
      pauseAll();
    }
    
    // Ctrl/Cmd + Shift + R: Resume all
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'R') {
      e.preventDefault();
      resumeAll();
    }
    
    // F5 or Ctrl/Cmd + R: Refresh list
    if (e.key === 'F5' || ((e.ctrlKey || e.metaKey) && e.key === 'r' && !e.shiftKey)) {
      e.preventDefault();
      fetchDownloads();
    }
  }, [onNewDownload, onSettings, pauseAll, resumeAll, fetchDownloads]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);
}
