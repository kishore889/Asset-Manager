import { Router } from "express";
import { eq, desc, sql } from "drizzle-orm";
import {
  db, privilegedSessionsTable, incidentsTable, behaviorEventsTable,
  anomaliesTable, usersTable, privilegedCommandsTable, breakGlassRequestsTable,
} from "@workspace/db";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

// GET /api/dashboard/summary
router.get("/dashboard/summary", requireAuth, async (req, res) => {
  const [activeSessions] = await db.select({ count: sql<number>`count(*)` })
    .from(privilegedSessionsTable).where(eq(privilegedSessionsTable.status, "active"));
  const [openIncidents] = await db.select({ count: sql<number>`count(*)` })
    .from(incidentsTable).where(eq(incidentsTable.status, "open"));
  const [criticalIncidents] = await db.select({ count: sql<number>`count(*)` })
    .from(incidentsTable).where(eq(incidentsTable.severity, "critical"));
  const sessions = await db.select({ riskScore: privilegedSessionsTable.riskScore })
    .from(privilegedSessionsTable).where(eq(privilegedSessionsTable.status, "active"));
  const avgRisk = sessions.length > 0
    ? sessions.reduce((sum, s) => sum + s.riskScore, 0) / sessions.length
    : 0;
  const [blockedCmds] = await db.select({ count: sql<number>`count(*)` })
    .from(privilegedCommandsTable).where(eq(privilegedCommandsTable.decision, "blocked"));
  const [pendingBg] = await db.select({ count: sql<number>`count(*)` })
    .from(breakGlassRequestsTable).where(eq(breakGlassRequestsTable.status, "pending"));
  const [totalUsers] = await db.select({ count: sql<number>`count(*)` }).from(usersTable);
  const [anomalyCount] = await db.select({ count: sql<number>`count(*)` })
    .from(anomaliesTable).where(eq(anomaliesTable.isResolved, false));
  const highRiskSessions = sessions.filter(s => s.riskScore >= 71).length;

  res.json({
    activeSessions: Number(activeSessions?.count ?? 0),
    openIncidents: Number(openIncidents?.count ?? 0),
    criticalIncidents: Number(criticalIncidents?.count ?? 0),
    averageRiskScore: Math.round(avgRisk),
    blockedCommands: Number(blockedCmds?.count ?? 0),
    breakGlassPending: Number(pendingBg?.count ?? 0),
    totalUsersMonitored: Number(totalUsers?.count ?? 0),
    threatsToday: Number(anomalyCount?.count ?? 0),
    highRiskSessions,
    anomaliesDetected: Number(anomalyCount?.count ?? 0),
  });
});

// GET /api/dashboard/threat-feed
router.get("/dashboard/threat-feed", requireAuth, async (req, res) => {
  const anomalies = await db.select().from(anomaliesTable)
    .orderBy(desc(anomaliesTable.detectedAt)).limit(20);

  const feed = anomalies.map(a => ({
    id: a.id,
    timestamp: a.detectedAt.toISOString(),
    type: a.anomalyType.replace(/_/g, " ").toUpperCase(),
    severity: a.severity,
    description: a.description,
    userId: a.userId,
    username: null as string | null,
    sessionId: a.sessionId,
    riskScore: a.severity === "critical" ? 95 : a.severity === "high" ? 80 : a.severity === "medium" ? 55 : 30,
  }));

  res.json(feed);
});

// GET /api/dashboard/top-users
router.get("/dashboard/top-users", requireAuth, async (req, res) => {
  const users = await db.select().from(usersTable).orderBy(desc(usersTable.riskScore)).limit(10);
  const activeSessions = await db.select().from(privilegedSessionsTable).where(eq(privilegedSessionsTable.status, "active"));
  const activeUserIds = new Set(activeSessions.map(s => s.userId));

  const [incidentRows] = await [db.select({ userId: incidentsTable.userId, count: sql<number>`count(*)` })
    .from(incidentsTable).groupBy(incidentsTable.userId)];
  const incidentMap: Record<number, number> = {};
  for (const row of Array.isArray(incidentRows) ? incidentRows : [incidentRows]) {
    if (row && typeof row === 'object' && 'userId' in row) {
      incidentMap[(row as any).userId] = Number((row as any).count);
    }
  }

  const result = users.map(u => {
    const score = u.riskScore ?? 0;
    const riskLevel = score <= 30 ? "low" : score <= 70 ? "medium" : score <= 89 ? "high" : "critical";
    return {
      userId: u.id,
      username: u.username,
      department: u.department,
      riskScore: score,
      riskLevel,
      activeSession: activeUserIds.has(u.id),
      incidentCount: incidentMap[u.id] ?? 0,
      lastActivity: u.lastLoginAt?.toISOString() ?? null,
    };
  });

  res.json(result);
});

// GET /api/dashboard/top-threats
router.get("/dashboard/top-threats", requireAuth, async (req, res) => {
  const anomalies = await db.select().from(anomaliesTable);
  const counts: Record<string, number> = {};
  for (const a of anomalies) {
    counts[a.anomalyType] = (counts[a.anomalyType] ?? 0) + 1;
  }
  const total = Object.values(counts).reduce((s, c) => s + c, 0) || 1;
  const result = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([category, count], i) => ({
      category: category.replace(/_/g, " "),
      count,
      percentage: Math.round((count / total) * 100),
      trend: i === 0 ? "up" : i === 1 ? "up" : "stable",
    }));
  res.json(result);
});

// GET /api/dashboard/risk-trend
router.get("/dashboard/risk-trend", requireAuth, async (req, res) => {
  // Generate 24h of hourly risk trend data
  const now = Date.now();
  const points = Array.from({ length: 24 }, (_, i) => {
    const ts = new Date(now - (23 - i) * 60 * 60 * 1000);
    const hour = ts.getHours();
    const baseRisk = hour >= 9 && hour <= 17 ? 35 : hour >= 0 && hour <= 5 ? 65 : 45;
    const variance = Math.floor(Math.random() * 20) - 10;
    return {
      timestamp: ts.toISOString(),
      averageRisk: Math.max(10, Math.min(90, baseRisk + variance)),
      sessionCount: Math.floor(Math.random() * 8) + 2,
      incidentCount: Math.floor(Math.random() * 3),
    };
  });
  res.json(points);
});

export default router;
