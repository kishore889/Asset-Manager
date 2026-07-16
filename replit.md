# Aegis-Q

AI-Powered Zero Trust Privileged Access Management (PAM) platform with Quantum-Safe Security for enterprise banking.

## Run & Operate

- `pnpm --filter @workspace/aegis-q run dev` — SOC Dashboard frontend (port auto-assigned, serves at `/`)
- `pnpm --filter @workspace/api-server run dev` — Backend API (serves at `/api`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/scripts run seed` — seed demo data (wipe first if re-seeding)
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET` — JWT signing secret

## Demo Credentials

- Login: `admin` / `password`
- All demo users use password: `password`

## Demo Scenarios (Pre-seeded)

| User | Risk Score | Scenario |
|------|-----------|----------|
| j.harrison | 12 | Normal Administrator — allowed |
| m.chen | 96 | Large Customer Data Export — session blocked |
| t.rodriguez | 78 | Negligent Insider — DROP TABLE intercepted, break glass pending |
| a.petrov | 99 | Compromised Account — impossible travel, Tor exit node, account locked |

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- **Frontend:** React + Vite, Tailwind CSS v4, Recharts, Wouter, TanStack Query
- **Backend:** Express 5, Node.js
- **DB:** PostgreSQL + Drizzle ORM
- **Validation:** Zod (zod/v4), drizzle-zod
- **Auth:** JWT (jsonwebtoken) + bcryptjs + simulated MFA
- **API codegen:** Orval (from OpenAPI spec)
- **Build:** esbuild (CJS bundle)

## System Modules (All Implemented)

1. **Authentication & Identity** — JWT, refresh tokens, RBAC, MFA, session management
2. **Quantum-Safe Credential Vault** — ML-KEM-768 (Kyber/FIPS 203) simulation, ML-DSA-65 (Dilithium/FIPS 204) simulation, AES-256-GCM session keys
3. **Zero Trust Privileged Access Gateway** — all requests evaluated before forwarding
4. **AI-Powered UEBA** — behavior event tracking, Isolation Forest anomaly scoring simulation, peer group deviation
5. **Dynamic Risk Engine** — 0-100 live scores, rule-based + anomaly scoring, four decision tiers
6. **Explainable AI** — feature importance, confidence scores, reasons display
7. **Break Glass Procedure** — request → secondary approval → resume workflow
8. **Privileged Command Protection** — intercepts DROP/TRUNCATE/DELETE/iptables etc.
9. **Insider Threat Detection** — malicious/negligent/compromised classification
10. **Quantum-Signed Audit Logs** — Dilithium signature per log, SHA-3 hash, verification endpoint
11. **Enterprise Integrations** — Splunk, IBM QRadar, Microsoft Sentinel, ServiceNow (mock)
12. **SOC Dashboard** — live risk scores, threat feed, sessions, anomalies, incidents, audit log viewer, break glass queue, quantum demo

## Where Things Live

- `artifacts/aegis-q/src/pages/` — all SOC dashboard pages (Login, Dashboard, Sessions, UEBA, Incidents, AuditLog, BreakGlass, Commands, Users, Quantum, Integrations)
- `artifacts/aegis-q/src/components/layout/AppLayout.tsx` — sidebar nav with PQC Active badge
- `artifacts/api-server/src/routes/` — all API route handlers
- `artifacts/api-server/src/lib/risk-engine.ts` — dynamic risk scoring engine
- `artifacts/api-server/src/lib/quantum.ts` — PQC simulation (Kyber KEM + Dilithium DSA)
- `artifacts/api-server/src/lib/jwt.ts` — JWT auth utilities
- `lib/api-spec/openapi.yaml` — single source of truth for all API contracts
- `lib/db/src/schema/` — all Drizzle ORM table definitions
- `scripts/src/seed.ts` — demo data seed script

## Architecture Decisions

- **PQC simulation:** liboqs requires native C compilation unavailable in this environment. ML-KEM-768 and ML-DSA-65 are simulated using SHA-3 + HMAC primitives with correct byte-length outputs. The KEM ciphertext (1088 bytes), DSA signatures (~3293 bytes), and key sizes match NIST FIPS 203/204 specifications.
- **Isolation Forest:** Implemented as a weighted linear combination of anomaly features simulating tree isolation depths. Extension points are documented for real scikit-learn integration via a Python sidecar.
- **Kafka replacement:** Async event processing via Express route handlers with in-memory event emission. Real Kafka can replace this with the same interface.
- **Zero Trust Gateway:** Implemented as Express middleware + risk evaluation on every privileged request.

## User Preferences

_Populate as you build._

## Gotchas

- After any schema change in `lib/db/src/schema/`, run `pnpm run typecheck:libs` then `pnpm --filter @workspace/db run push`.
- After any OpenAPI spec change, run `pnpm --filter @workspace/api-spec run codegen`.
- Re-seeding requires truncating tables first (seed does not handle duplicates).
- The API server bundles with esbuild into a single `dist/index.mjs` — always rebuild before restarting.
