import { useState, type FormEvent } from "react";
import { Activity } from "lucide-react";
import { useTheme } from "@/lib/theme";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth";

// Login shakli alohida: bosh sahifada (landing) ham, oddiy sahifada ham ishlatiladi.
export function LoginForm({ autoFocus = true, className = "" }: { autoFocus?: boolean; className?: string }) {
  const { theme } = useTheme();
  const { login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await login(username.trim(), password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kirib bo'lmadi");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className={`w-full max-w-sm bg-[color:var(--surface)] rounded-2xl shadow-xl p-8 space-y-5 ${className}`}>
      {theme === "korxona" && (
        <div className="rounded-lg bg-white p-2">
          <img src={`${import.meta.env.BASE_URL}logo-korxona.png`} alt="Korxona logotipi" className="h-14 w-auto mx-auto" />
        </div>
      )}
      <div className="flex items-center gap-2 font-semibold text-[color:var(--c-1d1d1f)]">
        <Activity className="w-6 h-6 text-[color:var(--c-0071e3)]" />
        <span>Metrologiya bo'limi</span>
      </div>
      <p className="text-sm text-[color:var(--c-6e6e73)]">Tizimga kirish uchun login va parolingizni kiriting.</p>
      <div className="space-y-2">
        <Label htmlFor="username">Login</Label>
        <Input
          id="username"
          autoComplete="username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
          autoFocus={autoFocus}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Parol</Label>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </div>
      {error && <p className="text-sm text-[color:var(--c-c0392b)]">{error}</p>}
      <Button type="submit" className="w-full" disabled={busy}>
        {busy ? "Tekshirilmoqda..." : "Kirish"}
      </Button>
      <p className="text-xs text-[color:var(--c-6e6e73)]">Parolni unutgan bo'lsangiz, bo'lim administratoriga murojaat qiling.</p>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-[color:var(--c-0f172a)] to-[color:var(--c-1e3a5f)] p-4">
      <LoginForm />
    </div>
  );
}
