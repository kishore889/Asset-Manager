import { Router } from "express";
import { eq, desc } from "drizzle-orm";
import { db, breakGlassRequestsTable, privilegedSessionsTable } from "@workspace/db";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

function mapRequest(r: typeof breakGlassRequestsTable.$inferSelect) {
  return {
    id: r.id,
    requesterId: r.requesterId,
    requesterName: r.requesterName,
    sessionId: r.sessionId,
    justification: r.justification,
    status: r.status,
    approverId: r.approverId,
    approverName: r.approverName,
    approvedAt: r.approvedAt?.toISOString() ?? null,
    createdAt: r.createdAt.toISOString(),
    expiresAt: r.expiresAt?.toISOString() ?? null,
  };
}

// GET /api/breakglass
router.get("/breakglass", requireAuth, async (req, res) => {
  const requests = await db.select().from(breakGlassRequestsTable).orderBy(desc(breakGlassRequestsTable.createdAt));
  res.json(requests.map(mapRequest));
});

// POST /api/breakglass
router.post("/breakglass", requireAuth, async (req, res) => {
  const { sessionId, justification } = req.body as { sessionId: number; justification: string };
  const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000); // 2 hours
  const [request] = await db.insert(breakGlassRequestsTable).values({
    requesterId: req.user!.userId,
    requesterName: req.user!.username,
    sessionId,
    justification,
    status: "pending",
    expiresAt,
    createdAt: new Date(),
  }).returning();
  res.status(201).json(mapRequest(request!));
});

// POST /api/breakglass/:id/approve
router.post("/breakglass/:id/approve", requireAuth, async (req, res) => {
  const id = parseInt(String(req.params["id"]));
  const [request] = await db.update(breakGlassRequestsTable).set({
    status: "approved",
    approverId: req.user!.userId,
    approverName: req.user!.username,
    approvedAt: new Date(),
  }).where(eq(breakGlassRequestsTable.id, id)).returning();

  if (!request) { res.status(404).json({ error: "Request not found" }); return; }

  // Mark session as break glass and lock risk at 100
  await db.update(privilegedSessionsTable).set({
    isBreakGlass: true,
    status: "break_glass",
    riskScore: 100,
    isRecording: true,
  }).where(eq(privilegedSessionsTable.id, request.sessionId));

  res.json(mapRequest(request));
});

// POST /api/breakglass/:id/deny
router.post("/breakglass/:id/deny", requireAuth, async (req, res) => {
  const id = parseInt(String(req.params["id"]));
  const [request] = await db.update(breakGlassRequestsTable).set({
    status: "denied",
    approverId: req.user!.userId,
    approverName: req.user!.username,
    approvedAt: new Date(),
  }).where(eq(breakGlassRequestsTable.id, id)).returning();
  if (!request) { res.status(404).json({ error: "Request not found" }); return; }
  res.json(mapRequest(request));
});

export default router;
