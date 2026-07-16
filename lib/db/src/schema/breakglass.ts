import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const breakGlassRequestsTable = pgTable("break_glass_requests", {
  id: serial("id").primaryKey(),
  requesterId: integer("requester_id").notNull(),
  requesterName: text("requester_name"),
  sessionId: integer("session_id").notNull(),
  justification: text("justification").notNull(),
  status: text("status").notNull().default("pending"),
  approverId: integer("approver_id"),
  approverName: text("approver_name"),
  approvedAt: timestamp("approved_at"),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertBreakGlassSchema = createInsertSchema(breakGlassRequestsTable).omit({ id: true, createdAt: true });
export type InsertBreakGlass = z.infer<typeof insertBreakGlassSchema>;
export type BreakGlassRequest = typeof breakGlassRequestsTable.$inferSelect;
