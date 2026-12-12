import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import {
  ArrowLeft, Bell, Send, CheckCircle2, AlertCircle, Loader2,
  Mail, Settings2, Clock, Calendar, RefreshCw, Zap,
} from "lucide-react";
import { useGetInstrumentSummary } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";

interface NotifStatus {
  configured: boolean;
  smtpTo: string | null;
  overdueCount: number;
  dueSoonCount: number;
}

interface ScheduleState {
  active: boolean;
  mode: "daily" | "weekly" | "off";
  cronExpr: string | null;
  lastRun: string | null;
  lastResult: "success" | "skipped" | "error" | null;
  nextRun: string | null;
}

interface SendResult {
  success?: boolean;
  message?: string;
  error?: string;
  overdueCount?: number;
  dueSoonCount?: number;
}

function formatDateTime(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("uz-UZ", {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

function modeLabel(mode: "daily" | "weekly" | "off"): string {
  if (mode === "daily") return "Har kuni";
  if (mode === "weekly") return "Har haftada (Dushanba)";
  return "O'chirilgan";
}

export default function Notifications() {
  const [, setLocation] = useLocation();
  const { isAdmin } = useAuth();
  const [status, setStatus] = useState<NotifStatus | null>(null);
  const [schedule, setSchedule] = useState<ScheduleState | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<SendResult | null>(null);
  const { data: summary } = useGetInstrumentSummary();

  const fetchAll = async () => {
    setLoadingStatus(true);
    setResult(null);
    try {
      const [statusRes, schedRes] = await Promise.all([
        fetch("/api/notifications/status"),
        fetch("/api/notifications/schedule"),
      ]);
      setStatus(await statusRes.json());
      setSchedule(await schedRes.json());
    } catch {
      /* silent */
    } finally {
      setLoadingStatus(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  const sendNotification = async () => {
    setSending(true);
    setResult(null);
    try {
      const res = await fetch("/api/notifications/send", { method: "POST" });
      const data = await res.json();
      setResult(data);
    } catch {
      setResult({ error: "Tarmoq xatosi. Iltimos qayta urinib ko'ring." });
    } finally {
      setSending(false);
    }
  };

  const overdueCount = summary?.overdue ?? 0;
  const dueSoonCount = summary?.dueSoon ?? 0;

  const lastResultColor =
    schedule?.lastResult === "success"
      ? "text-[color:var(--c-15803d)]"
      : schedule?.lastResult === "error"
      ? "text-[color:var(--c-c0392b)]"
      : "text-[color:var(--c-6e6e73)]";

  const lastResultLabel =
    schedule?.lastResult === "success"
      ? "Muvaffaqiyatli"
      : schedule?.lastResult === "skipped"
      ? "O'tkazib yuborildi (barcha muddatida)"
      : schedule?.lastResult === "error"
      ? "Xatolik"
      : "Hali yuborilmagan";

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <button
          onClick={() => setLocation("/")}
          className="w-9 h-9 flex items-center justify-center rounded-lg border border-[color:var(--c-e5e5ea)] bg-[color:var(--surface)] text-[color:var(--c-6e6e73)] hover:bg-[color:var(--c-f5f5f7)] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[color:var(--c-1d1d1f)]">Email bildirishnomalar</h1>
          <p className="text-sm text-[color:var(--c-6e6e73)] mt-0.5">Avtomatik va qo'lda xabar yuborish</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-[color:var(--surface)] rounded-xl p-5 shadow-sm border-t-2 border-t-[color:var(--c-fee2e2)]">
          <p className="text-xs font-semibold text-[color:var(--c-c0392b)] uppercase tracking-wide">Muddati o'tgan</p>
          <p className="text-3xl font-semibold text-[color:var(--c-1d1d1f)] mt-1">{overdueCount}</p>
        </div>
        <div className="bg-[color:var(--surface)] rounded-xl p-5 shadow-sm border-t-2 border-t-[color:var(--c-fef3c7)]">
          <p className="text-xs font-semibold text-[color:var(--c-b45309)] uppercase tracking-wide">Muddat yaqin</p>
          <p className="text-3xl font-semibold text-[color:var(--c-1d1d1f)] mt-1">{dueSoonCount}</p>
        </div>
      </div>

      {schedule && (
        <div className="bg-[color:var(--surface)] rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 py-5 border-b border-[color:var(--c-f5f5f7)] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-[color:var(--c-6e6e73)]" />
              <h2 className="text-sm font-semibold text-[color:var(--c-1d1d1f)]">Avtomatik jadval</h2>
            </div>
            <span
              className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                schedule.active
                  ? "bg-[color:var(--c-ecfdf5)] text-[color:var(--c-15803d)]"
                  : "bg-[color:var(--c-f5f5f7)] text-[color:var(--c-6e6e73)]"
              }`}
            >
              {schedule.active ? "Faol" : "O'chirilgan"}
            </span>
          </div>

          {schedule.active ? (
            <div className="divide-y divide-[color:var(--c-f5f5f7)]">
              <div className="px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-[color:var(--c-6e6e73)]">
                  <Calendar className="w-4 h-4" />
                  Chastota
                </div>
                <span className="text-sm font-semibold text-[color:var(--c-1d1d1f)]">{modeLabel(schedule.mode)}</span>
              </div>
              <div className="px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-[color:var(--c-6e6e73)]">
                  <Clock className="w-4 h-4" />
                  Keyingi yuborish
                </div>
                <span className="text-sm font-semibold text-[color:var(--c-1d1d1f)]">{formatDateTime(schedule.nextRun)}</span>
              </div>
              <div className="px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-[color:var(--c-6e6e73)]">
                  <RefreshCw className="w-4 h-4" />
                  Oxirgi yuborish
                </div>
                <div className="text-right">
                  <span className="text-sm font-semibold text-[color:var(--c-1d1d1f)] block">{formatDateTime(schedule.lastRun)}</span>
                  {schedule.lastRun && (
                    <span className={`text-xs ${lastResultColor}`}>{lastResultLabel}</span>
                  )}
                </div>
              </div>
              {schedule.cronExpr && (
                <div className="px-6 py-4 flex items-center justify-between bg-[color:var(--c-f8faff)]">
                  <span className="text-xs text-[color:var(--c-6e6e73)]">Cron ifodasi</span>
                  <code className="text-xs font-mono bg-[color:var(--surface)] border border-[color:var(--c-e5e5ea)] text-[color:var(--c-0071e3)] px-2 py-1 rounded-md">{schedule.cronExpr}</code>
                </div>
              )}
            </div>
          ) : (
            <div className="px-6 py-6 space-y-3">
              <p className="text-sm text-[color:var(--c-6e6e73)]">
                Avtomatik jadval yoqilmagan. Quyidagi muhit o'zgaruvchilarini qo'shing:
              </p>
              <div className="space-y-2">
                <div className="flex items-start gap-3">
                  <code className="text-xs font-mono bg-[color:var(--c-f5f5f7)] text-[color:var(--c-0071e3)] px-2 py-1 rounded-md shrink-0">NOTIFY_SCHEDULE</code>
                  <span className="text-xs text-[color:var(--c-6e6e73)]"><strong>daily</strong> (har kuni) yoki <strong>weekly</strong> (har dushanba)</span>
                </div>
                <div className="flex items-start gap-3">
                  <code className="text-xs font-mono bg-[color:var(--c-f5f5f7)] text-[color:var(--c-0071e3)] px-2 py-1 rounded-md shrink-0">NOTIFY_HOUR</code>
                  <span className="text-xs text-[color:var(--c-6e6e73)]">Soat (0–23). Misol: <strong>8</strong> = ertalab 08:00</span>
                </div>
              </div>
              <p className="text-xs text-[color:var(--c-94a3b8)]">
                O'zgaruvchilarni qo'shgandan so'ng serverni qayta ishga tushiring.
              </p>
            </div>
          )}
        </div>
      )}

      <div className="bg-[color:var(--surface)] rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-[color:var(--c-f5f5f7)]">
          <div className="flex items-center gap-2">
            <Settings2 className="w-4 h-4 text-[color:var(--c-6e6e73)]" />
            <h2 className="text-sm font-semibold text-[color:var(--c-1d1d1f)]">SMTP sozlamalari</h2>
          </div>
          <p className="text-xs text-[color:var(--c-6e6e73)] mt-1">Email yuborish uchun quyidagi muhit o'zgaruvchilarini sozlang</p>
        </div>
        <div className="px-6 py-5 space-y-3">
          {[
            { key: "SMTP_HOST", desc: "Email server manzili (masalan: smtp.gmail.com)" },
            { key: "SMTP_PORT", desc: "Port raqami (odatda 587 yoki 465)" },
            { key: "SMTP_USER", desc: "Email manzili (kimdan yuboriladi)" },
            { key: "SMTP_PASS", desc: "Email paroli yoki App Password" },
            { key: "SMTP_TO", desc: "Qaysi emailga yuborish (kimga)" },
          ].map((item) => (
            <div key={item.key} className="flex items-start gap-3">
              <code className="text-xs font-mono bg-[color:var(--c-f5f5f7)] text-[color:var(--c-0071e3)] px-2 py-1 rounded-md shrink-0 mt-0.5">{item.key}</code>
              <span className="text-xs text-[color:var(--c-6e6e73)]">{item.desc}</span>
            </div>
          ))}
        </div>
        <div className="px-6 py-4 bg-[color:var(--c-f5f5f7)] border-t border-[color:var(--c-e5e5ea)]">
          <button
            onClick={fetchAll}
            disabled={loadingStatus}
            className="flex items-center gap-2 text-sm font-medium text-[color:var(--c-0071e3)] hover:text-[color:var(--c-0077ed)] transition-colors disabled:opacity-50"
          >
            {loadingStatus ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
            Sozlamalarni tekshirish
          </button>
        </div>
      </div>

      {status && (
        <div className={`bg-[color:var(--surface)] rounded-xl shadow-sm px-6 py-5 flex items-start gap-4 border-l-4 ${status.configured ? "border-l-[color:var(--c-15803d)]" : "border-l-[color:var(--c-c0392b)]"}`}>
          {status.configured
            ? <CheckCircle2 className="w-5 h-5 text-[color:var(--c-15803d)] shrink-0 mt-0.5" />
            : <AlertCircle className="w-5 h-5 text-[color:var(--c-c0392b)] shrink-0 mt-0.5" />}
          <div>
            <p className="text-sm font-semibold text-[color:var(--c-1d1d1f)]">
              {status.configured ? "SMTP sozlangan" : "SMTP sozlanmagan"}
            </p>
            <p className="text-xs text-[color:var(--c-6e6e73)] mt-1">
              {status.configured
                ? `Xabar quyidagi manzilga yuboriladi: ${status.smtpTo}`
                : "Yuqoridagi muhit o'zgaruvchilarini to'ldiring va ilovani qayta ishga tushiring."}
            </p>
          </div>
        </div>
      )}

      {result && (
        <div className={`bg-[color:var(--surface)] rounded-xl shadow-sm px-6 py-5 flex items-start gap-4 border-l-4 ${result.error ? "border-l-[color:var(--c-c0392b)]" : "border-l-[color:var(--c-15803d)]"}`}>
          {result.error
            ? <AlertCircle className="w-5 h-5 text-[color:var(--c-c0392b)] shrink-0 mt-0.5" />
            : <CheckCircle2 className="w-5 h-5 text-[color:var(--c-15803d)] shrink-0 mt-0.5" />}
          <div>
            <p className="text-sm font-semibold text-[color:var(--c-1d1d1f)]">{result.error ? "Xatolik" : "Muvaffaqiyatli"}</p>
            <p className="text-xs text-[color:var(--c-6e6e73)] mt-1">{result.error ?? result.message}</p>
          </div>
        </div>
      )}

      <div className="bg-[color:var(--surface)] rounded-xl shadow-sm px-6 py-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[color:var(--c-6e6e73)]" />
              <h3 className="text-sm font-semibold text-[color:var(--c-1d1d1f)]">Hozir xabar yuborish</h3>
            </div>
            <p className="text-xs text-[color:var(--c-6e6e73)] mt-1">
              {overdueCount + dueSoonCount === 0
                ? "Hozircha barcha asboblar muddatida."
                : `${overdueCount} ta o'tgan va ${dueSoonCount} ta yaqinlashgan asbob haqida xabar yuboriladi.`}
            </p>
          </div>
          {isAdmin && (
          <button
            onClick={sendNotification}
            disabled={sending || overdueCount + dueSoonCount === 0}
            className="flex items-center gap-2 px-4 py-2 bg-[color:var(--c-0071e3)] text-white text-sm font-medium rounded-lg hover:bg-[color:var(--c-0077ed)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
          >
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            {sending ? "Yuborilmoqda..." : "Xabar yuborish"}
          </button>
          )}
        </div>
      </div>
    </div>
  );
}
