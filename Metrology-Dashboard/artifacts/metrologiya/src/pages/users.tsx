import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { readError, useAuth, type Role } from "@/lib/auth";

interface UserRow {
  id: number;
  username: string;
  fullName: string | null;
  role: Role;
  createdAt: string;
}

const ROLE_LABEL: Record<Role, string> = {
  admin: "Bo'lim xodimi (to'liq)",
  viewer: "Sex vakili (faqat ko'rish)",
};

export default function UsersPage() {
  const { user: me, isAdmin } = useAuth();
  const { toast } = useToast();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [form, setForm] = useState({ username: "", fullName: "", password: "", role: "viewer" as Role });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/users");
    if (res.ok) setUsers((await res.json()) as UserRow[]);
    else toast({ title: "Ro'yxatni yuklab bo'lmadi", description: await readError(res), variant: "destructive" });
  }, [toast]);

  useEffect(() => {
    if (isAdmin) void load();
  }, [isAdmin, load]);

  if (!isAdmin) {
    return <p className="text-sm text-[color:var(--c-6e6e73)]">Bu sahifa faqat bo'lim xodimlari uchun.</p>;
  }

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setBusy(false);
    if (!res.ok) {
      toast({ title: "Qo'shib bo'lmadi", description: await readError(res), variant: "destructive" });
      return;
    }
    toast({ title: "Foydalanuvchi qo'shildi", description: form.username });
    setForm({ username: "", fullName: "", password: "", role: "viewer" });
    void load();
  }

  async function onResetPassword(u: UserRow) {
    const password = window.prompt(`${u.username} uchun yangi parol (kamida 10 belgi):`);
    if (!password) return;
    const res = await fetch(`/api/users/${u.id}/password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (res.ok) toast({ title: "Parol yangilandi", description: u.username });
    else toast({ title: "Parolni o'zgartirib bo'lmadi", description: await readError(res), variant: "destructive" });
  }

  async function onDelete(u: UserRow) {
    if (!window.confirm(`${u.username} o'chirilsinmi?`)) return;
    const res = await fetch(`/api/users/${u.id}`, { method: "DELETE" });
    if (res.ok) {
      toast({ title: "O'chirildi", description: u.username });
      void load();
    } else {
      toast({ title: "O'chirib bo'lmadi", description: await readError(res), variant: "destructive" });
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <h1 className="text-2xl font-semibold text-[color:var(--c-1d1d1f)]">Foydalanuvchilar</h1>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Yangi foydalanuvchi</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onCreate} className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="u-login">Login</Label>
              <Input id="u-login" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="u-name">F.I.Sh.</Label>
              <Input id="u-name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="u-pass">Boshlang'ich parol (kamida 10 belgi)</Label>
              <Input
                id="u-pass"
                type="password"
                autoComplete="new-password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
                minLength={10}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="u-role">Rol</Label>
              <select
                id="u-role"
                className="w-full h-9 rounded-md border border-input bg-transparent px-3 text-sm"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
              >
                <option value="viewer">{ROLE_LABEL.viewer}</option>
                <option value="admin">{ROLE_LABEL.admin}</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <Button type="submit" disabled={busy}>Qo'shish</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead className="text-left text-[color:var(--c-6e6e73)] border-b">
              <tr>
                <th className="p-3">Login</th>
                <th className="p-3">F.I.Sh.</th>
                <th className="p-3">Rol</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b last:border-0">
                  <td className="p-3 font-medium">{u.username}</td>
                  <td className="p-3">{u.fullName ?? "—"}</td>
                  <td className="p-3">{ROLE_LABEL[u.role] ?? u.role}</td>
                  <td className="p-3 text-right space-x-2 whitespace-nowrap">
                    <Button size="sm" variant="outline" onClick={() => onResetPassword(u)}>Parol</Button>
                    {u.id !== me?.id && (
                      <Button size="sm" variant="destructive" onClick={() => onDelete(u)}>O'chirish</Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
