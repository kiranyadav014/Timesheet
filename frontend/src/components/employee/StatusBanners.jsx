import { Warning, CheckCircle, LockKey, Info } from "@phosphor-icons/react";

const TONES = {
  warn: { box: "bg-warn-bg border-warn/30", text: "text-warn" },
  caution: { box: "bg-caution-bg border-caution/30", text: "text-caution" },
  ok: { box: "bg-ok-bg border-ok/30", text: "text-ok" },
  info: { box: "bg-brand-soft border-brand/30", text: "text-brand" },
};

const Banner = ({ tone = "warn", icon: Icon, title, children, testid }) => {
  const t = TONES[tone];
  return (
    <div className={`${t.box} border rounded-xl p-4 flex items-start gap-3 animate-rise`} data-testid={testid}>
      <Icon size={20} className={`${t.text} mt-0.5 shrink-0`} weight={tone === "ok" ? "fill" : "bold"} />
      <div>
        <div className={`font-semibold ${t.text}`}>{title}</div>
        {children && <div className="text-sm text-ink mt-0.5">{children}</div>}
      </div>
    </div>
  );
};

export default function StatusBanners({ status, week, missingFromUrl }) {
  return (
    <div className="space-y-3">
      {status.locked && (
        <Banner tone="caution" icon={LockKey} title="Last week pending" testid="lock-banner">
          Submit week <b className="font-mono">{status.last_week_start}</b> first to unlock the current week.
        </Banner>
      )}
      {missingFromUrl.length > 0 && (
        <Banner tone="info" icon={Info} title="From your reminder email" testid="missing-link-banner">
          You're missing entries for: <b className="font-mono">{missingFromUrl.join(", ")}</b>. They are highlighted below.
        </Banner>
      )}
      {!status.locked && status.weekday >= 4 && week.status === "draft" && (
        <Banner tone="caution" icon={Warning} title="It's Friday — close out your week" testid="friday-banner">
          Fill remaining days and click <b>Submit for review</b>.
        </Banner>
      )}
      {week.status === "pending" && (
        <Banner tone="ok" icon={CheckCircle} title="Submitted" testid="pending-banner">
          Awaiting lead approval.
        </Banner>
      )}
      {week.status === "approved" && (
        <Banner tone="ok" icon={CheckCircle} title="Week approved" testid="approved-banner" />
      )}
      {week.status === "rejected" && (
        <Banner tone="warn" icon={Warning} title="Returned — please revise and resubmit" testid="rejected-banner">
          {week.review_note && <><b>Reviewer note:</b> {week.review_note}</>}
        </Banner>
      )}
    </div>
  );
}
