import { useState, useEffect, useRef } from 'react';
import { BookOpen, CheckCircle, NotebookText, CalendarDays, LineChart } from 'lucide-react';

const WELCOME_KEY = 'acethedat.welcomeDismissed';

export function WelcomeModal({ studentName }) {
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState(0);
  const modalRef = useRef(null);

  const steps = [
    { icon: BookOpen, title: 'Welcome to AceTheDAT!', desc: `Hey ${studentName || 'there'}! This is your personal DAT study portal. Everything your coach assigns and everything you log lives here. Let me show you around.` },
    { icon: CalendarDays, title: 'Weekly Plan', desc: 'Each week your coach publishes a plan with daily tasks. Check it off as you go — your coach can see your progress in real time.' },
    { icon: NotebookText, title: 'Missed Question Log', desc: 'After every practice test, log your missed questions here. Classify each error type honestly — this is the most powerful tool for finding your patterns.' },
    { icon: LineChart, title: 'Practice Tests & Progress', desc: 'Log your practice test scores to track your trends over time. Your dashboard shows everything at a glance.' },
    { icon: CheckCircle, title: 'You\'re all set!', desc: 'Your coach can see everything you log. The more honest and consistent you are, the faster you\'ll improve. Let\'s crush this.' },
  ];

  useEffect(() => {
    const dismissed = localStorage.getItem(WELCOME_KEY);
    if (!dismissed) setVisible(true);
  }, []);

  const dismiss = () => {
    localStorage.setItem(WELCOME_KEY, 'true');
    setVisible(false);
  };

  // Focus trap effect
  useEffect(() => {
    if (!visible) return;

    const modal = modalRef.current;
    if (!modal) return;

    // Find all focusable elements
    const focusableSelector = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
    const focusableElements = Array.from(modal.querySelectorAll(focusableSelector));

    if (focusableElements.length === 0) return;

    // Auto-focus first focusable element
    focusableElements[0].focus();

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        dismiss();
        return;
      }

      if (e.key !== 'Tab') return;

      const activeElement = document.activeElement;
      const focusedIndex = focusableElements.indexOf(activeElement);

      if (e.shiftKey) {
        // Shift + Tab: move focus backward
        e.preventDefault();
        const prevIndex = focusedIndex <= 0 ? focusableElements.length - 1 : focusedIndex - 1;
        (focusableElements[prevIndex]).focus();
      } else {
        // Tab: move focus forward
        e.preventDefault();
        const nextIndex = focusedIndex >= focusableElements.length - 1 ? 0 : focusedIndex + 1;
        (focusableElements[nextIndex]).focus();
      }
    };

    modal.addEventListener('keydown', handleKeyDown);

    return () => {
      modal.removeEventListener('keydown', handleKeyDown);
    };
  }, [visible]);

  if (!visible) return null;

  const current = steps[step];
  const Icon = current.icon;

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 1000,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)',
      padding: '1rem',
    }}>
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-modal-title"
        style={{
          background: 'var(--bg-panel-elevated)', border: '1px solid var(--border)',
          borderRadius: 'var(--r-xl)', padding: '2.5rem', maxWidth: 480, width: '100%',
          textAlign: 'center', position: 'relative',
        }}>
        <div style={{
          width: 56, height: 56, borderRadius: '50%',
          background: 'var(--gold-bg)', border: '1px solid var(--gold-border)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 1.25rem',
        }}>
          <Icon size={24} style={{ color: 'var(--gold)' }} />
        </div>

        <h2 id="welcome-modal-title" style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--text-hi)', marginBottom: '0.75rem' }}>
          {current.title}
        </h2>
        <p style={{ fontSize: '0.95rem', color: 'var(--text-mid)', lineHeight: 1.6, marginBottom: '2rem' }}>
          {current.desc}
        </p>

        {/* Progress dots */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginBottom: '1.5rem' }}>
          {steps.map((_, i) => (
            <div key={i} style={{
              width: 8, height: 8, borderRadius: '50%',
              background: i === step ? 'var(--gold)' : 'var(--border)',
              transition: 'background 0.2s',
            }} />
          ))}
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
          {step > 0 && (
            <button className="btn btn-subtle" onClick={() => setStep(step - 1)}>
              Back
            </button>
          )}
          {step < steps.length - 1 ? (
            <button className="btn btn-gold" onClick={() => setStep(step + 1)}>
              Next
            </button>
          ) : (
            <button className="btn btn-gold" onClick={dismiss}>
              Let's Go!
            </button>
          )}
        </div>

        <button
          onClick={dismiss}
          aria-label="Close welcome tour"
          style={{
            position: 'absolute', top: 12, right: 16,
            background: 'none', border: 'none', color: 'var(--text-muted)',
            fontSize: '1.25rem', cursor: 'pointer', padding: 4,
          }}
        >
          &times;
        </button>
      </div>
    </div>
  );
}
