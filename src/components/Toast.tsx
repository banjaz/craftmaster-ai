import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../utils/cn';
import { CheckCircle2, Save, Terminal, Sparkles } from 'lucide-react';

export type ToastType = 'success' | 'save' | 'compile' | 'magic';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  type: ToastType;
}

interface ToastProps {
  toasts: ToastMessage[];
  removeToast: (id: string) => void;
}

const getIcon = (type: ToastType) => {
  switch (type) {
    case 'save':
      return <Save className="w-6 h-6 text-blue-400" />;
    case 'compile':
      return <Terminal className="w-6 h-6 text-green-400" />;
    case 'magic':
      return <Sparkles className="w-6 h-6 text-purple-400" />;
    case 'success':
    default:
      return <CheckCircle2 className="w-6 h-6 text-ai-400" />;
  }
};

export const ToastContainer: React.FC<ToastProps> = ({ toasts, removeToast }) => {
  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] flex flex-col gap-2 pointer-events-none">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className="pointer-events-auto bg-[#212121] border-2 border-[#555555] shadow-[4px_4px_0_rgba(0,0,0,0.5)] p-3 flex items-center gap-4 min-w-[280px] rounded-sm"
          >
            <div className="w-10 h-10 flex items-center justify-center shrink-0">
              {getIcon(toast.type)}
            </div>
            <div className="flex flex-col">
              <span className="font-pixel text-[10px] text-[#FFFF55] mb-1">
                {toast.title}
              </span>
              {toast.description && (
                <span className="font-sans text-xs text-white">
                  {toast.description}
                </span>
              )}
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
