/** Small shared building blocks for the console screens. */

export function StatCard({ label, value, unit, hint, icon: Icon, tone = "brand", testid }) {
  const tones = {
    brand: "text-brand bg-brand-soft",
    pre: "text-pre bg-pre-soft",
    post: "text-post bg-post-soft",
    gen: "text-gen bg-gen-soft",
    warn: "text-warn bg-warn-bg",
    ok: "text-ok bg-ok-bg",
  };
  return (
    <div className="surface p-5 animate-rise" data-testid={testid}>
      <div className="flex items-start justify-between gap-3">
        <div className="overline">{label}</div>
        {Icon && (
          <div className={`w-8 h-8 rounded-lg grid place-items-center ${tones[tone]}`}>
            <Icon size={16} weight="bold" />
          </div>
        )}
      </div>
      <div className="mt-2 font-heading font-bold text-3xl tracking-tight">
        {value}
        {unit && <span className="text-base text-ink2 font-medium ml-1">{unit}</span>}
      </div>
      {hint && <div className="mt-1 text-xs text-ink2">{hint}</div>}
    </div>
  );
}

export function Panel({ title, overline, actions, children, className = "", bodyClassName = "p-5", testid }) {
  return (
    <section className={`surface ${className}`} data-testid={testid}>
      {(title || actions) && (
        <div className="px-5 py-4 border-b border-line flex items-center justify-between gap-3 flex-wrap">
          <div>
            {overline && <div className="overline">{overline}</div>}
            {title && <h2 className="font-heading font-semibold text-lg tracking-tight">{title}</h2>}
          </div>
          {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

export function EmptyState({ icon: Icon, title, children }) {
  return (
    <div className="py-12 text-center text-ink2">
      {Icon && <Icon size={32} className="mx-auto text-slate-300" />}
      <div className="mt-3 font-medium text-ink">{title}</div>
      {children && <div className="text-sm mt-1">{children}</div>}
    </div>
  );
}

export const tableHead = "text-left text-ink2 uppercase tracking-wider text-[11px] font-mono border-b border-line bg-slate-50/70";
