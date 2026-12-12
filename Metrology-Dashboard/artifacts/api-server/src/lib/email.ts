import nodemailer from "nodemailer";
import { or } from "drizzle-orm";
import { db, instrumentsTable } from "@workspace/db";
import { APP_TIMEZONE, computeStatus } from "./status";
import { filtrSharti, TARTIB } from "./instrument-query";
import { logger } from "./logger";

// Xatga qo'yiladigan matnni HTML sifatida xavfsiz qilish.
function esc(v: unknown): string {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function todayLabel(): string {
  return new Date().toLocaleDateString("uz-UZ", { timeZone: APP_TIMEZONE, year: "numeric", month: "long", day: "numeric" });
}

export function isSmtpConfigured(): boolean {
  return !!(
    process.env.SMTP_HOST &&
    process.env.SMTP_PORT &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASS &&
    process.env.SMTP_TO
  );
}

function buildHtml(
  overdue: Array<{ nomi: string; zavodRaqami: string; sex: string; keyingiQiyoslov: string; qolganKun: number }>,
  dueSoon: typeof overdue
): string {
  const today = todayLabel();

  const tableRow = (
    r: (typeof overdue)[0],
    bg: string,
    color: string
  ) => `
    <tr>
      <td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;font-weight:500">${esc(r.nomi)}</td>
      <td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;font-family:monospace;font-size:12px">${esc(r.zavodRaqami)}</td>
      <td style="padding:10px 14px;border-bottom:1px solid #f0f0f0">${esc(r.sex)}</td>
      <td style="padding:10px 14px;border-bottom:1px solid #f0f0f0">${esc(r.keyingiQiyoslov)}</td>
      <td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;text-align:center">
        <span style="background:${bg};color:${color};padding:2px 10px;border-radius:20px;font-size:12px;font-weight:600">
          ${r.qolganKun < 0 ? Math.abs(r.qolganKun) + " kun o'tgan" : r.qolganKun + " kun"}
        </span>
      </td>
    </tr>`;

  const overdueSection =
    overdue.length > 0
      ? `<h3 style="color:#C0392B;margin:24px 0 8px;font-size:15px">Muddati o'tgan asboblar (${overdue.length} ta)</h3>
    <table style="width:100%;border-collapse:collapse;background:#fff;border-radius:8px;overflow:hidden;margin-bottom:24px;font-size:13px">
      <thead><tr style="background:#FEE2E2">
        <th style="padding:10px 14px;text-align:left;color:#C0392B;font-weight:600">Asbob nomi</th>
        <th style="padding:10px 14px;text-align:left;color:#C0392B;font-weight:600">Zavod raqami</th>
        <th style="padding:10px 14px;text-align:left;color:#C0392B;font-weight:600">Bo'lim</th>
        <th style="padding:10px 14px;text-align:left;color:#C0392B;font-weight:600">Sana</th>
        <th style="padding:10px 14px;text-align:center;color:#C0392B;font-weight:600">Holat</th>
      </tr></thead>
      <tbody>${overdue.map((r) => tableRow(r, "#FEE2E2", "#C0392B")).join("")}</tbody>
    </table>`
      : "";

  const dueSoonSection =
    dueSoon.length > 0
      ? `<h3 style="color:#B45309;margin:24px 0 8px;font-size:15px">Muddat yaqinlashgan asboblar (${dueSoon.length} ta)</h3>
    <table style="width:100%;border-collapse:collapse;background:#fff;border-radius:8px;overflow:hidden;margin-bottom:24px;font-size:13px">
      <thead><tr style="background:#FEF3C7">
        <th style="padding:10px 14px;text-align:left;color:#B45309;font-weight:600">Asbob nomi</th>
        <th style="padding:10px 14px;text-align:left;color:#B45309;font-weight:600">Zavod raqami</th>
        <th style="padding:10px 14px;text-align:left;color:#B45309;font-weight:600">Bo'lim</th>
        <th style="padding:10px 14px;text-align:left;color:#B45309;font-weight:600">Sana</th>
        <th style="padding:10px 14px;text-align:center;color:#B45309;font-weight:600">Holat</th>
      </tr></thead>
      <tbody>${dueSoon.map((r) => tableRow(r, "#FEF3C7", "#B45309")).join("")}</tbody>
    </table>`
      : "";

  return `<!DOCTYPE html>
<html lang="uz">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#F5F5F7;margin:0;padding:24px">
  <div style="max-width:700px;margin:0 auto">
    <div style="background:#fff;border-radius:12px;padding:28px 32px;margin-bottom:16px">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:4px">
        <div style="width:8px;height:8px;border-radius:50%;background:#0071E3"></div>
        <span style="font-size:12px;color:#6E6E73;font-weight:500;letter-spacing:0.5px">ZAVOD METROLOGIYA NAZORATI</span>
      </div>
      <h1 style="margin:8px 0 4px;font-size:22px;font-weight:600;color:#1D1D1F">Muddatlar bo'yicha hisobot</h1>
      <p style="margin:0;color:#6E6E73;font-size:13px">${today}</p>
    </div>
    <div style="display:flex;gap:12px;margin-bottom:16px">
      <div style="flex:1;background:#FEE2E2;border-radius:10px;padding:16px 20px">
        <div style="font-size:11px;color:#C0392B;font-weight:600;text-transform:uppercase;letter-spacing:0.5px">Muddati o'tgan</div>
        <div style="font-size:28px;font-weight:700;color:#C0392B;margin-top:4px">${overdue.length}</div>
      </div>
      <div style="flex:1;background:#FEF3C7;border-radius:10px;padding:16px 20px">
        <div style="font-size:11px;color:#B45309;font-weight:600;text-transform:uppercase;letter-spacing:0.5px">Muddat yaqin</div>
        <div style="font-size:28px;font-weight:700;color:#B45309;margin-top:4px">${dueSoon.length}</div>
      </div>
    </div>
    <div style="background:#fff;border-radius:12px;padding:28px 32px">
      ${overdueSection}
      ${dueSoonSection}
    </div>
    <p style="text-align:center;color:#6E6E73;font-size:11px;margin-top:16px">
      Ushbu xabar Zavod Metrologiya Nazorati Tizimi tomonidan avtomatik yuborildi.
    </p>
  </div>
</body>
</html>`;
}

export async function sendNotificationEmail(): Promise<{
  success: boolean;
  overdueCount: number;
  dueSoonCount: number;
  skipped?: boolean;
  message?: string;
  error?: string;
}> {
  // Faqat muddati o'tgan va yaqinlashganlar bazadan olinadi.
  const rows = await db
    .select()
    .from(instrumentsTable)
    .where(or(filtrSharti({ status: "overdue" }), filtrSharti({ status: "due_soon" })))
    .orderBy(...TARTIB);
  const enriched = rows.map((r) => ({ ...r, ...computeStatus(r.keyingiQiyoslov, r.holat) }));
  const overdue = enriched.filter((r) => r.status === "overdue");
  const dueSoon = enriched.filter((r) => r.status === "due_soon");

  if (overdue.length === 0 && dueSoon.length === 0) {
    return { success: true, skipped: true, overdueCount: 0, dueSoonCount: 0, message: "Barcha asboblar muddatida." };
  }

  const html = buildHtml(overdue, dueSoon);
  const today = todayLabel();

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT ?? "587", 10),
    secure: process.env.SMTP_PORT === "465",
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });

  try {
    await transporter.sendMail({
      from: `"Metrologiya Tizimi" <${process.env.SMTP_USER}>`,
      to: process.env.SMTP_TO,
      subject: `[Metrologiya] ${overdue.length} ta muddati o'tgan, ${dueSoon.length} ta yaqinlashgan — ${today}`,
      html,
    });
    logger.info({ overdueCount: overdue.length, dueSoonCount: dueSoon.length }, "Notification email sent");
    return { success: true, overdueCount: overdue.length, dueSoonCount: dueSoon.length };
  } catch (err) {
    logger.error({ err }, "Failed to send notification email");
    return { success: false, overdueCount: overdue.length, dueSoonCount: dueSoon.length, error: String(err) };
  }
}
