import { Router, type IRouter } from "express";
import healthRouter from "./health";
import ochiqRouter from "./ochiq";
import bilimRouter from "./bilim";
import authRouter from "./auth";
import requestsRouter from "./requests";
import instrumentsRouter from "./instruments";
import notificationsRouter from "./notifications";
import importRouter from "./import";
import hujjatlarRouter from "./hujjatlar";
import workshopsRouter from "./workshops";
import etalonlarRouter from "./etalonlar";
import { adminForWrites, attachUser, requireAuth } from "../lib/auth";

const router: IRouter = Router();

// Ochiq: holat tekshiruvi.
router.use(healthRouter);
// Ochiq: kirish sahifasidagi umumiy sonlar (faqat sanoqlar, tafsilotsiz).
router.use(ochiqRouter);

// Sessiyadan foydalanuvchini aniqlash (har bir so'rov uchun).
router.use(attachUser);

// Kirish/chiqish va foydalanuvchilar (o'z ichida ruxsatlarni tekshiradi).
router.use(authRouter);

// So'rovlar: sex vakili ham yubora oladi (o'z ichida ruxsatlarni tekshiradi).
router.use(requestsRouter);

// Qolgan hamma narsa: faqat kirgan foydalanuvchiga;
// o'zgartirish (POST/PATCH/DELETE) faqat adminga (bo'lim xodimi).
router.use(requireAuth, adminForWrites);
// Bilim bazasi: o'qish hammaga, yozish faqat bo'lim xodimiga.
router.use(bilimRouter);
router.use(importRouter);
router.use(workshopsRouter);
router.use(etalonlarRouter);
router.use(instrumentsRouter);
router.use(notificationsRouter);
// Hujjatlar kutubxonasi: o'qish hammaga, yozish faqat adminga.
router.use(hujjatlarRouter);

export default router;
