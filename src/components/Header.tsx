import { useTranslation } from 'react-i18next';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Plus, Settings, Sun, Moon, Search, ArrowUpDown, ChevronDown, X, Trash2, CheckSquare, Pause, Play } from 'lucide-react';
import { useSettingsStore } from '../stores/settingsStore';
import { useDownloadStore, type SortBy } from '../stores/downloadStore';
import { cn } from '../lib/utils';

interface HeaderProps {
  onAddTask: () => void;
  onSettings: () => void;
}

export default function Header({ onAddTask, onSettings }: HeaderProps) {
  const { t } = useTranslation();
  const settings = useSettingsStore((s) => s.settings);
  const updateSettings = useSettingsStore((s) => s.updateSettings);
  const selectAll = useDownloadStore((s) => s.selectAll);
  const searchQuery = useDownloadStore((s) => s.searchQuery);
  const setSearchQuery = useDownloadStore((s) => s.setSearchQuery);
  const sortBy = useDownloadStore((s) => s.sortBy);
  const sortOrder = useDownloadStore((s) => s.sortOrder);
  const setSortBy = useDownloadStore((s) => s.setSortBy);
  const toggleSortOrder = useDownloadStore((s) => s.toggleSortOrder);
  
  const selectedIds = useDownloadStore((s) => s.selectedIds);
  const clearSelection = useDownloadStore((s) => s.clearSelection);
  const pauseSelected = useDownloadStore((s) => s.pauseSelected);
  const resumeSelected = useDownloadStore((s) => s.resumeSelected);
  const deleteSelected = useDownloadStore((s) => s.deleteSelected);

  const handleToggleTheme = async () => {
    if (!settings) return;
    const newTheme = settings.theme === 'dark' ? 'light' : 'dark';
    await updateSettings({ ...settings, theme: newTheme });
  };

  const sortOptions: SortBy[] = ['created_at', 'file_name', 'total_size', 'status'];
  const hasSelection = selectedIds.length > 0;

  return (
    <header className="flex h-16 items-center justify-between border-b border-white/[0.06] bg-background-elevated/50 backdrop-blur-xl px-6">
      <div className="flex items-center gap-3">
        {hasSelection ? (
          <>
            <div className="flex items-center gap-2 rounded-xl bg-accent/10 border border-accent/30 px-3 py-1.5">
              <span className="text-sm font-mono text-accent">
                {selectedIds.length}
              </span>
              <span className="text-sm text-foreground-muted">{t('header.selected', 'selected')}</span>
            </div>
            <button
              onClick={pauseSelected}
              className="flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium text-foreground-muted transition-all duration-200 ease-out hover:bg-white/[0.05] hover:text-accent-yellow active:scale-[0.98]"
              title={t('download.pause')}
            >
              <Pause className="h-4 w-4" />
              {t('download.pause')}
            </button>
            <button
              onClick={resumeSelected}
              className="flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium text-foreground-muted transition-all duration-200 ease-out hover:bg-white/[0.05] hover:text-accent-green active:scale-[0.98]"
              title={t('download.resume')}
            >
              <Play className="h-4 w-4" />
              {t('download.resume')}
            </button>
            <button
              onClick={() => deleteSelected(false)}
              className="flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium text-foreground-muted transition-all duration-200 ease-out hover:bg-white/[0.05] hover:text-accent-red active:scale-[0.98]"
              title={t('download.delete')}
            >
              <Trash2 className="h-4 w-4" />
              {t('download.delete')}
            </button>
            <button
              onClick={clearSelection}
              className="rounded-xl p-2 text-foreground-muted transition-all duration-200 ease-out hover:bg-white/[0.05] hover:text-foreground active:scale-[0.98]"
              title={t('header.clearSelection', 'Clear selection')}
            >
              <X className="h-4 w-4" />
            </button>
          </>
        ) : (
          <>
            <button
              onClick={onAddTask}
              className="group flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-[0_0_0_1px_rgba(94,106,210,0.5),0_4px_12px_rgba(94,106,210,0.3),inset_0_1px_0_0_rgba(255,255,255,0.2)] transition-all duration-200 ease-out hover:bg-accent-bright active:scale-[0.98]"
              title="Ctrl+N"
            >
              <Plus className="h-4 w-4 transition-transform group-hover:rotate-90" />
              {t('download.add')}
            </button>

            <button
              onClick={selectAll}
              className="rounded-xl p-2.5 text-foreground-muted transition-all duration-200 ease-out hover:bg-white/[0.05] hover:text-foreground"
              title={t('header.selectAll', 'Select All') + ' (Ctrl+A)'}
            >
              <CheckSquare className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      <div className="flex items-center gap-3">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('header.search', 'Search downloads...')}
            className="w-72 rounded-xl border border-white/10 bg-background-elevated py-2.5 pl-11 pr-4 text-sm text-foreground placeholder-foreground-muted transition-all duration-200 ease-out focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
          />
        </div>

        <DropdownMenu.Root>
          <DropdownMenu.Trigger className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-foreground-muted transition-all duration-200 ease-out hover:bg-white/[0.05] hover:text-foreground">
            <ArrowUpDown className="h-4 w-4" />
            {t(`header.sort.${sortBy}`)}
            <ChevronDown className="h-3 w-3 opacity-50" />
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content className="min-w-[180px] rounded-xl bg-background-elevated border border-white/[0.06] p-2 shadow-2xl z-50 animate-in fade-in-0 zoom-in-95">
              {sortOptions.map((option) => (
                <DropdownMenu.Item
                  key={option}
                  className={cn(
                    "flex items-center gap-2 px-3 py-2.5 text-sm cursor-pointer rounded-lg outline-none transition-all duration-200 ease-out",
                    sortBy === option 
                      ? "bg-accent/10 text-accent" 
                      : "text-foreground-muted hover:bg-white/[0.05] hover:text-foreground"
                  )}
                  onClick={() => setSortBy(option)}
                >
                  {sortBy === option && <span className="text-accent">✓</span>}
                  {t(`header.sort.${option}`)}
                </DropdownMenu.Item>
              ))}
              <DropdownMenu.Separator className="h-px bg-white/[0.06] my-2" />
              <DropdownMenu.Item
                className="flex items-center gap-2 px-3 py-2.5 text-sm cursor-pointer rounded-lg text-foreground-muted hover:bg-white/[0.05] hover:text-foreground outline-none transition-all duration-200 ease-out"
                onClick={toggleSortOrder}
              >
                {sortOrder === 'asc' ? '↑' : '↓'}
                {sortOrder === 'asc' ? t('header.sort.asc', 'Ascending') : t('header.sort.desc', 'Descending')}
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={handleToggleTheme}
          className="rounded-xl p-2.5 text-foreground-muted transition-all duration-200 ease-out hover:bg-white/[0.05] hover:text-foreground"
        >
          {settings?.theme === 'dark' ? (
            <Sun className="h-5 w-5" />
          ) : (
            <Moon className="h-5 w-5" />
          )}
        </button>

        <button
          onClick={onSettings}
          className="rounded-xl p-2.5 text-foreground-muted transition-all duration-200 ease-out hover:bg-white/[0.05] hover:text-foreground"
          title="Ctrl+,"
        >
          <Settings className="h-5 w-5" />
        </button>
      </div>
    </header>
  );
}
