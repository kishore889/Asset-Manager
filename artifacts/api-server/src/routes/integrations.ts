import { Router } from "express";
import { eq } from "drizzle-orm";
import { db, incidentsTable } from "@workspace/db";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

// Static SIEM integration configurations (mock)
const INTEGRATIONS = [
  {
    name: "splunk",
    displayName: "Splunk Enterprise Security",
    isConnected: true,
    lastSync: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
    eventsSent: 1247,
    endpoint: "https://splunk.bank.internal:8088/services/collector",
  },
  {
    name: "qradar",
    displayName: "IBM QRadar SIEM",
    isConnected: true,
    lastSync: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
    eventsSent: 893,
    endpoint: "https://qradar.bank.internal/api/siem/offenses",
  },
  {
    name: "sentinel",
    displayName: "Microsoft Sentinel",
    isConnected: false,
    lastSync: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    eventsSent: 0,
    endpoint: "https://api.loganalytics.io/v1/workspaces/",
  },
  {
    name: "servicenow",
    displayName: "ServiceNow ITSM",
    isConnected: true,
    lastSync: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    eventsSent: 42,
    endpoint: "https://bank.service-now.com/api/now/table/incident",
  },
];

const syncCounters: Record<string, number> = { splunk: 1247, qradar: 893, sentinel: 0, servicenow: 42 };

// GET /api/integrations/status
router.get("/integrations/status", requireAuth, async (req, res) => {
  res.json(INTEGRATIONS.map(i => ({
    ...i,
    eventsSent: syncCounters[i.name] ?? i.eventsSent,
    lastSync: i.lastSync,
  })));
});

// POST /api/integrations/:name/sync
router.post("/integrations/:name/sync", requireAuth, async (req, res) => {
  const { name } = req.params as { name: string };
  const { incidentId } = req.body as { incidentId: number };

  const integration = INTEGRATIONS.find(i => i.name === name);
  if (!integration) {
    res.status(404).json({ error: "Integration not found" });
    return;
  }
  if (!integration.isConnected && name !== "sentinel") {
    res.status(503).json({ error: "Integration not connected" });
    return;
  }

  const ticketId = `${name.toUpperCase()}-INC-${Date.now().toString(36).toUpperCase()}`;

  // Update incident with SIEM ticket
  await db.update(incidentsTable).set({
    syncedToSiem: true,
    siemTicketId: ticketId,
    updatedAt: new Date(),
  }).where(eq(incidentsTable.id, incidentId));

  syncCounters[name] = (syncCounters[name] ?? 0) + 1;

  res.json({
    success: true,
    ticketId,
    message: `Incident synced to ${integration.displayName}. Ticket ID: ${ticketId}`,
  });
});

export default router;
