import { useState } from "react";
import { SignOut, List, X } from "@phosphor-icons/react";
import { Button } from "../ui/button";
import { ChipLogo } from "./ChipLogo";

/**
 * Sidebar + top bar layout shared by the employee and admin consoles.
 * `nav` is a list of { key, label, icon, badge? }; `active`/`onNavigate` control the visible section.
 */
export default function AppShell({ nav, active, onNavigate, user, onLogout, roleLabel, title, subtitle, actions, children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const initials = (user?.name || "?").split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();

  const sidebar = (
    <aside className="h-full flex flex-col bg-white/90 backdrop-blur-xl border-r border-line">
      <div className="px-5 py-5 flex items-center gap-3 border-b border-line">
        <ChipLogo size={34} />
        <div>
          <div className="font-heading font-bold tracking-tight leading-none">SiliconTime</div>
          <div className="overline mt-1" style={{ fontSize: 9 }}>Pre · Post Silicon</div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1" data-testid="sidebar-nav">
        {nav.map((item) => {
          const Icon = item.icon;
          const isActive = item.key === active;
          return (
            <button
              key={item.key}
              onClick={() => { onNavigate(item.key); setMobileOpen(false); }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                isActive ? "bg-brand-soft text-brand font-semibold" : "text-slate-600 hover:bg-slate-50 hover:text-ink"
              }`}
              data-testid={`tab-${item.key}`}
            >
              <Icon size={18} weight={isActive ? "fill" : "regular"} />
              <span className="flex-1 text-left">{item.label}</span>
              {item.badge ? (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-brand text-white text-[11px] font-mono grid place-items-center">{item.badge}</span>
              ) : null}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-line">
        <div className="flex items-center gap-3 px-2 py-2">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand to-sky-400 text-white grid place-items-center text-xs font-bold">{initials}</div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium truncate" data-testid="user-name">{user?.name}</div>
            <div className="text-[11px] text-ink2 font-mono truncate" data-testid="admin-email">
              {user?.employee_id ? `${user.employee_id} · ` : ""}{roleLabel}
            </div>
          </div>
        </div>
        <Button variant="ghost" onClick={onLogout} className="w-full justify-start text-slate-600 rounded-lg" data-testid="logout-button">
          <SignOut size={16} className="mr-2" /> Logout
        </Button>
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen circuit-bg">
      <div className="hidden lg:block fixed inset-y-0 left-0 w-64 z-40">{sidebar}</div>
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="w-64">{sidebar}</div>
          <button className="flex-1 bg-slate-900/30" aria-label="Close menu" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 surface-glass !rounded-none border-x-0 border-t-0">
          <div className="px-5 lg:px-10 py-4 flex items-center gap-4">
            <button className="lg:hidden p-2 -ml-2" onClick={() => setMobileOpen(true)} aria-label="Open menu">
              {mobileOpen ? <X size={20} /> : <List size={20} />}
            </button>
            <div className="min-w-0 flex-1">
              <div className="overline">{subtitle}</div>
              <h1 className="font-heading font-bold text-xl sm:text-2xl tracking-tight truncate">{title}</h1>
            </div>
            <div className="flex items-center gap-3">
              <span className="hidden md:inline-flex items-center gap-2 text-xs text-ink2 font-mono">
                <span className="pulse-dot" /> LIVE
              </span>
              {actions}
            </div>
          </div>
        </header>
        <main className="px-5 lg:px-10 py-8 max-w-[1500px]">{children}</main>
      </div>
    </div>
  );
}
