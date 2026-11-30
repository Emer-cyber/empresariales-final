import React from 'react';
import { CheckCircle, WarningCircle, XCircle, X } from '@phosphor-icons/react';

export const Toast = ({ toast, onClose }) => {
  if (!toast) return null;

  const icons = {
    success: <CheckCircle size={22} weight="fill" className="text-emerald-500" />,
    warning: <WarningCircle size={22} weight="fill" className="text-amber-500" />,
    error: <XCircle size={22} weight="fill" className="text-rose-500" />,
  };

  const borders = {
    success: 'border-emerald-200 bg-white',
    warning: 'border-amber-200 bg-white',
    error: 'border-rose-200 bg-white',
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 p-4 rounded-xl shadow-xl border border-slate-200 max-w-md animate-in slide-in-from-bottom-5 duration-200 bg-white">
      {icons[toast.type] || icons.success}
      <div className="flex-1 text-sm text-slate-700 font-medium">{toast.message}</div>
      <button
        onClick={onClose}
        className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
      >
        <X size={16} weight="bold" />
      </button>
    </div>
  );
};

export default Toast;
