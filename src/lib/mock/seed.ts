import type {
  Account,
  AppState,
  Card,
  Payee,
  Portfolio,
  SavingsGoal,
  ScheduledPayment,
  Transaction,
  UserProfile,
} from "./types";

export function uid(prefix = "id"): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function daysAgo(n: number, hour = 12): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hour, Math.floor(Math.random() * 59), 0, 0);
  return d.toISOString();
}

function daysAhead(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString();
}

const CARD_GRADIENTS = [
  "linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)",
  "linear-gradient(135deg, #0f172a 0%, #334155 100%)",
  "linear-gradient(135deg, #7c3aed 0%, #db2777 100%)",
  "linear-gradient(135deg, #0891b2 0%, #4f46e5 100%)",
];

interface MerchantSpec {
  name: string;
  category: string;
  min: number;
  max: number;
}

const MERCHANTS: MerchantSpec[] = [
  { name: "Whole Foods Market", category: "Groceries", min: 24, max: 180 },
  { name: "Shell", category: "Gas", min: 32, max: 78 },
  { name: "Amazon", category: "Shopping", min: 12, max: 240 },
  { name: "Netflix", category: "Entertainment", min: 15, max: 23 },
  { name: "Spotify", category: "Entertainment", min: 10, max: 17 },
  { name: "Starbucks", category: "Dining", min: 5, max: 19 },
  { name: "Uber", category: "Transport", min: 8, max: 44 },
  { name: "Delta Air Lines", category: "Travel", min: 180, max: 640 },
  { name: "Apple", category: "Shopping", min: 0.99, max: 129 },
  { name: "Chipotle", category: "Dining", min: 11, max: 32 },
  { name: "CVS Pharmacy", category: "Health", min: 6, max: 74 },
  { name: "Comcast Xfinity", category: "Utilities", min: 60, max: 120 },
  { name: "Trader Joe's", category: "Groceries", min: 18, max: 96 },
  { name: "The Home Depot", category: "Home", min: 22, max: 310 },
];

function money(min: number, max: number): number {
  return Math.round((min + Math.random() * (max - min)) * 100) / 100;
}

