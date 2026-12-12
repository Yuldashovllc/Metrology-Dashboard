import path from "node:path";
import express, { type Express, type ErrorRequestHandler } from "express";
import multer from "multer";
import cors from "cors";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";

const app: Express = express();

// Reverse proxy (Replit, nginx) orqasida to'g'ri IP va https aniqlash uchun.
app.set("trust proxy", 1);

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
// Frontend API bilan bitta domenda ishlaydi, shuning uchun CORS kerak emas.
// Boshqa domendan ruxsat kerak bo'lsa: CORS_ORIGIN=https://a.example,https://b.example
const corsOrigins = (process.env.CORS_ORIGIN ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
if (corsOrigins.length > 0) {
  app.use(cors({ origin: corsOrigins, credentials: true }));
}
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api", router);
// Noma'lum API manzili ham JSON javob oladi (HTML emas).
app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Bunday API manzili yo'q." });
});

// Docker'da (kompyuterda ishlatish) sayt sahifalarini ham shu server beradi:
// STATIC_DIR — frontend build papkasi (artifacts/metrologiya/dist/public).
// Replit'da bu o'zgaruvchi yo'q, u yerda frontendni Replit o'zi beradi.
const staticDir = process.env.STATIC_DIR?.trim();
if (staticDir) {
  const ildiz = path.resolve(staticDir);
  // Vite assets/ fayllari nomida xesh bor, ularni uzoq saqlash mumkin;
  // index.html esa har safar yangidan olinadi (yangilangandan keyin eski sahifa qolmasin).
  app.use(
    express.static(ildiz, {
      index: "index.html",
      setHeaders(res, faylYoli) {
        const assetmi = faylYoli.includes(`${path.sep}assets${path.sep}`);
        res.setHeader("Cache-Control", assetmi ? "public, max-age=31536000, immutable" : "no-cache");
      },
    }),
  );
  // Sahifa manzillari (/asboblar, /reja ...) frontend routeri bilan ochiladi.
  app.use((req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") {
      next();
      return;
    }
    res.setHeader("Cache-Control", "no-cache");
    res.sendFile(path.join(ildiz, "index.html"));
  });
}

// Kutilmagan xatolar ham JSON ko'rinishida qaytadi (Express odatda HTML sahifa
// yuboradi, unda esa SQL so'rovi va fayl yo'llari ko'rinib qoladi). 5xx xatoning
// tafsiloti faqat server jurnaliga yoziladi, foydalanuvchiga umumiy matn boradi.
const xatoIshlovchi: ErrorRequestHandler = (err, req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }
  if (err instanceof multer.MulterError) {
    const xabar =
      err.code === "LIMIT_FILE_SIZE"
        ? "Fayl juda katta (ko'pi bilan 10 MB)."
        : "Fayl yuklashda xatolik. Bitta .xlsx faylni \"file\" maydonida yuboring.";
    res.status(err.code === "LIMIT_FILE_SIZE" ? 413 : 400).json({ error: xabar });
    return;
  }
  const holat = Number(err?.status ?? err?.statusCode);
  if (Number.isInteger(holat) && holat >= 400 && holat < 500) {
    // body-parser xatolari: buzuq JSON (400), juda katta so'rov (413) va h.k.
    const xabar =
      err?.type === "entity.parse.failed"
        ? "So'rov tanasi noto'g'ri JSON."
        : holat === 413
          ? "So'rov juda katta."
          : "So'rov noto'g'ri.";
    res.status(holat).json({ error: xabar });
    return;
  }
  (req.log ?? logger).error({ err }, "Kutilmagan server xatosi");
  res.status(500).json({ error: "Serverda kutilmagan xatolik. Birozdan keyin qayta urinib ko'ring yoki administratorga xabar bering." });
};
app.use(xatoIshlovchi);

export default app;
