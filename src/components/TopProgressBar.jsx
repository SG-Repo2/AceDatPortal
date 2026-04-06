import { useEffect, useState } from 'react';

/**
 * Slim animated progress bar that sits at the very top of the viewport.
 * Mimics the YouTube / GitHub behavior:
 *   1. Rapidly fills to ~85 %
 *   2. Slows down and "waits"
 *   3. Snaps to 100 % and fades out once `loading` becomes false
 */
export function TopProgressBar({ loading = true }) {
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (loading) {
      setProgress(0);
      setVisible(true);

      // Quick jump to 30 %
      const t1 = setTimeout(() => setProgress(30), 80);
      // Ease to 60 %
      const t2 = setTimeout(() => setProgress(60), 400);
      // Slow crawl to 85 %
      const t3 = setTimeout(() => setProgress(85), 900);

      return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
    }

    // Loading finished → snap to 100, then fade out
    setProgress(100);
    const hide = setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 400);
    return () => clearTimeout(hide);
  }, [loading]);

  if (!visible && !loading) return null;

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        height: 3,
        zIndex: 9999,
        pointerEvents: 'none',
        opacity: progress === 100 ? 0 : 1,
        transition: 'opacity 0.4s ease',
      }}
    >
      <div
        style={{
          height: '100%',
          width: `${progress}%`,
          background: 'linear-gradient(90deg, var(--gold) 0%, var(--gold-light) 100%)',
          boxShadow: '0 0 10px rgba(201,168,76,0.5), 0 0 4px rgba(201,168,76,0.3)',
          borderRadius: '0 2px 2px 0',
          transition:
            progress <= 30
              ? 'width 0.3s ease-out'
              : progress <= 60
              ? 'width 0.5s ease-out'
              : progress <= 85
              ? 'width 0.8s ease-out'
              : 'width 0.25s ease-out',
        }}
      />
    </div>
  );
}
