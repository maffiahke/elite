var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/data/defaults.ts
var PUBLIC_SETTINGS, INITIAL_CHAT_MESSAGES, now, INITIAL_TOURNAMENTS;
var init_defaults = __esm({
  "src/data/defaults.ts"() {
    PUBLIC_SETTINGS = {
      site_name: "EliteFX",
      conversion_rate: 129,
      default_currency: "KES",
      // USD base limits (admin-configurable); KES values are derived via conversion_rate
      min_deposit_usd: 2,
      max_deposit_usd: 800,
      min_withdrawal_usd: 1,
      max_withdrawal_usd: 1200,
      min_deposit_kes: 258,
      max_deposit_kes: 103200,
      min_withdrawal_kes: 129,
      max_withdrawal_kes: 154800,
      min_stake_kes: 645,
      max_stake_kes: 5e4,
      payout_multiplier: 1.8,
      demo_payout_multiplier: 1.8,
      trade_duration_seconds: 10,
      candle_duration_seconds: 60,
      demo_starting_balance: 1e3,
      show_currency_switcher: true,
      referral_enabled: true,
      referral_l1_percent: 15,
      referral_l2_percent: 10,
      referral_l3_percent: 5,
      min_referral_withdrawal_kes: 100,
      deposit_bonus_enabled: true,
      deposit_bonus_percent: 100,
      welcome_bonus_enabled: true,
      welcome_bonus_percent: 50,
      welcome_bonus_min_deposit_kes: 300,
      winning_toast_enabled: false,
      mpesa_enabled: true,
      tigopesa_enabled: true,
      tigopesa_paybill: "67994237",
      tigopesa_name: "Tigo Pesa",
      airtel_enabled: true,
      airtel_paybill: "324669425",
      airtel_name: "Airtel",
      nowpayments_enabled: true,
      crypto_wallet_btc: "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh",
      crypto_wallet_usdt: "TXYZopYRdj2D9XRtbG411XZZ3kM5VkAeBf",
      crypto_wallet_eth: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
      crypto_wallet_sol: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
      crypto_wallet_ltc: "ltc1q48z2x7l2z7v80w3x3h3f6v3s5d0y8n6x4e2j9a",
      withdrawal_processing_message: "Your withdrawal is being processed. Funds will be sent to your registered M-Pesa number within 24 hours.",
      withdrawal_receipt_prefix: "WD",
      buy_button_label: "BUY",
      sell_button_label: "SELL",
      promo_codes: [
        { code: "WELCOME50", amount_kes: 500, active: true },
        { code: "ELITE100", amount_kes: 1e3, active: true },
        { code: "MARKETPRO100", amount_kes: 1e3, active: true },
        { code: "BONUS200", amount_kes: 2e3, active: true }
      ],
      how_to_trade_steps: [
        {
          step: 1,
          title: "Instant Funding",
          body: "Top up your account in seconds using M-Pesa."
        },
        {
          step: 2,
          title: "Pick Your Forecast",
          body: "Predict where the price will be after the trade window closes."
        },
        {
          step: 3,
          title: "Enter Your Trade",
          body: "Select your stake and click BUY or SELL."
        },
        {
          step: 4,
          title: "Wait for Processing",
          body: "Your trade is locked for the trade duration."
        },
        {
          step: 5,
          title: "Claim Your Payout",
          body: "Winnings credited to your balance instantly on win."
        },
        {
          step: 6,
          title: "Support",
          body: "Submit a ticket from your dashboard if you need help."
        }
      ]
    };
    INITIAL_CHAT_MESSAGES = [
      {
        id: "sys-1",
        user_id: null,
        username: "System",
        message: "System: Obuya has successfully withdrawn $ 82.56. Congratulations! \u2705",
        type: "system_simulated",
        created_at: new Date(Date.now() - 42e4).toISOString()
      },
      {
        id: "chat-1",
        user_id: "sim-1",
        username: "Kamau254",
        message: "EUR/USD looking clean on the 1m candles right now.",
        type: "user",
        created_at: new Date(Date.now() - 36e4).toISOString()
      },
      {
        id: "sys-2",
        user_id: null,
        username: "System",
        message: "System: Mutua has successfully withdrawn $ 7.36. Congratulations! \u2705",
        type: "system_simulated",
        created_at: new Date(Date.now() - 28e4).toISOString()
      },
      {
        id: "chat-2",
        user_id: "sim-2",
        username: "Wanjiku_FX",
        message: "Just hit 3 consecutive BUY wins using the AI Scanner signal!",
        type: "user",
        created_at: new Date(Date.now() - 18e4).toISOString()
      },
      {
        id: "chat-3",
        user_id: "sim-3",
        username: "OtienoTrade",
        message: "M-Pesa deposit landed in 4 seconds, ready for the evening session.",
        type: "user",
        created_at: new Date(Date.now() - 9e4).toISOString()
      }
    ];
    now = Date.now();
    INITIAL_TOURNAMENTS = [
      {
        id: "tour-nairobi-sprint",
        name: "Nairobi 24H Sprint",
        description: "Trade EUR/USD, BTC/USD, or Gold to grow your tournament stack highest before the timer closes.",
        status: "active",
        prize_fund: 5e4,
        starting_balance: 1e3,
        participation_fee: 0,
        participant_count: 148,
        joined: false,
        starts_at: new Date(now - 3600 * 1e3 * 6).toISOString(),
        ends_at: new Date(now + 3600 * 1e3 * 18).toISOString(),
        leaderboard: [
          { username: "Kamau254", country_code: "ke", balance_usd: 4820.5, trades: 28 },
          { username: "Wanjiku_FX", country_code: "ke", balance_usd: 3915, trades: 21 },
          { username: "OtienoTrade", country_code: "ke", balance_usd: 3140.25, trades: 19 },
          { username: "ChebetPro", country_code: "ke", balance_usd: 2680, trades: 15 }
        ]
      },
      {
        id: "tour-weekend-cup",
        name: "East Africa Weekend Cup",
        description: "High-stakes weekend challenge open to all registered EliteFX traders.",
        status: "upcoming",
        prize_fund: 15e4,
        starting_balance: 2500,
        participation_fee: 500,
        participant_count: 64,
        joined: false,
        starts_at: new Date(now + 3600 * 1e3 * 24).toISOString(),
        ends_at: new Date(now + 3600 * 1e3 * 72).toISOString(),
        leaderboard: []
      },
      {
        id: "tour-flash-challenge",
        name: "Flash Scalp Arena",
        description: "Completed 12-hour rapid execution tournament.",
        status: "ended",
        prize_fund: 25e3,
        starting_balance: 1e3,
        participation_fee: 0,
        participant_count: 215,
        joined: false,
        starts_at: new Date(now - 3600 * 1e3 * 48).toISOString(),
        ends_at: new Date(now - 3600 * 1e3 * 12).toISOString(),
        leaderboard: [
          { username: "Brian O.", country_code: "ke", balance_usd: 6420, trades: 37 },
          { username: "Mercy N.", country_code: "ke", balance_usd: 5110.4, trades: 31 },
          { username: "Samuel O.", country_code: "ke", balance_usd: 4490, trades: 26 }
        ]
      }
    ];
  }
});

// src/data/adminSeed.ts
function defaultAdminCredentials() {
  return { username: "admin", password: "admin123" };
}
function buildAdminData() {
  return {
    users: [],
    txns: [],
    settings: JSON.parse(JSON.stringify(PUBLIC_SETTINGS)),
    admin: defaultAdminCredentials()
  };
}
function normalizeSettings(settings) {
  const merged = { ...PUBLIC_SETTINGS, ...settings };
  if (merged.min_deposit_usd === void 0) {
    const r = merged.conversion_rate || 129;
    merged.min_deposit_usd = Math.round(merged.min_deposit_kes / r * 100) / 100;
    merged.max_deposit_usd = Math.round(merged.max_deposit_kes / r * 100) / 100;
    merged.min_withdrawal_usd = Math.round(merged.min_withdrawal_kes / r * 100) / 100;
    merged.max_withdrawal_usd = Math.round(merged.max_withdrawal_kes / r * 100) / 100;
  }
  return merged;
}
function normalizeAdminData(raw) {
  const base = buildAdminData();
  return {
    users: Array.isArray(raw.users) ? raw.users : base.users,
    txns: Array.isArray(raw.txns) ? raw.txns : base.txns,
    settings: raw.settings ? normalizeSettings(raw.settings) : base.settings,
    admin: raw.admin && raw.admin.username ? raw.admin : base.admin
  };
}
var init_adminSeed = __esm({
  "src/data/adminSeed.ts"() {
    init_defaults();
  }
});

