import { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react';
import { usePortal } from '../app/providers/PortalProvider';

/**
 * Displays data integrity warnings for coach users.
 * Shows a collapsible banner when warnings are detected (orphans, duplicates, etc.).
 */
export function DataHealthBanner() {
  const { session, dataIntegrityWarnings } = usePortal();
  const [expanded, setExpanded] = useState(false);

  // Only show for coaches with warnings
  if (session?.role !== 'coach' || !dataIntegrityWarnings?.length) return null;

  return (
    <div style={{
      margin: '0 0 16px 0',
      padding: '12px 16px',
      backgroundColor: '#fef3c7',
      border: '1px solid #f59e0b',
      borderRadius: '8px',
      fontSize: '14px',
    }}>
      <div
        style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}
        onClick={() => setExpanded(!expanded)}
      >
        <AlertTriangle size={18} color="#d97706" />
        <span style={{ fontWeight: 600, color: '#92400e' }}>
          {dataIntegrityWarnings.length} data integrity {dataIntegrityWarnings.length === 1 ? 'warning' : 'warnings'} detected
        </span>
        <span style={{ marginLeft: 'auto' }}>
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </span>
      </div>
      {expanded && (
        <ul style={{ margin: '8px 0 0 26px', padding: 0, color: '#78350f' }}>
          {dataIntegrityWarnings.map((warning, i) => (
            <li key={i} style={{ marginBottom: '4px' }}>{warning}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
