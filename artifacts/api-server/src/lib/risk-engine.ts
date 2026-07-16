/**
 * Dynamic Risk Engine — Aegis-Q
 * Implements rule-based scoring + Isolation Forest anomaly scoring simulation.
 * Produces risk scores 0–100 with explainable AI feature importance.
 */

export interface RiskContext {
  userId: number;
  sessionId: number;
  ipAddress: string;
  device: string;
  location: string;
  loginHour?: number;
  commandHistory?: string[];
  sqlQueries?: string[];
  dataTransferMB?: number;
  failedLoginAttempts?: number;
  privilegeEscalation?: boolean;
  isKnownDevice?: boolean;
  isKnownLocation?: boolean;
  peersAverageRisk?: number;
}

export interface RiskFeature {
  feature: string;
  weight: number;
  value: string;
}

export interface RiskResult {
  riskScore: number;
  riskLevel: "low" | "medium" | "high" | "critical";
  decision: "allow" | "step_up" | "restrict" | "block";
  reasons: string[];
  featureImportance: RiskFeature[];
  confidence: number;
  anomalyScore: number;
  insiderThreatType: "malicious" | "negligent" | "compromised" | null;
}

const DANGEROUS_SQL_PATTERNS = [
  /DROP\s+(?:TABLE|DATABASE|SCHEMA)/i,
  /TRUNCATE\s+TABLE/i,
  /DELETE\s+FROM.+WHERE\s+1\s*=\s*1/i,
  /DELETE\s+FROM\s+\w+\s*;?\s*$/i,
  /SELECT\s+\*\s+FROM\s+customers/i,
  /EXPORT\s+DATA/i,
];

const DANGEROUS_SHELL_PATTERNS = [
  /iptables\s+-F/i,
  /rm\s+-rf\s+\//i,
  /chmod\s+777/i,
  /\/bin\/bash/i,
  /nc\s+-e/i,
  /curl.*\|.*sh/i,
];

function detectDangerousCommands(commands: string[]): { isDangerous: boolean; reasons: string[] } {
  const reasons: string[] = [];
  for (const cmd of commands) {
    for (const pattern of DANGEROUS_SQL_PATTERNS) {
      if (pattern.test(cmd)) {
        reasons.push(`Dangerous SQL detected: ${cmd.slice(0, 60)}`);
      }
    }
    for (const pattern of DANGEROUS_SHELL_PATTERNS) {
      if (pattern.test(cmd)) {
        reasons.push(`Dangerous shell command: ${cmd.slice(0, 60)}`);
      }
    }
  }
  return { isDangerous: reasons.length > 0, reasons };
}

/** Simulate Isolation Forest anomaly score [0, 1] */
function isolationForestScore(ctx: RiskContext): number {
  // Feature vector for isolation scoring
  const hour = ctx.loginHour ?? new Date().getHours();
  const isOffHours = hour < 6 || hour > 22 ? 1 : 0;
  const isUnknownDevice = ctx.isKnownDevice === false ? 1 : 0;
  const isUnknownLocation = ctx.isKnownLocation === false ? 1 : 0;
  const hasLargeTx = (ctx.dataTransferMB ?? 0) > 500 ? 1 : 0;
  const hasManyFailures = (ctx.failedLoginAttempts ?? 0) > 3 ? 1 : 0;
  const hasPrivEsc = ctx.privilegeEscalation ? 1 : 0;

  // Simple linear combination simulating anomaly isolation depth
  const rawScore =
    (isOffHours * 0.2 +
      isUnknownDevice * 0.3 +
      isUnknownLocation * 0.25 +
      hasLargeTx * 0.15 +
      hasManyFailures * 0.2 +
      hasPrivEsc * 0.3) /
    1.4;

  // Add small noise to simulate stochastic tree paths
  const noise = (Math.random() - 0.5) * 0.05;
  return Math.max(0, Math.min(1, rawScore + noise));
}

/** Classify insider threat type */
function classifyInsiderThreat(ctx: RiskContext, score: number): "malicious" | "negligent" | "compromised" | null {
  if (score < 40) return null;

  const commands = [...(ctx.commandHistory ?? []), ...(ctx.sqlQueries ?? [])];
  const hasDangerous = detectDangerousCommands(commands).isDangerous;
  const isUnknown = ctx.isKnownDevice === false || ctx.isKnownLocation === false;
  const hasMassExport = (ctx.dataTransferMB ?? 0) > 1000;

  if (isUnknown && (ctx.failedLoginAttempts ?? 0) > 2) return "compromised";
  if (hasMassExport || hasDangerous) return "malicious";
  if (score < 70 && ((ctx.failedLoginAttempts ?? 0) > 1 || ctx.privilegeEscalation)) return "negligent";
  if (score >= 90) return isUnknown ? "compromised" : "malicious";

  return null;
}

