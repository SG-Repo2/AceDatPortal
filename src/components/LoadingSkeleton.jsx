import React from 'react';
import { TopProgressBar } from './TopProgressBar';

const shimmerStyle = `
@keyframes shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}
`;

function Bone({ width = '100%', height = '1rem', borderRadius = '6px', style = {} }) {
  return (
    <div style={{
      width, height, borderRadius,
      background: 'linear-gradient(90deg, rgba(255,255,255,0.04) 25%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.04) 75%)',
      backgroundSize: '200% 100%',
      animation: 'shimmer 1.5s ease-in-out infinite',
      ...style,
    }} />
  );
}

export function DashboardSkeleton() {
  return (
    <>
      <TopProgressBar loading />
      <div style={{ padding: 0 }}>
        <style>{shimmerStyle}</style>
        {/* Header card */}
        <div style={{ background: 'var(--bg-panel)', border: '1px solid var(--border)', borderRadius: 'var(--r-xl)', padding: '28px 32px', marginBottom: 24 }}>
          <Bone width="120px" height="10px" style={{ marginBottom: 12 }} />
          <Bone width="220px" height="28px" style={{ marginBottom: 8 }} />
          <Bone width="380px" height="14px" />
        </div>
        {/* Stat grid */}
        <div className="stat-grid stat-grid-4" style={{ marginBottom: 18 }}>
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="stat-card">
              <Bone width="80px" height="10px" style={{ marginBottom: 8 }} />
              <Bone width="50px" height="28px" style={{ marginBottom: 4 }} />
              <Bone width="120px" height="11px" />
            </div>
          ))}
        </div>
        {/* Content area */}
        <div style={{ background: 'var(--bg-panel)', border: '1px solid var(--border)', borderRadius: 'var(--r-lg)', padding: 20 }}>
          <Bone width="160px" height="14px" style={{ marginBottom: 16 }} />
          {[1, 2, 3].map(i => (
            <Bone key={i} width="100%" height="48px" style={{ marginBottom: 8 }} />
          ))}
        </div>
      </div>
    </>
  );
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <>
      <TopProgressBar loading />
      <div>
        <style>{shimmerStyle}</style>
        <Bone width="180px" height="20px" style={{ marginBottom: 12 }} />
        <Bone width="300px" height="13px" style={{ marginBottom: 20 }} />
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} style={{ display: 'flex', gap: '1rem', marginBottom: 10, padding: '12px 16px', background: 'var(--bg-surface)', borderRadius: 'var(--r-sm)' }}>
            <Bone width="30%" height="14px" />
            <Bone width="20%" height="14px" />
            <Bone width="25%" height="14px" />
            <Bone width="15%" height="14px" />
          </div>
        ))}
      </div>
    </>
  );
}

export { Bone };
