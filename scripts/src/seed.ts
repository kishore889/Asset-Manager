/**
 * Aegis-Q Demo Seed Script
 * Seeds realistic demo data for all four scenarios:
 * 1. Normal Administrator (Risk: 12)
 * 2. Large Customer Data Export (Risk: 96, Blocked)
 * 3. Negligent Insider - DROP TABLE (Risk: 78, Break Glass)
 * 4. Compromised Account - Impossible Travel (Risk: 99, Terminated)
 */
import bcrypt from "bcryptjs";
import {
  db,
  usersTable,
  privilegedSessionsTable,
  riskEventsTable,
  behaviorEventsTable,
  anomaliesTable,
  auditLogsTable,
  incidentsTable,
  breakGlassRequestsTable,
  privilegedCommandsTable,
} from "@workspace/db";
import crypto from "crypto";

function simSign(message: string): { logHash: string; signature: string } {
  const logHash = crypto.createHash("sha256").update(message).digest("hex");
  const key = Buffer.from("aegis-q-dilithium-key", "utf8");
  const commit = crypto.createHmac("sha256", key).update(logHash).digest();
  const sig = Buffer.concat([commit, crypto.randomBytes(3261)]);
  return { logHash, signature: sig.toString("hex") };
}

async function seed() {
  console.log("🌱 Seeding Aegis-Q demo data...");

  // ── USERS ────────────────────────────────────────────────
  const users = await db.insert(usersTable).values([
    {
      username: "admin",
      email: "admin@bank.internal",
      passwordHash: await bcrypt.hash("password", 12),
      role: "soc_manager",
      department: "Security Operations",
      mfaEnabled: false,
      riskScore: 5,
    },
    {
      username: "j.harrison",
      email: "j.harrison@bank.internal",
      passwordHash: await bcrypt.hash("password", 12),
      role: "privileged_user",
      department: "Core Banking",
      mfaEnabled: true,
      riskScore: 12,
      lastLoginAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
    },
    {
      username: "m.chen",
      email: "m.chen@bank.internal",
      passwordHash: await bcrypt.hash("password", 12),
      role: "privileged_user",
      department: "Data Analytics",
      mfaEnabled: true,
      riskScore: 96,
    },
    {
      username: "t.rodriguez",
      email: "t.rodriguez@bank.internal",
      passwordHash: await bcrypt.hash("password", 12),
      role: "privileged_user",
      department: "Database Administration",
      mfaEnabled: false,
      riskScore: 78,
    },
    {
      username: "a.petrov",
      email: "a.petrov@bank.internal",
      passwordHash: await bcrypt.hash("password", 12),
      role: "privileged_user",
      department: "Infrastructure",
      mfaEnabled: false,
      riskScore: 99,
      isLocked: true,
    },
    {
      username: "s.analyst",
      email: "s.analyst@bank.internal",
      passwordHash: await bcrypt.hash("password", 12),
      role: "security_analyst",
      department: "Security Operations",
      mfaEnabled: true,
      riskScore: 8,
    },
    {
      username: "l.auditor",
      email: "l.auditor@bank.internal",
      passwordHash: await bcrypt.hash("password", 12),
      role: "auditor",
      department: "Compliance",
      mfaEnabled: true,
      riskScore: 3,
    },
    {
      username: "r.patel",
      email: "r.patel@bank.internal",
      passwordHash: await bcrypt.hash("password", 12),
      role: "privileged_user",
      department: "SWIFT Operations",
      mfaEnabled: true,
      riskScore: 45,
    },
  ]).returning();

  const [adminUser, harrisonUser, chenUser, rodriguezUser, petrovUser] = users;
  console.log(`✓ Created ${users.length} users`);

  // ── PRIVILEGED SESSIONS ───────────────────────────────────
  const sessions = await db.insert(privilegedSessionsTable).values([
    // Scenario 1: Normal Admin (Risk 12)
    {
      userId: harrisonUser!.id,
      username: "j.harrison",
      targetSystem: "Core Banking System",
      startedAt: new Date(Date.now() - 45 * 60 * 1000),
      status: "active",
      riskScore: 12,
      ipAddress: "10.0.1.45",
      device: "CORP-LAPTOP-0892",
      location: "London, UK",
      isRecording: false,
      isBreakGlass: false,
      quantumSessionId: "QS-AE7F3B91C4D266A8",
    },
    // Scenario 2: Large Data Export (Risk 96, Blocked)
    {
      userId: chenUser!.id,
      username: "m.chen",
      targetSystem: "Customer Database (PROD)",
      startedAt: new Date(Date.now() - 3 * 60 * 60 * 1000),
      endedAt: new Date(Date.now() - 2.5 * 60 * 60 * 1000),
      status: "blocked",
      riskScore: 96,
      ipAddress: "10.0.2.17",
      device: "CORP-WORKSTATION-0341",
      location: "Singapore",
      isRecording: true,
      isBreakGlass: false,
      quantumSessionId: "QS-C2E891F4A7B53D21",
    },
    // Scenario 3: Negligent Insider - DROP TABLE (Risk 78, Break Glass)
    {
      userId: rodriguezUser!.id,
      username: "t.rodriguez",
      targetSystem: "PostgreSQL Production",
      startedAt: new Date(Date.now() - 90 * 60 * 1000),
      status: "step_up",
      riskScore: 78,
      ipAddress: "10.0.1.88",
      device: "CORP-LAPTOP-0156",
      location: "New York, US",
      isRecording: true,
      isBreakGlass: false,
      quantumSessionId: "QS-551DA2C6B9E84F30",
    },
    // Scenario 4: Compromised Account (Risk 99, Terminated)
    {
      userId: petrovUser!.id,
      username: "a.petrov",
      targetSystem: "SWIFT Gateway",
      startedAt: new Date(Date.now() - 6 * 60 * 60 * 1000),
      endedAt: new Date(Date.now() - 5.8 * 60 * 60 * 1000),
      status: "terminated",
      riskScore: 99,
      ipAddress: "185.220.101.47",
      device: "Unknown Device",
      location: "Moscow, Russia",
      isRecording: true,
      isBreakGlass: false,
      quantumSessionId: null,
    },
    // Additional active session
    {
      userId: users[7]!.id,
      username: "r.patel",
      targetSystem: "SWIFT Message Router",
      startedAt: new Date(Date.now() - 20 * 60 * 1000),
      status: "active",
      riskScore: 45,
      ipAddress: "10.0.3.22",
      device: "CORP-LAPTOP-0510",
      location: "London, UK",
      isRecording: false,
      isBreakGlass: false,
      quantumSessionId: "QS-BB14E59A20F73C8D",
    },
    // Admin session
    {
      userId: adminUser!.id,
      username: "admin",
      targetSystem: "SOC Console",
      startedAt: new Date(Date.now() - 10 * 60 * 1000),
      status: "active",
      riskScore: 5,
      ipAddress: "10.0.0.10",
      device: "SOC-WORKSTATION-001",
      location: "London, UK",
      isRecording: false,
      isBreakGlass: false,
      quantumSessionId: "QS-AE7F3B91C4D266A9",
    },
  ]).returning();

  const [s1, s2, s3, s4] = sessions;
  console.log(`✓ Created ${sessions.length} privileged sessions`);

  // ── RISK EVENTS ───────────────────────────────────────────
  await db.insert(riskEventsTable).values([
    { sessionId: s1!.id, riskScore: 8, riskLevel: "low", trigger: "login", timestamp: new Date(Date.now() - 44 * 60 * 1000) },
    { sessionId: s1!.id, riskScore: 10, riskLevel: "low", trigger: "command_exec", timestamp: new Date(Date.now() - 35 * 60 * 1000) },
    { sessionId: s1!.id, riskScore: 12, riskLevel: "low", trigger: "sql_query", timestamp: new Date(Date.now() - 20 * 60 * 1000) },
    { sessionId: s2!.id, riskScore: 25, riskLevel: "low", trigger: "login", timestamp: new Date(Date.now() - 180 * 60 * 1000) },
    { sessionId: s2!.id, riskScore: 55, riskLevel: "medium", trigger: "data_transfer", timestamp: new Date(Date.now() - 165 * 60 * 1000) },
    { sessionId: s2!.id, riskScore: 78, riskLevel: "high", trigger: "mass_export", timestamp: new Date(Date.now() - 155 * 60 * 1000) },
    { sessionId: s2!.id, riskScore: 96, riskLevel: "critical", trigger: "policy_violation", timestamp: new Date(Date.now() - 150 * 60 * 1000) },
    { sessionId: s3!.id, riskScore: 20, riskLevel: "low", trigger: "login", timestamp: new Date(Date.now() - 90 * 60 * 1000) },
    { sessionId: s3!.id, riskScore: 55, riskLevel: "medium", trigger: "sql_query", timestamp: new Date(Date.now() - 75 * 60 * 1000) },
    { sessionId: s3!.id, riskScore: 78, riskLevel: "high", trigger: "dangerous_command", timestamp: new Date(Date.now() - 60 * 60 * 1000) },
    { sessionId: s4!.id, riskScore: 40, riskLevel: "medium", trigger: "unknown_device", timestamp: new Date(Date.now() - 360 * 60 * 1000) },
    { sessionId: s4!.id, riskScore: 75, riskLevel: "high", trigger: "unknown_location", timestamp: new Date(Date.now() - 355 * 60 * 1000) },
    { sessionId: s4!.id, riskScore: 92, riskLevel: "critical", trigger: "impossible_travel", timestamp: new Date(Date.now() - 350 * 60 * 1000) },
    { sessionId: s4!.id, riskScore: 99, riskLevel: "critical", trigger: "swift_access_attempt", timestamp: new Date(Date.now() - 348 * 60 * 1000) },
  ]);
  console.log("✓ Created risk events");

  // ── BEHAVIOR EVENTS ───────────────────────────────────────
  await db.insert(behaviorEventsTable).values([
    // Scenario 1: Normal
    { userId: harrisonUser!.id, sessionId: s1!.id, eventType: "login", detail: "Standard authentication", ipAddress: "10.0.1.45", device: "CORP-LAPTOP-0892", location: "London, UK", riskContribution: 5, isFlagged: false, timestamp: new Date(Date.now() - 44 * 60 * 1000) },
    { userId: harrisonUser!.id, sessionId: s1!.id, eventType: "sql_query", detail: "SELECT * FROM accounts WHERE branch_id = 'LON-001'", ipAddress: "10.0.1.45", device: "CORP-LAPTOP-0892", location: "London, UK", riskContribution: 5, isFlagged: false, timestamp: new Date(Date.now() - 38 * 60 * 1000) },
    { userId: harrisonUser!.id, sessionId: s1!.id, eventType: "api_call", detail: "GET /banking/accounts/summary", ipAddress: "10.0.1.45", device: "CORP-LAPTOP-0892", location: "London, UK", riskContribution: 2, isFlagged: false, timestamp: new Date(Date.now() - 30 * 60 * 1000) },
    { userId: harrisonUser!.id, sessionId: s1!.id, eventType: "file_access", detail: "READ: /reports/daily_balance_2024.pdf", ipAddress: "10.0.1.45", device: "CORP-LAPTOP-0892", location: "London, UK", riskContribution: 3, isFlagged: false, timestamp: new Date(Date.now() - 20 * 60 * 1000) },

    // Scenario 2: Data Export
    { userId: chenUser!.id, sessionId: s2!.id, eventType: "login", detail: "MFA authenticated", ipAddress: "10.0.2.17", device: "CORP-WORKSTATION-0341", location: "Singapore", riskContribution: 8, isFlagged: false, timestamp: new Date(Date.now() - 180 * 60 * 1000) },
    { userId: chenUser!.id, sessionId: s2!.id, eventType: "sql_query", detail: "SELECT * FROM customers LIMIT 50000 -- mass export", ipAddress: "10.0.2.17", device: "CORP-WORKSTATION-0341", location: "Singapore", riskContribution: 35, isFlagged: true, timestamp: new Date(Date.now() - 170 * 60 * 1000) },
    { userId: chenUser!.id, sessionId: s2!.id, eventType: "data_transfer", detail: "Outbound transfer: 8.4GB customer PII data", ipAddress: "10.0.2.17", device: "CORP-WORKSTATION-0341", location: "Singapore", riskContribution: 50, isFlagged: true, timestamp: new Date(Date.now() - 160 * 60 * 1000) },
    { userId: chenUser!.id, sessionId: s2!.id, eventType: "api_call", detail: "POST /export/customers/full — BLOCKED", ipAddress: "10.0.2.17", device: "CORP-WORKSTATION-0341", location: "Singapore", riskContribution: 40, isFlagged: true, timestamp: new Date(Date.now() - 155 * 60 * 1000) },

    // Scenario 3: Negligent
    { userId: rodriguezUser!.id, sessionId: s3!.id, eventType: "login", detail: "Standard authentication", ipAddress: "10.0.1.88", device: "CORP-LAPTOP-0156", location: "New York, US", riskContribution: 5, isFlagged: false, timestamp: new Date(Date.now() - 90 * 60 * 1000) },
    { userId: rodriguezUser!.id, sessionId: s3!.id, eventType: "sql_query", detail: "DROP TABLE customers -- BLOCKED BY PAM", ipAddress: "10.0.1.88", device: "CORP-LAPTOP-0156", location: "New York, US", riskContribution: 45, isFlagged: true, timestamp: new Date(Date.now() - 75 * 60 * 1000) },
    { userId: rodriguezUser!.id, sessionId: s3!.id, eventType: "privilege_escalation", detail: "Attempted elevation to postgres superuser", ipAddress: "10.0.1.88", device: "CORP-LAPTOP-0156", location: "New York, US", riskContribution: 35, isFlagged: true, timestamp: new Date(Date.now() - 65 * 60 * 1000) },
    { userId: rodriguezUser!.id, sessionId: s3!.id, eventType: "sql_query", detail: "TRUNCATE TABLE transaction_log", ipAddress: "10.0.1.88", device: "CORP-LAPTOP-0156", location: "New York, US", riskContribution: 40, isFlagged: true, timestamp: new Date(Date.now() - 60 * 60 * 1000) },

    // Scenario 4: Compromised
    { userId: petrovUser!.id, sessionId: s4!.id, eventType: "login", detail: "Login from unknown device — impossible travel from London to Moscow (2.5h)", ipAddress: "185.220.101.47", device: "Unknown Device", location: "Moscow, Russia", riskContribution: 60, isFlagged: true, timestamp: new Date(Date.now() - 362 * 60 * 1000) },
    { userId: petrovUser!.id, sessionId: s4!.id, eventType: "api_call", detail: "GET /swift/messages/outbound — unauthorized", ipAddress: "185.220.101.47", device: "Unknown Device", location: "Moscow, Russia", riskContribution: 70, isFlagged: true, timestamp: new Date(Date.now() - 355 * 60 * 1000) },
    { userId: petrovUser!.id, sessionId: s4!.id, eventType: "data_transfer", detail: "Attempted SWIFT message injection — BLOCKED", ipAddress: "185.220.101.47", device: "Unknown Device", location: "Moscow, Russia", riskContribution: 80, isFlagged: true, timestamp: new Date(Date.now() - 350 * 60 * 1000) },
    { userId: petrovUser!.id, sessionId: s4!.id, eventType: "failed_auth", detail: "MFA bypass attempt detected — 7 consecutive failures", ipAddress: "185.220.101.47", device: "Unknown Device", location: "Moscow, Russia", riskContribution: 55, isFlagged: true, timestamp: new Date(Date.now() - 348 * 60 * 1000) },
  ]);
  console.log("✓ Created behavior events");

  // ── ANOMALIES ─────────────────────────────────────────────
  await db.insert(anomaliesTable).values([
    { userId: chenUser!.id, sessionId: s2!.id, anomalyType: "mass_data_export", description: "User exported 8.4GB of customer PII — 47x above baseline. Isolation Forest score: 0.97", severity: "critical", isolationScore: "0.97", isResolved: false, detectedAt: new Date(Date.now() - 160 * 60 * 1000) },
    { userId: petrovUser!.id, sessionId: s4!.id, anomalyType: "impossible_travel", description: "Login from Moscow 2.5 hours after London login. Impossible travel distance: 2,500km in 2.5h", severity: "critical", isolationScore: "0.99", isResolved: false, detectedAt: new Date(Date.now() - 355 * 60 * 1000) },
    { userId: petrovUser!.id, sessionId: s4!.id, anomalyType: "new_device", description: "Unrecognized device fingerprint. Device not in user's trusted device registry", severity: "critical", isolationScore: "0.96", isResolved: false, detectedAt: new Date(Date.now() - 362 * 60 * 1000) },
    { userId: petrovUser!.id, sessionId: s4!.id, anomalyType: "unknown_ip", description: "Source IP 185.220.101.47 matches Tor exit node in Moscow, Russia. Not in corporate IP whitelist", severity: "critical", isolationScore: "0.98", isResolved: false, detectedAt: new Date(Date.now() - 362 * 60 * 1000) },
    { userId: rodriguezUser!.id, sessionId: s3!.id, anomalyType: "dangerous_command", description: "DROP TABLE customers command intercepted. This would destroy 2.1M customer records", severity: "high", isolationScore: "0.89", isResolved: false, detectedAt: new Date(Date.now() - 75 * 60 * 1000) },
    { userId: rodriguezUser!.id, sessionId: s3!.id, anomalyType: "privilege_abuse", description: "User attempted superuser elevation without authorization. Pattern matches negligent insider behavior", severity: "high", isolationScore: "0.81", isResolved: false, detectedAt: new Date(Date.now() - 65 * 60 * 1000) },
    { userId: chenUser!.id, sessionId: s2!.id, anomalyType: "unusual_time", description: "Session initiated at 02:34 local time. User typically operates 09:00-18:00", severity: "medium", isolationScore: "0.72", isResolved: false, detectedAt: new Date(Date.now() - 180 * 60 * 1000) },
    { userId: users[7]!.id, sessionId: sessions[4]!.id, anomalyType: "peer_deviation", description: "SWIFT access volume 3.2x above peer group average for this week", severity: "medium", isolationScore: "0.65", isResolved: false, detectedAt: new Date(Date.now() - 15 * 60 * 1000) },
  ]);
  console.log("✓ Created anomalies");

  // ── AUDIT LOGS ────────────────────────────────────────────
  const auditEntries = [
    { userId: harrisonUser!.id, username: "j.harrison", device: "CORP-LAPTOP-0892", ipAddress: "10.0.1.45", command: "SELECT * FROM accounts WHERE branch_id = 'LON-001'", riskScore: 12, decision: "allowed", reason: "Normal administrative query within risk threshold" },
    { userId: chenUser!.id, username: "m.chen", device: "CORP-WORKSTATION-0341", ipAddress: "10.0.2.17", command: "SELECT * FROM customers LIMIT 50000", riskScore: 96, decision: "blocked", reason: "Mass customer data export. Risk score 96 exceeds threshold. Session terminated. Incident INC-2024-0847 created." },
    { userId: rodriguezUser!.id, username: "t.rodriguez", device: "CORP-LAPTOP-0156", ipAddress: "10.0.1.88", command: "DROP TABLE customers", riskScore: 78, decision: "blocked", reason: "Dangerous DDL command intercepted. Risk: 78. SOC notified. Break glass procedure available." },
    { userId: rodriguezUser!.id, username: "t.rodriguez", device: "CORP-LAPTOP-0156", ipAddress: "10.0.1.88", command: "TRUNCATE TABLE transaction_log", riskScore: 78, decision: "blocked", reason: "Destructive SQL command. PAM gateway blocked execution. Privilege restricted." },
    { userId: petrovUser!.id, username: "a.petrov", device: "Unknown Device", ipAddress: "185.220.101.47", command: "GET /swift/messages/outbound", riskScore: 99, decision: "blocked", reason: "Compromised account. Impossible travel. Unknown device from Tor exit node. Session terminated. Account locked. Critical incident created." },
    { userId: adminUser!.id, username: "admin", device: "SOC-WORKSTATION-001", ipAddress: "10.0.0.10", command: "LOCK_ACCOUNT a.petrov", riskScore: 5, decision: "allowed", reason: "SOC manager action: emergency account lockdown" },
    { userId: harrisonUser!.id, username: "j.harrison", device: "CORP-LAPTOP-0892", ipAddress: "10.0.1.45", command: "UPDATE accounts SET balance_check_date = NOW() WHERE branch_id = 'LON-001'", riskScore: 10, decision: "allowed", reason: "Routine maintenance query" },
    { userId: users[7]!.id, username: "r.patel", device: "CORP-LAPTOP-0510", ipAddress: "10.0.3.22", command: "POST /swift/messages/MT103", riskScore: 45, decision: "step_up", reason: "SWIFT message requires step-up authentication. Session recorded." },
  ];

  const auditLogs = [];
  for (const entry of auditEntries) {
    const canonical = JSON.stringify(entry);
    const logHash = crypto.createHash("sha256").update(canonical).digest("hex");
    const key = Buffer.from("aegis-q-dilithium-key", "utf8");
    const commit = crypto.createHmac("sha256", key).update(logHash).digest();
    const sig = Buffer.concat([commit, crypto.randomBytes(3261)]);
    auditLogs.push({ ...entry, logHash, dilithiumSignature: sig.toString("hex"), signatureAlgorithm: "ML-DSA-65 (FIPS 204)", signatureValid: true, timestamp: new Date(Date.now() - Math.random() * 4 * 60 * 60 * 1000) });
  }
  await db.insert(auditLogsTable).values(auditLogs);
  console.log("✓ Created audit logs");

  // ── INCIDENTS ─────────────────────────────────────────────
  await db.insert(incidentsTable).values([
    {
      title: "INC-2024-0847: Mass Customer PII Data Export Detected",
      description: "User m.chen exported 8.4GB of customer PII data to unauthorized destination. Risk score 96. Session blocked. Possible malicious insider or account compromise. Immediate forensic investigation required.",
      severity: "critical",
      status: "investigating",
      userId: chenUser!.id,
      username: "m.chen",
      sessionId: s2!.id,
      riskScore: 96,
      syncedToSiem: true,
      siemTicketId: "SPLUNK-INC-2024-0847",
      assignedTo: "s.analyst",
      createdAt: new Date(Date.now() - 155 * 60 * 1000),
      updatedAt: new Date(Date.now() - 120 * 60 * 1000),
    },
    {
      title: "INC-2024-0851: Compromised Account — Impossible Travel + Tor Exit Node",
      description: "Account a.petrov accessed SWIFT gateway from Moscow Tor exit node 2.5 hours after London office login. Classic account compromise indicators. Account locked. SWIFT access denied. Forensic timeline initiated.",
      severity: "critical",
      status: "open",
      userId: petrovUser!.id,
      username: "a.petrov",
      sessionId: s4!.id,
      riskScore: 99,
      syncedToSiem: true,
      siemTicketId: "SPLUNK-INC-2024-0851",
      assignedTo: null,
      createdAt: new Date(Date.now() - 348 * 60 * 1000),
      updatedAt: new Date(Date.now() - 340 * 60 * 1000),
    },
    {
      title: "INC-2024-0853: Negligent DBA — Destructive SQL Commands",
      description: "DBA t.rodriguez executed DROP TABLE customers and TRUNCATE TABLE transaction_log against production database. Commands intercepted by PAM gateway. No data destroyed. Break glass procedure requested for database recovery investigation.",
      severity: "high",
      status: "open",
      userId: rodriguezUser!.id,
      username: "t.rodriguez",
      sessionId: s3!.id,
      riskScore: 78,
      syncedToSiem: false,
      siemTicketId: null,
      assignedTo: "s.analyst",
      createdAt: new Date(Date.now() - 70 * 60 * 1000),
      updatedAt: new Date(Date.now() - 65 * 60 * 1000),
    },
    {
      title: "INC-2024-0839: Elevated SWIFT Volume — Peer Group Deviation",
      description: "r.patel SWIFT message volume 3.2x above weekly peer group average. Step-up authentication enforced. Session under enhanced monitoring. No malicious indicators confirmed.",
      severity: "medium",
      status: "investigating",
      userId: users[7]!.id,
      username: "r.patel",
      sessionId: sessions[4]!.id,
      riskScore: 45,
      syncedToSiem: false,
      siemTicketId: null,
      assignedTo: null,
      createdAt: new Date(Date.now() - 12 * 60 * 1000),
      updatedAt: new Date(Date.now() - 10 * 60 * 1000),
    },
  ]);
  console.log("✓ Created incidents");

  // ── BREAK GLASS ───────────────────────────────────────────
  await db.insert(breakGlassRequestsTable).values([
    {
      requesterId: rodriguezUser!.id,
      requesterName: "t.rodriguez",
      sessionId: s3!.id,
      justification: "Emergency: Need to verify database table integrity after failed DROP TABLE attempt was intercepted. Production database may have partial transaction. Requires DBA emergency access to run VACUUM and ANALYZE.",
      status: "pending",
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      createdAt: new Date(Date.now() - 55 * 60 * 1000),
    },
    {
      requesterId: harrisonUser!.id,
      requesterName: "j.harrison",
      sessionId: s1!.id,
      justification: "Critical payment processing failure in London branch. Need emergency read access to transaction_log for batch reconciliation. Estimated 2-hour window.",
      status: "approved",
      approverId: adminUser!.id,
      approverName: "admin",
      approvedAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
      expiresAt: new Date(Date.now() - 60 * 60 * 1000),
      createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000),
    },
  ]);
  console.log("✓ Created break glass requests");

  // ── PRIVILEGED COMMANDS ───────────────────────────────────
  await db.insert(privilegedCommandsTable).values([
    { userId: rodriguezUser!.id, username: "t.rodriguez", sessionId: s3!.id, command: "DROP TABLE customers", commandType: "sql", riskScore: 95, decision: "blocked", blockReason: "Dangerous DDL: DROP TABLE on production table with 2.1M records", timestamp: new Date(Date.now() - 75 * 60 * 1000) },
    { userId: rodriguezUser!.id, username: "t.rodriguez", sessionId: s3!.id, command: "TRUNCATE TABLE transaction_log", commandType: "sql", riskScore: 88, decision: "blocked", blockReason: "Dangerous DDL: TRUNCATE on audit-critical table", timestamp: new Date(Date.now() - 65 * 60 * 1000) },
    { userId: rodriguezUser!.id, username: "t.rodriguez", sessionId: s3!.id, command: "GRANT ALL ON DATABASE production TO rodriguez_temp", commandType: "sql", riskScore: 65, decision: "requires_approval", blockReason: "High-impact command requires secondary approval", timestamp: new Date(Date.now() - 60 * 60 * 1000) },
    { userId: chenUser!.id, username: "m.chen", sessionId: s2!.id, command: "SELECT * FROM customers LIMIT 50000", commandType: "sql", riskScore: 96, decision: "blocked", blockReason: "Mass customer data export exceeds policy limit (max 1000 rows)", timestamp: new Date(Date.now() - 165 * 60 * 1000) },
    { userId: petrovUser!.id, username: "a.petrov", sessionId: s4!.id, command: "DELETE FROM swift_outbound WHERE status='pending'", commandType: "sql", riskScore: 99, decision: "blocked", blockReason: "Compromised account. All commands blocked. Session terminated.", timestamp: new Date(Date.now() - 350 * 60 * 1000) },
    { userId: harrisonUser!.id, username: "j.harrison", sessionId: s1!.id, command: "SELECT account_id, balance FROM accounts WHERE branch_id = 'LON-001'", commandType: "sql", riskScore: 10, decision: "allowed", blockReason: null, timestamp: new Date(Date.now() - 35 * 60 * 1000) },
    { userId: users[7]!.id, username: "r.patel", sessionId: sessions[4]!.id, command: "POST /swift/api/v2/messages — MT103 payment", commandType: "api", riskScore: 45, decision: "allowed", blockReason: null, timestamp: new Date(Date.now() - 18 * 60 * 1000) },
    { userId: rodriguezUser!.id, username: "t.rodriguez", sessionId: s3!.id, command: "DROP DATABASE staging_backup", commandType: "sql", riskScore: 90, decision: "blocked", blockReason: "Dangerous DDL: DROP DATABASE on production-linked backup", timestamp: new Date(Date.now() - 55 * 60 * 1000) },
  ]);
  console.log("✓ Created privileged commands");

  console.log("\n🛡️  Aegis-Q seed complete!");
  console.log("   Login: admin / password");
  console.log("   Scenarios: j.harrison (risk:12), m.chen (risk:96), t.rodriguez (risk:78), a.petrov (risk:99)");
}

seed().catch(console.error).finally(() => process.exit(0));
