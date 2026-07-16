import { Router } from "express";
import { eq, desc } from "drizzle-orm";
import { db, privilegedCommandsTable, auditLogsTable } from "@workspace/db";
import { requireAuth } from "../middleware/auth.js";
import { evaluateRisk } from "../lib/risk-engine.js";
import { signAuditLog } from "../lib/quantum.js";

const router = Router();

const BLOCKED_SQL_PATTERNS = [
  /^\s*DROP\s+(TABLE|DATABASE|SCHEMA)/i,
  /^\s*TRUNCATE\s+TABLE/i,
  /^\s*DELETE\s+FROM\s+\w+\s*;?\s*$/i,
  /SELECT\s+\*\s+FROM\s+customers\s+LIMIT\s+[5-9]\d{3,}/i,
];

const BLOCKED_SHELL_PATTERNS = [
  /iptables\s+(-F|--flush)/i,
  /rm\s+-rf\s+\//i,
  /chmod\s+777\s+\/etc/i,
];

const APPROVAL_SQL_PATTERNS = [
  /DELETE\s+FROM.+WHERE/i,
  /DROP\s+INDEX/i,
  /GRANT\s+ALL/i,
];

function assessCommand(command: string, commandType: string): {
  decision: string; riskScore: number; blockReason: string | null;
} {
  const patterns = commandType === "shell" ? BLOCKED_SHELL_PATTERNS : BLOCKED_SQL_PATTERNS;

  for (const pattern of patterns) {
    if (pattern.test(command)) {
      return { decision: "blocked", riskScore: 95, blockReason: `Dangerous command pattern detected: ${pattern.source.slice(0, 50)}` };
    }
  }

  if (commandType === "sql") {
    for (const pattern of APPROVAL_SQL_PATTERNS) {
      if (pattern.test(command)) {
        return { decision: "requires_approval", riskScore: 65, blockReason: "High-impact command requires secondary approval" };
      }
    }
  }

  return { decision: "allowed", riskScore: 10, blockReason: null };
}

function mapCommand(c: typeof privilegedCommandsTable.$inferSelect) {
  return {
    id: c.id,
    userId: c.userId,
    username: c.username,
    sessionId: c.sessionId,
    command: c.command,
    commandType: c.commandType,
    riskScore: c.riskScore,
    decision: c.decision,
    blockReason: c.blockReason,
    timestamp: c.timestamp.toISOString(),
  };
}

// GET /api/commands
router.get("/commands", requireAuth, async (req, res) => {
  const commands = await db.select().from(privilegedCommandsTable).orderBy(desc(privilegedCommandsTable.timestamp)).limit(100);
  res.json(commands.map(mapCommand));
});

// POST /api/commands
router.post("/commands", requireAuth, async (req, res) => {
  const { userId, sessionId, command, commandType } = req.body as {
    userId: number; sessionId: number; command: string; commandType: string;
  };
  const { decision, riskScore, blockReason } = assessCommand(command, commandType);

  const [cmd] = await db.insert(privilegedCommandsTable).values({
    userId, sessionId, command, commandType,
    username: req.user?.username ?? null,
    riskScore, decision, blockReason,
    timestamp: new Date(),
  }).returning();

  // Create audit log entry with Dilithium signature
  const logEntry = { userId, sessionId, command, decision, riskScore, timestamp: new Date().toISOString() };
  const { logHash, signature } = signAuditLog(logEntry);
  await db.insert(auditLogsTable).values({
    userId,
    username: req.user?.username ?? "unknown",
    device: "PAM Gateway",
    ipAddress: req.ip ?? "0.0.0.0",
    command,
    riskScore,
    decision: decision === "blocked" ? "blocked" : decision === "requires_approval" ? "blocked" : "allowed",
    reason: blockReason ?? "Command within policy",
    logHash,
    dilithiumSignature: signature,
    signatureAlgorithm: "ML-DSA-65 (FIPS 204)",
    signatureValid: true,
    timestamp: new Date(),
  });

  res.json({
    command: mapCommand(cmd!),
    decision,
    riskScore,
    reasons: blockReason ? [blockReason] : ["Command within acceptable parameters"],
  });
});

// POST /api/commands/:id/approve
router.post("/commands/:id/approve", requireAuth, async (req, res) => {
  const id = parseInt(String(req.params["id"]));
  await db.update(privilegedCommandsTable).set({ decision: "approved" }).where(eq(privilegedCommandsTable.id, id));
  res.json({ message: "Command approved" });
});

export default router;
