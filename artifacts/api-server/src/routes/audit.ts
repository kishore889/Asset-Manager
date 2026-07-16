import { Router } from "express";
import { eq, desc } from "drizzle-orm";
import { db, auditLogsTable } from "@workspace/db";
import { requireAuth } from "../middleware/auth.js";
import { dilithiumVerify } from "../lib/quantum.js";

const router = Router();

function mapLog(l: typeof auditLogsTable.$inferSelect) {
  return {
    id: l.id,
    timestamp: l.timestamp.toISOString(),
    userId: l.userId,
    username: l.username,
    device: l.device,
    ipAddress: l.ipAddress,
    command: l.command,
    riskScore: l.riskScore,
    decision: l.decision,
    reason: l.reason,
    logHash: l.logHash,
    signatureAlgorithm: l.signatureAlgorithm,
    signatureValid: l.signatureValid,
    dilithiumSignature: l.dilithiumSignature ? l.dilithiumSignature.slice(0, 64) + "..." : null,
  };
}

// GET /api/audit
router.get("/audit", requireAuth, async (req, res) => {
  const logs = await db.select().from(auditLogsTable).orderBy(desc(auditLogsTable.timestamp)).limit(200);
  res.json(logs.map(mapLog));
});

// GET /api/audit/:id
router.get("/audit/:id", requireAuth, async (req, res) => {
  const id = parseInt(String(req.params["id"]));
  const [log] = await db.select().from(auditLogsTable).where(eq(auditLogsTable.id, id));
  if (!log) { res.status(404).json({ error: "Log not found" }); return; }
  res.json(mapLog(log));
});

// GET /api/audit/:id/verify
router.get("/audit/:id/verify", requireAuth, async (req, res) => {
  const id = parseInt(String(req.params["id"]));
  const [log] = await db.select().from(auditLogsTable).where(eq(auditLogsTable.id, id));
  if (!log) { res.status(404).json({ error: "Log not found" }); return; }

  const isValid = log.dilithiumSignature
    ? dilithiumVerify(log.logHash, log.dilithiumSignature)
    : log.signatureValid;

  res.json({
    id: log.id,
    isValid,
    algorithm: log.signatureAlgorithm,
    verifiedAt: new Date().toISOString(),
    details: isValid
      ? "Dilithium signature verified successfully. Log integrity confirmed."
      : "Signature verification failed. Log may have been tampered.",
  });
});

export default router;
