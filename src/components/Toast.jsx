import React, { createContext, useContext, useState, useCallback } from 'react';

const ToastContext = createContext(null);

const TOAST_ICONS = {
  success: '✓',
  error: '✕',
  warning: '⚠',
  info: 'ℹ',
};

function ToastItem({ id, message, title, type, onClose }) {
  return (
    <div className={`toast-item toast-item--${type}`}>
      <span className="toast-icon">{TOAST_ICONS[type] || TOAST_ICONS.info}</span>
      <div className="toast-body">
        {title && <div className="toast-title">{title}</div>}
        <div className="toast-message">{message}</div>
      </div>
      <button className="toast-close" onClick={() => onClose(id)} aria-label="Close notification">
        ×
      </button>
      <div className="toast-progress" />
    </div>
  );
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = 'info', options = {}) => {
    const id = Math.random().toString(36).substr(2, 9);
    const { title } = typeof options === 'string' ? {} : options;
    setToasts(prev => [...prev, { id, message, type, title }]);

    const timer = setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);

    return {
      close: () => {
        clearTimeout(timer);
        setToasts(prev => prev.filter(t => t.id !== id));
      },
    };
  }, []);

  const closeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="toast-container">
        {toasts.map(toast => (
          <ToastItem
            key={toast.id}
            id={toast.id}
            message={toast.message}
            title={toast.title}
            type={toast.type}
            onClose={closeToast}
          />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return { showToast: context.showToast };
}
