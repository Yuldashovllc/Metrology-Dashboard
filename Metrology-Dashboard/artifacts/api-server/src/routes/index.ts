import { Router, type IRouter } from "express";
import healthRouter from "./health";
import instrumentsRouter from "./instruments";
import notificationsRouter from "./notifications";
import importRouter from "./import";

const router: IRouter = Router();

router.use(healthRouter);
router.use(importRouter);
router.use(instrumentsRouter);
router.use(notificationsRouter);

export default router;
