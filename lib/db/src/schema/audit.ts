import { pgTable, serial, integer, text, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const auditLogsTable = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  username: text("username").notNull(),
  device: text("device").notNull(),
  ipAddress: text("ip_address").notNull(),
  command: text("command").notNull(),
  riskScore: integer("risk_score").notNull(),
  decision: text("decision").notNull(),
  reason: text("reason").notNull(),
  logHash: text("log_hash").notNull(),
  signatureAlgorithm: text("signature_algorithm").notNull().default("ML-DSA-65 (FIPS 204)"),
  dilithiumSignature: text("dilithium_signature"),
  signatureValid: boolean("signature_valid").notNull().default(true),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
});

export const insertAuditLogSchema = createInsertSchema(auditLogsTable).omit({ id: true });
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;
export type AuditLog = typeof auditLogsTable.$inferSelect;
