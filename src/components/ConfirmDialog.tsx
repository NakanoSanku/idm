import * as AlertDialog from '@radix-ui/react-alert-dialog';
import { useTranslation } from 'react-i18next';
import { AlertTriangle } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  variant?: 'default' | 'destructive';
}

export default function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmText,
  cancelText,
  onConfirm,
  variant = 'default',
}: ConfirmDialogProps) {
  const { t } = useTranslation();

  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 bg-black/80 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <AlertDialog.Content className="fixed left-1/2 top-1/2 w-full max-w-md -translate-x-1/2 -translate-y-1/2 bg-background-elevated border border-white/[0.06] rounded-2xl p-8 shadow-[0_0_0_1px_rgba(255,255,255,0.06),0_25px_50px_-12px_rgba(0,0,0,0.8)] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95">
          <div className="flex items-start gap-4">
            <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
              variant === 'destructive' 
                ? 'bg-red-500/10' 
                : 'bg-accent/10'
            }`}>
              <AlertTriangle className={`h-6 w-6 ${
                variant === 'destructive' ? 'text-red-500' : 'text-accent'
              }`} />
            </div>
            <div>
              <AlertDialog.Title className="text-foreground text-xl font-semibold tracking-tight">
                {title}
              </AlertDialog.Title>
              <AlertDialog.Description className="mt-2 text-foreground-muted text-sm">
                {description}
              </AlertDialog.Description>
            </div>
          </div>
          <div className="mt-8 flex justify-end gap-3">
            <AlertDialog.Cancel asChild>
              <button className="rounded-lg px-5 py-2.5 text-sm font-medium text-foreground-muted transition-all hover:text-foreground hover:bg-white/[0.05]">
                {cancelText || t('dialog.cancel')}
              </button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild>
              <button
                onClick={onConfirm}
                className={`rounded-lg px-5 py-2.5 text-sm font-semibold transition-all ${
                  variant === 'destructive'
                    ? 'bg-red-500 hover:bg-red-600 text-white'
                    : 'bg-accent hover:bg-accent-bright text-white shadow-[0_0_20px_rgba(99,102,241,0.3)]'
                }`}
              >
                {confirmText || t('dialog.confirm')}
              </button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
