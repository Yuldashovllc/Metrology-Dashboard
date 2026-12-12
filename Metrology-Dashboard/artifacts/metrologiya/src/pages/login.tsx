import { useState, type FormEvent } from "react";
import { Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth";

export default function LoginPage() {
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
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-[#0F172A] to-[#1E3A5F] p-4">
      <form onSubmit={onSubmit} className="w-full max-w-sm bg-white rounded-2xl shadow-xl p-8 space-y-5">
        <div className="flex items-center gap-2 font-semibold text-[#1D1D1F]">
          <Activity className="w-6 h-6 text-[#0071E3]" />
          <span>Metrologiya bo'limi</span>
        </div>
        <p className="text-sm text-[#6E6E73]">Tizimga kirish uchun login va parolingizni kiriting.</p>
        <div className="space-y-2">
          <Label htmlFor="username">Login</Label>
          <Input
            id="username"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            autoFocus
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
        {error && <p className="text-sm text-[#C0392B]">{error}</p>}
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? "Tekshirilmoqda..." : "Kirish"}
        </Button>
        <p className="text-xs text-[#6E6E73]">Parolni unutgan bo'lsangiz, bo'lim administratoriga murojaat qiling.</p>
      </form>
    </div>
  );
}