function buildTransactions(checkingId: string, savingsId: string, startingBalance: number): Transaction[] {
  const txs: Transaction[] = [];
  let balance = startingBalance;

  // Chronological from 75 days ago to now.
  for (let day = 75; day >= 0; day--) {
    // Payroll deposit twice a month.
    if (day % 15 === 0 && day !== 0) {
      const pay = 4200;
      balance += pay;
      txs.push({
        id: uid("tx"),
        accountId: checkingId,
        txType: "deposit",
        amount: pay,
        currency: "USD",
        description: "Payroll — Northwind Corp",
        merchantName: "Northwind Corp",
        category: "Income",
        status: "posted",
        runningBalance: balance,
        createdAt: daysAgo(day, 9),
      });
    }

    // 0-3 spends per day.
    const spends = Math.floor(Math.random() * 3) + (day % 3 === 0 ? 1 : 0);
    for (let s = 0; s < spends; s++) {
      const m = MERCHANTS[Math.floor(Math.random() * MERCHANTS.length)];
      const amt = -money(m.min, m.max);
      balance += amt;
      txs.push({
        id: uid("tx"),
        accountId: checkingId,
        txType: m.category === "Utilities" ? "payment" : "debit",
        amount: amt,
        currency: "USD",
        description: m.name,
        merchantName: m.name,
        category: m.category,
        status: day === 0 && s === 0 ? "pending" : "posted",
        runningBalance: balance,
        createdAt: daysAgo(day),
        flagged: m.name === "Delta Air Lines" && amt < -500 && day < 5,
      });
    }

    // Weekly automatic savings transfer.
    if (day % 7 === 0 && day !== 0) {
      const amt = 250;
      balance -= amt;
      txs.push({
        id: uid("tx"),
        accountId: checkingId,
        txType: "transfer",
        amount: -amt,
        currency: "USD",
        description: "Transfer to Savings",
        category: "Transfer",
        status: "posted",
        runningBalance: balance,
        createdAt: daysAgo(day, 6),
      });
      txs.push({
        id: uid("tx"),
        accountId: savingsId,
        txType: "transfer",
        amount: amt,
        currency: "USD",
        description: "Transfer from Checking",
        category: "Transfer",
        status: "posted",
        createdAt: daysAgo(day, 6),
      });
    }
  }

  return txs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function createAppState(user: UserProfile, opts?: { rich?: boolean }): AppState {
  const rich = opts?.rich ?? true;

  const checkingId = uid("acct");
  const savingsId = uid("acct");
  const creditId = uid("acct");

  const checking: Account = {
    id: checkingId,
    accountType: "checking",
    accountName: "Everyday Checking",
    accountNumber: "4021" + Math.floor(1000000 + Math.random() * 8999999),
    routingNumber: "021000021",
    balance: rich ? 12480.55 : 0,
    availableBalance: rich ? 12230.55 : 0,
    currency: "USD",
    status: "active",
    openedAt: daysAgo(rich ? 400 : 0),
  };

  const savings: Account = {
    id: savingsId,
    accountType: "savings",
    accountName: "High-Yield Savings",
    accountNumber: "4022" + Math.floor(1000000 + Math.random() * 8999999),
    routingNumber: "021000021",
    balance: rich ? 28750.0 : 0,
    availableBalance: rich ? 28750.0 : 0,
    currency: "USD",
    status: "active",
    interestRate: 0.0425,
    openedAt: daysAgo(rich ? 400 : 0),
  };

  const accounts: Account[] = [checking, savings];
  let transactions: Transaction[] = [];
  const cards: Card[] = [];
  let savingsGoals: SavingsGoal[] = [];
  let payees: Payee[] = [];
  let scheduledPayments: ScheduledPayment[] = [];
  let portfolio: Portfolio = { id: uid("pf"), name: "Growth Portfolio", riskScore: 6, cash: 0, holdings: [] };

  if (rich) {
    const credit: Account = {
      id: creditId,
      accountType: "credit",
      accountName: "Sapphire Credit Card",
      accountNumber: "4470" + Math.floor(1000000 + Math.random() * 8999999),
      routingNumber: "021000021",
      balance: -1284.32,
      availableBalance: 8715.68,
      currency: "USD",
      status: "active",
      openedAt: daysAgo(300),
    };
    accounts.push(credit);

    transactions = buildTransactions(checkingId, savingsId, 9800);

    cards.push(
      {
        id: uid("card"),
        accountId: checkingId,
        cardType: "debit",
        cardNetwork: "visa",
        nameOnCard: `${user.firstName} ${user.lastName}`.toUpperCase(),
        lastFour: "4021",
        expiryMonth: 8,
        expiryYear: 2028,
        status: "active",
        isVirtual: false,
        spentThisMonth: 1840.23,
        cashbackRate: 1,
        gradient: CARD_GRADIENTS[0],
        controls: { internationalEnabled: true, onlineEnabled: true, atmEnabled: true, contactlessEnabled: true },
      },
      {
        id: uid("card"),
        accountId: creditId,
        cardType: "credit",
        cardNetwork: "mastercard",
        nameOnCard: `${user.firstName} ${user.lastName}`.toUpperCase(),
        lastFour: "4470",
        expiryMonth: 3,
        expiryYear: 2027,
        status: "active",
        isVirtual: false,
        spendingLimitMonthly: 5000,
        spentThisMonth: 1284.32,
        cashbackRate: 2,
        gradient: CARD_GRADIENTS[2],
        controls: { internationalEnabled: false, onlineEnabled: true, atmEnabled: false, contactlessEnabled: true },
      },
      {
        id: uid("card"),
        accountId: checkingId,
        cardType: "debit",
        cardNetwork: "visa",
        nameOnCard: `${user.firstName} ${user.lastName}`.toUpperCase(),
        lastFour: "9932",
        expiryMonth: 11,
        expiryYear: 2026,
        status: "active",
        isVirtual: true,
        spendingLimitMonthly: 500,
        spentThisMonth: 62.5,
        cashbackRate: 1,
        gradient: CARD_GRADIENTS[3],
        controls: { internationalEnabled: false, onlineEnabled: true, atmEnabled: false, contactlessEnabled: false },
      },
    );

    savingsGoals = [
      { id: uid("goal"), name: "Emergency Fund", icon: "shield", targetAmount: 15000, currentAmount: 11200, targetDate: daysAhead(120), category: "Safety" },
      { id: uid("goal"), name: "Japan Trip", icon: "plane", targetAmount: 6000, currentAmount: 2450, targetDate: daysAhead(210), category: "Travel" },
      { id: uid("goal"), name: "New MacBook", icon: "laptop", targetAmount: 2500, currentAmount: 1875, targetDate: daysAhead(60), category: "Tech" },
    ];

    payees = [
      { id: uid("payee"), name: "Pacific Gas & Electric", category: "Utilities", accountNumber: "PGE-882301", icon: "bolt" },
      { id: uid("payee"), name: "Comcast Xfinity", category: "Internet", accountNumber: "XFN-104552", icon: "wifi" },
      { id: uid("payee"), name: "State Farm Insurance", category: "Insurance", accountNumber: "SF-773120", icon: "umbrella" },
      { id: uid("payee"), name: "Sallie Mae", category: "Loans", accountNumber: "SM-559021", icon: "graduation" },
    ];

    scheduledPayments = [
      { id: uid("pay"), payeeId: payees[0].id, fromAccountId: checkingId, amount: 142.5, frequency: "monthly", nextRunAt: daysAhead(8), memo: "Electric bill", status: "scheduled" },
      { id: uid("pay"), payeeId: payees[1].id, fromAccountId: checkingId, amount: 89.99, frequency: "monthly", nextRunAt: daysAhead(14), memo: "Internet", status: "scheduled" },
      { id: uid("pay"), payeeId: payees[3].id, fromAccountId: checkingId, amount: 320.0, frequency: "monthly", nextRunAt: daysAhead(21), memo: "Student loan", status: "scheduled" },
    ];

    portfolio = {
      id: uid("pf"),
      name: "Growth Portfolio",
      riskScore: 6,
      cash: 1240.0,
      holdings: [
        { id: uid("h"), ticker: "VTI", name: "Vanguard Total Market ETF", assetClass: "etf", shares: 42.5, avgCost: 210.4, currentPrice: 268.12 },
        { id: uid("h"), ticker: "AAPL", name: "Apple Inc.", assetClass: "equity", shares: 30, avgCost: 165.2, currentPrice: 227.48 },
        { id: uid("h"), ticker: "NVDA", name: "NVIDIA Corp.", assetClass: "equity", shares: 25, avgCost: 88.6, currentPrice: 132.9 },
        { id: uid("h"), ticker: "MSFT", name: "Microsoft Corp.", assetClass: "equity", shares: 12, avgCost: 340.1, currentPrice: 430.55 },
        { id: uid("h"), ticker: "BND", name: "Vanguard Total Bond ETF", assetClass: "bond", shares: 60, avgCost: 72.3, currentPrice: 73.9 },
        { id: uid("h"), ticker: "BTC", name: "Bitcoin", assetClass: "crypto", shares: 0.15, avgCost: 41200, currentPrice: 68400 },
      ],
    };
  }

  return { user, accounts, transactions, cards, savingsGoals, portfolio, payees, scheduledPayments };
}

const AVATAR_COLORS = ["#4f46e5", "#7c3aed", "#0891b2", "#db2777", "#ea580c", "#059669"];

export function makeUser(input: { firstName: string; lastName: string; email: string }): UserProfile {
  return {
    id: uid("user"),
    firstName: input.firstName,
    lastName: input.lastName,
    email: input.email,
    bnkTag: `${input.firstName.toLowerCase()}${Math.floor(10 + Math.random() * 89)}`,
    kycStatus: "verified",
    kycTier: 2,
    avatarColor: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
    phone: "+1 (415) 555-0142",
    addressLine1: "500 Market Street",
    city: "San Francisco",
    state: "CA",
    zipCode: "94105",
  };
}

export const DEMO_USER: UserProfile = {
  id: "user_demo",
  firstName: "Alex",
  lastName: "Morgan",
  email: "alex@thebnk.com",
  bnkTag: "alexm",
  kycStatus: "verified",
  kycTier: 2,
  avatarColor: "#4f46e5",
  phone: "+1 (415) 555-0142",
  addressLine1: "500 Market Street",
  city: "San Francisco",
  state: "CA",
  zipCode: "94105",
};

export function createDemoState(): AppState {
  return createAppState(DEMO_USER, { rich: true });
}
