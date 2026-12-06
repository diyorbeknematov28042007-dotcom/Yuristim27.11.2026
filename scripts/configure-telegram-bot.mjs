const required = (name) => {
  const value = process.env[name];
  if (typeof value !== "string" || value.length === 0) throw new Error(`${name} is missing`);
  return value;
};

const token = required("TELEGRAM_BOT_TOKEN");
const webhookSecret = required("TELEGRAM_WEBHOOK_SECRET");
const workerUrl = new URL(required("TELEGRAM_BOT_WORKER_URL"));
if (workerUrl.protocol !== "https:") throw new Error("Telegram bot Worker URL must use HTTPS");
if (!/^[A-Za-z0-9_-]{16,256}$/u.test(webhookSecret)) {
  throw new Error("Telegram webhook secret has invalid format");
}

const call = async (method, payload) => {
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
    signal: globalThis.AbortSignal.timeout(15_000),
  });
  const result = await response.json();
  if (!response.ok || result.ok !== true) throw new Error(`Telegram ${method} failed`);
};

await call("setMyCommands", {
  commands: [
    { command: "start", description: "Yuristimni boshlash" },
    { command: "menu", description: "Asosiy menyu" },
    { command: "new", description: "Yangi AI suhbati" },
    { command: "balance", description: "Kredit balansini ko‘rish" },
    { command: "profile", description: "Profil va tarif" },
    { command: "help", description: "Yordam" },
    { command: "cancel", description: "Joriy amalni bekor qilish" },
  ],
});
await call("setWebhook", {
  url: new URL("/webhook", workerUrl).toString(),
  secret_token: webhookSecret,
  allowed_updates: ["message", "callback_query"],
  max_connections: 20,
  drop_pending_updates: false,
});
console.log("Configured the V3 staging Telegram bot webhook and commands");
