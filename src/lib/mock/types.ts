// Shared domain types for The Bnk mock data layer.

export type AccountType = "checking" | "savings" | "credit" | "investment";
export type AccountStatus = "active" | "frozen" | "closed";

export interface Account {
  id: string;
  accountType: AccountType;
  accountName: string;
  accountNumber: string;
  routingNumber: string;
  balance: number;
  availableBalance: number;
  currency: string;
  status: AccountStatus;
  interestRate?: number;
  openedAt: string;
}

export type TxType = "debit" | "credit" | "transfer" | "payment" | "deposit" | "fee";
export type TxStatus = "pending" | "posted" | "failed";

export interface Transaction {
  id: string;
  accountId: string;
  txType: TxType;
  amount: number; // positive credit, negative debit
  currency: string;
  description: string;
  merchantName?: string;
  category: string;
  status: TxStatus;
  runningBalance?: number;
  createdAt: string;
  flagged?: boolean;
}

export type CardType = "debit" | "credit";
export type CardStatus = "active" | "frozen" | "canceled";

export interface CardControls {
  internationalEnabled: boolean;
  onlineEnabled: boolean;
  atmEnabled: boolean;
  contactlessEnabled: boolean;
}

export interface Card {
  id: string;
  accountId: string;
  cardType: CardType;
  cardNetwork: "visa" | "mastercard";
  nameOnCard: string;
  lastFour: string;
  expiryMonth: number;
  expiryYear: number;
  status: CardStatus;
  isVirtual: boolean;
  spendingLimitMonthly?: number;
  spentThisMonth: number;
  cashbackRate: number;
  gradient: string;
  controls: CardControls;
}

export interface SavingsGoal {
  id: string;
  name: string;
  icon: string;
  targetAmount: number;
  currentAmount: number;
  targetDate?: string;
  category: string;
}

export interface Holding {
  id: string;
  ticker: string;
  name: string;
  assetClass: "equity" | "etf" | "crypto" | "bond";
  shares: number;
  avgCost: number;
  currentPrice: number;
}

export interface Portfolio {
  id: string;
  name: string;
  riskScore: number;
  cash: number;
  holdings: Holding[];
}

export interface Payee {
  id: string;
  name: string;
  category: string;
  accountNumber: string;
  icon: string;
}

export type Frequency = "once" | "weekly" | "monthly";

export interface ScheduledPayment {
  id: string;
  payeeId: string;
  fromAccountId: string;
  amount: number;
  frequency: Frequency;
  nextRunAt: string;
  memo?: string;
  status: "scheduled" | "paid" | "canceled";
}

export interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  bnkTag: string;
  kycStatus: "pending" | "verified" | "rejected";
  kycTier: number;
  avatarColor: string;
  addressLine1?: string;
  city?: string;
  state?: string;
  zipCode?: string;
}

export interface AppState {
  user: UserProfile;
  accounts: Account[];
  transactions: Transaction[];
  cards: Card[];
  savingsGoals: SavingsGoal[];
  portfolio: Portfolio;
  payees: Payee[];
  scheduledPayments: ScheduledPayment[];
}

// ---------- Admin domain ----------

export interface AdminUserRow {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  bnkTag: string;
  kycStatus: "pending" | "verified" | "rejected";
  kycTier: number;
  riskScore: number;
  status: "active" | "suspended";
  accountsCount: number;
  totalBalance: number;
  createdAt: string;
}

export interface KycCase {
  id: string;
  userId: string;
  name: string;
  docType: string;
  submittedAt: string;
  status: "pending" | "approved" | "rejected";
  riskScore: number;
}

export type Severity = "low" | "medium" | "high" | "critical";

export interface FraudAlert {
  id: string;
  userId: string;
  userName: string;
  transactionDesc: string;
  amount: number;
  riskScore: number;
  severity: Severity;
  status: "open" | "reviewing" | "resolved" | "dismissed";
  createdAt: string;
}

export interface Dispute {
  id: string;
  userId: string;
  userName: string;
  transactionDesc: string;
  amount: number;
  reasonCode: string;
  status: "open" | "reviewing" | "resolved" | "denied";
  provisionalCredit: boolean;
  createdAt: string;
}

export interface Role {
  id: string;
  name: string;
  description: string;
  permissions: string[];
  adminsCount: number;
}

export interface AuditEntry {
  id: string;
  actor: string;
  actorType: "admin" | "system" | "user";
  action: string;
  entityType: string;
  entityId: string;
  createdAt: string;
}

export interface AdminState {
  users: AdminUserRow[];
  kycCases: KycCase[];
  fraudAlerts: FraudAlert[];
  disputes: Dispute[];
  roles: Role[];
  auditLog: AuditEntry[];
}