// server/db.ts
var db_exports = {};
__export(db_exports, {
  creditMpesaWallet: () => creditMpesaWallet,
  deleteUser: () => deleteUser,
  deleteUserAppState: () => deleteUserAppState,
  findFeedUser: () => findFeedUser,
  findUserById: () => findUserById,
  findUserByPhone: () => findUserByPhone,
  getAdminState: () => getAdminState,
  getEmailConfig: () => getEmailConfig,
  getEmailConfigStatus: () => getEmailConfigStatus,
  getFcmConfig: () => getFcmConfig,
  getFcmConfigStatus: () => getFcmConfigStatus,
  getFeedMessages: () => getFeedMessages,
  getPaymentCreds: () => getPaymentCreds,
  getPaymentCredsStatus: () => getPaymentCredsStatus,
  getPushTokensForUser: () => getPushTokensForUser,
  getStkSession: () => getStkSession,
  getUserAppState: () => getUserAppState,
  initDb: () => initDb,
  initFeedStore: () => initFeedStore,
  initStkSessions: () => initStkSessions,
  insertFeedMessage: () => insertFeedMessage,
  insertTxn: () => insertTxn,
  isDbOnline: () => isDbOnline,
  lookupStkSession: () => lookupStkSession,
  markTxnWalletDebited: () => markTxnWalletDebited,
  mpesaBalanceOf: () => mpesaBalanceOf,
  mutateStkSession: () => mutateStkSession,
  putPushToken: () => putPushToken,
  putStkSession: () => putStkSession,
  receiptMpesaBalance: () => receiptMpesaBalance,
  removePushToken: () => removePushToken,
  resetMpesaWallet: () => resetMpesaWallet,
  saveAdminCreds: () => saveAdminCreds,
  saveEmailConfig: () => saveEmailConfig,
  saveFcmConfig: () => saveFcmConfig,
  savePaymentCreds: () => savePaymentCreds,
  saveSettings: () => saveSettings,
  saveUserAppState: () => saveUserAppState,
  setTxnMpesaBalance: () => setTxnMpesaBalance,
  updateTxnStatus: () => updateTxnStatus,
  updateUser: () => updateUser,
  upsertUser: () => upsertUser
});
import { neon } from "@neondatabase/serverless";
function isDbOnline() {
  return dbOnline;
}
function logPersistError(what, err) {
  console.error(
    `[db] Neon persist failed (${what}):`,
    err instanceof Error ? err.message : err
  );
}
function db() {
  if (!sql) throw new Error("[db] Neon not initialized \u2014 initDb() did not complete");
  return sql;
}
async function getUserAppState(id) {
  const rows = await db()`SELECT v FROM zfx_appstate WHERE id = ${id}`;
  return rows[0]?.v ?? null;
}
async function saveUserAppState(id, state2) {
  await db()`
    INSERT INTO zfx_appstate (id, v, updated_at) VALUES (${id}, ${JSON.stringify(state2)}::jsonb, now())
    ON CONFLICT (id) DO UPDATE SET v = ${JSON.stringify(state2)}::jsonb, updated_at = now()
  `;
}
async function deleteUserAppState(id) {
  await db()`DELETE FROM zfx_appstate WHERE id = ${id}`;
}
async function persistUser(id) {
  const user = state.users.find((u) => u.id === id);
  if (!user) {
    await db()`DELETE FROM zfx_users WHERE id = ${id}`;
  } else {
    await db()`
      INSERT INTO zfx_users (id, v) VALUES (${id}, ${JSON.stringify(user)}::jsonb)
      ON CONFLICT (id) DO UPDATE SET v = ${JSON.stringify(user)}::jsonb
    `;
  }
}
async function persistTxn(id) {
  const txn = state.txns.find((t) => t.id === id);
  if (!txn) {
    await db()`DELETE FROM zfx_txns WHERE id = ${id}`;
  } else {
    await db()`
      INSERT INTO zfx_txns (id, v) VALUES (${id}, ${JSON.stringify(txn)}::jsonb)
      ON CONFLICT (id) DO UPDATE SET v = ${JSON.stringify(txn)}::jsonb
    `;
  }
}
async function persistMeta(key) {
  const value = key === "settings" ? state.settings : state.admin;
  await db()`
    INSERT INTO zfx_meta (k, v) VALUES (${key}, ${JSON.stringify(value)}::jsonb)
    ON CONFLICT (k) DO UPDATE SET v = ${JSON.stringify(value)}::jsonb
  `;
}
async function initDb() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url || url.includes("YOUR_NEON_CONNECTION_STRING")) {
    throw new Error(
      "DATABASE_URL is required \u2014 all platform data is stored in Neon Postgres. Set it in .env (local) or in your Vercel project environment variables."
    );
  }
  try {
    sql = neon(url);
    await db()`CREATE TABLE IF NOT EXISTS zfx_users (id TEXT PRIMARY KEY, v JSONB NOT NULL, created_at timestamptz DEFAULT now())`;
    await db()`CREATE TABLE IF NOT EXISTS zfx_txns (id TEXT PRIMARY KEY, v JSONB NOT NULL, created_at timestamptz DEFAULT now())`;
    await db()`CREATE TABLE IF NOT EXISTS zfx_meta (k TEXT PRIMARY KEY, v JSONB NOT NULL)`;
    await db()`CREATE TABLE IF NOT EXISTS zfx_appstate (id TEXT PRIMARY KEY, v JSONB NOT NULL, updated_at timestamptz DEFAULT now())`;
    const userRows = await db()`SELECT id, v FROM zfx_users ORDER BY created_at ASC`;
    const txnRows = await db()`SELECT id, v FROM zfx_txns ORDER BY created_at ASC`;
    const metaRows = await db()`SELECT k, v FROM zfx_meta`;
    const metaMap = new Map(metaRows.map((r) => [r.k, r.v]));
    if (metaMap.size === 0 && userRows.length === 0) {
      state = buildAdminData();
      await Promise.all([
        persistMeta("settings"),
        persistMeta("admin"),
        ...state.users.map((u) => persistUser(u.id)),
        ...state.txns.map((t) => persistTxn(t.id))
      ]);
      console.log("[db] Neon connected \u2014 seeded fresh platform data");
    } else {
      state = normalizeAdminData({
        users: userRows.map((r) => r.v),
        txns: txnRows.map((r) => r.v).reverse(),
        settings: metaMap.get("settings"),
        admin: metaMap.get("admin")
      });
      const creds = metaMap.get("payment_creds");
      if (creds) state.paymentCreds = creds;
      const emailCfg = metaMap.get("email_config");
      if (emailCfg) state.emailConfig = emailCfg;
      const fcmCfg = metaMap.get("fcm_config");
      if (fcmCfg) state.fcmConfig = fcmCfg;
      console.log(
        `[db] Neon connected \u2014 loaded ${state.users.length} users, ${state.txns.length} txns`
      );
    }
    dbOnline = true;
  } catch (err) {
    sql = null;
    dbOnline = false;
    throw err instanceof Error ? err : new Error("[db] Neon connection failed: " + String(err));
  }
}
function getAdminState() {
  return state;
}
async function upsertUser(user, status) {
  const idx = state.users.findIndex((u) => u.id === user.id || u.phone === user.phone);
  const entry = { ...user, status };
  if (idx >= 0) {
    state.users[idx] = { ...state.users[idx], ...entry, status: state.users[idx].status };
  } else {
    state.users.unshift(entry);
  }
  await persistUser(entry.id);
  return state.users[Math.max(0, idx >= 0 ? idx : 0)];
}
async function updateUser(id, patch) {
  const idx = state.users.findIndex((u) => u.id === id);
  if (idx < 0) return null;
  state.users[idx] = { ...state.users[idx], ...patch };
  await persistUser(id);
  return state.users[idx];
}
async function deleteUser(id) {
  state.users = state.users.filter((u) => u.id !== id);
  const removedTxns = state.txns.filter((t) => t.userId === id);
  state.txns = state.txns.filter((t) => t.userId !== id);
  await db()`DELETE FROM zfx_users WHERE id = ${id}`;
  await deleteUserAppState(id);
  for (const t of removedTxns) {
    await db()`DELETE FROM zfx_txns WHERE id = ${t.id}`;
  }
}
async function insertTxn(txn) {
  state.txns = [txn, ...state.txns].slice(0, 500);
  await persistTxn(txn.id);
}
async function updateTxnStatus(id, status, note) {
  const txn = state.txns.find((t) => t.id === id);
  if (!txn) return null;
  txn.status = status;
  txn.note = note ?? txn.note;
  txn.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
  await persistTxn(id);
  return txn;
}
async function saveSettings(settings) {
  state.settings = settings;
  await persistMeta("settings");
}
async function saveAdminCreds(creds) {
  state.admin = creds;
  await persistMeta("admin");
}
function credsState() {
  const meta = state;
  if (!meta.paymentCreds)
    meta.paymentCreds = { daraja: {}, stackhero: {}, nowpayments: {} };
  return meta.paymentCreds;
}
function envOr(value, envKey) {
  const v = value?.trim();
  if (v) return v;
  const env = process.env[envKey]?.trim();
  return env || void 0;
}
function getPaymentCreds() {
  const c = credsState();
  return {
    daraja: {
      env: c.daraja.env ?? "sandbox",
      consumerKey: c.daraja.consumerKey?.trim() || void 0,
      consumerSecret: c.daraja.consumerSecret?.trim() || void 0,
      passkey: c.daraja.passkey?.trim() || void 0,
      shortcodePaybill: c.daraja.shortcodePaybill?.trim() || void 0,
      shortcodeBuygoods: c.daraja.shortcodeBuygoods?.trim() || void 0,
      callbackUrl: c.daraja.callbackUrl?.trim() || void 0
    },
    stackhero: {
      accountId: c.stackhero.accountId?.trim() || void 0,
      secretKey: c.stackhero.secretKey?.trim() || void 0,
      webhookSecret: c.stackhero.webhookSecret?.trim() || void 0,
      callbackUrl: c.stackhero.callbackUrl?.trim() || void 0
    },
    nowpayments: {
      apiKey: c.nowpayments.apiKey?.trim() || void 0,
      baseUrl: c.nowpayments.baseUrl?.trim() || "https://api.nowpayments.io/v1",
      ipnCallbackUrl: c.nowpayments.ipnCallbackUrl?.trim() || void 0
    },
    stkProvider: c.stkProvider === "daraja" || c.stkProvider === "stackhero" ? c.stkProvider : "auto"
  };
}
async function savePaymentCreds(patch) {
  const c = credsState();
  c.daraja = { ...c.daraja, ...patch.daraja };
  c.stackhero = { ...c.stackhero, ...patch.stackhero };
  c.nowpayments = { ...c.nowpayments, ...patch.nowpayments };
  if (patch.stkProvider) c.stkProvider = patch.stkProvider;
  const blob = JSON.stringify(c);
  await db()`INSERT INTO zfx_meta (k, v) VALUES ('payment_creds', ${blob}::jsonb) ON CONFLICT (k) DO UPDATE SET v = ${blob}::jsonb`;
  return c;
}
function maskSecret(value) {
  if (!value) return null;
  if (value.length <= 4) return "\u2022\u2022\u2022\u2022";
  return `\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022${value.slice(-4)}`;
}
function getPaymentCredsStatus() {
  const c = getPaymentCreds();
  return {
    daraja: {
      env: c.daraja.env,
      configured: Boolean(c.daraja.consumerKey && c.daraja.consumerSecret && c.daraja.passkey && c.daraja.shortcodeBuygoods),
      consumerKey: maskSecret(c.daraja.consumerKey),
      consumerSecret: maskSecret(c.daraja.consumerSecret),
      passkey: maskSecret(c.daraja.passkey),
      shortcodePaybill: c.daraja.shortcodePaybill || "",
      shortcodeBuygoods: c.daraja.shortcodeBuygoods || "",
      callbackUrl: c.daraja.callbackUrl || ""
    },
    stackhero: {
      configured: Boolean(c.stackhero.accountId && c.stackhero.secretKey),
      accountId: c.stackhero.accountId || "",
      secretKey: maskSecret(c.stackhero.secretKey),
      webhookSecret: maskSecret(c.stackhero.webhookSecret),
      callbackUrl: c.stackhero.callbackUrl || "",
      webhookConfigured: Boolean(c.stackhero.webhookSecret)
    },
    stkProvider: c.stkProvider || "auto",
    nowpayments: {
      configured: Boolean(c.nowpayments.apiKey),
      apiKey: maskSecret(c.nowpayments.apiKey),
      baseUrl: c.nowpayments.baseUrl || "",
      ipnCallbackUrl: c.nowpayments.ipnCallbackUrl || ""
    }
  };
}
function emailState() {
  const meta = state;
  if (!meta.emailConfig) {
    meta.emailConfig = {
      enabled: true,
      provider: "none",
      fromName: "EliteFX",
      fromEmail: "",
      replyTo: "",
      smtp: { host: "", port: 587, secure: false, user: "" },
      events: { welcome: true, deposit: true, withdrawal: true }
    };
  }
  return meta.emailConfig;
}
function getEmailConfig() {
  const c = emailState();
  return {
    enabled: c.enabled,
    provider: c.provider,
    fromName: c.fromName || "EliteFX",
    fromEmail: envOr(c.fromEmail, "EMAIL_FROM") || "",
    replyTo: envOr(c.replyTo, "EMAIL_REPLY_TO") || "",
    resendApiKey: envOr(c.resendApiKey, "RESEND_API_KEY"),
    smtp: {
      host: envOr(c.smtp.host, "SMTP_HOST") || "",
      port: c.smtp.port || Number(process.env.SMTP_PORT || 587) || 587,
      secure: c.smtp.secure || process.env.SMTP_SECURE === "true",
      user: envOr(c.smtp.user, "SMTP_USER") || "",
      pass: envOr(c.smtp.pass, "SMTP_PASS")
    },
    events: { ...c.events }
  };
}
async function saveEmailConfig(patch) {
  const c = emailState();
  c.enabled = patch.enabled ?? c.enabled;
  if (patch.provider) c.provider = patch.provider;
  if (patch.fromName !== void 0) c.fromName = patch.fromName.trim();
  if (patch.fromEmail !== void 0) c.fromEmail = patch.fromEmail.trim();
  if (patch.replyTo !== void 0) c.replyTo = patch.replyTo.trim();
  if (patch.resendApiKey !== void 0) c.resendApiKey = patch.resendApiKey.trim();
  if (patch.smtp) {
    c.smtp = {
      host: patch.smtp.host?.trim() ?? c.smtp.host,
      port: patch.smtp.port ?? c.smtp.port,
      secure: patch.smtp.secure ?? c.smtp.secure,
      user: patch.smtp.user?.trim() ?? c.smtp.user,
      pass: patch.smtp.pass !== void 0 ? patch.smtp.pass.trim() : c.smtp.pass
    };
  }
  if (patch.events) c.events = { ...c.events, ...patch.events };
  const blob = JSON.stringify(c);
  await db()`INSERT INTO zfx_meta (k, v) VALUES ('email_config', ${blob}::jsonb) ON CONFLICT (k) DO UPDATE SET v = ${blob}::jsonb`;
  return c;
}
function getEmailConfigStatus() {
  const c = getEmailConfig();
  const configured = c.provider === "resend" ? Boolean(c.resendApiKey && c.fromEmail) : c.provider === "smtp" ? Boolean(c.smtp.host && c.smtp.user && c.smtp.pass && c.fromEmail) : false;
  return {
    enabled: c.enabled,
    provider: c.provider,
    configured,
    fromName: c.fromName,
    fromEmail: c.fromEmail,
    replyTo: c.replyTo,
    resendApiKey: maskSecret(c.resendApiKey),
    smtp: {
      host: c.smtp.host,
      port: c.smtp.port,
      secure: c.smtp.secure,
      user: c.smtp.user,
      pass: maskSecret(c.smtp.pass)
    },
    events: c.events
  };
}
function fcmState() {
  const meta = state;
  if (!meta.fcmConfig) meta.fcmConfig = {};
  return meta.fcmConfig;
}
function getFcmConfig() {
  return fcmState();
}
async function saveFcmConfig(patch) {
  const c = fcmState();
  if (patch.serviceAccountJson === null || (patch.serviceAccountJson ?? "").trim() === "") {
    c.serviceAccountJson = void 0;
  } else if (patch.serviceAccountJson !== void 0) {
    const raw = patch.serviceAccountJson.trim();
    try {
      const json = raw.startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8");
      const parsed = JSON.parse(json);
      if (!parsed.project_id || !parsed.client_email || !parsed.private_key) {
        return { ok: false, error: "That does not look like a Firebase service-account key (missing project_id / client_email / private_key)." };
      }
      c.serviceAccountJson = JSON.stringify(parsed, null, 2);
    } catch {
      return { ok: false, error: "Invalid JSON (or base64 of JSON)." };
    }
  }
  const blob = JSON.stringify(c);
  await db()`INSERT INTO zfx_meta (k, v) VALUES ('fcm_config', ${blob}::jsonb) ON CONFLICT (k) DO UPDATE SET v = ${blob}::jsonb`;
  return { ok: true };
}
function getFcmConfigStatus() {
  const c = fcmState();
  let projectId = null;
  let clientEmail = null;
  if (c.serviceAccountJson) {
    try {
      const parsed = JSON.parse(c.serviceAccountJson);
      projectId = parsed.project_id || null;
      clientEmail = parsed.client_email ? parsed.client_email.slice(0, 3) + "\u2022\u2022\u2022@" + (parsed.client_email.split("@")[1] || "") : null;
    } catch {
    }
  }
  return {
    configured: Boolean(c.serviceAccountJson),
    projectId,
    clientEmail
  };
}
function findUserByPhone(phone) {
  return state.users.find((u) => u.phone === phone);
}
function findUserById(id) {
  return state.users.find((u) => u.id === id);
}
function seedMpesaBalance(id) {
  let hash = 7;
  for (let i = 0; i < id.length; i += 1) {
    hash = hash * 31 + id.charCodeAt(i) >>> 0;
  }
  const span = MPESA_WALLET_SEED_MAX_KES - MPESA_WALLET_SEED_MIN_KES;
  return MPESA_WALLET_SEED_MIN_KES + hash % (span + 1);
}
function mpesaBalanceOf(user) {
  const stored = user.mpesa_balance_kes;
  return typeof stored === "number" && Number.isFinite(stored) && stored >= 0 ? stored : seedMpesaBalance(user.id);
}
async function resetMpesaWallet(userId, startKes = 0) {
  const idx = state.users.findIndex((u) => u.id === userId);
  if (idx < 0) return null;
  const next = Math.max(0, Math.round((Number(startKes) || 0) * 100) / 100);
  state.users[idx] = { ...state.users[idx], mpesa_balance_kes: next };
  await persistUser(userId);
  return next;
}
async function creditMpesaWallet(userId, amountKes) {
  const idx = state.users.findIndex((u) => u.id === userId);
  if (idx < 0) return null;
  const user = state.users[idx];
  const next = Math.round((mpesaBalanceOf(user) + Math.max(0, Number(amountKes) || 0)) * 100) / 100;
  state.users[idx] = { ...user, mpesa_balance_kes: next };
  await persistUser(userId);
  return next;
}
async function receiptMpesaBalance(user, txn) {
  if (typeof txn.mpesa_balance_kes === "number") return txn.mpesa_balance_kes;
  const credited = await creditMpesaWallet(user.id, txn.amountKes);
  const balance = credited ?? mpesaBalanceOf(user);
  await setTxnMpesaBalance(txn.id, balance);
  return balance;
}
async function setTxnMpesaBalance(id, balance) {
  const txn = state.txns.find((t) => t.id === id);
  if (!txn) return;
  txn.mpesa_balance_kes = balance;
  await persistTxn(id);
}
async function markTxnWalletDebited(id) {
  const txn = state.txns.find((t) => t.id === id);
  if (!txn) return;
  txn.wallet_debited = true;
  await persistTxn(id);
}
function pruneStkSessions() {
  const cutoff = Date.now() - STK_SESSION_TTL_MS;
  for (const [id, s] of stkSessions.entries()) {
    if (s.createdAt < cutoff) stkSessions.delete(id);
  }
  while (stkSessions.size > MAX_STK_SESSIONS) {
    const oldest = [...stkSessions.values()].sort((a, b) => a.createdAt - b.createdAt)[0];
    if (!oldest) break;
    stkSessions.delete(oldest.checkoutRequestId);
  }
}
async function persistStkSessions() {
  const blob = JSON.stringify([...stkSessions.values()]);
  await db()`
    INSERT INTO zfx_meta (k, v) VALUES ('stk_sessions', ${blob}::jsonb)
    ON CONFLICT (k) DO UPDATE SET v = ${blob}::jsonb
  `;
}
async function loadStkSessionsFromDb() {
  const rows = await db()`SELECT v FROM zfx_meta WHERE k = 'stk_sessions'`;
  for (const s of rows[0]?.v || []) {
    if (Date.now() - s.createdAt < STK_SESSION_TTL_MS) stkSessions.set(s.checkoutRequestId, s);
  }
}
async function initStkSessions() {
  try {
    await loadStkSessionsFromDb();
    pruneStkSessions();
    console.log(`[db] M-Pesa STK sessions restored: ${stkSessions.size}`);
  } catch (err) {
    console.error("[db] STK session restore failed:", err instanceof Error ? err.message : err);
  }
}
function getStkSession(id) {
  pruneStkSessions();
  return stkSessions.get(id);
}
async function lookupStkSession(id) {
  const local = getStkSession(id);
  if (local) return local;
  try {
    await loadStkSessionsFromDb();
  } catch (err) {
    console.error("[db] STK session lookup failed:", err instanceof Error ? err.message : err);
  }
  return getStkSession(id);
}
async function putStkSession(session) {
  stkSessions.set(session.checkoutRequestId, session);
  await persistStkSessions();
}
async function mutateStkSession(id, fn) {
  await lookupStkSession(id);
  const session = stkSessions.get(id);
  if (!session) return void 0;
  fn(session);
  await persistStkSessions();
  return session;
}
async function persistFeedMessage(msg) {
  await db()`
    INSERT INTO zfx_feed (id, user_id, v) VALUES (${msg.id}, ${msg.userId}, ${JSON.stringify(msg)}::jsonb)
    ON CONFLICT (id) DO UPDATE SET v = ${JSON.stringify(msg)}::jsonb
  `;
}
async function initFeedStore() {
  try {
    await db()`CREATE TABLE IF NOT EXISTS zfx_feed (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, v JSONB NOT NULL, created_at timestamptz DEFAULT now())`;
    await db()`CREATE TABLE IF NOT EXISTS zfx_push_tokens (token TEXT PRIMARY KEY, v JSONB NOT NULL, created_at timestamptz DEFAULT now())`;
    const msgRows = await db()`SELECT v FROM zfx_feed ORDER BY created_at ASC LIMIT 5000`;
    const tokenRows = await db()`SELECT v FROM zfx_push_tokens`;
    for (const r of msgRows) feedMessages.set(r.v.id, r.v);
    for (const r of tokenRows) pushTokens.set(r.v.token, r.v);
    console.log(`[db] Feed store restored: ${feedMessages.size} messages, ${pushTokens.size} push tokens`);
  } catch (err) {
    console.error("[db] Feed store restore failed:", err instanceof Error ? err.message : err);
  }
}
async function insertFeedMessage(userId, title, body, id) {
  const msg = {
    id,
    userId,
    title,
    body,
    read: false,
    at: (/* @__PURE__ */ new Date()).toISOString()
  };
  feedMessages.set(id, msg);
  const userMsgs = [...feedMessages.values()].filter((m) => m.userId === userId);
  if (userMsgs.length > MAX_FEED_PER_USER) {
    const stale = userMsgs.sort((a, b) => a.at.localeCompare(b.at)).slice(0, userMsgs.length - MAX_FEED_PER_USER);
    for (const s of stale) {
      feedMessages.delete(s.id);
      await db()`DELETE FROM zfx_feed WHERE id = ${s.id}`;
    }
  }
  await persistFeedMessage(msg);
  return msg;
}
async function getFeedMessages(userId, limit = 100) {
  try {
    const rows = await db()`SELECT v FROM zfx_feed WHERE user_id = ${userId} ORDER BY created_at DESC LIMIT ${limit}`;
    for (const r of rows) feedMessages.set(r.v.id, r.v);
    return rows.map((r) => r.v);
  } catch (err) {
    logPersistError("feed query", err);
  }
  return [...feedMessages.values()].filter((m) => m.userId === userId).sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit);
}
async function putPushToken(entry) {
  pushTokens.set(entry.token, entry);
  await db()`
    INSERT INTO zfx_push_tokens (token, v) VALUES (${entry.token}, ${JSON.stringify(entry)}::jsonb)
    ON CONFLICT (token) DO UPDATE SET v = ${JSON.stringify(entry)}::jsonb
  `;
}
async function getPushTokensForUser(userId) {
  try {
    const rows = await db()`SELECT v FROM zfx_push_tokens WHERE v->>'userId' = ${userId}`;
    for (const r of rows) pushTokens.set(r.v.token, r.v);
    return rows.map((r) => r.v);
  } catch (err) {
    logPersistError("push token query", err);
  }
  return [...pushTokens.values()].filter((t) => t.userId === userId);
}
async function removePushToken(token) {
  pushTokens.delete(token);
  await db()`DELETE FROM zfx_push_tokens WHERE token = ${token}`;
}
function findFeedUser(identifier) {
  const raw = identifier.trim();
  if (!raw) return void 0;
  const lowered = raw.toLowerCase();
  const digits = raw.replace(/\D/g, "");
  const last9 = digits.length >= 9 ? digits.slice(-9) : digits;
  return state.users.find((u) => {
    if (u.username.toLowerCase() === lowered) return true;
    if (u.email && u.email.toLowerCase() === lowered) return true;
    const uDigits = u.phone.replace(/\D/g, "");
    const uLast9 = uDigits.length >= 9 ? uDigits.slice(-9) : uDigits;
    if (last9 && uLast9 && last9 === uLast9) return true;
    return false;
  });
}
var sql, dbOnline, state, MPESA_WALLET_SEED_MIN_KES, MPESA_WALLET_SEED_MAX_KES, stkSessions, STK_SESSION_TTL_MS, MAX_STK_SESSIONS, MAX_FEED_PER_USER, feedMessages, pushTokens;
var init_db = __esm({
  "server/db.ts"() {
    init_adminSeed();
    sql = null;
    dbOnline = false;
    state = buildAdminData();
    MPESA_WALLET_SEED_MIN_KES = 3500;
    MPESA_WALLET_SEED_MAX_KES = 24e3;
    stkSessions = /* @__PURE__ */ new Map();
    STK_SESSION_TTL_MS = 30 * 60 * 1e3;
    MAX_STK_SESSIONS = 2e3;
    MAX_FEED_PER_USER = 200;
    feedMessages = /* @__PURE__ */ new Map();
    pushTokens = /* @__PURE__ */ new Map();
  }
});

