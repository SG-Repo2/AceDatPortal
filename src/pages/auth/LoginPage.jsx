import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePortal } from '../../app/providers/PortalProvider';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { sanitize, isValidEmail } from '../../utils/validation';

export function LoginPage() {
  const { loginWithCredentials } = usePortal();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutUntil, setLockoutUntil] = useState(null);
  const [showForgot, setShowForgot] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Check for lockout
    if (lockoutUntil && Date.now() < lockoutUntil) {
      const remaining = Math.ceil((lockoutUntil - Date.now()) / 1000);
      setError(`Too many failed attempts. Try again in ${remaining} seconds.`);
      return;
    }

    if (!email.trim() || !password.trim()) {
      setError('Enter your email and password');
      return;
    }
    if (!isValidEmail(email.trim())) {
      setError('Please enter a valid email address');
      return;
    }
    setLoading(true);
    const cleanEmail = sanitize(email.trim());
    try {
      const result = await loginWithCredentials(cleanEmail, password);
      if (result.success) {
        setFailedAttempts(0);
        setLockoutUntil(null);
        navigate(result.profile.homePath || '/');
      } else {
        const newAttempts = failedAttempts + 1;
        setFailedAttempts(newAttempts);
        if (newAttempts >= 10) {
          setLockoutUntil(Date.now() + 15000); // 15 second lockout
          setFailedAttempts(0);
          setError('Too many failed attempts. Please wait 15 seconds.');
        } else {
          setError(result.error);
        }
      }
    } catch (err) {
      console.error('[AceTheDAT] Login failed:', err);
      setError('Unable to sign in right now. Check your local Airtable setup or switch to demo mode.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-container animate-in">
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, color: 'var(--ivory)', marginBottom: 4, letterSpacing: '-0.3px' }}>
            Ace The <em style={{ color: 'var(--gold)', fontStyle: 'italic' }}>DAT</em>
          </div>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '2px', textTransform: 'uppercase', color: 'var(--text-lo)' }}>
            Coaching Portal
          </div>
        </div>

        <div className="login-card">
          <form onSubmit={handleSubmit} aria-label="Login form">
            {/* Email */}
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 10, fontWeight: 700, letterSpacing: '1.5px', textTransform: 'uppercase', color: 'var(--text-lo)', marginBottom: 6 }}>
                Email
              </label>
              <input
                type="email"
                className="form-input"
                placeholder="you@acethedat.com"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setError(''); }}
                autoComplete="email"
                autoFocus
                style={{ width: '100%', boxSizing: 'border-box' }}
                aria-describedby={error ? 'login-error' : undefined}
              />
            </div>

            {/* Password */}
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: 10, fontWeight: 700, letterSpacing: '1.5px', textTransform: 'uppercase', color: 'var(--text-lo)', marginBottom: 6 }}>
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPw ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(''); }}
                  autoComplete="current-password"
                  style={{ width: '100%', boxSizing: 'border-box', paddingRight: 40 }}
                  aria-describedby={error ? 'login-error' : undefined}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  style={{
                    position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer', padding: 4,
                    color: 'var(--text-muted)', display: 'flex'
                  }}
                >
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div style={{
                padding: '10px 14px', borderRadius: 8, marginBottom: 16,
                background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)',
                fontSize: 12.5, color: '#ef4444', fontWeight: 500
              }} id="login-error" aria-live="polite">
                {error}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              className="btn btn-gold"
              disabled={loading}
              style={{ width: '100%', justifyContent: 'center', padding: '12px 0', fontSize: 13.5, fontWeight: 600, gap: 8 }}
            >
              {loading ? (
                <span style={{ opacity: 0.7 }}>Signing in...</span>
              ) : (
                <>
                  <LogIn size={15} />
                  Sign In
                </>
              )}
            </button>

            {!showForgot ? (
              <div style={{ textAlign: 'center', marginTop: 16 }}>
                <button type="button" onClick={() => setShowForgot(true)} style={{
                  background: 'none', border: 'none', color: 'var(--gold)', cursor: 'pointer',
                  fontSize: 12.5, fontWeight: 500, textDecoration: 'underline',
                }}>
                  Forgot your password?
                </button>
              </div>
            ) : (
              <div style={{
                marginTop: 16, padding: '16px', borderRadius: 'var(--r-sm)',
                background: 'var(--gold-bg)', border: '1px solid var(--gold-border)',
                fontSize: 12.5, color: 'var(--text-mid)', lineHeight: 1.7,
              }}>
                <strong style={{ color: 'var(--gold)' }}>Password Reset</strong><br />
                Contact your coach to reset your password. They can update it directly in your student profile.
                <div style={{ marginTop: 8 }}>
                  <button type="button" onClick={() => setShowForgot(false)} style={{
                    background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 11,
                  }}>
                    Back to login
                  </button>
                </div>
              </div>
            )}
          </form>
        </div>

        <div style={{ textAlign: 'center', marginTop: 24, fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.7 }}>
          Don't have an account? Contact your coach.
        </div>
      </div>
    </div>
  );
}
