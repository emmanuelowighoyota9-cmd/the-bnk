import type {
  AdminState,
  AdminUserRow,
  AuditEntry,
  Dispute,
  FraudAlert,
  KycCase,
  Role,
} from "./types";
import { uid } from "./seed";

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(9 + Math.floor(Math.random() * 9), Math.floor(Math.random() * 59), 0, 0);
  return d.toISOString();
}

const FIRST = ["Jordan", "Taylor", "Casey", "Morgan", "Riley", "Avery", "Quinn", "Sam", "Jamie", "Drew", "Skyler", "Reese", "Devon", "Harper", "Rowan", "Elliot", "Parker", "Emerson", "Kai", "Noor"];
const LAST = ["Chen", "Patel", "Garcia", "Nguyen", "Kim", "Rossi", "Okafor", "Silva", "Haddad", "Novak", "Ivanov", "Sato", "Dubois", "Meyer", "Costa", "Ali", "Weber", "Lopez", "Brooks", "Reed"];
const KYC_STATUS: AdminUserRow["kycStatus"][] = ["verified", "verified", "verified", "pending", "pending", "rejected"];

function makeUsers(n: number): AdminUserRow[] {
  const rows: AdminUserRow[] = [];
  for (let i = 0; i < n; i++) {
    const first = FIRST[i % FIRST.length];
    const last = LAST[(i * 3) % LAST.length];
    const kyc = KYC_STATUS[i % KYC_STATUS.length];
    const risk = Math.floor(Math.random() * 100);
    rows.push({
      id: uid("u"),
      firstName: first,
      lastName: last,
      email: `${first.toLowerCase()}.${last.toLowerCase()}${i}@example.com`,
      bnkTag: `${first.toLowerCase()}${i}`,
      kycStatus: kyc,
      kycTier: kyc === "verified" ? 2 : kyc === "pending" ? 1 : 0,
      riskScore: risk,
      status: risk > 88 ? "suspended" : "active",
      accountsCount: 1 + (i % 3),
      totalBalance: Math.round((500 + Math.random() * 90000) * 100) / 100,
      createdAt: daysAgo(Math.floor(Math.random() * 400)),
    });
  }
  // Add the demo customer at the top.
  rows.unshift({
    id: "user_demo",
    firstName: "Alex",
    lastName: "Morgan",
    email: "alex@thebnk.com",
    bnkTag: "alexm",
    kycStatus: "verified",
    kycTier: 2,
    riskScore: 12,
    status: "active",
    accountsCount: 3,
    totalBalance: 39946.23,
    createdAt: daysAgo(400),
  });
  return rows;
}

function makeKyc(users: AdminUserRow[]): KycCase[] {
  return users
    .filter((u) => u.kycStatus === "pending")
    .map((u) => ({
      id: uid("kyc"),
      userId: u.id,
      name: `${u.firstName} ${u.lastName}`,
      docType: Math.random() > 0.5 ? "Passport" : "Driver's License",
      submittedAt: daysAgo(Math.floor(Math.random() * 6)),
      status: "pending" as const,
      riskScore: u.riskScore,
    }));
}

function makeFraud(users: AdminUserRow[]): FraudAlert[] {
  const descs = [
    "High-value international purchase — Delta Air Lines",
    "5 rapid transactions in 3 minutes",
    "Login from new device in another country",
    "ATM withdrawal exceeds daily limit",
    "Card-not-present charge — electronics",
    "Velocity spike vs. 90-day average",
  ];
  const sev: FraudAlert["severity"][] = ["low", "medium", "high", "critical"];
  return Array.from({ length: 8 }).map((_, i) => {
    const u = users[(i * 5 + 1) % users.length];
    return {
      id: uid("fr"),
      userId: u.id,
      userName: `${u.firstName} ${u.lastName}`,
      transactionDesc: descs[i % descs.length],
      amount: Math.round((80 + Math.random() * 3200) * 100) / 100,
      riskScore: 60 + Math.floor(Math.random() * 40),
      severity: sev[i % sev.length],
      status: i < 4 ? "open" : i < 6 ? "reviewing" : "resolved",
      createdAt: daysAgo(Math.floor(Math.random() * 10)),
    };
  });
}