// server/fcm.ts
import crypto from "crypto";
import fs from "fs";
function readServiceAccount() {
  const uploaded = getFcmConfig().serviceAccountJson?.trim();
  if (uploaded) {
    try {
      const parsed = JSON.parse(uploaded);
      if (parsed.project_id && parsed.client_email && parsed.private_key) return parsed;
    } catch {
      console.error("[fcm] Admin-uploaded service account is not parseable");
    }
  }
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT?.trim();
  if (raw) {
    try {
      const json = raw.startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8");
      const parsed = JSON.parse(json);
      if (parsed.project_id && parsed.client_email && parsed.private_key) return parsed;
    } catch {
      console.error("[fcm] FIREBASE_SERVICE_ACCOUNT is set but not parseable");
    }
  }
  const credPath = process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim();
  if (credPath) {
    try {
      const parsed = JSON.parse(fs.readFileSync(credPath, "utf8"));
      if (parsed.project_id && parsed.client_email && parsed.private_key) return parsed;
    } catch {
      console.error("[fcm] GOOGLE_APPLICATION_CREDENTIALS file could not be read");
    }
  }
  const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n").trim();
  if (projectId && clientEmail && privateKey) {
    return { project_id: projectId, client_email: clientEmail, private_key: privateKey };
  }
  return null;
}
function serviceAccount() {
  if (cachedAccount === void 0) {
    cachedAccount = readServiceAccount();
    if (!cachedAccount) {
      console.log(
        "[fcm] No Firebase service account configured \u2014 withdrawal alerts fall back to feed polling only"
      );
    }
  }
  return cachedAccount;
}
function fcmSource() {
  if (getFcmConfig().serviceAccountJson?.trim()) return "admin";
  return serviceAccount() ? "env" : "none";
}
async function verifyFcmCredentials() {
  const sa = serviceAccount();
  if (!sa) return { ok: false, error: "No service account configured yet." };
  try {
    await getAccessToken(sa);
    return { ok: true, projectId: sa.project_id };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
function resetFcmCache() {
  cachedAccount = void 0;
  cachedToken = null;
}
function base64Url(input) {
  return Buffer.from(input).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
}
async function getAccessToken(sa) {
  if (cachedToken && Date.now() < cachedToken.expiresAt) return cachedToken.token;
  const now2 = Math.floor(Date.now() / 1e3);
  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64Url(
    JSON.stringify({
      iss: sa.client_email,
      scope: "https://www.googleapis.com/auth/firebase.messaging",
      aud: "https://oauth2.googleapis.com/token",
      iat: now2,
      exp: now2 + 3600
    })
  );
  const signature = base64Url(
    crypto.createSign("RSA-SHA256").update(`${header}.${claims}`).sign(sa.private_key)
  );
  const resp = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${header}.${claims}.${signature}`
    })
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok || !data.access_token) {
    throw new Error(data.error_description || `Google auth failed (${resp.status})`);
  }
  const ttlSec = Math.max(60, Number(data.expires_in || 3600) - 60);
  cachedToken = { token: data.access_token, expiresAt: Date.now() + ttlSec * 1e3 };
  return cachedToken.token;
}
async function sendFcmData(tokens, data) {
  const sa = serviceAccount();
  const result = { sent: 0, failed: 0, invalidTokens: [] };
  if (!sa || tokens.length === 0) return result;
  const accessToken = await getAccessToken(sa).catch(() => null);
  if (!accessToken) return { ...result, failed: tokens.length };
  await Promise.all(
    tokens.map(async (token) => {
      try {
        const resp = await fetch(
          `https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${accessToken}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              message: {
                token,
                data,
                android: { priority: "HIGH" }
              }
            })
          }
        );
        if (resp.ok) {
          result.sent += 1;
          return;
        }
        result.failed += 1;
        const body = await resp.text().catch(() => "");
        if (resp.status === 404 || body.includes("UNREGISTERED") || body.includes("registration token is not valid")) {
          result.invalidTokens.push(token);
        }
        console.error(`[fcm] send failed (${resp.status}): ${body.slice(0, 200)}`);
      } catch (err) {
        result.failed += 1;
        console.error("[fcm] send error:", err instanceof Error ? err.message : err);
      }
    })
  );
  return result;
}
var cachedAccount, cachedToken;
var init_fcm = __esm({
  "server/fcm.ts"() {
    init_db();
    cachedToken = null;
  }
});

