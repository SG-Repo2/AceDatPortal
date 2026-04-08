import { usePortal } from '../app/providers/PortalProvider';

export function DemoModeBanner() {
  const { isDemoMode, dataLoadError } = usePortal();

  if (dataLoadError) {
    return (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 9999,
        padding: '12px 20px',
        backgroundColor: '#dc2626',
        color: '#fff',
        textAlign: 'center',
        fontSize: '14px',
        fontWeight: 600,
      }}>
        {dataLoadError}
      </div>
    );
  }

  if (!isDemoMode) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      zIndex: 9999,
      padding: '6px 20px',
      backgroundColor: '#f59e0b',
      color: '#000',
      textAlign: 'center',
      fontSize: '13px',
      fontWeight: 600,
    }}>
      DEMO MODE — Using local seed data. Not connected to Airtable.
    </div>
  );
}
