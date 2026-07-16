import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import usersRouter from "./users.js";
import sessionsRouter from "./sessions.js";
import riskRouter from "./risk.js";
import uebaRouter from "./ueba.js";
import auditRouter from "./audit.js";
import incidentsRouter from "./incidents.js";
import breakglassRouter from "./breakglass.js";
import commandsRouter from "./commands.js";
import integrationsRouter from "./integrations.js";
import dashboardRouter from "./dashboard.js";
import quantumRouter from "./quantum.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(usersRouter);
router.use(sessionsRouter);
router.use(riskRouter);
router.use(uebaRouter);
router.use(auditRouter);
router.use(incidentsRouter);
router.use(breakglassRouter);
router.use(commandsRouter);
router.use(integrationsRouter);
router.use(dashboardRouter);
router.use(quantumRouter);

export default router;
