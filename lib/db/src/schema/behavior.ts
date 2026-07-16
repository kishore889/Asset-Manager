import { pgTable, serial, integer, text, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const behaviorEventsTable = pgTable("behavior_events", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  sessionId: integer("session_id").notNull(),
  eventType: text("event_type").notNull(),
  detail: text("detail"),
  ipAddress: text("ip_address"),
  device: text("device"),
  location: text("location"),
  riskContribution: integer("risk_contribution").notNull().default(0),
  isFlagged: boolean("is_flagged").notNull().default(false),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
});

export const anomaliesTable = pgTable("anomalies", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  sessionId: integer("session_id").notNull(),
  anomalyType: text("anomaly_type").notNull(),
  description: text("description").notNull(),
  severity: text("severity").notNull().default("medium"),
  isolationScore: text("isolation_score"),
  isResolved: boolean("is_resolved").notNull().default(false),
  detectedAt: timestamp("detected_at").notNull().defaultNow(),
});

export const insertBehaviorEventSchema = createInsertSchema(behaviorEventsTable).omit({ id: true });
export type InsertBehaviorEvent = z.infer<typeof insertBehaviorEventSchema>;
export type BehaviorEvent = typeof behaviorEventsTable.$inferSelect;

export const insertAnomalySchema = createInsertSchema(anomaliesTable).omit({ id: true });
export type InsertAnomaly = z.infer<typeof insertAnomalySchema>;
export type Anomaly = typeof anomaliesTable.$inferSelect;