// server/messages.ts
var messages_exports = {};
__export(messages_exports, {
  notifyWithdrawal: () => notifyWithdrawal,
  registerMessagesRoutes: () => registerMessagesRoutes
});
function threadTitleForMethod(method) {
  const m = (method || "").trim();
  if (!m) return "MPESA";
  if (MOBILE_MONEY_PATTERN.test(m)) return "MPESA";
  if (/crypt|usdt|btc|bitcoin|eth|sol|ltc|wallet/i.test(m)) return "ELITEFX";
  if (/bank/i.test(m)) return "Bank";
  return m.replace(/\s+/g, " ").slice(0, 20);
}
function formatStamp(at) {
  const eat = new Date(at.getTime() + 3 * 60 * 60 * 1e3);
  const pad = (n) => String(n).padStart(2, "0");
  const h24 = eat.getUTCHours();
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const ampm = h24 < 12 ? "AM" : "PM";
  return `${pad(eat.getUTCDate())}/${pad(eat.getUTCMonth() + 1)}/${String(
    eat.getUTCFullYear()
  ).slice(2)} at ${h12}:${pad(eat.getUTCMinutes())} ${ampm}`;
}
function kes(amount) {
  return Math.round(amount).toLocaleString("en-KE");
}
function kes2(amount) {
  return (Number.isFinite(amount) ? amount : 0).toLocaleString("en-KE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}
function buildWithdrawalBody(txn, user, mpesaBalanceKes, outcome) {
  const stamp = formatStamp(new Date(txn.updatedAt || Date.now()));
  if (outcome === "rejected") {
    return `Withdrawal of KSh ${kes(txn.amountKes)} requested at ${stamp} was declined. The full amount has been returned to your EliteFX wallet. Ref ${txn.reference}.${txn.note ? ` Reason: ${txn.note}.` : ""}`;
  }
  if (threadTitleForMethod(txn.method) === "MPESA") {
    return `${txn.reference} Confirmed.You have received Ksh${kes2(txn.amountKes)} from ELITEFX LTD on ${stamp}  New M-PESA balance is Ksh${kes2(mpesaBalanceKes)}. Invest & earn daily interest with ZIIDI on https://saf.cx/cF6ir`;
  }
  if (threadTitleForMethod(txn.method) === "ELITEFX") {
    return `Payout confirmed: KSh ${kes(txn.amountKes)} via ${txn.method} withdrawn at ${stamp}. Ref ${txn.reference}. Auto withdrawal processed instantly \u2014 broadcast on-chain.`;
  }
  return `Withdrawal of KSh ${kes(txn.amountKes)} via ${txn.method} completed at ${stamp}. Ref ${txn.reference}. Auto withdrawal processed instantly.`;
}
async function notifyWithdrawal(user, txn, outcome) {
  try {
    const title = threadTitleForMethod(txn.method);
    const mpesaBalanceKes = await receiptMpesaBalance(user, txn);
    const body = buildWithdrawalBody(txn, user, mpesaBalanceKes, outcome);
    const id = `wd_${txn.id}_${outcome}`;
    const msg = await insertFeedMessage(user.id, title, body, id);
    const tokens = (await getPushTokensForUser(user.id)).map((t) => t.token);
    if (tokens.length === 0) {
      console.log(
        `[messages] ${title} alert stored for ${user.username} (no devices registered \u2014 polling will deliver it)`
      );
      return;
    }
    if (fcmSource() === "none") {
      console.log(
        `[messages] ${title} alert stored for ${user.username} (no FCM credentials \u2014 polling will deliver it)`
      );
      return;
    }
    void sendFcmData(tokens, { id: msg.id, title, body }).then((res) => {
      for (const bad of res.invalidTokens) {
        void removePushToken(bad).catch(() => void 0);
      }
      console.log(
        `[messages] ${title} alert \u2192 ${user.username}: pushed to ${res.sent}/${tokens.length} device(s)`
      );
    });
  } catch (err) {
    console.error(
      "[messages] withdrawal notification failed:",
      err instanceof Error ? err.message : err
    );
  }
}
function registerMessagesRoutes(app2) {
  app2.get("/api/messages", async (req, res) => {
    const raw = String(req.query.username ?? "").trim();
    if (!raw) {
      res.status(400).json({ error: "username query is required" });
      return;
    }
    const user = findFeedUser(raw);
    if (!user) {
      res.status(404).json({ error: "Account not found" });
      return;
    }
    if (user.status !== "active") {
      res.status(403).json({ error: "Account " + user.status });
      return;
    }
    const messages = (await getFeedMessages(user.id)).map(({ userId: _u, ...m }) => m);
    res.json({ messages });
  });
  app2.post("/api/messages/devices", async (req, res) => {
    const { identifier, token } = req.body || {};
    const id = (identifier || "").trim();
    const fcm = (token || "").trim();
    if (!id || !fcm || fcm.length > 4096) {
      res.status(400).json({ error: "identifier and token are required" });
      return;
    }
    const user = findFeedUser(id);
    if (!user) {
      res.status(404).json({ error: "Account not found" });
      return;
    }
    await putPushToken({ token: fcm, userId: user.id, identifier: id, updatedAt: Date.now() });
    console.log(`[messages] device registered for ${user.username} (${user.id})`);
    res.json({ ok: true });
  });
  app2.get("/api/messages/push-status", (_req, res) => {
    const source = fcmSource();
    res.json({ fcmConfigured: source !== "none", source });
  });
}
var MOBILE_MONEY_PATTERN;
var init_messages = __esm({
  "server/messages.ts"() {
    init_db();
    init_fcm();
    MOBILE_MONEY_PATTERN = /m[\s-]?pesa|tigo|airtel|mobile[\s-]?money/i;
  }
});

// server/email.ts
import nodemailer from "nodemailer";
function layout(title, bodyHtml) {
  const cfg = getEmailConfig();
  const brand = cfg.fromName || "EliteFX";
  return `<!DOCTYPE html>
<html><body style="margin:0;padding:24px;background:#f4f5f7;font-family:Arial,Helvetica,sans-serif;">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e5e7eb;">
    <div style="background:${BRAND.dark};padding:20px 28px;">
      <span style="font-size:20px;font-weight:900;color:#ffffff;">${escapeHtml(brand)}<span style="color:${BRAND.green};">FX</span></span>
    </div>
    <div style="padding:28px;">
      <h1 style="margin:0 0 14px;font-size:19px;color:#111827;">${title}</h1>
      <div style="font-size:14px;line-height:1.65;color:#374151;">${bodyHtml}</div>
    </div>
    <div style="padding:16px 28px;border-top:1px solid #e5e7eb;font-size:11px;color:#9ca3af;">
      ${escapeHtml(brand)} \xB7 Demo trading platform \xB7 This is an automated message. Replies are not monitored.
    </div>
  </div>
</body></html>`;
}
function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch] || ch);
}
function kes3(amount) {
  return `KSh ${Math.round(amount).toLocaleString("en-KE")}`;
}
function row(label, value, color = "#111827") {
  return `<tr>
    <td style="padding:7px 0;font-size:13px;color:#6b7280;">${escapeHtml(label)}</td>
    <td style="padding:7px 0;font-size:13px;font-weight:700;color:${color};text-align:right;">${escapeHtml(value)}</td>
  </tr>`;
}
function renderTemplate(kind, data) {
  const cfg = getEmailConfig();
  const name = data.username || "Trader";
  switch (kind) {
    case "welcome": {
      const html = layout(
        `Welcome aboard, ${escapeHtml(name)}! \u{1F389}`,
        `<p>Your EliteFX account is ready. Practice with a free demo balance, explore the AI Scanner and join tournaments \u2014 upgrade to a live account whenever you're set.</p>
         <table style="width:100%;border-collapse:collapse;margin:16px 0;">
           ${row("Username", name)}
           ${data.bonusKes ? row("Welcome bonus", kes3(data.bonusKes), BRAND.green) : ""}
           ${row("Account", "Demo")}
         </table>
         <p style="margin:6px 0 0;">Ready to start? Log in and place your first demo trade.</p>`
      );
      return { subject: `Welcome to ${cfg.fromName || "EliteFX"}, ${name}!`, html };
    }
    case "deposit_approved": {
      const html = layout(
        "Deposit approved \u2705",
        `<p>Hi ${escapeHtml(name)}, your deposit has been confirmed and your trading wallet has been credited.</p>
         <table style="width:100%;border-collapse:collapse;margin:16px 0;">
           ${row("Amount", kes3(data.amountKes), BRAND.green)}
           ${data.bonusKes ? row("Bonus credited", kes3(data.bonusKes), BRAND.green) : ""}
           ${row("Method", data.method)}
           ${row("Reference", data.reference)}
         </table>
         <p style="margin:6px 0 0;">Happy trading!</p>`
      );
      return { subject: `Deposit of ${kes3(data.amountKes)} approved`, html };
    }
    case "deposit_rejected": {
      const html = layout(
        "Deposit not completed \u274C",
        `<p>Hi ${escapeHtml(name)}, we could not verify your deposit, so it was not credited. No funds have left the platform \u2014 if you sent money outside the app, contact support with the details below.</p>
         <table style="width:100%;border-collapse:collapse;margin:16px 0;">
           ${row("Amount", kes3(data.amountKes), BRAND.red)}
           ${row("Method", data.method)}
           ${row("Reference", data.reference)}
           ${data.reason ? row("Reason", data.reason) : ""}
         </table>`
      );
      return { subject: `Deposit of ${kes3(data.amountKes)} not completed`, html };
    }
    case "withdrawal_approved": {
      const html = layout(
        "Withdrawal sent \u{1F4B8}",
        `<p>Hi ${escapeHtml(name)}, your withdrawal request has been approved and sent via ${escapeHtml(data.method)}.</p>
         <table style="width:100%;border-collapse:collapse;margin:16px 0;">
           ${row("Amount", kes3(data.amountKes), BRAND.green)}
           ${row("Method", data.method)}
           ${row("Reference", data.reference)}
         </table>`
      );
      return { subject: `Withdrawal of ${kes3(data.amountKes)} approved`, html };
    }
    case "withdrawal_rejected": {
      const html = layout(
        "Withdrawal declined",
        `<p>Hi ${escapeHtml(name)}, your withdrawal request was declined and the full amount has been returned to your trading wallet.</p>
         <table style="width:100%;border-collapse:collapse;margin:16px 0;">
           ${row("Amount", kes3(data.amountKes), BRAND.amber)}
           ${row("Method", data.method)}
           ${row("Reference", data.reference)}
           ${data.reason ? row("Reason", data.reason) : ""}
         </table>
         <p style="margin:6px 0 0;">You can re-submit a corrected request anytime.</p>`
      );
      return { subject: `Withdrawal of ${kes3(data.amountKes)} declined`, html };
    }
  }
}
async function deliver(cfg, to, subject, html) {
  if (cfg.provider === "resend") {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.resendApiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: cfg.fromName ? `${cfg.fromName} <${cfg.fromEmail}>` : cfg.fromEmail,
        to: [to],
        subject,
        html,
        ...cfg.replyTo ? { reply_to: cfg.replyTo } : {}
      })
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Resend ${res.status}: ${body.slice(0, 200)}`);
    }
    return;
  }
  if (cfg.provider === "smtp") {
    const transport = nodemailer.createTransport({
      host: cfg.smtp.host,
      port: cfg.smtp.port,
      secure: cfg.smtp.secure,
      auth: { user: cfg.smtp.user, pass: cfg.smtp.pass }
    });
    await transport.sendMail({
      from: cfg.fromName ? `${cfg.fromName} <${cfg.fromEmail}>` : cfg.fromEmail,
      to,
      subject,
      html,
      ...cfg.replyTo ? { replyTo: cfg.replyTo } : {}
    });
    return;
  }
  throw new Error("No email provider configured");
}
function notifyUser(kind, to, data) {
  void (async () => {
    const cfg = getEmailConfig();
    if (!cfg.enabled || cfg.provider === "none") return;
    const eventOk = kind === "welcome" ? cfg.events.welcome : kind.startsWith("deposit") ? cfg.events.deposit : cfg.events.withdrawal;
    if (!eventOk) return;
    const { subject, html } = renderTemplate(kind, data);
    await deliver(cfg, to, subject, html);
    console.log(`[email] ${kind} \u2192 ${to}`);
  })().catch((err) => {
    console.error(`[email] ${kind} \u2192 ${to} failed:`, err instanceof Error ? err.message : err);
  });
}
async function sendTestEmail(to) {
  const cfg = getEmailConfig();
  if (cfg.provider === "none") return { ok: false, error: "No provider configured \u2014 pick Resend or SMTP and save first." };
  try {
    const { subject, html } = renderTemplate("welcome", {
      username: "Admin",
      amountKes: 0,
      method: "Test",
      reference: "TEST"
    });
    await deliver(cfg, to, `${subject} \u2014 test email`, html);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
var BRAND;
var init_email = __esm({
  "server/email.ts"() {
    init_db();
    BRAND = {
      green: "#10b981",
      dark: "#0a0f1c",
      card: "#111827",
      border: "#1f2937",
      red: "#ef4444",
      amber: "#f59e0b"
    };
  }
});

// server/api.ts
var api_exports = {};
__export(api_exports, {
  registerAdminRoutes: () => registerAdminRoutes
});
import crypto2 from "crypto";
function sign(payload) {
  return crypto2.createHmac("sha256", TOKEN_SECRET).update(payload).digest("hex");
}
function issueToken(ttlMs = TOKEN_TTL_MS) {
  const payload = `${Date.now() + ttlMs}.${crypto2.randomBytes(12).toString("hex")}`;
  return `${payload}.${sign(payload)}`;
}
function issueSessionToken(userId, ttlMs) {
  const payload = `${Date.now() + ttlMs}.${userId}`;
  return `${payload}.${sign(payload)}`;
}
function sessionUserId(token) {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [expStr, userId, sig] = parts;
  let sigBuf;
  try {
    sigBuf = Buffer.from(sig, "hex");
  } catch {
    return null;
  }
  const expected = Buffer.from(sign(`${expStr}.${userId}`), "hex");
  if (sigBuf.length !== expected.length || !crypto2.timingSafeEqual(sigBuf, expected)) {
    return null;
  }
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp <= Date.now()) return null;
  return userId;
}
function readCookie(req, name) {
  const header = req.headers.cookie;
  if (!header) return null;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    if (part.slice(0, eq).trim() === name) {
      try {
        return decodeURIComponent(part.slice(eq + 1).trim());
      } catch {
        return part.slice(eq + 1).trim();
      }
    }
  }
  return null;
}
function setSessionCookie(res, name, token, ttlMs, req) {
  const secure = req ? req.protocol === "https" || req.get("x-forwarded-proto") === "https" : true;
  res.setHeader(
    "Set-Cookie",
    `${name}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(ttlMs / 1e3)}${secure ? "; Secure" : ""}`
  );
}
function clearSessionCookie(res, name, req) {
  const secure = req ? req.protocol === "https" || req.get("x-forwarded-proto") === "https" : true;
  res.setHeader(
    "Set-Cookie",
    `${name}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure ? "; Secure" : ""}`
  );
}
function traderSessionUserId(req) {
  return sessionUserId(readCookie(req, TRADER_COOKIE));
}
function authed(req) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const parts = token.split(".");
  if (parts.length === 3) {
    const [expStr, nonce, sig] = parts;
    try {
      const sigBuf = Buffer.from(sig, "hex");
      const expected = Buffer.from(sign(`${expStr}.${nonce}`), "hex");
      const exp = Number(expStr);
      if (sigBuf.length === expected.length && crypto2.timingSafeEqual(sigBuf, expected) && Number.isFinite(exp) && exp > Date.now()) {
        return true;
      }
    } catch {
    }
  }
  return Boolean(sessionUserId(readCookie(req, ADMIN_COOKIE)));
}
function publicUser(u) {
  const { status, note, password, ...rest } = u;
  return { ...rest, status };
}
function hashPassword(plain) {
  const salt = crypto2.randomBytes(16);
  const hash = crypto2.scryptSync(plain, salt, 32);
  return `s1$${salt.toString("hex")}$${hash.toString("hex")}`;
}
function verifyPassword(plain, stored) {
  if (!stored) return false;
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "s1") {
    return false;
  }
  try {
    const salt = Buffer.from(parts[1], "hex");
    const expected = Buffer.from(parts[2], "hex");
    const actual = crypto2.scryptSync(plain, salt, expected.length);
    return actual.length === expected.length && crypto2.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}
function guarded(fn) {
  return (req, res) => {
    fn(req, res).catch((err) => {
      console.error("[api] request failed:", err instanceof Error ? err.message : err);
      if (!res.headersSent) {
        res.status(500).json({
          error: "Save failed: " + (err instanceof Error ? err.message : "unknown error")
        });
      }
    });
  };
}
function registerAdminRoutes(app2) {
  app2.post("/api/admin/login", (req, res) => {
    const { username, password } = req.body || {};
    const creds = getAdminState().admin;
    if (!username || !password || username.trim().toLowerCase() !== creds.username.toLowerCase() || password !== creds.password) {
      res.status(401).json({ ok: false, error: "Invalid admin credentials." });
      return;
    }
    const token = issueToken();
    setSessionCookie(res, ADMIN_COOKIE, token, TOKEN_TTL_MS, req);
    res.json({ ok: true, token, username: creds.username });
  });
  app2.get("/api/admin/state", (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const s = getAdminState();
    const users = s.users.map(({ password, ...u }) => u);
    res.json({
      users,
      txns: s.txns,
      settings: s.settings,
      admin: { username: s.admin.username },
      dbOnline: isDbOnline()
    });
  });
  app2.put("/api/admin/users/:id", guarded(async (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const body = req.body;
    if (!body || typeof body !== "object") {
      res.status(400).json({ error: "Invalid user payload" });
      return;
    }
    if (!authed(req)) {
      delete body.auto_withdraw;
      delete body.win_rate_override;
      delete body.mpesa_balance_kes;
    }
    const existing = findUserById(req.params.id);
    const status = body.status || existing?.status || "active";
    const merged = existing ? await updateUser(req.params.id, body) : await upsertUser({ ...body, id: req.params.id }, status);
    res.json({ ok: true, user: merged });
  }));
  app2.patch("/api/admin/users/:id", guarded(async (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const updated = await updateUser(req.params.id, req.body);
    if (!updated) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    res.json({ ok: true, user: updated });
  }));
  app2.get("/api/admin/users/:id/mpesa-wallet", guarded(async (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const user = findUserById(req.params.id);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    res.json({ ok: true, user, mpesa_balance_kes: mpesaBalanceOf(user) });
  }));
  app2.post("/api/admin/users/:id/mpesa-wallet/reset", guarded(async (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const start = Number(req.body?.startKes ?? 0);
    if (!Number.isFinite(start) || start < 0 || start > 1e7) {
      res.status(400).json({ error: "Invalid starting balance" });
      return;
    }
    const balance = await resetMpesaWallet(req.params.id, Math.round(start));
    if (balance === null) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    res.json({ ok: true, mpesa_balance_kes: balance });
  }));
  app2.delete("/api/admin/users/:id", guarded(async (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    await deleteUser(req.params.id);
    res.json({ ok: true });
  }));
  app2.post("/api/admin/txns", guarded(async (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const txn = req.body;
    if (!txn || !txn.id) {
      res.status(400).json({ error: "Invalid txn payload" });
      return;
    }
    const holder = findUserById(txn.userId);
    if (holder && txn.type === "withdrawal" && txn.status === "completed") {
      const balance = await receiptMpesaBalance(holder, txn);
      txn.mpesa_balance_kes = balance;
    }
    await insertTxn(txn);
    if (txn.type === "withdrawal" && txn.status === "completed" && holder) {
      await notifyWithdrawal(holder, txn, "completed");
    }
    res.json({ ok: true });
  }));
  app2.post("/api/ledger", guarded(async (req, res) => {
    const t = req.body || {};
    const validTypes = ["deposit", "withdrawal", "bonus", "adjustment"];
    if (!t || typeof t.id !== "string" || t.id.length > 64 || !t.userId || typeof t.username !== "string" || !validTypes.includes(t.type) || typeof t.amountKes !== "number" || !Number.isFinite(t.amountKes) || Math.abs(t.amountKes) > 1e6 || t.type === "withdrawal" && !(t.amountKes > 0) || t.bonusKes !== void 0 && (typeof t.bonusKes !== "number" || !Number.isFinite(t.bonusKes))) {
      res.status(400).json({ error: "Invalid ledger payload" });
      return;
    }
    const user = findUserById(t.userId);
    if (!user || user.status !== "active") {
      res.status(403).json({ error: "Unknown or inactive account" });
      return;
    }
    if (getAdminState().txns.some((x) => x.id === t.id)) {
      res.json({ ok: true, duplicate: true });
      return;
    }
    const amountKes = Math.round(t.amountKes);
    const bonusKes = Math.round(t.bonusKes || 0);
    if (t.type === "deposit" && t.status === "completed") {
      await updateUser(user.id, {
        balance_kes: user.balance_kes + amountKes,
        bonus_balance_kes: user.bonus_balance_kes + bonusKes,
        has_deposited: true
      });
    }
    const isWithdrawal = t.type === "withdrawal";
    const autoApproved = isWithdrawal && Boolean(user.auto_withdraw);
    let walletDebited = false;
    if (isWithdrawal) {
      const debited = await updateUser(user.id, {
        balance_kes: Math.max(0, Math.round(user.balance_kes - amountKes))
      });
      walletDebited = debited !== null;
    }
    const txn = {
      id: t.id,
      userId: t.userId,
      username: user.username,
      type: t.type,
      method: String(t.method || "Wallet").slice(0, 60),
      amountKes,
      bonusKes,
      status: isWithdrawal ? autoApproved ? "completed" : "pending" : t.status === "completed" || t.status === "rejected" ? t.status : "pending",
      reference: String(t.reference || "").slice(0, 40),
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
      wallet_debited: isWithdrawal ? walletDebited : void 0
    };
    if (txn.type === "withdrawal" && txn.status === "completed") {
      txn.mpesa_balance_kes = await receiptMpesaBalance(user, txn);
    }
    await insertTxn(txn);
    if (txn.type === "withdrawal" && txn.status === "completed") {
      await notifyWithdrawal(user, txn, "completed");
    }
    res.json({ ok: true });
  }));
  app2.patch("/api/admin/txns/:id", guarded(async (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const { status, note } = req.body;
    const beforeStatus = getAdminState().txns.find((t) => t.id === req.params.id)?.status;
    const updated = await updateTxnStatus(req.params.id, status || "completed", note);
    if (!updated) {
      res.status(404).json({ error: "Txn not found" });
      return;
    }
    const statusChanged = beforeStatus == null || beforeStatus !== updated.status;
    if (updated.type === "withdrawal" && updated.status === "completed" && !updated.wallet_debited) {
      const holder = findUserById(updated.userId);
      if (holder) {
        await updateUser(holder.id, {
          balance_kes: Math.max(0, Math.round(holder.balance_kes - updated.amountKes))
        });
      }
      updated.wallet_debited = true;
      await markTxnWalletDebited(updated.id);
    }
    if (updated.type === "withdrawal" && updated.status === "completed") {
      const holder = findUserById(updated.userId);
      if (holder) updated.mpesa_balance_kes = await receiptMpesaBalance(holder, updated);
    }
    if (updated.status === "completed" || updated.status === "rejected") {
      const user = findUserById(updated.userId);
      const email = user?.email?.trim();
      if (email && email.includes("@") && !email.endsWith("@elitefx.com")) {
        const kind = updated.type === "deposit" ? updated.status === "completed" ? "deposit_approved" : "deposit_rejected" : updated.type === "withdrawal" ? updated.status === "completed" ? "withdrawal_approved" : "withdrawal_rejected" : null;
        if (kind) {
          notifyUser(kind, email, {
            username: user?.username || "Trader",
            amountKes: updated.amountKes,
            method: updated.method,
            reference: updated.reference,
            reason: note || void 0,
            bonusKes: updated.bonusKes || void 0
          });
        }
      }
    }
    if (statusChanged && updated.type === "withdrawal" && (updated.status === "completed" || updated.status === "rejected")) {
      const user = findUserById(updated.userId);
      if (user) await notifyWithdrawal(user, updated, updated.status);
    }
    res.json({ ok: true, txn: updated });
  }));
  app2.put("/api/admin/settings", guarded(async (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const { settings } = req.body;
    if (!settings) {
      res.status(400).json({ error: "Missing settings" });
      return;
    }
    await saveSettings(settings);
    res.json({ ok: true });
  }));
  app2.put("/api/admin/credentials", guarded(async (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const { username, currentPassword, password } = req.body || {};
    const creds = getAdminState().admin;
    const nextUsername = (username ?? creds.username).trim();
    const changingPassword = typeof password === "string" && password.length > 0;
    if (!nextUsername) {
      res.status(400).json({ error: "Username is required" });
      return;
    }
    if (changingPassword) {
      if (!currentPassword || currentPassword !== creds.password) {
        res.status(400).json({ error: "Current password is incorrect" });
        return;
      }
      if (password.length < 6) {
        res.status(400).json({ error: "New password must be at least 6 characters" });
        return;
      }
    }
    await saveAdminCreds({
      username: nextUsername,
      password: changingPassword ? password : creds.password
    });
    res.json({ ok: true, admin: { username: nextUsername } });
  }));
  app2.get("/api/admin/payment-creds", (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    res.json(getPaymentCredsStatus());
  });
  app2.put("/api/admin/payment-creds", guarded(async (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const body = req.body || {};
    const clean = JSON.parse(JSON.stringify(body), (k, v) => v === "" ? void 0 : v);
    await savePaymentCreds(clean);
    res.json({ ok: true, status: getPaymentCredsStatus() });
  }));
  app2.get("/api/admin/email-config", (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    res.json(getEmailConfigStatus());
  });
  app2.put("/api/admin/email-config", guarded(async (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const body = req.body || {};
    const clean = JSON.parse(JSON.stringify(body), (_k, v) => v === "" ? void 0 : v);
    await saveEmailConfig(clean);
    res.json({ ok: true, status: getEmailConfigStatus() });
  }));
  app2.get("/api/admin/fcm-config", (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    res.json(getFcmConfigStatus());
  });
  app2.put("/api/admin/fcm-config", guarded(async (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const { serviceAccountJson } = req.body || {};
    const result = await saveFcmConfig({ serviceAccountJson });
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error });
      return;
    }
    resetFcmCache();
    res.json({ ok: true, status: getFcmConfigStatus() });
  }));
  app2.post("/api/admin/fcm-test", (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    void verifyFcmCredentials().then((result) => {
      if (!res.headersSent) res.json(result);
    });
  });
  app2.post("/api/admin/email-test", (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const { to } = req.body || {};
    const addr = to?.trim() || getEmailConfigStatus().fromEmail;
    if (!addr || !addr.includes("@")) {
      res.status(400).json({ error: "A valid recipient email is required" });
      return;
    }
    void sendTestEmail(addr).then((result) => {
      if (!res.headersSent) res.json(result);
    });
  });
  app2.get("/api/public/settings", (_req, res) => {
    res.json(getAdminState().settings);
  });
  app2.post("/api/auth/login", guarded(async (req, res) => {
    const { phone, candidate, password } = req.body || {};
    if (!phone || !candidate) {
      res.status(400).json({ error: "Missing phone or candidate" });
      return;
    }
    const existing = findUserById(candidate.id) || findUserByPhone(phone);
    if (existing) {
      if (existing.status !== "active") {
        res.status(403).json({ ok: false, reason: existing.status });
        return;
      }
      if (existing.password) {
        if (!password) {
          res.status(401).json({ error: "Please enter your password." });
          return;
        }
        if (!verifyPassword(password, existing.password)) {
          res.status(401).json({ error: "Incorrect password for this account." });
          return;
        }
      }
      setSessionCookie(res, TRADER_COOKIE, issueSessionToken(existing.id, TRADER_TTL_MS), TRADER_TTL_MS, req);
      res.json({ ok: true, user: publicUser(existing) });
      return;
    }
    const cleanCandidate = { ...candidate };
    delete cleanCandidate.auto_withdraw;
    delete cleanCandidate.win_rate_override;
    delete cleanCandidate.mpesa_balance_kes;
    if (cleanCandidate.password) {
      cleanCandidate.password = hashPassword(cleanCandidate.password);
    }
    const created = await upsertUser(cleanCandidate, "active");
    setSessionCookie(res, TRADER_COOKIE, issueSessionToken(created.id, TRADER_TTL_MS), TRADER_TTL_MS, req);
    res.json({ ok: true, user: publicUser(created) });
  }));
  app2.get("/api/auth/session", async (req, res) => {
    const userId = traderSessionUserId(req);
    const user = userId ? findUserById(userId) : null;
    if (!user || user.status !== "active") {
      if (user && user.status !== "active") clearSessionCookie(res, TRADER_COOKIE, req);
      res.json({ ok: true, user: null });
      return;
    }
    res.json({ ok: true, user: publicUser(user) });
  });
  app2.post("/api/auth/logout", (req, res) => {
    clearSessionCookie(res, TRADER_COOKIE, req);
    res.json({ ok: true });
  });
  app2.get("/api/appstate", async (req, res) => {
    const userId = traderSessionUserId(req);
    if (!userId || !findUserById(userId)) {
      res.status(401).json({ error: "Not signed in" });
      return;
    }
    try {
      const state2 = await getUserAppState(userId);
      res.json({ ok: true, state: state2 || {} });
    } catch (err) {
      console.error("[api] appstate read failed:", err instanceof Error ? err.message : err);
      res.status(500).json({ error: "Failed to load app state." });
    }
  });
  app2.put("/api/appstate", async (req, res) => {
    const userId = traderSessionUserId(req);
    if (!userId || !findUserById(userId)) {
      res.status(401).json({ error: "Not signed in" });
      return;
    }
    const body = req.body;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      res.status(400).json({ error: "Invalid state payload." });
      return;
    }
    if (JSON.stringify(body).length > 512 * 1024) {
      res.status(413).json({ error: "App state too large." });
      return;
    }
    try {
      await saveUserAppState(userId, body);
      res.json({ ok: true });
    } catch (err) {
      console.error("[api] appstate save failed:", err instanceof Error ? err.message : err);
      res.status(500).json({ error: "Failed to save app state." });
    }
  });
  app2.get("/api/auth/user/:id", (req, res) => {
    const user = findUserById(req.params.id);
    if (!user) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.json(publicUser(user));
  });
  app2.put("/api/auth/profile/:id", guarded(async (req, res) => {
    const body = req.body || {};
    const patch = {};
    if (body.username !== void 0) {
      const username = String(body.username).trim();
      if (username.length < 2 || username.length > 30) {
        res.status(400).json({ error: "Username must be 2\u201330 characters." });
        return;
      }
      patch.username = username;
    }
    if (body.email !== void 0) {
      const email = String(body.email).trim();
      if (!email.includes("@") || email.length > 120) {
        res.status(400).json({ error: "Enter a valid email address." });
        return;
      }
      patch.email = email;
    }
    if (body.bank_name !== void 0) {
      patch.bank_name = String(body.bank_name).trim().slice(0, 60);
    }
    if (body.bank_account !== void 0) {
      patch.bank_account = String(body.bank_account).trim().slice(0, 40);
    }
    if (Object.keys(patch).length === 0) {
      res.status(400).json({ error: "Nothing to update." });
      return;
    }
    const existing = findUserById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: "Account not found." });
      return;
    }
    const updated = await updateUser(req.params.id, patch);
    res.json({ ok: true, user: publicUser(updated) });
  }));
  app2.post("/api/auth/password/:id", guarded(async (req, res) => {
    const { currentPassword, newPassword } = req.body || {};
    if (!newPassword || newPassword.length < 6) {
      res.status(400).json({ error: "New password must be at least 6 characters." });
      return;
    }
    if (newPassword.length > 100) {
      res.status(400).json({ error: "New password is too long." });
      return;
    }
    const existing = findUserById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: "Account not found." });
      return;
    }
    if (existing.password) {
      if (!currentPassword) {
        res.status(401).json({ error: "Enter your current password first." });
        return;
      }
      if (!verifyPassword(currentPassword, existing.password)) {
        res.status(401).json({ error: "Current password is incorrect." });
        return;
      }
    }
    const updated = await updateUser(req.params.id, {
      password: hashPassword(newPassword)
    });
    res.json({ ok: true, user: publicUser(updated) });
  }));
  app2.post("/api/auth/welcome", (req, res) => {
    const { userId, email, username } = req.body || {};
    const addr = email?.trim() || "";
    if (!userId || !addr.includes("@")) {
      res.status(400).json({ error: "userId and a valid email are required" });
      return;
    }
    const user = findUserById(userId);
    notifyUser("welcome", addr, {
      username: user?.username || username || "Trader",
      amountKes: 0,
      method: "Registration",
      reference: "WELCOME",
      bonusKes: user ? user.bonus_balance_kes : void 0
    });
    res.json({ ok: true, queued: true });
  });
}
var TOKEN_TTL_MS, TOKEN_SECRET, TRADER_COOKIE, ADMIN_COOKIE, TRADER_TTL_MS;
var init_api = __esm({
  "server/api.ts"() {
    init_db();
    init_messages();
    init_fcm();
    init_email();
    TOKEN_TTL_MS = 12 * 60 * 60 * 1e3;
    TOKEN_SECRET = process.env.ADMIN_SESSION_SECRET?.trim() || `elitefx:${process.env.DATABASE_URL?.trim() || "local-dev"}`;
    TRADER_COOKIE = "elitefx_session";
    ADMIN_COOKIE = "elitefx_admin";
    TRADER_TTL_MS = 30 * 24 * 60 * 60 * 1e3;
  }
});

// server/entry-api.ts
import express2 from "express";

// server/app.ts
init_db();
import "dotenv/config";
import crypto3 from "crypto";
import express from "express";
import fs2 from "fs";
import path from "path";
import { fileURLToPath } from "url";
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
var cachedToken2 = null;
var STACKHERO_BASE_URL = "https://stackhero.co.ke";
function getStackHeroCreds() {
  return getPaymentCreds().stackhero;
}
function isStackHeroConfigured() {
  const sh = getStackHeroCreds();
  return Boolean(sh.accountId?.trim() && sh.secretKey?.trim());
}
function resolveStkProvider() {
  const pref = getPaymentCreds().stkProvider || "auto";
  if (pref === "stackhero") return "stackhero";
  if (pref === "daraja") return "daraja";
  return isStackHeroConfigured() ? "stackhero" : "daraja";
}
function darajaCredsKey() {
  const d = getPaymentCreds().daraja;
  return `${getDarajaEnv()}:${d.consumerKey?.trim() || ""}`;
}
function getDarajaEnv() {
  return getPaymentCreds().daraja.env === "production" ? "production" : "sandbox";
}
function getDarajaBaseUrl() {
  return getDarajaEnv() === "production" ? "https://api.safaricom.co.ke" : "https://sandbox.safaricom.co.ke";
}
function normalizeKenyaPhone(raw) {
  if (typeof raw !== "string") return null;
  const cleaned = raw.replace(/[\s\-()]/g, "").replace(/^\+/, "");
  if (/^254[17]\d{8}$/.test(cleaned)) {
    return cleaned;
  }
  if (/^0[17]\d{8}$/.test(cleaned)) {
    return `254${cleaned.slice(1)}`;
  }
  if (/^[17]\d{8}$/.test(cleaned)) {
    return `254${cleaned}`;
  }
  return null;
}
function getNairobiTimestamp() {
  const eat = new Date(Date.now() + 3 * 60 * 60 * 1e3);
  const pad = (n) => String(n).padStart(2, "0");
  return String(eat.getUTCFullYear()) + pad(eat.getUTCMonth() + 1) + pad(eat.getUTCDate()) + pad(eat.getUTCHours()) + pad(eat.getUTCMinutes()) + pad(eat.getUTCSeconds());
}
function resolveCallbackUrl(req) {
  return resolveGatewayCallbackUrl(req, "/api/mpesa-callback", getPaymentCreds().daraja.callbackUrl);
}
function resolveStackHeroCallbackUrl(req) {
  return resolveGatewayCallbackUrl(
    req,
    "/api/stackhero-callback",
    getStackHeroCreds().callbackUrl
  );
}
function resolveGatewayCallbackUrl(req, callbackPath, configuredUrl) {
  const configured = configuredUrl?.trim();
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.toString();
      }
    } catch {
      return null;
    }
  }
  const appUrl = process.env.APP_URL?.trim();
  if (appUrl && !appUrl.includes("MY_APP_URL")) {
    try {
      const base = new URL(appUrl);
      if (base.protocol === "https:" || base.protocol === "http:") {
        return new URL(callbackPath, base).toString();
      }
    } catch {
    }
  }
  const rawHost = (req.get("x-forwarded-host") || req.get("host") || "").split(",")[0].trim();
  const proto = req.get("x-forwarded-proto") === "http" ? "http" : "https";
  if (rawHost && /^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(rawHost)) {
    try {
      const derived = new URL(`${proto}://${rawHost}${callbackPath}`);
      return derived.toString();
    } catch {
      return null;
    }
  }
  return null;
}
function resolveShortcodes() {
  const paybill = getPaymentCreds().daraja.shortcodePaybill?.trim() || "";
  const buygoods = getPaymentCreds().daraja.shortcodeBuygoods?.trim() || "";
  if (!buygoods) return null;
  return {
    businessShortCode: paybill || buygoods,
    partyB: buygoods,
    transactionType: "CustomerBuyGoodsOnline"
  };
}
async function getDarajaAccessToken() {
  const consumerKey = getPaymentCreds().daraja.consumerKey?.trim();
  const consumerSecret = getPaymentCreds().daraja.consumerSecret?.trim();
  if (!consumerKey || !consumerSecret) {
    throw new Error(
      "M-Pesa is not configured \u2014 set the Daraja consumer key/secret in Admin \u2192 Payment Methods."
    );
  }
  const credsKey = darajaCredsKey();
  if (cachedToken2 && cachedToken2.credsKey === credsKey && Date.now() < cachedToken2.expiresAt) {
    return cachedToken2.token;
  }
  const basic = Buffer.from(`${consumerKey}:${consumerSecret}`).toString("base64");
  const resp = await fetch(
    `${getDarajaBaseUrl()}/oauth/v1/generate?grant_type=client_credentials`,
    {
      method: "GET",
      headers: {
        Authorization: `Basic ${basic}`
      }
    }
  );
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok || !data.access_token) {
    throw new Error(data.errorMessage || `Daraja auth failed (${resp.status})`);
  }
  const ttlSec = Math.max(60, Number.parseInt(data.expires_in || "3599", 10) - 60);
  cachedToken2 = {
    credsKey,
    token: data.access_token,
    expiresAt: Date.now() + ttlSec * 1e3
  };
  return data.access_token;
}
async function queryStackHeroStkStatus(session) {
  const sh = getStackHeroCreds();
  if (!sh.accountId?.trim() || !sh.secretKey?.trim()) return;
  const resp = await fetch(`${STACKHERO_BASE_URL}/v1/tstatus`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      account_id: sh.accountId.trim(),
      secret_key: sh.secretKey.trim(),
      transaction_request_id: session.checkoutRequestId
    })
  });
  const data = await resp.json().catch(() => ({}));
  const st = data.data?.status;
  if (!st || st === "pending") return;
  if (st === "success") {
    const paidAmount = Number(data.data?.amount);
    if (Number.isFinite(paidAmount) && paidAmount < session.amountKes) {
      session.status = "failed";
      session.resultDesc = "Paid amount mismatch";
      return;
    }
    session.status = "completed";
    session.resultCode = 0;
    session.resultDesc = data.data?.result_desc || "Confirmed via M-Pesa";
    if (data.data?.mpesa_receipt) {
      session.mpesaReceiptNumber = String(data.data.mpesa_receipt);
    }
    if (data.data?.transaction_date) {
      session.transactionDate = String(data.data.transaction_date);
    }
  } else {
    session.status = "failed";
    session.resultCode = st;
    session.resultDesc = data.data?.result_desc || (st === "cancelled" ? "Transaction cancelled by user" : st === "timeout" ? "Transaction timed out" : "Transaction cancelled or failed");
  }
}
async function queryDarajaStkStatus(session) {
  const passkey = getPaymentCreds().daraja.passkey?.trim();
  const codes = resolveShortcodes();
  if (!passkey || !codes) return;
  const accessToken = await getDarajaAccessToken();
  const timestamp = getNairobiTimestamp();
  const password = Buffer.from(`${codes.businessShortCode}${passkey}${timestamp}`).toString(
    "base64"
  );
  const resp = await fetch(`${getDarajaBaseUrl()}/mpesa/stkpushquery/v1/query`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      BusinessShortCode: codes.businessShortCode,
      Password: password,
      Timestamp: timestamp,
      CheckoutRequestID: session.checkoutRequestId
    })
  });
  const data = await resp.json().catch(() => ({}));
  if (data.errorCode === "500.001.1001") {
    return;
  }
  if (data.ResultCode !== void 0) {
    const codeStr = String(data.ResultCode);
    if (codeStr === "0") {
      session.status = "completed";
      session.resultCode = 0;
      session.resultDesc = data.ResultDesc || "Confirmed via M-Pesa";
    } else {
      session.status = "failed";
      session.resultCode = data.ResultCode;
      session.resultDesc = data.ResultDesc || "Transaction cancelled or failed";
    }
  }
}
async function buildApp(options = {}) {
  const app2 = express();
  app2.set("trust proxy", 1);
  app2.use(
    express.json({
      limit: "300kb",
      verify: (req, _res, buf) => {
        req.rawBody = buf;
      }
    })
  );
  const { initDb: initDb2, initStkSessions: initStkSessions2, initFeedStore: initFeedStore2 } = await Promise.resolve().then(() => (init_db(), db_exports));
  const { registerAdminRoutes: registerAdminRoutes2 } = await Promise.resolve().then(() => (init_api(), api_exports));
  const { registerMessagesRoutes: registerMessagesRoutes2 } = await Promise.resolve().then(() => (init_messages(), messages_exports));
  await initDb2();
  await initStkSessions2();
  await initFeedStore2();
  registerAdminRoutes2(app2);
  registerMessagesRoutes2(app2);
  app2.get("/api/mpesa-config", (_req, res) => {
    const creds = getPaymentCreds().daraja;
    const configured = Boolean(
      creds.consumerKey?.trim() && creds.consumerSecret?.trim() && creds.passkey?.trim()
    );
    const supportsBuygoods = Boolean(creds.shortcodeBuygoods?.trim());
    const provider = resolveStkProvider();
    res.json({
      configured: provider === "stackhero" ? isStackHeroConfigured() : configured && supportsBuygoods,
      env: getDarajaEnv(),
      provider,
      supportsPaybill: false,
      supportsBuygoods
    });
  });
  app2.post("/api/mpesa-stk", async (req, res) => {
    try {
      const body = req.body || {};
      const normalizedPhone = normalizeKenyaPhone(body.phone);
      if (!normalizedPhone) {
        res.status(400).json({
          error: "Enter a valid Kenyan M-Pesa phone number (e.g. 0712345678 or 254712345678)."
        });
        return;
      }
      const parsedAmount = Math.round(Number(body.amount));
      if (!Number.isFinite(parsedAmount) || parsedAmount < 1) {
        res.status(400).json({
          error: "Amount must be at least KSh 1."
        });
        return;
      }
      const provider = resolveStkProvider();
      const maxAmount = provider === "stackhero" ? 25e4 : 15e4;
      if (parsedAmount > maxAmount) {
        res.status(400).json({
          error: `Amount must be between KSh 1 and KSh ${maxAmount.toLocaleString()}.`
        });
        return;
      }
      const tillType = "buygoods";
      if (provider === "stackhero") {
        const sh = getStackHeroCreds();
        const accountId = sh.accountId?.trim();
        const secretKey = sh.secretKey?.trim();
        if (!accountId || !secretKey) {
          res.status(503).json({
            missingCredentials: true,
            error: "StackHero deposits are not configured yet. An admin must set the StackHero account ID and secret key in Admin \u2192 Payment Methods."
          });
          return;
        }
        const callbackUrl2 = resolveStackHeroCallbackUrl(req);
        const rawRef2 = typeof body.accountReference === "string" ? body.accountReference : "EliteFX";
        const reference = rawRef2.replace(/[^a-zA-Z0-9]/g, "").slice(0, 12) || "EliteFX";
        const shResp = await fetch(`${STACKHERO_BASE_URL}/v1/stkpush`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            account_id: accountId,
            secret_key: secretKey,
            phone: normalizedPhone,
            amount: parsedAmount,
            reference,
            description: "EliteFX Deposit",
            ...callbackUrl2 ? { callback_url: callbackUrl2 } : {}
          })
        });
        const shData = await shResp.json().catch(() => ({}));
        if (!shResp.ok || !shData.success || !shData.data?.transaction_request_id) {
          res.status(shResp.status === 401 || shResp.status === 403 ? 400 : 502).json({
            error: shData.error?.message || (shData.error?.details ? Object.values(shData.error.details)[0] : void 0) || "Failed to initiate M-Pesa STK Push via StackHero."
          });
          return;
        }
        const session2 = {
          checkoutRequestId: shData.data.transaction_request_id,
          merchantRequestId: "",
          phone: normalizedPhone,
          amountKes: parsedAmount,
          tillType,
          status: "pending",
          provider: "stackhero",
          createdAt: Date.now(),
          lastQueriedAt: Date.now()
        };
        await putStkSession(session2);
        res.json({
          checkoutRequestId: session2.checkoutRequestId,
          merchantRequestId: session2.merchantRequestId,
          customerMessage: shData.data.customer_message || shData.message || "Success. Request accepted for processing. Check your phone for the M-Pesa prompt.",
          responseDescription: shData.message || "Success",
          status: session2.status
        });
        return;
      }
      const darajaCreds = getPaymentCreds().daraja;
      const passkey = darajaCreds.passkey?.trim();
      const consumerKey = darajaCreds.consumerKey?.trim();
      const consumerSecret = darajaCreds.consumerSecret?.trim();
      const codes = resolveShortcodes();
      const callbackUrl = resolveCallbackUrl(req);
      if (!consumerKey || !consumerSecret || !passkey || !codes || !callbackUrl) {
        res.status(503).json({
          missingCredentials: true,
          error: "M-Pesa deposits are not configured yet. An admin must set the Daraja consumer key, consumer secret, passkey, buy-goods shortcode, and callback URL in Admin \u2192 Payment Methods."
        });
        return;
      }
      const accessToken = await getDarajaAccessToken();
      const timestamp = getNairobiTimestamp();
      const password = Buffer.from(
        `${codes.businessShortCode}${passkey}${timestamp}`
      ).toString("base64");
      const rawRef = typeof body.accountReference === "string" ? body.accountReference : "EliteFX";
      const accountReference = rawRef.replace(/[^a-zA-Z0-9]/g, "").slice(0, 12) || "EliteFX";
      const stkPayload = {
        BusinessShortCode: codes.businessShortCode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: codes.transactionType,
        Amount: parsedAmount,
        PartyA: normalizedPhone,
        PartyB: codes.partyB,
        PhoneNumber: normalizedPhone,
        CallBackURL: callbackUrl,
        AccountReference: accountReference,
        TransactionDesc: "EliteFX Deposit"
      };
      const darajaResp = await fetch(
        `${getDarajaBaseUrl()}/mpesa/stkpush/v1/processrequest`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify(stkPayload)
        }
      );
      const darajaData = await darajaResp.json().catch(() => ({}));
      if (!darajaResp.ok || darajaData.ResponseCode !== "0" || !darajaData.CheckoutRequestID) {
        res.status(400).json({
          error: darajaData.errorMessage || darajaData.ResponseDescription || "Failed to initiate M-Pesa STK Push."
        });
        return;
      }
      const session = {
        checkoutRequestId: darajaData.CheckoutRequestID,
        merchantRequestId: darajaData.MerchantRequestID || "",
        phone: normalizedPhone,
        amountKes: parsedAmount,
        tillType,
        status: "pending",
        provider: "daraja",
        createdAt: Date.now(),
        lastQueriedAt: Date.now()
      };
      await putStkSession(session);
      res.json({
        checkoutRequestId: session.checkoutRequestId,
        merchantRequestId: session.merchantRequestId,
        customerMessage: darajaData.CustomerMessage || "Success. Request accepted for processing. Check your phone for the M-Pesa prompt.",
        responseDescription: darajaData.ResponseDescription || "Success",
        status: session.status
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "M-Pesa STK request failed.";
      res.status(502).json({ error: msg });
    }
  });
  app2.post("/api/stackhero-callback", async (req, res) => {
    try {
      const webhookSecret = getStackHeroCreds().webhookSecret?.trim();
      const timestamp = req.get("x-stackhero-timestamp") || "";
      const signature = req.get("x-stackhero-signature") || "";
      if (webhookSecret) {
        const raw = req.rawBody;
        if (!raw || !timestamp || !signature) {
          res.status(401).json({ error: "Missing signature" });
          return;
        }
        const expected = "sha256=" + crypto3.createHmac("sha256", webhookSecret).update(`${timestamp}.${raw.toString("utf8")}`).digest("hex");
        const a = Buffer.from(expected);
        const b = Buffer.from(signature);
        if (a.length !== b.length || !crypto3.timingSafeEqual(a, b)) {
          res.status(401).json({ error: "Invalid signature" });
          return;
        }
        const ts = Number.parseInt(timestamp, 10);
        if (Number.isFinite(ts) && Math.abs(Date.now() / 1e3 - ts) > 5 * 60) {
          res.status(401).json({ error: "Stale timestamp" });
          return;
        }
      }
      const payload = req.body || {};
      const txId = payload.data?.transaction_request_id;
      const event = payload.event || "";
      if (txId && event.startsWith("stkpush.")) {
        await mutateStkSession(txId, (session) => {
          if (session.provider !== "stackhero" || session.status !== "pending") return;
          const st = payload.data?.status;
          if (!st || st === "pending") return;
          if (st === "success") {
            const paidAmount = Number(payload.data?.amount);
            if (Number.isFinite(paidAmount) && paidAmount < session.amountKes) {
              session.status = "failed";
              session.resultDesc = "Paid amount mismatch";
              return;
            }
            session.status = "completed";
            session.resultCode = 0;
            session.resultDesc = payload.data?.result_desc || "Confirmed via M-Pesa";
            if (payload.data?.mpesa_receipt) {
              session.mpesaReceiptNumber = String(payload.data.mpesa_receipt);
            }
            if (payload.data?.transaction_date) {
              session.transactionDate = String(payload.data.transaction_date);
            }
          } else {
            session.status = "failed";
            session.resultCode = st;
            session.resultDesc = payload.data?.result_desc || (st === "cancelled" ? "Transaction cancelled by user" : st === "timeout" ? "Transaction timed out" : "Transaction cancelled or failed");
          }
        });
      }
    } catch {
    }
    res.json({ ResultCode: 0, ResultDesc: "Accepted" });
  });
  app2.post("/api/mpesa-callback", async (req, res) => {
    try {
      const stkCallback = req.body?.Body?.stkCallback;
      if (stkCallback?.CheckoutRequestID) {
        const updated = await mutateStkSession(stkCallback.CheckoutRequestID, (session) => {
          if (session.status === "pending" && (!session.merchantRequestId || !stkCallback.MerchantRequestID || session.merchantRequestId === stkCallback.MerchantRequestID)) {
            session.resultCode = stkCallback.ResultCode;
            session.resultDesc = stkCallback.ResultDesc || "";
            if (stkCallback.ResultCode === 0) {
              const items = stkCallback.CallbackMetadata?.Item || [];
              const receiptItem = items.find((i) => i.Name === "MpesaReceiptNumber");
              const amountItem = items.find((i) => i.Name === "Amount");
              const dateItem = items.find((i) => i.Name === "TransactionDate");
              const paidAmount = amountItem?.Value !== void 0 ? Number(amountItem.Value) : session.amountKes;
              if (Number.isFinite(paidAmount) && paidAmount >= session.amountKes) {
                session.status = "completed";
                if (receiptItem?.Value !== void 0) {
                  session.mpesaReceiptNumber = String(receiptItem.Value);
                }
                if (dateItem?.Value !== void 0) {
                  session.transactionDate = String(dateItem.Value);
                }
              } else {
                session.status = "failed";
                session.resultDesc = "Paid amount mismatch";
              }
            } else {
              session.status = "failed";
            }
          }
        });
        void updated;
      }
    } catch {
    }
    res.json({ ResultCode: 0, ResultDesc: "Accepted" });
  });
  app2.get("/api/mpesa-status/:checkoutRequestId", async (req, res) => {
    const rawId = req.params.checkoutRequestId;
    if (typeof rawId !== "string" || !/^[a-zA-Z0-9_\-:.]{6,120}$/.test(rawId)) {
      res.status(400).json({ error: "Invalid checkoutRequestId" });
      return;
    }
    const session = await lookupStkSession(rawId);
    if (!session) {
      res.status(404).json({ error: "STK session not found or expired" });
      return;
    }
    if (session.status === "pending" && Date.now() - session.lastQueriedAt >= 4e3) {
      await mutateStkSession(rawId, (s) => {
        s.lastQueriedAt = Date.now();
      });
      try {
        if (session.provider === "stackhero") {
          await queryStackHeroStkStatus(session);
        } else {
          await queryDarajaStkStatus(session);
        }
        await mutateStkSession(rawId, () => void 0);
      } catch {
      }
    }
    res.json({
      checkoutRequestId: session.checkoutRequestId,
      status: session.status,
      amountKes: session.amountKes,
      mpesaReceiptNumber: session.mpesaReceiptNumber || null,
      resultDesc: session.resultDesc || null
    });
  });
  if (options.dev) {
    app2.use((req, _res, next) => {
      if (req.path.startsWith("/admin") && !path.extname(req.path)) {
        req.url = "/admin.html";
      }
      next();
    });
    const { createServer } = await import("vite");
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app2.use(vite.middlewares);
  } else if (options.static) {
    const distDir = path.resolve(__dirname, "..", "dist");
    app2.use(express.static(distDir));
    app2.get(["/admin", "/admin/*"], (_req, res) => {
      const adminFile = path.join(distDir, "admin.html");
      if (fs2.existsSync(adminFile)) {
        res.sendFile(adminFile);
      } else {
        res.status(404).send("Admin build output not found");
      }
    });
    app2.get("*", (_req, res) => {
      const indexFile = path.join(distDir, "index.html");
      if (fs2.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Build output not found");
      }
    });
  }
  return app2;
}

// server/entry-api.ts
var app;
try {
  app = await buildApp();
} catch (err) {
  console.error("[api] app init failed \u2014 serving degraded handler:", err);
  app = express2();
  app.use(express2.json({ limit: "300kb" }));
  app.use("/api", (_req, res) => {
    res.status(503).json({
      error: "Server still initializing \u2014 retry in a moment.",
      detail: err instanceof Error ? err.message : String(err)
    });
  });
}
var entry_api_default = app;
export {
  entry_api_default as default
};
