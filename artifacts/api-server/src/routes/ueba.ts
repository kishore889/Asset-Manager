import { Router } from "express";
import { eq, desc } from "drizzle-orm";
import { db, behaviorEventsTable, anomaliesTable } from "@workspace/db";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

function mapEvent(e: typeof behaviorEventsTable.$inferSelect) {
  return {
    id: e.id,
    userId: e.userId,
    sessionId: e.sessionId,
    eventType: e.eventType,
    timestamp: e.timestamp.toISOString(),
    detail: e.detail,
    ipAddress: e.ipAddress,
    device: e.device,
    location: e.location,
    riskContribution: e.riskContribution,
    isFlagged: e.isFlagged,
  };
}

function mapAnomaly(a: typeof anomaliesTable.$inferSelect) {
  return {
    id: a.id,
    userId: a.userId,
    sessionId: a.sessionId,
    anomalyType: a.anomalyType,
    description: a.description,
    severity: a.severity,
    detectedAt: a.detectedAt.toISOString(),
    isResolved: a.isResolved,
    isolationScore: a.isolationScore ? parseFloat(a.isolationScore) : null,
  };
}

// GET /api/ueba/events
router.get("/ueba/events", requireAuth, async (req, res) => {
  const events = await db.select().from(behaviorEventsTable).orderBy(desc(behaviorEventsTable.timestamp)).limit(200);
  res.json(events.map(mapEvent));
});

// POST /api/ueba/events
router.post("/ueba/events", requireAuth, async (req, res) => {
  const body = req.body as {
    userId: number; sessionId: number; eventType: string;
    detail?: string; ipAddress?: string; device?: string; location?: string;
  };
  const riskContribution = body.eventType === "privilege_escalation" ? 30
    : body.eventType === "data_transfer" ? 15
    : body.eventType === "sql_query" ? 10
    : body.eventType === "failed_auth" ? 20
    : 5;

  const isFlagged = riskContribution > 15;
  const [event] = await db.insert(behaviorEventsTable).values({
    userId: body.userId,
    sessionId: body.sessionId,
    eventType: body.eventType,
    detail: body.detail ?? null,
    ipAddress: body.ipAddress ?? null,
    device: body.device ?? null,
    location: body.location ?? null,
    riskContribution,
    isFlagged,
    timestamp: new Date(),
  }).returning();
  res.status(201).json(mapEvent(event!));
});

// GET /api/ueba/anomalies
router.get("/ueba/anomalies", requireAuth, async (req, res) => {
  const anomalies = await db.select().from(anomaliesTable).orderBy(desc(anomaliesTable.detectedAt)).limit(100);
  res.json(anomalies.map(mapAnomaly));
});

// GET /api/ueba/timeline/:userId
router.get("/ueba/timeline/:userId", requireAuth, async (req, res) => {
  const userId = parseInt(String(req.params["userId"]));
  const events = await db.select().from(behaviorEventsTable)
    .where(eq(behaviorEventsTable.userId, userId))
    .orderBy(desc(behaviorEventsTable.timestamp)).limit(50);
  res.json(events.map(mapEvent));
});

export default router;
