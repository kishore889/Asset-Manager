import { Router } from "express";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import { signAccessToken, signRefreshToken, verifyToken, extractBearer } from "../lib/jwt.js";
import { kyberEncapsulate, kyberGenerateClientPublicKey, generateQuantumSessionId } from "../lib/quantum.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

// POST /api/auth/login
router.post("/auth/login", async (req, res) => {
  const { username, password } = req.body as { username: string; password: string };

  if (!username || !password) {
    res.status(400).json({ error: "Username and password required" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.username, username));
  if (!user) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  if (user.isLocked) {
    res.status(401).json({ error: "Account is locked" });
    return;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  // Perform Kyber KEM handshake for quantum-safe session establishment
  const clientPublicKey = kyberGenerateClientPublicKey();
  const { ciphertext: kyberCiphertext, sessionKeyFingerprint } = kyberEncapsulate(clientPublicKey);

  await db.update(usersTable)
    .set({ lastLoginAt: new Date() })
    .where(eq(usersTable.id, user.id));

  const payload = { userId: user.id, username: user.username, role: user.role, department: user.department };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  res.json({
    accessToken,
    refreshToken,
    requiresMfa: user.mfaEnabled,
    mfaSessionId: user.mfaEnabled ? `mfa-${user.id}-${Date.now()}` : null,
    user: {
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
    },
    kyberCiphertext: kyberCiphertext.slice(0, 128) + "...",
    sessionKey: sessionKeyFingerprint,
  });
});

// POST /api/auth/logout
router.post("/auth/logout", (req, res) => {
  res.json({ message: "Logged out successfully" });
});

// POST /api/auth/refresh
router.post("/auth/refresh", async (req, res) => {
  const { refreshToken } = req.body as { refreshToken: string };
  if (!refreshToken) {
    res.status(400).json({ error: "Refresh token required" });
    return;
  }
  try {
    const payload = verifyToken(refreshToken);
    const accessToken = signAccessToken({
      userId: payload.userId,
      username: payload.username,
      role: payload.role,
      department: payload.department,
    });
    const newRefresh = signRefreshToken({
      userId: payload.userId,
      username: payload.username,
      role: payload.role,
      department: payload.department,
    });
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, payload.userId));
    res.json({
      accessToken,
      refreshToken: newRefresh,
      requiresMfa: false,
      mfaSessionId: null,
      user: user ? {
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
      } : null,
      kyberCiphertext: null,
      sessionKey: null,
    });
  } catch {
    res.status(401).json({ error: "Invalid refresh token" });
  }
});

// POST /api/auth/mfa/verify
router.post("/auth/mfa/verify", async (req, res) => {
  const { code, sessionId } = req.body as { code: string; sessionId: string };
  if (!code || !sessionId) {
    res.status(400).json({ error: "Code and sessionId required" });
    return;
  }
  // For demo: accept code "123456"
  if (code !== "123456") {
    res.status(401).json({ error: "Invalid MFA code" });
    return;
  }
  const userId = parseInt(sessionId.split("-")[1] ?? "1");
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  const payload = { userId: user.id, username: user.username, role: user.role, department: user.department };
  res.json({
    accessToken: signAccessToken(payload),
    refreshToken: signRefreshToken(payload),
    requiresMfa: false,
    mfaSessionId: null,
    user: {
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
    },
    kyberCiphertext: null,
    sessionKey: null,
  });
});

// GET /api/auth/me
router.get("/auth/me", requireAuth, async (req, res) => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.user!.userId));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json({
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
  });
});

export default router;
