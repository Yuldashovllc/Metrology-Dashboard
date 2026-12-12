import { useListInstruments, useGetInstrumentSummary } from "@workspace/api-client-react";
import { Loader2 } from "lucide-react";

const STATUS_LABELS: Record<string, string> = {
  active: "Soz",
  due_soon: "Yaqinlashmoqda",
  overdue: "Muddati o'tgan",
  konservatsiya: "Konservatsiyada",
};

const STATUS_COLORS: Record<string, string> = {
  active: "#d1fae5",
  due_soon: "#fef3c7",
  overdue: "#fee2e2",
  konservatsiya: "#f3f4f6",
};

function formatDate(dateStr: string) {
  const [y, m, d] = dateStr.split("-");
  return `${d}.${m}.${y}`;
}

export default function PrintReport() {
  const { data: instruments, isLoading } = useListInstruments();
  const { data: summary } = useGetInstrumentSummary();

  const today = new Date().toLocaleDateString("uz-UZ", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <>
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { margin: 0; }
          @page { size: A4 landscape; margin: 12mm; }
        }
        body { font-family: 'Segoe UI', Arial, sans-serif; background: white; color: #1a1a1a; }
      `}</style>

      <div className="no-print fixed top-4 right-4 flex gap-2 z-50">
        <button
          onClick={() => window.print()}
          className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700 shadow"
        >
          Chop etish
        </button>
        <button
          onClick={() => window.history.back()}
          className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md text-sm font-medium hover:bg-gray-300 shadow"
        >
          Orqaga
        </button>
      </div>

      <div style={{ padding: "20px 24px", maxWidth: "100%", background: "white" }}>
        <div style={{ borderBottom: "2px solid #1e3a5f", paddingBottom: "12px", marginBottom: "16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            <div>
              <h1 style={{ fontSize: "18px", fontWeight: "700", color: "#1e3a5f", margin: 0 }}>
                Zavod Metrologiya Nazorati Tizimi
              </h1>
              <p style={{ fontSize: "12px", color: "#64748b", marginTop: "4px" }}>
                Asboblar qiyoslov holati bo'yicha hisobot
              </p>
            </div>
            <p style={{ fontSize: "11px", color: "#64748b", margin: 0 }}>
              Sana: {today}
            </p>
          </div>
        </div>

        <div style={{ display: "flex", gap: "12px", marginBottom: "16px" }}>
          {[
            { label: "Jami asboblar", value: summary?.total ?? 0, color: "#1e3a5f", bg: "#eff6ff" },
            { label: "Soz", value: summary?.active ?? 0, color: "#166534", bg: "#d1fae5" },
            { label: "Yaqinlashmoqda", value: summary?.dueSoon ?? 0, color: "#92400e", bg: "#fef3c7" },
            { label: "Muddati o'tgan", value: summary?.overdue ?? 0, color: "#991b1b", bg: "#fee2e2" },
          ].map((c) => (
            <div
              key={c.label}
              style={{
                flex: 1,
                padding: "10px 14px",
                borderRadius: "6px",
                background: c.bg,
                border: `1px solid ${c.color}30`,
              }}
            >
              <div style={{ fontSize: "11px", color: c.color, fontWeight: 600 }}>{c.label}</div>
              <div style={{ fontSize: "22px", fontWeight: "700", color: c.color }}>{c.value}</div>
            </div>
          ))}
        </div>

        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px" }}>
          <thead>
            <tr>
              {["#", "Asbob Nomi", "Zavod Raqami", "Sex / Bo'lim", "Keyingi Qiyoslov", "Qolgan Kun", "Holat", "Izoh"].map((h) => (
                <th
                  key={h}
                  style={{
                    background: "#1e3a5f",
                    color: "white",
                    padding: "7px 10px",
                    textAlign: "left",
                    fontWeight: 600,
                    borderBottom: "2px solid #1e3a5f",
                    whiteSpace: "nowrap",
                  }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {instruments?.map((inst, idx) => (
              <tr
                key={inst.id}
                style={{ background: idx % 2 === 0 ? "white" : "#f8fafc" }}
              >
                <td style={{ padding: "6px 10px", borderBottom: "1px solid #e2e8f0", color: "#64748b" }}>
                  {idx + 1}
                </td>
                <td style={{ padding: "6px 10px", borderBottom: "1px solid #e2e8f0", fontWeight: 500 }}>
                  {inst.nomi}
                </td>
                <td style={{ padding: "6px 10px", borderBottom: "1px solid #e2e8f0", fontFamily: "monospace", fontSize: "10px" }}>
                  {inst.zavodRaqami}
                </td>
                <td style={{ padding: "6px 10px", borderBottom: "1px solid #e2e8f0" }}>
                  {inst.sex}
                </td>
                <td style={{ padding: "6px 10px", borderBottom: "1px solid #e2e8f0", whiteSpace: "nowrap" }}>
                  {formatDate(inst.keyingiQiyoslov)}
                </td>
                <td
                  style={{
                    padding: "6px 10px",
                    borderBottom: "1px solid #e2e8f0",
                    fontWeight: 600,
                    color: inst.status === "overdue" ? "#991b1b" : inst.status === "due_soon" ? "#92400e" : "#166534",
                  }}
                >
                  {inst.qolganKun} kun
                </td>
                <td style={{ padding: "6px 10px", borderBottom: "1px solid #e2e8f0" }}>
                  <span
                    style={{
                      background: STATUS_COLORS[inst.status],
                      padding: "2px 8px",
                      borderRadius: "10px",
                      fontWeight: 600,
                      fontSize: "10px",
                      color: inst.status === "overdue" ? "#991b1b" : inst.status === "due_soon" ? "#92400e" : "#166534",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {STATUS_LABELS[inst.status]}
                  </span>
                </td>
                <td style={{ padding: "6px 10px", borderBottom: "1px solid #e2e8f0", color: "#64748b", fontSize: "10px" }}>
                  {inst.izoh ?? "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ marginTop: "16px", borderTop: "1px solid #e2e8f0", paddingTop: "8px", display: "flex", justifyContent: "space-between", fontSize: "10px", color: "#94a3b8" }}>
          <span>Zavod Metrologiya Nazorati Tizimi — avtomatik generatsiya qilingan hisobot</span>
          <span>Jami: {instruments?.length ?? 0} ta asbob</span>
        </div>
      </div>
    </>
  );
}
