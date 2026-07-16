import { pgTable, serial, integer, text, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const riskEventsTable = pgTable("risk_events", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").notNull(),
  riskScore: integer("risk_score").notNull(),
  riskLevel: text("risk_level").notNull(),
  trigger: text("trigger"),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
});

export const insertRiskEventSchema = createInsertSchema(riskEventsTable).omit({ id: true });
export type InsertRiskEvent = z.infer<typeof insertRiskEventSchema>;
export type RiskEvent = typeof riskEventsTable.$inferSelect;
