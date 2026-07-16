import { Router } from "express";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

function mapUser(user: typeof usersTable.$inferSelect) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    department: user.department,
    isLocked: user.isLocked,
    mfaEnabled: user.mfaEnabled,
    riskScore: user.riskScore,
    lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
    createdAt: user.createdAt.toISOString(),
  };
}

// GET /api/users
router.get("/users", requireAuth, async (req, res) => {
  const users = await db.select().from(usersTable).orderBy(usersTable.createdAt);
  res.json(users.map(mapUser));
});

// POST /api/users
router.post("/users", requireAuth, async (req, res) => {
  const { username, email, password, role, department, mfaEnabled } = req.body as {
    username: string; email: string; password?: string; role: string; department: string; mfaEnabled?: boolean;
  };
  const passwordHash = await bcrypt.hash(password || "ChangeMe123!", 12);
  const [user] = await db.insert(usersTable).values({
    username, email, passwordHash, role, department,
    mfaEnabled: mfaEnabled ?? false,
    riskScore: 0,
  }).returning();
  res.status(201).json(mapUser(user!));
});

// GET /api/users/:id
router.get("/users/:id", requireAuth, async (req, res) => {
  const id = parseInt(String(req.params["id"]));
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, id));
  if (!user) { res.status(404).json({ error: "User not found" }); return; }
  res.json(mapUser(user));
});

// PATCH /api/users/:id
router.patch("/users/:id", requireAuth, async (req, res) => {
  const id = parseInt(String(req.params["id"]));
  const { email, role, department, mfaEnabled } = req.body as {
    email?: string; role?: string; department?: string; mfaEnabled?: boolean;
  };
  const updates: Partial<typeof usersTable.$inferInsert> = {};
  if (email !== undefined) updates.email = email;
  if (role !== undefined) updates.role = role;
  if (department !== undefined) updates.department = department;
  if (mfaEnabled !== undefined) updates.mfaEnabled = mfaEnabled;
  updates.updatedAt = new Date();
  const [user] = await db.update(usersTable).set(updates).where(eq(usersTable.id, id)).returning();
  if (!user) { res.status(404).json({ error: "User not found" }); return; }
  res.json(mapUser(user));
});

// DELETE /api/users/:id
router.delete("/users/:id", requireAuth, async (req, res) => {
  const id = parseInt(String(req.params["id"]));
  await db.delete(usersTable).where(eq(usersTable.id, id));
  res.json({ message: "User deleted" });
});

// POST /api/users/:id/lock
router.post("/users/:id/lock", requireAuth, async (req, res) => {
  const id = parseInt(String(req.params["id"]));
  await db.update(usersTable).set({ isLocked: true, updatedAt: new Date() }).where(eq(usersTable.id, id));
  res.json({ message: "Account locked" });
});

export default router;
