import { Router } from "express";
import { eq, desc } from "drizzle-orm";
import { db, privilegedSessionsTable, riskEventsTable, behaviorEventsTable } from "@workspace/db";
import { requireAuth } from "../middleware/auth.js";
import { evaluateRisk } from "../lib/risk-engine.js";

const router = Router();

function mapRiskEvent(e: typeof riskEventsTable.$inferSelect) {
  return {
    id: e.id,
    sessionId: e.sessionId,
    riskScore: e.riskScore,
    riskLevel: e.riskLevel,
    timestamp: e.timestamp.toISOString(),
    trigger: e.trigger,
  };
}

async function buildRiskAssessment(sessionId: number) {
  const [session] = await db.select().from(privilegedSessionsTable).where(eq(privilegedSessionsTable.id, sessionId));
  if (!session) return null;

  const events = await db.select().from(behaviorEventsTable).where(eq(behaviorEventsTable.sessionId, sessionId));
  const commands = events.filter(e => e.eventType === "command_exec" || e.eventType === "sql_query").map(e => e.detail ?? "");
  const dataTransfer = events.filter(e => e.eventType === "data_transfer").reduce((sum, e) => sum + e.riskContribution * 10, 0);

  const result = evaluateRisk({
    userId: session.userId,
    sessionId,
    ipAddress: session.ipAddress,
    device: session.device,
    location: session.location,
    commandHistory: commands,
    dataTransferMB: dataTransfer,
    isKnownDevice: !["Unknown Device", "Foreign Device"].includes(session.device),
    isKnownLocation: !["Unknown", "Russia", "North Korea", "Iran"].includes(session.location),
    peersAverageRisk: 22,
  });

  // Use actual session risk score (seeded)
  const finalScore = session.riskScore > 0 ? session.riskScore : result.riskScore;
  let riskLevel: "low" | "medium" | "high" | "critical";
  let decision: "allow" | "step_up" | "restrict" | "block";
  if (finalScore <= 30) { riskLevel = "low"; decision = "allow"; }
  else if (finalScore <= 70) { riskLevel = "medium"; decision = "step_up"; }
  else if (finalScore <= 89) { riskLevel = "high"; decision = "restrict"; }
  else { riskLevel = "critical"; decision = "block"; }

  return {
    sessionId,
    riskScore: finalScore,
    riskLevel,
    decision,
    reasons: result.reasons.length > 0 ? result.reasons : ["Normal activity pattern"],
    featureImportance: result.featureImportance,
    confidence: result.confidence,
    evaluatedAt: new Date().toISOString(),
    anomalyScore: result.anomalyScore,
    insiderThreatType: result.insiderThreatType,
  };
}

// GET /api/risk/:sessionId
router.get("/risk/:sessionId", requireAuth, async (req, res) => {
  const sessionId = parseInt(String(req.params["sessionId"]));
  const assessment = await buildRiskAssessment(sessionId);
  if (!assessment) { res.status(404).json({ error: "Session not found" }); return; }
  res.json(assessment);
});

// GET /api/risk/:sessionId/history
router.get("/risk/:sessionId/history", requireAuth, async (req, res) => {
  const sessionId = parseInt(String(req.params["sessionId"]));
  const events = await db.select().from(riskEventsTable)
    .where(eq(riskEventsTable.sessionId, sessionId))
    .orderBy(desc(riskEventsTable.timestamp));
  res.json(events.map(mapRiskEvent));
});

// POST /api/risk/evaluate
router.post("/risk/evaluate", requireAuth, async (req, res) => {
  const { sessionId } = req.body as { sessionId: number };
  const assessment = await buildRiskAssessment(sessionId);
  if (!assessment) { res.status(404).json({ error: "Session not found" }); return; }

  // Persist risk event
  await db.insert(riskEventsTable).values({
    sessionId,
    riskScore: assessment.riskScore,
    riskLevel: assessment.riskLevel,
    trigger: req.body.eventType ?? "manual_evaluation",
    timestamp: new Date(),
  });

  res.json(assessment);
});

export default router;
