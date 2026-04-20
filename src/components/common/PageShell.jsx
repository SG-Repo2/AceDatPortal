/**
 * PageShell — consistent page header wrapper for all pages.
 *
 * variant="tool" (default): icon badge + clean title + subtitle
 * variant="dashboard": full-width hero banner with eyebrow + large title + description
 */
export function PageShell({ icon: Icon, title, subtitle, actions, children, variant = 'tool', eyebrow }) {
  if (variant === 'dashboard') {
    return (
      <div className="animate-in stagger">
        <div className="hero-banner">
          {eyebrow && <div className="hero-banner__eyebrow">{eyebrow}</div>}
          <div className="hero-banner__title">{title}</div>
          {subtitle && <div className="hero-banner__description">{subtitle}</div>}
          {actions && <div className="hero-banner__actions">{actions}</div>}
        </div>
        {children}
      </div>
    );
  }

  return (
    <div className="animate-in stagger">
      <div className="page-shell">
        <div className="page-shell__header">
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--sp-3, 12px)' }}>
            {Icon && (
              <div className="page-shell__icon">
                <Icon size={20} />
              </div>
            )}
            <div className="page-shell__title-group">
              <h1 className="page-shell__title">{title}</h1>
              {subtitle && <p className="page-shell__subtitle">{subtitle}</p>}
            </div>
          </div>
          {actions && <div className="page-shell__actions">{actions}</div>}
        </div>
      </div>
      {children}
    </div>
  );
}
