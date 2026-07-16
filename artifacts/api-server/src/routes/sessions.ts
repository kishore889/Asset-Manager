import { Router } from "express";
import { eq, desc } from "drizzle-orm";
import { db, privilegedSessionsTable } from "@workspace/db";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

function mapSession(s: typeof privilegedSessionsTable.$inferSelect) {
  return {
    id: s.id,
    userId: s.userId,
    username: s.username,
    targetSystem: s.targetSystem,
    startedAt: s.startedAt.toISOString(),
    endedAt: s.endedAt?.toISOString() ?? null,
    status: s.status,
    riskScore: s.riskScore,
    ipAddress: s.ipAddress,
    device: s.device,
    location: s.location,
    isRecording: s.isRecording,
    isBreakGlass: s.isBreakGlass,
    quantumSessionId: s.quantumSessionId,
  };
}

// GET /api/sessions
router.get("/sessions", requireAuth, async (req, res) => {
  const sessions = await db.select().from(privilegedSessionsTable).orderBy(desc(privilegedSessionsTable.startedAt));
  res.json(sessions.map(mapSession));
});

// GET /api/sessions/active
router.get("/sessions/active", requireAuth, async (req, res) => {
  const sessions = await db.select().from(privilegedSessionsTable)
    .where(eq(privilegedSessionsTable.status, "active"))
    .orderBy(desc(privilegedSessionsTable.startedAt));
  res.json(sessions.map(mapSession));
});

// GET /api/sessions/:id
router.get("/sessions/:id", requireAuth, async (req, res) => {
  const id = parseInt(String(req.params["id"]));
  const [session] = await db.select().from(privilegedSessionsTable).where(eq(privilegedSessionsTable.id, id));
  if (!session) { res.status(404).json({ error: "Session not found" }); return; }
  res.json(mapSession(session));
});

// POST /api/sessions/:id/terminate
router.post("/sessions/:id/terminate", requireAuth, async (req, res) => {
  const id = parseInt(String(req.params["id"]));
  await db.update(privilegedSessionsTable).set({
    status: "terminated",
    endedAt: new Date(),
  }).where(eq(privilegedSessionsTable.id, id));
  res.json({ message: "Session terminated" });
});

export default router;
