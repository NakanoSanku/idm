import { create } from 'zustand';
import type { ToastProps } from '../components/Toast';

interface ToastStore {
  toasts: ToastProps[];
  addToast: (toast: Omit<ToastProps, 'id'>) => void;
  removeToast: (id: string) => void;
}

let toastId = 0;

export const useToastStore = create<ToastStore>((set) => ({
  toasts: [],
  
  addToast: (toast) => {
    const id = `toast-${++toastId}`;
    set((state) => ({
      toasts: [...state.toasts, { ...toast, id }],
    }));
    
    setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id),
      }));
    }, toast.duration || 5000);
  },
  
  removeToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },
}));

export const toast = {
  success: (title: string, description?: string) => 
    useToastStore.getState().addToast({ title, description, type: 'success' }),
  error: (title: string, description?: string) => 
    useToastStore.getState().addToast({ title, description, type: 'error' }),
  info: (title: string, description?: string) => 
    useToastStore.getState().addToast({ title, description, type: 'info' }),
};
