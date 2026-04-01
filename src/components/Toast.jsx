import React, { createContext, useContext, useState, useCallback } from 'react';

const ToastContext = createContext(null);

const getToastStyles = (type) => {
  const baseStyle = {
    padding: '1rem 1.25rem',
    borderRadius: '0.5rem',
    marginBottom: '0.75rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '1rem',
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
    animation: 'slideUp 0.3s ease-out',
    minWidth: '300px',
    maxWidth: '500px',
  };

  const typeStyles = {
    success: {
      ...baseStyle,
      backgroundColor: 'var(--success)',
      color: '#fff',
    },
    error: {
      ...baseStyle,
      backgroundColor: 'var(--danger)',
      color: '#fff',
    },
    info: {
      ...baseStyle,
      backgroundColor: 'var(--info)',
      color: '#fff',
    },
    warning: {
      ...baseStyle,
      backgroundColor: 'var(--warning)',
      color: '#000',
    },
  };

  return typeStyles[type] || typeStyles.info;
};

const closeButtonStyle = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  fontSize: '1.25rem',
  padding: '0',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  opacity: 0.8,
  transition: 'opacity 0.2s',
};

const closeButtonHoverStyle = {
  ...closeButtonStyle,
  opacity: 1,
};

function Toast({ id, message, type, onClose }) {
  const [hover, setHover] = useState(false);

  return (
    <div
      style={getToastStyles(type)}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <span>{message}</span>
      <button
        style={hover ? closeButtonHoverStyle : closeButtonStyle}
        onClick={() => onClose(id)}
        aria-label="Close notification"
      >
        ×
      </button>
    </div>
  );
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = 'info') => {
    const id = Math.random().toString(36).substr(2, 9);
    setToasts(prev => [...prev, { id, message, type }]);

    // Auto-dismiss after 4 seconds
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
      <div style={{
        position: 'fixed',
        bottom: '2rem',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 9999,
        pointerEvents: 'none',
      }}
      >
        <style>
          {`
            @keyframes slideUp {
              from {
                opacity: 0;
                transform: translateY(20px);
              }
              to {
                opacity: 1;
                transform: translateY(0);
              }
            }
          `}
        </style>
        <div style={{
          pointerEvents: 'auto',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
        >
          {toasts.map(toast => (
            <Toast
              key={toast.id}
              id={toast.id}
              message={toast.message}
              type={toast.type}
              onClose={closeToast}
            />
          ))}
        </div>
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
