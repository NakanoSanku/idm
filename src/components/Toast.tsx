import * as ToastPrimitive from '@radix-ui/react-toast';
import { X, CheckCircle, AlertCircle, Info } from 'lucide-react';
import { cn } from '../lib/utils';

export interface ToastProps {
  id: string;
  title: string;
  description?: string;
  type?: 'success' | 'error' | 'info';
  duration?: number;
}

interface ToastItemProps extends ToastProps {
  onClose: (id: string) => void;
}

function ToastItem({ id, title, description, type = 'info', onClose }: ToastItemProps) {
  const Icon = type === 'success' ? CheckCircle : type === 'error' ? AlertCircle : Info;
  
  const config = {
    success: {
      icon: 'text-green-400',
      leftBorder: 'border-l-green-500',
    },
    error: {
      icon: 'text-red-400',
      leftBorder: 'border-l-red-500',
    },
    info: {
      icon: 'text-accent',
      leftBorder: 'border-l-accent',
    },
  };

  const style = config[type];

  return (
    <ToastPrimitive.Root
      className={cn(
        'flex items-start gap-3 rounded-lg border border-white/[0.06] bg-background-elevated p-4',
        'border-l-2',
        style.leftBorder,
        'shadow-[0_4px_12px_rgba(0,0,0,0.4),0_0_0_1px_rgba(255,255,255,0.05)]',
        'data-[state=open]:animate-in data-[state=closed]:animate-out',
        'data-[state=closed]:fade-out-80 data-[state=open]:fade-in-0',
        'data-[state=closed]:slide-out-to-right-full data-[state=open]:slide-in-from-right-full'
      )}
      onOpenChange={(open) => !open && onClose(id)}
    >
      <div className="flex h-5 w-5 shrink-0 items-center justify-center">
        <Icon className={cn('h-5 w-5', style.icon)} />
      </div>
      <div className="flex-1 min-w-0">
        <ToastPrimitive.Title className="font-medium text-foreground text-sm">
          {title}
        </ToastPrimitive.Title>
        {description && (
          <ToastPrimitive.Description className="mt-1 text-sm text-foreground-muted">
            {description}
          </ToastPrimitive.Description>
        )}
      </div>
      <ToastPrimitive.Close className="rounded p-1 text-foreground-muted transition-colors hover:bg-white/[0.05] hover:text-foreground">
        <X className="h-4 w-4" />
      </ToastPrimitive.Close>
    </ToastPrimitive.Root>
  );
}

interface ToastContainerProps {
  toasts: ToastProps[];
  onClose: (id: string) => void;
}

export function ToastContainer({ toasts, onClose }: ToastContainerProps) {
  return (
    <ToastPrimitive.Provider swipeDirection="right">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} {...toast} onClose={onClose} />
      ))}
      <ToastPrimitive.Viewport className="fixed bottom-4 right-4 z-50 flex w-80 flex-col gap-2" />
    </ToastPrimitive.Provider>
  );
}