function makeDisputes(users: AdminUserRow[]): Dispute[] {
  const reasons = ["Unauthorized charge", "Item not received", "Duplicate charge", "Incorrect amount", "Canceled subscription"];
  const descs = ["Amazon", "Delta Air Lines", "Netflix", "The Home Depot", "Uber"];
  return Array.from({ length: 6 }).map((_, i) => {
    const u = users[(i * 7 + 2) % users.length];
    return {
      id: uid("dp"),
      userId: u.id,
      userName: `${u.firstName} ${u.lastName}`,
      transactionDesc: descs[i % descs.length],
      amount: Math.round((20 + Math.random() * 900) * 100) / 100,
      reasonCode: reasons[i % reasons.length],
      status: i < 3 ? "open" : i < 5 ? "reviewing" : "resolved",
      provisionalCredit: i % 2 === 0,
      createdAt: daysAgo(Math.floor(Math.random() * 14)),
    };
  });
}

const ROLES: Role[] = [
  {
    id: uid("role"),
    name: "Super Admin",
    description: "Full platform access including role and system configuration.",
    permissions: ["users:read", "users:write", "kyc:review", "fraud:review", "disputes:resolve", "roles:manage", "audit:read", "system:config"],
    adminsCount: 2,
  },
  {
    id: uid("role"),
    name: "Compliance Officer",
    description: "Reviews KYC submissions and manages regulatory workflows.",
    permissions: ["users:read", "kyc:review", "audit:read"],
    adminsCount: 4,
  },
  {
    id: uid("role"),
    name: "Fraud Analyst",
    description: "Investigates fraud alerts and manages risk rules.",
    permissions: ["users:read", "fraud:review", "fraud:rules", "audit:read"],
    adminsCount: 5,
  },
  {
    id: uid("role"),
    name: "Support Agent",
    description: "Handles customer disputes and account inquiries.",
    permissions: ["users:read", "disputes:resolve"],
    adminsCount: 9,
  },
];

function makeAudit(): AuditEntry[] {
  const entries: Array<Omit<AuditEntry, "id" | "createdAt">> = [
    { actor: "sarah.ops@thebnk.com", actorType: "admin", action: "approved_kyc", entityType: "KYCDocument", entityId: "kyc_8821" },
    { actor: "system", actorType: "system", action: "fraud_rule_triggered", entityType: "FraudAlert", entityId: "fr_4410" },
    { actor: "mike.fraud@thebnk.com", actorType: "admin", action: "suspended_account", entityType: "User", entityId: "u_9930" },
    { actor: "alex@thebnk.com", actorType: "user", action: "transfer_created", entityType: "Transaction", entityId: "tx_1201" },
    { actor: "sarah.ops@thebnk.com", actorType: "admin", action: "resolved_dispute", entityType: "Dispute", entityId: "dp_5521" },
    { actor: "system", actorType: "system", action: "interest_accrued", entityType: "Account", entityId: "acct_2201" },
    { actor: "admin@thebnk.com", actorType: "admin", action: "updated_role", entityType: "Role", entityId: "role_super" },
    { actor: "mike.fraud@thebnk.com", actorType: "admin", action: "dismissed_alert", entityType: "FraudAlert", entityId: "fr_2210" },
    { actor: "system", actorType: "system", action: "scheduled_payment_ran", entityType: "ScheduledPayment", entityId: "pay_7781" },
    { actor: "alex@thebnk.com", actorType: "user", action: "card_frozen", entityType: "Card", entityId: "card_4470" },
  ];
  return entries.map((e, i) => ({ ...e, id: uid("audit"), createdAt: daysAgo(i * 0.4) }));
}

export function createAdminState(): AdminState {
  const users = makeUsers(40);
  return {
    users,
    kycCases: makeKyc(users),
    fraudAlerts: makeFraud(users),
    disputes: makeDisputes(users),
    roles: ROLES,
    auditLog: makeAudit(),
  };
}
