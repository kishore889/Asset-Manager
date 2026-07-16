import { Router } from "express";
import { eq, desc } from "drizzle-orm";
import { db, incidentsTable } from "@workspace/db";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

function mapIncident(i: typeof incidentsTable.$inferSelect) {
  return {
    id: i.id,
    title: i.title,
    description: i.description,
    severity: i.severity,
    status: i.status,
    userId: i.userId,
    username: i.username,
    sessionId: i.sessionId,
    riskScore: i.riskScore,
    syncedToSiem: i.syncedToSiem,
    siemTicketId: i.siemTicketId,
    assignedTo: i.assignedTo,
    createdAt: i.createdAt.toISOString(),
    updatedAt: i.updatedAt.toISOString(),
  };
}

// GET /api/incidents
router.get("/incidents", requireAuth, async (req, res) => {
  const incidents = await db.select().from(incidentsTable).orderBy(desc(incidentsTable.createdAt));
  res.json(incidents.map(mapIncident));
});

// POST /api/incidents
router.post("/incidents", requireAuth, async (req, res) => {
  const body = req.body as {
    title: string; description?: string; severity: string;
    userId: number; sessionId: number; riskScore: number; assignedTo?: string;
  };
  const [incident] = await db.insert(incidentsTable).values({
    title: body.title,
    description: body.description ?? "",
    severity: body.severity,
    status: "open",
    userId: body.userId,
    sessionId: body.sessionId,
    riskScore: body.riskScore,
    assignedTo: body.assignedTo ?? null,
    syncedToSiem: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  }).returning();
  res.status(201).json(mapIncident(incident!));
});

// GET /api/incidents/:id
router.get("/incidents/:id", requireAuth, async (req, res) => {
  const id = parseInt(String(req.params["id"]));
  const [incident] = await db.select().from(incidentsTable).where(eq(incidentsTable.id, id));
  if (!incident) { res.status(404).json({ error: "Incident not found" }); return; }
  res.json(mapIncident(incident));
});

// PATCH /api/incidents/:id
router.patch("/incidents/:id", requireAuth, async (req, res) => {
  const id = parseInt(String(req.params["id"]));
  const body = req.body as { status?: string; assignedTo?: string | null; description?: string | null };
  const updates: Partial<typeof incidentsTable.$inferInsert> = { updatedAt: new Date() };
  if (body.status !== undefined) updates.status = body.status;
  if (body.assignedTo !== undefined) updates.assignedTo = body.assignedTo;
  if (body.description !== undefined) updates.description = body.description ?? "";
  const [incident] = await db.update(incidentsTable).set(updates).where(eq(incidentsTable.id, id)).returning();
  if (!incident) { res.status(404).json({ error: "Incident not found" }); return; }
  res.json(mapIncident(incident));
});

// POST /api/incidents/:id/resolve
router.post("/incidents/:id/resolve", requireAuth, async (req, res) => {
  const id = parseInt(String(req.params["id"]));
  await db.update(incidentsTable).set({ status: "resolved", updatedAt: new Date() }).where(eq(incidentsTable.id, id));
  res.json({ message: "Incident resolved" });
});

export default router;
