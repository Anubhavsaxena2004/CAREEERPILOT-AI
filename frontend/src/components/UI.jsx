import { AlertCircle, CheckCircle2, Info, Loader2, RefreshCw } from 'lucide-react';

export function Card({ children, className = '', ...props }) {
  return (
    <div
      className={`bg-white border border-[#EEEEEE] rounded-[16px] shadow-[0_8px_24px_rgba(8,8,8,0.04)] ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function PageHeader({ title, description, actions }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
      <div className="min-w-0">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#080808]">{title}</h1>
        {description && <p className="text-sm text-[#777777] mt-1">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

const BADGE_STYLES = {
  slate: 'bg-[#F8F8F8] text-[#777777] border-[#EEEEEE]',
  indigo: 'bg-[#EAF9E1] text-[#245C28] border-[#C8F5A8]',
  primary: 'bg-[#EAF9E1] text-[#245C28] border-[#C8F5A8]',
  emerald: 'bg-[#EAF9E1] text-[#245C28] border-[#C8F5A8]',
  lime: 'bg-[#B4F87C] text-[#080808] border-[#A3EC67]',
  amber: 'bg-[#F8F8F8] text-[#080808] border-[#D8D8D8]',
  rose: 'bg-[#101010] text-white border-[#101010]',
  sky: 'bg-[#F8F8F8] text-[#080808] border-[#D8D8D8]',
};

export function Badge({ children, tone = 'slate', className = '' }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
        BADGE_STYLES[tone] || BADGE_STYLES.slate
      } ${className}`}
    >
      {children}
    </span>
  );
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  ...props
}) {
  const variants = {
    primary:
      'bg-[#B4F87C] text-[#080808] hover:bg-[#A3EC67] focus-visible:ring-[#245C28]',
    secondary:
      'bg-white text-[#080808] border border-[#EEEEEE] hover:bg-[#F8F8F8] hover:border-[#D8D8D8] focus-visible:ring-[#080808]',
    success:
      'bg-[#B4F87C] text-[#080808] hover:bg-[#A3EC67] focus-visible:ring-[#245C28]',
    danger:
      'bg-[#101010] text-white hover:bg-[#080808] focus-visible:ring-[#080808]',
    ghost:
      'text-[#080808] hover:bg-[#F8F8F8] hover:text-[#245C28] focus-visible:ring-[#080808]',
  };
  const sizes = {
    sm: 'px-3 py-2 text-xs min-h-[38px] sm:min-h-[34px] sm:py-1.5',
    md: 'px-4 py-2.5 text-sm min-h-[44px] sm:min-h-[40px] sm:py-2',
    lg: 'px-5 py-2.5 text-sm min-h-[46px] sm:min-h-[44px]',
  };
  return (
    <button
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 max-w-full box-border font-semibold rounded-[12px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${
        variants[variant] || variants.primary
      } ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Alert({ type = 'info', children, onRetry, retryLabel = 'Retry', className = '' }) {
  const styles = {
    error: 'bg-[#101010] border-[#080808] text-white',
    success: 'bg-[#EAF9E1] border-[#C8F5A8] text-[#245C28]',
    info: 'bg-[#F8F8F8] border-[#D8D8D8] text-[#080808]',
    warning: 'bg-[#F8F8F8] border-[#D8D8D8] text-[#080808]',
  };
  const icons = {
    error: AlertCircle,
    success: CheckCircle2,
    info: Info,
    warning: AlertCircle,
  };
  const iconTone = {
    error: 'text-[#B4F87C]',
    success: 'text-[#245C28]',
    info: 'text-[#245C28]',
    warning: 'text-[#080808]',
  };
  const Icon = icons[type] || Info;
  return (
    <div
      className={`flex items-start justify-between gap-3 p-3.5 rounded-[12px] border text-sm ${styles[type]} ${className}`}
    >
      <div className="flex items-start gap-2.5 min-w-0 flex-1">
        <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${iconTone[type] || ''}`} aria-hidden="true" />
        <div className="min-w-0 flex-1">{children}</div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-white text-[#080808] border border-[#EEEEEE] hover:bg-[#F8F8F8] transition-colors shrink-0 min-h-[28px]"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{retryLabel}</span>
        </button>
      )}
    </div>
  );
}

export function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex items-center justify-center gap-2.5 py-10 text-[#777777] text-sm">
      <Loader2 className="w-5 h-5 animate-spin text-[#245C28]" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function Skeleton({ className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-[12px] bg-[#EEEEEE] ${className}`}
    />
  );
}

export function SkeletonCard({ lines = 3, className = '' }) {
  return (
    <Card className={`p-5 space-y-3 ${className}`}>
      <Skeleton className="h-4 w-1/3" />
      {Array.from({ length: lines }).map((_, idx) => (
        <Skeleton key={idx} className={`h-3 ${idx === lines - 1 ? 'w-2/3' : 'w-full'}`} />
      ))}
    </Card>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <Card className="p-8 sm:p-10 text-center">
      {Icon && (
        <div className="mx-auto w-11 h-11 rounded-full bg-[#EAF9E1] flex items-center justify-center text-[#245C28] mb-3">
          <Icon className="w-5 h-5" aria-hidden="true" />
        </div>
      )}
      <h3 className="text-base font-semibold text-[#080808]">{title}</h3>
      {description && <p className="text-sm text-[#777777] mt-1 max-w-md mx-auto">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </Card>
  );
}
