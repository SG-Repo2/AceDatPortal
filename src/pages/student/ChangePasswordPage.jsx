import { useState } from 'react';
import { usePortalWithToast } from '../../hooks/usePortalWithToast';
import { useToast } from '../../components/Toast';
import { Lock } from 'lucide-react';

export function ChangePasswordPage() {
  const { changePassword } = usePortalWithToast();
  const { showToast } = useToast();
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentPw || !newPw || !confirmPw) {
      showToast('Please fill in all fields', 'error');
      return;
    }
    if (newPw.length < 6) {
      showToast('New password must be at least 6 characters', 'error');
      return;
    }
    if (newPw !== confirmPw) {
      showToast('New passwords do not match', 'error');
      return;
    }
    if (newPw === currentPw) {
      showToast('New password must be different from current password', 'error');
      return;
    }

    setLoading(true);
    const result = await changePassword(currentPw, newPw);
    setLoading(false);

    if (result.success) {
      showToast('Password changed successfully!', 'success');
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
    } else {
      showToast(result.error || 'Failed to change password', 'error');
    }
  };

  return (
    <div className="animate-in">
      <div className="section-header">
        <div className="section-header-title">Change Password</div>
        <div className="section-header-sub">Update your login password</div>
      </div>
      <div className="panel" style={{ maxWidth: 480 }}>
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 16 }}>
            <label className="form-label">Current Password</label>
            <input type="password" className="form-input" value={currentPw} onChange={e => setCurrentPw(e.target.value)} placeholder="Enter current password" />
          </div>
          <div style={{ marginBottom: 16 }}>
            <label className="form-label">New Password</label>
            <input type="password" className="form-input" value={newPw} onChange={e => setNewPw(e.target.value)} placeholder="At least 6 characters" />
          </div>
          <div style={{ marginBottom: 20 }}>
            <label className="form-label">Confirm New Password</label>
            <input type="password" className="form-input" value={confirmPw} onChange={e => setConfirmPw(e.target.value)} placeholder="Re-enter new password" />
          </div>
          <button type="submit" className="btn btn-gold" disabled={loading} style={{ width: '100%', justifyContent: 'center', padding: '12px 0' }}>
            <Lock size={15} />
            {loading ? 'Changing...' : 'Change Password'}
          </button>
        </form>

        {/* Preferences Section */}
        <div style={{ marginTop: '2rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border)' }}>
          <h3 style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-hi)', marginBottom: '1rem' }}>
            Preferences
          </h3>
          <button
            type="button"
            className="btn btn-subtle"
            style={{ width: '100%', justifyContent: 'center', padding: '12px 0' }}
            onClick={() => {
              localStorage.removeItem('acethedat.welcomeDismissed');
              showToast('Welcome tour will show on your next dashboard visit', 'success');
            }}
          >
            Replay Welcome Tour
          </button>
        </div>
      </div>
    </div>
  );
}
