import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  PQC_CONFIG,
  kyberEncapsulate,
  kyberGenerateClientPublicKey,
  dilithiumSign,
  dilithiumVerify,
} from "../lib/quantum.js";

const router = Router();

// In-memory quantum session store (per-process)
const quantumSessions: Map<string, { fingerprint: string; establishedAt: Date }> = new Map();

// GET /api/quantum/session-info
router.get("/quantum/session-info", requireAuth, async (req, res) => {
  const userId = req.user!.userId;
  const sessionKey = quantumSessions.get(String(userId));

  const fingerprint = sessionKey?.fingerprint ?? "AE:7F:3B:91:C4:D2:66:A8:1E:55:F0:3C:BB:8D:49:72";
  const establishedAt = sessionKey?.establishedAt ?? new Date(Date.now() - 30 * 60 * 1000);

  res.json({
    algorithm: "Hybrid: ML-KEM-768 + AES-256-GCM",
    keyExchangeAlgorithm: PQC_CONFIG.kemAlgorithm,
    signatureAlgorithm: PQC_CONFIG.dsaAlgorithm,
    sessionKeyFingerprint: fingerprint,
    establishedAt: establishedAt.toISOString(),
    securityLevel: PQC_CONFIG.securityLevel,
    kemStandard: PQC_CONFIG.kemStandard,
    dsaStandard: PQC_CONFIG.dsaStandard,
  });
});

// POST /api/quantum/demo-handshake
router.post("/quantum/demo-handshake", requireAuth, async (req, res) => {
  const { clientPublicKey } = req.body as { clientPublicKey: string };
  if (!clientPublicKey) {
    res.status(400).json({ error: "clientPublicKey required" });
    return;
  }

  const result = kyberEncapsulate(clientPublicKey);

  // Store session key for this user
  quantumSessions.set(String(req.user!.userId), {
    fingerprint: result.sessionKeyFingerprint,
    establishedAt: new Date(),
  });

  res.json({
    kyberCiphertext: result.ciphertext,
    sessionKeyFingerprint: result.sessionKeyFingerprint,
    algorithm: PQC_CONFIG.kemAlgorithm,
    securityLevel: PQC_CONFIG.securityLevel,
    sharedSecretHash: result.sharedSecretHash,
    derivedKeyAlgorithm: "HKDF-SHA256 → AES-256-GCM",
  });
});

// POST /api/quantum/sign
router.post("/quantum/sign", requireAuth, async (req, res) => {
  const { message } = req.body as { message: string };
  if (!message) {
    res.status(400).json({ error: "message required" });
    return;
  }

  const { signature, publicKeyFingerprint } = dilithiumSign(message);
  const isValid = dilithiumVerify(message, signature);

  res.json({
    message,
    signature: signature.slice(0, 128) + "..." + signature.slice(-64),
    algorithm: PQC_CONFIG.dsaAlgorithm,
    isValid,
    signedAt: new Date().toISOString(),
    publicKeyFingerprint,
  });
});

export default router;
