import { useState, useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { usePortal } from '../app/providers/PortalProvider';
import {
  applicationStudentNavigation,
  coachNavigation,
  appCoachNavigation,
  studentNavigation,
  subjectCoachNavigation,
} from '../config/navigation';
import { LogOut, Menu, X, RefreshCw, Sun, Moon } from 'lucide-react';
import { useTheme } from '../app/providers/ThemeProvider';
import { COACH_SPECIALTIES } from '../config/coachProfiles';

export function PortalLayout() {
  const { currentProfile, coachProfile, logout, syncPending, appCoachingStudentIds } = usePortal();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const coachSpecialties = coachProfile?.specialties || [];
  const isAppCoachAccount = currentProfile?.role === 'coach'
    && !coachProfile?.isMaster
    && coachSpecialties.includes(COACH_SPECIALTIES.APP_COACH);
  const isSubjectCoachAccount = currentProfile?.role === 'coach'
    && !coachProfile?.isMaster
    && coachSpecialties.includes(COACH_SPECIALTIES.SUBJECT_COACH);
  const isOnAppPages = location.pathname.startsWith('/coach/farwa') || location.pathname.startsWith('/coach/app');
  const isOnSubjectPages = location.pathname.startsWith('/coach/sarah') || location.pathname.startsWith('/coach/subject');
  const showAppNav = isAppCoachAccount || isOnAppPages;
  const showSubjectNav = isSubjectCoachAccount || isOnSubjectPages;
  const isApplicationStudent = currentProfile?.role === 'student' && appCoachingStudentIds.includes(currentProfile?.studentId);

  // Determine which navigation to show
  let nav;
  if (currentProfile?.role === 'coach') {
    if (showSubjectNav) nav = subjectCoachNavigation;
    else if (showAppNav) nav = appCoachNavigation;
    else nav = coachNavigation;
  } else {
    if (isApplicationStudent) nav = applicationStudentNavigation;
    else nav = studentNavigation;
  }

  const handleLogout = () => { logout(); navigate('/login'); };
  const handleNavClick = (to) => { navigate(to); setMobileMenuOpen(false); };

  // Close menu on route change (back button, programmatic nav, etc.)
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Close menu on Escape key
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [mobileMenuOpen]);

  return (
    <>
      <a href="#main-content" className="skip-link">Skip to main content</a>
      <nav className="nav" role="navigation" aria-label="Top navigation">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button
            className="mobile-menu-btn"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div className="nav-logo">Ace The <em>DAT</em></div>
        </div>
        <div className="nav-right">
          <span className="nav-user-name">
            {currentProfile?.name}
          </span>
          <span className="tag tag-muted nav-role-tag">
            {currentProfile?.role === 'coach' ? 'Coach' : 'Student'}
          </span>
          {syncPending > 0 && (
            <span className="sync-indicator" title={`${syncPending} change${syncPending > 1 ? 's' : ''} syncing...`}>
              <RefreshCw size={13} className="spin" /> Syncing
            </span>
          )}
          <button
            className="theme-toggle"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          <button onClick={handleLogout} className="btn btn-subtle" style={{ padding: '5px 12px', fontSize: 11 }}>
            <LogOut size={13} /> <span className="nav-logout-text">Log out</span>
          </button>
        </div>
      </nav>
      <div className="portal-shell">
        {mobileMenuOpen && (
          <div
            className="mobile-overlay"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
        )}
        <aside
          className={`portal-sidebar ${mobileMenuOpen ? 'mobile-open' : ''}`}
          aria-label="Main navigation"
        >
          <div className="portal-sidebar-label">
            {currentProfile?.role === 'coach'
              ? (showSubjectNav ? 'PAT & QR Coaching' : showAppNav ? 'Application Coaching' : 'Coach Tools')
              : (isApplicationStudent ? 'Application Portal' : 'Study Portal')}
          </div>
          {/* Show back link when a non-specialist-coach is browsing Sarah's or Farwa's section */}
          {!isSubjectCoachAccount && isOnSubjectPages && (
            <div
              onClick={() => handleNavClick('/coach/dashboard')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleNavClick('/coach/dashboard'); } }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 18px 10px',
                marginBottom: 4,
                borderBottom: '1px solid var(--border)',
                color: 'var(--gold)',
                fontWeight: 600,
                fontSize: 12,
                cursor: 'pointer',
                transition: 'background 0.15s',
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = 'var(--gold-bg)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
            >
              <span style={{ fontSize: 14 }}>←</span>
              <span>Back to Coach Tools</span>
            </div>
          )}
          {!isAppCoachAccount && isOnAppPages && (
            <div
              onClick={() => handleNavClick('/coach/dashboard')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleNavClick('/coach/dashboard'); } }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 18px 10px',
                marginBottom: 4,
                borderBottom: '1px solid var(--border)',
                color: 'var(--gold)',
                fontWeight: 600,
                fontSize: 12,
                cursor: 'pointer',
                transition: 'background 0.15s',
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = 'var(--gold-bg)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
            >
              <span style={{ fontSize: 14 }}>←</span>
              <span>Back to Coach Tools</span>
            </div>
          )}
          {nav.map((item, index) => {
            if (item.section) {
              return (
                <div key={`section-${item.section}`} className="portal-sidebar-label">
                  {item.section}
                </div>
              );
            }

            const Icon = item.icon;
            const active = !item.external && (location.pathname === item.to || location.pathname.startsWith(`${item.to}/`));

            if (item.external) {
              return (
                <a
                  key={item.to}
                  className="nav-item"
                  href={item.to}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ textDecoration: 'none', color: 'inherit' }}
                >
                  <Icon size={16} />
                  <span>{item.label}</span>
                  <span style={{ marginLeft: 'auto', opacity: 0.4, fontSize: 11 }}>↗</span>
                </a>
              );
            }

            return (
              <div
                key={item.to}
                className={`nav-item ${active ? 'active' : ''}`}
                onClick={() => handleNavClick(item.to)}
                role="button"
                tabIndex={0}
                aria-current={active ? 'page' : undefined}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleNavClick(item.to); } }}
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </div>
            );
          })}
        </aside>
        <main className="portal-main" id="main-content" role="main">
          <Outlet />
        </main>
      </div>
    </>
  );
}
