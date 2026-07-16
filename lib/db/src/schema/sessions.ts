import { pgTable, serial, integer, text, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const privilegedSessionsTable = pgTable("privileged_sessions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  username: text("username").notNull(),
  targetSystem: text("target_system").notNull(),
  startedAt: timestamp("started_at").notNull().defaultNow(),
  endedAt: timestamp("ended_at"),
  status: text("status").notNull().default("active"),
  riskScore: integer("risk_score").notNull().default(0),
  ipAddress: text("ip_address").notNull(),
  device: text("device").notNull(),
  location: text("location").notNull().default("Unknown"),
  isRecording: boolean("is_recording").notNull().default(false),
  isBreakGlass: boolean("is_break_glass").notNull().default(false),
  quantumSessionId: text("quantum_session_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertPrivilegedSessionSchema = createInsertSchema(privilegedSessionsTable).omit({ id: true, createdAt: true });
export type InsertPrivilegedSession = z.infer<typeof insertPrivilegedSessionSchema>;
export type PrivilegedSession = typeof privilegedSessionsTable.$inferSelect;
