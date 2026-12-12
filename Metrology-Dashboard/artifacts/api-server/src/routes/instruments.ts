import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import * as XLSX from "xlsx";
import { db, instrumentsTable, calibrationHistoryTable, workshopsTable, isRasmiySex } from "@workspace/db";
import {
  ListInstrumentsQueryParams,
  CreateInstrumentBody,
  GetInstrumentParams,
  UpdateInstrumentParams,
  UpdateInstrumentBody,
  DeleteInstrumentParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

const SEX_XATO = "Sex ro'yxatdagi sexlardan biri bo'lishi kerak.";

function computeStatus(keyingiQiyoslov: string): { status: string; qolganKun: number } {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const calibDate = new Date(keyingiQiyoslov);
  calibDate.setHours(0, 0, 0, 0);
  const diffMs = calibDate.getTime() - today.getTime();
  const qolganKun = Math.round(diffMs / (1000 * 60 * 60 * 24));

  let status: string;
  if (qolganKun < 0) {
    status = "overdue";
  } else if (qolganKun <= 30) {
    status = "due_soon";
  } else {
    status = "active";
  }

  return { status, qolganKun };
}

function formatInstrument(row: typeof instrumentsTable.$inferSelect) {
  const { status, qolganKun } = computeStatus(row.keyingiQiyoslov);
  return {
    id: row.id,
    nomi: row.nomi,
    zavodRaqami: row.zavodRaqami,
    keyingiQiyoslov: row.keyingiQiyoslov,
    sex: row.sex,
    izoh: row.izoh ?? null,
    status,
    qolganKun,
    createdAt: row.createdAt.toISOString(),
  };
}

router.get("/instruments/export", async (req, res): Promise<void> => {
  const query = ListInstrumentsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  let rows = await db.select().from(instrumentsTable);
  const { status, search, sex } = query.data;

  if (search) {
    const lower = search.toLowerCase();
    rows = rows.filter(
      (r) =>
        r.nomi.toLowerCase().includes(lower) ||
        r.zavodRaqami.toLowerCase().includes(lower)
    );
  }

  if (sex) {
    rows = rows.filter((r) => r.sex === sex);
  }

  const formatted = rows.map(formatInstrument);
  const filtered = status ? formatted.filter((r) => r.status === status) : formatted;

  const statusLabel = (s: string) => {
    if (s === "active") return "Soz";
    if (s === "due_soon") return "Yaqinlashmoqda";
    return "Muddati o'tgan";
  };

  const today = new Date().toISOString().split("T")[0];

  const headers = ["ID", "Asbob Nomi", "Zavod Raqami", "Sex / Bo'lim", "Keyingi Qiyoslov", "Qolgan Kun", "Holat", "Izoh"];

  const dataRows = filtered.map((r) => [
    r.id,
    r.nomi,
    r.zavodRaqami,
    r.sex,
    r.keyingiQiyoslov,
    r.qolganKun,
    statusLabel(r.status),
    r.izoh ?? "",
  ]);

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([headers, ...dataRows]);

  const headerStyle = {
    font: { bold: true, color: { rgb: "FFFFFF" } },
    fill: { fgColor: { rgb: "1E3A5F" } },
    alignment: { horizontal: "center" },
    border: {
      bottom: { style: "medium", color: { rgb: "1E3A5F" } },
    },
  };

  const colWidths = [6, 30, 16, 16, 18, 14, 18, 30];
  ws["!cols"] = colWidths.map((wch) => ({ wch }));

  headers.forEach((_h, i) => {
    const cellAddr = XLSX.utils.encode_cell({ r: 0, c: i });
    if (ws[cellAddr]) ws[cellAddr].s = headerStyle;
  });

  const statusFills: Record<string, string> = {
    "Soz": "D1FAE5",
    "Yaqinlashmoqda": "FEF3C7",
    "Muddati o'tgan": "FEE2E2",
  };

  dataRows.forEach((row, rowIdx) => {
    const statusVal = row[6] as string;
    const fillColor = statusFills[statusVal] ?? "FFFFFF";
    headers.forEach((_h, colIdx) => {
      const cellAddr = XLSX.utils.encode_cell({ r: rowIdx + 1, c: colIdx });
      if (!ws[cellAddr]) ws[cellAddr] = { t: "z" };
      ws[cellAddr].s = {
        fill: { fgColor: { rgb: fillColor } },
        border: {
          bottom: { style: "thin", color: { rgb: "E2E8F0" } },
        },
        alignment: colIdx === 5 ? { horizontal: "center" } : { horizontal: "left" },
      };
    });
  });

  XLSX.utils.book_append_sheet(wb, ws, "Metrologiya");

  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx", cellStyles: true });

  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", `attachment; filename="metrologiya-${today}.xlsx"`);
  res.send(buf);
});

router.get("/instruments/workshops", async (_req, res): Promise<void> => {
  const [allWorkshops, allInstruments] = await Promise.all([
    db.select().from(workshopsTable).orderBy(workshopsTable.sortOrder),
    db.select().from(instrumentsTable),
  ]);

  const map = new Map<string, { total: number; active: number; dueSoon: number; overdue: number }>();
  for (const w of allWorkshops) {
    map.set(w.name, { total: 0, active: 0, dueSoon: 0, overdue: 0 });
  }

  for (const row of allInstruments) {
    const { status } = computeStatus(row.keyingiQiyoslov);
    if (!map.has(row.sex)) map.set(row.sex, { total: 0, active: 0, dueSoon: 0, overdue: 0 });
    const entry = map.get(row.sex)!;
    entry.total++;
    if (status === "active") entry.active++;
    else if (status === "due_soon") entry.dueSoon++;
    else entry.overdue++;
  }

  const workshopOrder = new Map(allWorkshops.map((w, i) => [w.name, i]));
  const result = Array.from(map.entries())
    .map(([sex, counts]) => ({ sex, ...counts }))
    // Jadvalda qolgan eski, bo'sh nomlarni ko'rsatmaymiz; rasmiy sexlar bo'sh bo'lsa ham chiqadi.
    .filter((w) => w.total > 0 || isRasmiySex(w.sex))
    .sort((a, b) => {
      const ai = workshopOrder.get(a.sex) ?? 999;
      const bi = workshopOrder.get(b.sex) ?? 999;
      return ai - bi;
    });

  res.json(result);
});

router.get("/instruments/summary", async (_req, res): Promise<void> => {
  const all = await db.select().from(instrumentsTable);
  let active = 0;
  let dueSoon = 0;
  let overdue = 0;

  for (const row of all) {
    const { status } = computeStatus(row.keyingiQiyoslov);
    if (status === "active") active++;
    else if (status === "due_soon") dueSoon++;
    else overdue++;
  }

  res.json({ total: all.length, active, dueSoon, overdue });
});

router.get("/instruments", async (req, res): Promise<void> => {
  const query = ListInstrumentsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  let rows = await db.select().from(instrumentsTable);

  const { status, search, sex } = query.data;

  if (search) {
    const lower = search.toLowerCase();
    rows = rows.filter(
      (r) =>
        r.nomi.toLowerCase().includes(lower) ||
        r.zavodRaqami.toLowerCase().includes(lower)
    );
  }

  if (sex) {
    rows = rows.filter((r) => r.sex === sex);
  }

  const formatted = rows.map(formatInstrument);

  if (status) {
    const filtered = formatted.filter((r) => r.status === status);
    res.json(filtered);
    return;
  }

  res.json(formatted);
});

router.post("/instruments", async (req, res): Promise<void> => {
  const parsed = CreateInstrumentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  if (!isRasmiySex(parsed.data.sex)) {
    res.status(400).json({ error: SEX_XATO });
    return;
  }

  const [row] = await db
    .insert(instrumentsTable)
    .values({
      nomi: parsed.data.nomi,
      zavodRaqami: parsed.data.zavodRaqami,
      keyingiQiyoslov: parsed.data.keyingiQiyoslov,
      sex: parsed.data.sex,
      izoh: parsed.data.izoh ?? null,
    })
    .returning();

  res.status(201).json(formatInstrument(row));
});

router.get("/instruments/:id", async (req, res): Promise<void> => {
  const params = GetInstrumentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [row] = await db
    .select()
    .from(instrumentsTable)
    .where(eq(instrumentsTable.id, params.data.id));

  if (!row) {
    res.status(404).json({ error: "Instrument not found" });
    return;
  }

  res.json(formatInstrument(row));
});

router.get("/instruments/:id/history", async (req, res): Promise<void> => {
  const params = GetInstrumentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [instrument] = await db
    .select()
    .from(instrumentsTable)
    .where(eq(instrumentsTable.id, params.data.id));

  if (!instrument) {
    res.status(404).json({ error: "Instrument not found" });
    return;
  }

  const history = await db
    .select()
    .from(calibrationHistoryTable)
    .where(eq(calibrationHistoryTable.instrumentId, params.data.id))
    .orderBy(calibrationHistoryTable.changedAt);

  res.json(
    history.map((h) => ({
      id: h.id,
      instrumentId: h.instrumentId,
      eskiSana: h.eskiSana,
      yangiSana: h.yangiSana,
      izoh: h.izoh ?? null,
      changedAt: h.changedAt.toISOString(),
    }))
  );
});

router.patch("/instruments/:id", async (req, res): Promise<void> => {
  const params = UpdateInstrumentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateInstrumentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [existing] = await db
    .select()
    .from(instrumentsTable)
    .where(eq(instrumentsTable.id, params.data.id));

  if (!existing) {
    res.status(404).json({ error: "Instrument not found" });
    return;
  }

  // Eski nomli asbobni boshqa maydonlari uchun saqlash mumkin; sex faqat ro'yxatdagisiga o'zgaradi.
  if (parsed.data.sex !== undefined && parsed.data.sex !== existing.sex && !isRasmiySex(parsed.data.sex)) {
    res.status(400).json({ error: SEX_XATO });
    return;
  }

  const updateData: Partial<typeof instrumentsTable.$inferInsert> = {};
  if (parsed.data.nomi !== undefined) updateData.nomi = parsed.data.nomi;
  if (parsed.data.zavodRaqami !== undefined) updateData.zavodRaqami = parsed.data.zavodRaqami;
  if (parsed.data.keyingiQiyoslov !== undefined) updateData.keyingiQiyoslov = parsed.data.keyingiQiyoslov;
  if (parsed.data.sex !== undefined) updateData.sex = parsed.data.sex;
  if (parsed.data.izoh !== undefined) updateData.izoh = parsed.data.izoh;

  if (
    parsed.data.keyingiQiyoslov !== undefined &&
    parsed.data.keyingiQiyoslov !== existing.keyingiQiyoslov
  ) {
    await db.insert(calibrationHistoryTable).values({
      instrumentId: params.data.id,
      eskiSana: existing.keyingiQiyoslov,
      yangiSana: parsed.data.keyingiQiyoslov,
    });
  }

  const [row] = await db
    .update(instrumentsTable)
    .set(updateData)
    .where(eq(instrumentsTable.id, params.data.id))
    .returning();

  res.json(formatInstrument(row));
});

router.delete("/instruments/:id", async (req, res): Promise<void> => {
  const params = DeleteInstrumentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [row] = await db
    .delete(instrumentsTable)
    .where(eq(instrumentsTable.id, params.data.id))
    .returning();

  if (!row) {
    res.status(404).json({ error: "Instrument not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
