import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { ArrowRight, LockKey, Cpu, Waveform, TestTube } from "@phosphor-icons/react";
import { toast } from "sonner";
import { ChipLogo, WaferArt } from "../components/layout/ChipLogo";

const HIGHLIGHTS = [
  { icon: Cpu, title: "Pre-Silicon", text: "RTL, verification, DFT, PD and signoff hours by chip." },
  { icon: TestTube, title: "Post-Silicon", text: "Bring-up, validation, characterization and ATE effort." },
  { icon: Waveform, title: "Live analytics", text: "Phase split, project burn and weekly trends." },
];

export default function Login() {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user && user.role) nav(user.role === "admin" ? "/admin" : "/employee", { replace: true });
  }, [user, nav]);

  const onSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const res = await login(email.trim().toLowerCase(), password);
    setSubmitting(false);
    if (!res.ok) {
      toast.error(res.error || "Login failed");
      return;
    }
    toast.success(`Welcome, ${res.user.name}`);
    nav(res.user.role === "admin" ? "/admin" : "/employee", { replace: true });
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-[1fr_1.1fr] circuit-bg">
      <div className="flex flex-col p-8 lg:p-14">
        <div className="flex items-center gap-3">
          <ChipLogo size={38} />
          <div>
            <div className="font-heading font-bold text-lg tracking-tight leading-none">SiliconTime</div>
            <div className="overline mt-1" style={{ fontSize: 9 }}>Engineering effort tracker</div>
          </div>
        </div>

        <div className="flex-1 flex flex-col justify-center max-w-md w-full mx-auto lg:mx-0">
          <div className="overline mb-3 text-brand" data-testid="login-overline">Secure sign in</div>
          <h1 className="font-heading font-bold text-4xl sm:text-5xl tracking-tight text-ink leading-[1.02]">
            From spec to<br />
            <span className="bg-gradient-to-r from-brand to-cyan-500 bg-clip-text text-transparent">first silicon.</span>
          </h1>
          <p className="text-sm text-ink2 mt-4 mb-8 max-w-sm">
            Log engineering hours by chip, phase and activity. Submit weekly; leads review and track effort across the silicon lifecycle.
          </p>

          <form onSubmit={onSubmit} className="surface p-6 space-y-5" data-testid="login-form">
            <div>
              <Label className="overline" htmlFor="email">Email</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com" required className="mt-2 h-11 rounded-lg bg-white" data-testid="login-email-input" />
            </div>
            <div>
              <Label className="overline" htmlFor="password">Password</Label>
              <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••" required className="mt-2 h-11 rounded-lg bg-white" data-testid="login-password-input" />
            </div>
            <Button type="submit" disabled={submitting} className="w-full h-11 rounded-lg btn-primary font-medium" data-testid="login-submit-button">
              {submitting ? "Signing in…" : "Sign in"}
              <ArrowRight size={18} weight="bold" className="ml-2" />
            </Button>
          </form>

          <div className="mt-6 text-xs text-ink2 flex items-center gap-2">
            <LockKey size={14} /> Accounts are created by your engineering admin.
          </div>
        </div>

        <div className="text-xs text-ink2 mt-8 font-mono">© {new Date().getFullYear()} SiliconTime</div>
      </div>

      <div className="hidden lg:flex relative overflow-hidden border-l border-line bg-gradient-to-br from-white via-sky-50 to-indigo-50 flex-col justify-center p-14">
        <div className="absolute -right-24 -top-24 w-[520px] h-[520px] opacity-90"><WaferArt /></div>
        <div className="relative mt-auto space-y-3 max-w-md">
          <div className="overline">Silicon lifecycle coverage</div>
          {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
            <div key={title} className="surface-glass p-4 flex gap-4 items-start">
              <div className="w-10 h-10 rounded-lg bg-brand-soft text-brand grid place-items-center shrink-0"><Icon size={20} weight="duotone" /></div>
              <div>
                <div className="font-heading font-semibold">{title}</div>
                <div className="text-sm text-ink2">{text}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
