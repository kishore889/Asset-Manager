import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const privilegedCommandsTable = pgTable("privileged_commands", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  username: text("username"),
  sessionId: integer("session_id").notNull(),
  command: text("command").notNull(),
  commandType: text("command_type").notNull().default("sql"),
  riskScore: integer("risk_score").notNull().default(0),
  decision: text("decision").notNull().default("allowed"),
  blockReason: text("block_reason"),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
});

export const insertPrivilegedCommandSchema = createInsertSchema(privilegedCommandsTable).omit({ id: true });
export type InsertPrivilegedCommand = z.infer<typeof insertPrivilegedCommandSchema>;
export type PrivilegedCommand = typeof privilegedCommandsTable.$inferSelect;
