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
    setLoading(false);
  };

  return (
    <div className="login-page">
      <div className="login-container animate-in">
        <div className="login-branding">
          <div className="login-branding__title">
            Ace The <em className="login-branding__accent">DAT</em>
          </div>
          <div className="login-branding__subtitle">
            Coaching Portal
          </div>
        </div>

        <div className="login-card">
          <form onSubmit={handleSubmit} aria-label="Login form">
            {/* Email */}
            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                type="email"
                className="form-input"
                placeholder="you@acethedat.com"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setError(''); }}
                autoComplete="email"
                autoFocus
                aria-describedby={error ? 'login-error' : undefined}
              />
            </div>

            {/* Password */}
            <div className="form-group" style={{ marginBottom: 20 }}>
              <label className="form-label">Password</label>
              <div className="login-pw-wrap">
                <input
                  type={showPw ? 'text' : 'password'}
                  className="form-input"
                  placeholder={'\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022'}
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(''); }}
                  autoComplete="current-password"
                  style={{ paddingRight: 40 }}
                  aria-describedby={error ? 'login-error' : undefined}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="login-pw-toggle"
                >
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="login-error" id="login-error" aria-live="polite">
                {error}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              className="btn btn-gold login-submit"
              disabled={loading}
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
              <div className="login-forgot">
                <button type="button" onClick={() => setShowForgot(true)} className="login-forgot__link">
                  Forgot your password?
                </button>
              </div>
            ) : (
              <div className="login-forgot-panel">
                <strong style={{ color: 'var(--gold)' }}>Password Reset</strong><br />
                Contact your coach to reset your password. They can update it directly in your student profile.
                <div className="mt-sm">
                  <button type="button" onClick={() => setShowForgot(false)} className="login-forgot__back">
                    Back to login
                  </button>
                </div>
              </div>
            )}
          </form>
        </div>

        <div className="login-footer">
          Don't have an account? Contact your coach.
        </div>
      </div>
    </div>
  );
}