export function evaluateRisk(ctx: RiskContext): RiskResult {
  let score = 0;
  const reasons: string[] = [];
  const features: RiskFeature[] = [];

  // Feature: Login hour
  const hour = ctx.loginHour ?? new Date().getHours();
  const isOffHours = hour < 6 || hour > 22;
  if (isOffHours) {
    score += 15;
    reasons.push("Login outside business hours");
    features.push({ feature: "Login Time", weight: 0.65, value: `${hour}:00 (off-hours)` });
  } else {
    features.push({ feature: "Login Time", weight: 0.05, value: `${hour}:00 (normal)` });
  }

  // Feature: Unknown device
  if (ctx.isKnownDevice === false) {
    score += 20;
    reasons.push("New or unknown device");
    features.push({ feature: "Device Fingerprint", weight: 0.8, value: "Unknown device" });
  } else {
    features.push({ feature: "Device Fingerprint", weight: 0.02, value: "Trusted device" });
  }

  // Feature: Unknown location / impossible travel
  if (ctx.isKnownLocation === false) {
    score += 25;
    reasons.push("Unknown geographic location");
    features.push({ feature: "Geographic Location", weight: 0.85, value: ctx.location });
  } else {
    features.push({ feature: "Geographic Location", weight: 0.03, value: ctx.location });
  }

  // Feature: Data transfer volume
  const transferMB = ctx.dataTransferMB ?? 0;
  if (transferMB > 5000) {
    score += 35;
    reasons.push(`Massive data export: ${transferMB.toFixed(0)}MB`);
    features.push({ feature: "Data Transfer Volume", weight: 0.95, value: `${transferMB.toFixed(0)}MB` });
  } else if (transferMB > 1000) {
    score += 25;
    reasons.push(`Large data transfer: ${transferMB.toFixed(0)}MB`);
    features.push({ feature: "Data Transfer Volume", weight: 0.75, value: `${transferMB.toFixed(0)}MB` });
  } else if (transferMB > 100) {
    score += 5;
    features.push({ feature: "Data Transfer Volume", weight: 0.15, value: `${transferMB.toFixed(0)}MB` });
  } else {
    features.push({ feature: "Data Transfer Volume", weight: 0.02, value: `${transferMB.toFixed(0)}MB` });
  }

  // Feature: Failed login attempts
  const failedLogins = ctx.failedLoginAttempts ?? 0;
  if (failedLogins >= 5) {
    score += 20;
    reasons.push(`${failedLogins} failed login attempts`);
    features.push({ feature: "Failed Login Attempts", weight: 0.7, value: `${failedLogins} failures` });
  } else if (failedLogins > 0) {
    score += failedLogins * 3;
    features.push({ feature: "Failed Login Attempts", weight: 0.2, value: `${failedLogins} failures` });
  } else {
    features.push({ feature: "Failed Login Attempts", weight: 0.01, value: "None" });
  }

  // Feature: Privilege escalation
  if (ctx.privilegeEscalation) {
    score += 20;
    reasons.push("Privilege escalation detected");
    features.push({ feature: "Privilege Escalation", weight: 0.8, value: "Escalation detected" });
  } else {
    features.push({ feature: "Privilege Escalation", weight: 0.01, value: "None" });
  }

  // Feature: Dangerous commands
  const allCommands = [...(ctx.commandHistory ?? []), ...(ctx.sqlQueries ?? [])];
  if (allCommands.length > 0) {
    const { isDangerous, reasons: cmdReasons } = detectDangerousCommands(allCommands);
    if (isDangerous) {
      score += 30;
      reasons.push(...cmdReasons.slice(0, 2));
      features.push({ feature: "Command History", weight: 0.9, value: "Dangerous commands detected" });
    } else {
      features.push({ feature: "Command History", weight: 0.05, value: `${allCommands.length} commands (clean)` });
    }
  }

  // Peer deviation
  const peerRisk = ctx.peersAverageRisk ?? 20;
  const deviation = Math.max(0, score - peerRisk);
  if (deviation > 30) {
    reasons.push(`Significant deviation from peer group (avg: ${peerRisk})`);
    features.push({ feature: "Peer Group Behaviour", weight: 0.55, value: `${deviation.toFixed(0)} above peers` });
  } else {
    features.push({ feature: "Peer Group Behaviour", weight: 0.04, value: `Within ${deviation.toFixed(0)} of peers` });
  }

  // Isolation Forest score (anomaly detection)
  const anomalyScore = isolationForestScore(ctx);
  score = Math.min(100, Math.round(score + anomalyScore * 15));

  // Classify risk level and decision
  let riskLevel: RiskResult["riskLevel"];
  let decision: RiskResult["decision"];

  if (score <= 30) {
    riskLevel = "low";
    decision = "allow";
  } else if (score <= 70) {
    riskLevel = "medium";
    decision = "step_up";
    if (reasons.length === 0) reasons.push("Moderate risk indicators detected");
  } else if (score <= 89) {
    riskLevel = "high";
    decision = "restrict";
    reasons.push("SOC notification sent");
  } else {
    riskLevel = "critical";
    decision = "block";
    reasons.push("Session terminated", "Incident created", "Account locked");
  }

  const insiderThreatType = classifyInsiderThreat(ctx, score);
  const confidence = 0.75 + anomalyScore * 0.2;
  features.sort((a, b) => b.weight - a.weight);

  return {
    riskScore: score,
    riskLevel,
    decision,
    reasons,
    featureImportance: features,
    confidence: Math.min(0.99, confidence),
    anomalyScore,
    insiderThreatType,
  };
}
