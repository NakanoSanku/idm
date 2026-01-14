import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import * as Dialog from '@radix-ui/react-dialog';
import * as Tabs from '@radix-ui/react-tabs';
import * as Switch from '@radix-ui/react-switch';
import { X, Settings2, Globe, Info, Zap } from 'lucide-react';
import { useSettingsStore } from '../stores/settingsStore';
import { invoke } from '@tauri-apps/api/core';
import { cn } from '../lib/utils';
import type { Settings, ProxyConfig } from '../types';

interface SettingsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function SettingsModal({ open, onOpenChange }: SettingsModalProps) {
  const { t, i18n } = useTranslation();
  const settings = useSettingsStore((s) => s.settings);
  const updateSettings = useSettingsStore((s) => s.updateSettings);

  const [localSettings, setLocalSettings] = useState<Settings | null>(null);
  const [activeTab, setActiveTab] = useState('general');

  useEffect(() => {
    if (settings) {
      setLocalSettings({ ...settings });
    }
  }, [settings]);

  if (!localSettings) return null;

  const handleSave = async () => {
    await updateSettings(localSettings);
    if (localSettings.language !== i18n.language) {
      i18n.changeLanguage(localSettings.language);
    }
    onOpenChange(false);
  };

  const handleSelectFolder = async () => {
    try {
      const path = await invoke<string | null>('select_folder');
      if (path) {
        setLocalSettings({ ...localSettings, default_save_path: path });
      }
    } catch {
      // ignore
    }
  };

  const updateProxy = (updates: Partial<ProxyConfig>) => {
    const currentProxy = localSettings.proxy || {
      enabled: false,
      proxy_type: 'http' as const,
      host: '',
      port: 8080,
      username: null,
      password: null,
    };
    setLocalSettings({
      ...localSettings,
      proxy: { ...currentProxy, ...updates },
    });
  };

  const tabTriggerClass = (value: string) => cn(
    "flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-all",
    activeTab === value
      ? "bg-accent text-white"
      : "text-foreground-muted hover:text-foreground"
  );

  const inputClass = "w-full bg-background-base border border-white/10 rounded-lg px-4 py-3 text-sm text-foreground font-mono transition-all focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20";
  const labelClass = "mb-2 block text-sm font-medium text-foreground-muted";

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/80 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content className="fixed left-1/2 top-1/2 w-full max-w-2xl -translate-x-1/2 -translate-y-1/2 bg-background-elevated border border-white/[0.06] rounded-2xl shadow-[0_0_0_1px_rgba(255,255,255,0.06),0_25px_50px_-12px_rgba(0,0,0,0.8)] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95">
          <div className="flex items-center gap-4 border-b border-white/[0.06] p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent">
              <Settings2 className="h-6 w-6 text-white" />
            </div>
            <Dialog.Title className="text-foreground text-xl font-semibold tracking-tight">
              {t('settings.title')}
            </Dialog.Title>
          </div>

          <Tabs.Root value={activeTab} onValueChange={setActiveTab}>
            <Tabs.List className="flex gap-1 bg-white/[0.05] rounded-lg p-1 mx-6 mt-6">
              <Tabs.Trigger value="general" className={tabTriggerClass('general')}>
                <Zap className="h-4 w-4" />
                {t('settings.general')}
              </Tabs.Trigger>
              <Tabs.Trigger value="proxy" className={tabTriggerClass('proxy')}>
                <Globe className="h-4 w-4" />
                {t('settings.proxy')}
              </Tabs.Trigger>
              <Tabs.Trigger value="about" className={tabTriggerClass('about')}>
                <Info className="h-4 w-4" />
                {t('settings.about')}
              </Tabs.Trigger>
            </Tabs.List>

