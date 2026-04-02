export function Button({
  children,
  className = '',
  size = 'md',
  tone = 'gold',
  variant = 'solid',
  type = 'button',
  loading = false,
  disabled = false,
  ...props
}) {
  const sizeClass = size === 'sm' ? 'btn--sm' : size === 'lg' ? 'btn--lg' : '';
  const toneMap = {
    gold: 'btn-gold',
    ghost: 'btn-ghost',
    subtle: 'btn-subtle',
    danger: 'btn-danger',
    success: 'btn-success',
    primary: 'btn-gold',
  };
  const toneClass = toneMap[tone] || 'btn-gold';

  const classes = [
    'btn',
    toneClass,
    sizeClass,
    loading ? 'btn--loading' : '',
    disabled ? 'btn--disabled' : '',
    className,
  ].filter(Boolean).join(' ');

  return (
    <button
      className={classes}
      type={type}
      disabled={disabled || loading}
      {...props}
    >
      <span className="btn__text">{children}</span>
      <span className="btn__spinner" aria-hidden="true">
        <span className="btn__spinner-dot" />
        <span className="btn__spinner-dot" />
        <span className="btn__spinner-dot" />
      </span>
    </button>
  );
}