            <Tabs.Content value="general" className="p-6 space-y-5">
              <div>
                <label className={labelClass}>
                  {t('settings.defaultPath')}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={localSettings.default_save_path}
                    onChange={(e) =>
                      setLocalSettings({ ...localSettings, default_save_path: e.target.value })
                    }
                    className={cn(inputClass, "flex-1")}
                  />
                  <button
                    type="button"
                    onClick={handleSelectFolder}
                    className="rounded-lg border border-white/10 bg-background-base px-4 py-3 text-foreground-muted transition-all hover:bg-white/[0.05] hover:text-foreground"
                  >
                    Browse
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>
                    {t('settings.maxConcurrent')}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={localSettings.max_concurrent_downloads}
                    onChange={(e) =>
                      setLocalSettings({
                        ...localSettings,
                        max_concurrent_downloads: parseInt(e.target.value) || 3,
                      })
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    {t('settings.connectionsPerTask')}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={32}
                    value={localSettings.connections_per_task}
                    onChange={(e) =>
                      setLocalSettings({
                        ...localSettings,
                        connections_per_task: parseInt(e.target.value) || 8,
                      })
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>
                  {t('settings.speedLimit')} (KB/s, 0 = unlimited)
                </label>
                <input
                  type="number"
                  min={0}
                  value={localSettings.speed_limit || 0}
                  onChange={(e) =>
                    setLocalSettings({
                      ...localSettings,
                      speed_limit: parseInt(e.target.value) || null,
                    })
                  }
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>
                    {t('settings.theme')}
                  </label>
                  <select
                    value={localSettings.theme}
                    onChange={(e) =>
                      setLocalSettings({
                        ...localSettings,
                        theme: e.target.value as 'light' | 'dark',
                      })
                    }
                    className={inputClass}
                  >
                    <option value="light">Light</option>
                    <option value="dark">Dark</option>
                  </select>
                </div>

                <div>
                  <label className={labelClass}>
                    {t('settings.language')}
                  </label>
                  <select
                    value={localSettings.language}
                    onChange={(e) =>
                      setLocalSettings({
                        ...localSettings,
                        language: e.target.value as 'en' | 'zh',
                      })
                    }
                    className={inputClass}
                  >
                    <option value="en">English</option>
                    <option value="zh">中文</option>
                  </select>
                </div>
              </div>
            </Tabs.Content>

            <Tabs.Content value="proxy" className="p-6 space-y-5">
              <div className="flex items-center justify-between rounded-lg bg-background-base border border-white/10 p-4">
                <label className="text-sm font-medium text-foreground">
                  Enable Proxy
                </label>
                <Switch.Root
                  checked={localSettings.proxy?.enabled || false}
                  onCheckedChange={(checked) => updateProxy({ enabled: checked })}
                  className="relative h-7 w-12 cursor-pointer rounded-full bg-white/10 transition-colors data-[state=checked]:bg-accent"
                >
                  <Switch.Thumb className="block h-5 w-5 translate-x-1 rounded-full bg-white shadow-lg transition-transform data-[state=checked]:translate-x-6" />
                </Switch.Root>
              </div>

              {localSettings.proxy?.enabled && (
                <>
                  <div>
                    <label className={labelClass}>
                      Proxy Type
                    </label>
                    <select
                      value={localSettings.proxy.proxy_type}
                      onChange={(e) =>
                        updateProxy({ proxy_type: e.target.value as 'http' | 'socks5' })
                      }
                      className={inputClass}
                    >
                      <option value="http">HTTP</option>
                      <option value="socks5">SOCKS5</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div className="col-span-2">
                      <label className={labelClass}>
                        Host
                      </label>
                      <input
                        type="text"
                        value={localSettings.proxy.host}
                        onChange={(e) => updateProxy({ host: e.target.value })}
                        placeholder="127.0.0.1"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>
                        Port
                      </label>
                      <input
                        type="number"
                        value={localSettings.proxy.port}
                        onChange={(e) => updateProxy({ port: parseInt(e.target.value) || 8080 })}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className={labelClass}>
                        Username (optional)
                      </label>
                      <input
                        type="text"
                        value={localSettings.proxy.username || ''}
                        onChange={(e) => updateProxy({ username: e.target.value || null })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>
                        Password (optional)
                      </label>
                      <input
                        type="password"
                        value={localSettings.proxy.password || ''}
                        onChange={(e) => updateProxy({ password: e.target.value || null })}
                        className={inputClass}
                      />
                    </div>
                  </div>
                </>
              )}
            </Tabs.Content>

            <Tabs.Content value="about" className="p-6">
              <div className="flex flex-col items-center justify-center py-8">
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-accent">
                  <Zap className="h-10 w-10 text-white" />
                </div>
                <h3 className="mt-6 text-xl font-semibold text-foreground tracking-tight">Download Manager</h3>
                <p className="mt-2 text-sm text-foreground-muted font-mono">Version 1.0.0</p>
                <p className="mt-4 text-sm text-foreground-muted">Built with Tauri + React</p>
                <div className="mt-6 flex gap-2">
                  <span className="rounded-lg bg-accent/10 px-3 py-1 text-xs font-medium text-accent">Rust</span>
                  <span className="rounded-lg bg-accent/10 px-3 py-1 text-xs font-medium text-accent">TypeScript</span>
                  <span className="rounded-lg bg-green-500/10 px-3 py-1 text-xs font-medium text-green-500">Tauri 2</span>
                </div>
              </div>
            </Tabs.Content>
          </Tabs.Root>

          <div className="flex justify-end gap-3 border-t border-white/[0.06] p-6">
            <Dialog.Close asChild>
              <button
                type="button"
                className="rounded-lg px-5 py-2.5 text-sm font-medium text-foreground-muted transition-all hover:text-foreground hover:bg-white/[0.05]"
              >
                {t('dialog.cancel')}
              </button>
            </Dialog.Close>
            <button
              onClick={handleSave}
              className="rounded-lg bg-accent hover:bg-accent-bright px-6 py-2.5 text-sm font-semibold text-white transition-all shadow-[0_0_20px_rgba(99,102,241,0.3)]"
            >
              {t('dialog.confirm')}
            </button>
          </div>

          <Dialog.Close asChild>
            <button
              className="absolute right-4 top-4 rounded-lg p-2 text-foreground-muted transition-all hover:bg-white/[0.05] hover:text-foreground"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
