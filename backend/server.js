// Nasiya tizimi - BACKEND (Node.js + Express + MongoDB)
const express = require("express"), path = require("path"), crypto = require("crypto"), mongoose = require("mongoose");
const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "../frontend/dist"))); // React build shu yerdan beriladi

// ================= Modellar (har bir yozuv o'z boshlig'iga tegishli) =================
const S = mongoose.Schema, ref = (m) => ({ type: S.Types.ObjectId, ref: m, index: true });
const User = mongoose.model("User", new S({ shopName: String, ownerName: String, sells: { type: String, default: "Telefon" }, phone: { type: String, unique: true }, salt: String, hash: String, telegramChatId: String }, { timestamps: true }));
const CS = new S({ owner: ref("User"), firstName: String, lastName: String, phone: String }, { timestamps: true });
CS.index({ owner: 1, phone: 1 }, { unique: true });
const Customer = mongoose.model("Customer", CS);
const Sale = mongoose.model("Sale", new S({
  owner: ref("User"), customerId: ref("Customer"), product: String, imei: String, price: Number, down: Number, months: Number,
  rate: Number, interest: Number, toPay: Number, monthly: Number, date: String,
  schedule: [{ _id: false, no: Number, due: String, amount: Number }],
}));
const Payment = mongoose.model("Payment", new S({ owner: ref("User"), saleId: ref("Sale"), amount: Number, date: String }));
const RS = new S({ owner: ref("User"), saleId: ref("Sale"), date: String, text: String, mode: String });
RS.index({ saleId: 1, date: 1 }, { unique: true });
const Reminder = mongoose.model("Reminder", RS);

// ================= Yordamchilar =================
// Foiz: muddatga qarab oyiga %, o'rtacha (kam ham, ko'p ham emas). Shu yerda o'zgartirish mumkin.
const rateFor = (m) => (m <= 3 ? 2 : m <= 6 ? 2.5 : m <= 9 ? 3 : 3.5);
const today = () => new Date().toISOString().slice(0, 10);
const fmt = (n) => Number(n).toLocaleString("ru-RU") + " so'm";
const nm = (c) => (c ? `${c.firstName} ${c.lastName}` : "?");
const bad = (res, m) => res.status(400).json({ error: m });
const h = (fn) => (req, res) => fn(req, res).catch((e) => { console.error(e); res.status(e.code === 11000 ? 400 : 500).json({ error: e.code === 11000 ? "Bu ma'lumot allaqachon mavjud" : e.message }); });
const isInt = (v) => Number.isInteger(+v) && String(v).trim() !== "";
const phoneOk = (p) => /^\+998 \d{2} \d{3} \d{2} \d{2}$/.test(p || "");
const nameOk = (v, max = 30) => new RegExp(`^[\\p{L}'ʻ’\` -]{2,${max}}$`, "u").test((v || "").trim());
const imeiOk = (v) => /^\d{15}$/.test(v || "") && [...v].reverse().reduce((a, d, i) => { let n = +d; if (i % 2) { n *= 2; if (n > 9) n -= 9; } return a + n; }, 0) % 10 === 0; // Luhn
const isPhone = (t) => /^telefon/i.test((t || "Telefon").trim());
const oid = (v) => mongoose.isValidObjectId(v);

// ---- Kirish tokeni (HMAC imzoli) va parol (scrypt)
const SECRET = process.env.JWT_SECRET || "dev-secret-o'zgartiring";
if (!process.env.JWT_SECRET) console.warn("Diqqat: JWT_SECRET o'rnatilmagan. Haqiqiy ishlatishda albatta o'rnating.");
const sig = (b) => crypto.createHmac("sha256", SECRET).update(b).digest("base64url");
const sign = (uid) => { const b = Buffer.from(JSON.stringify({ uid, exp: Date.now() + 30 * 864e5 })).toString("base64url"); return b + "." + sig(b); };
function verify(t = "") {
  const [b, s] = t.split("."); if (!b || !s) return null;
  const ok = crypto.timingSafeEqual(Buffer.from(sig(b)), Buffer.from(s.padEnd(sig(b).length, "x").slice(0, sig(b).length)));
  if (!ok) return null; const p = JSON.parse(Buffer.from(b, "base64url").toString()); return p.exp > Date.now() ? p.uid : null;
}
const hashPw = (pw, salt) => crypto.scryptSync(pw, salt, 64).toString("hex");
const uj = (u) => ({ id: u._id, shopName: u.shopName, ownerName: u.ownerName, sells: u.sells || "Telefon", phone: u.phone, telegramChatId: u.telegramChatId || "" });
const status = () => ({ ai: !!process.env.ANTHROPIC_API_KEY, sms: !!(process.env.ESKIZ_EMAIL && process.env.ESKIZ_PASSWORD), telegram: !!process.env.TELEGRAM_BOT_TOKEN });

app.post("/api/auth/register", h(async (req, res) => {
  const { shopName, ownerName, phone, password } = req.body, sells = String(req.body.sells || "").trim();
  if (!shopName || shopName.trim().length < 2 || shopName.length > 60) return bad(res, "Do'kon nomi 2-60 belgi bo'lsin");
  if (!nameOk(ownerName, 60)) return bad(res, "Ismingiz noto'g'ri");
  if (sells.length < 2 || sells.length > 40) return bad(res, "Nima sotishingizni yozing (2-40 belgi)");
  if (!phoneOk(phone)) return bad(res, "Telefon formati: +998 90 123 45 67");
  if (!password || password.length < 6) return bad(res, "Parol kamida 6 belgi bo'lsin");
  if (await User.exists({ phone })) return bad(res, "Bu raqam allaqachon ro'yxatdan o'tgan");
  const salt = crypto.randomBytes(16).toString("hex");
  const u = await User.create({ shopName: shopName.trim(), ownerName: ownerName.trim(), sells, phone, salt, hash: hashPw(password, salt) });
  res.status(201).json({ token: sign(String(u._id)), user: uj(u), status: status() });
}));
app.post("/api/auth/login", h(async (req, res) => {
  const u = await User.findOne({ phone: req.body.phone });
  if (!u || hashPw(String(req.body.password || ""), u.salt) !== u.hash) return bad(res, "Raqam yoki parol noto'g'ri");
  res.json({ token: sign(String(u._id)), user: uj(u), status: status() });
}));
// Qolgan hamma /api yo'llari kirishni talab qiladi
app.use("/api", (req, res, next) => { const uid = verify((req.headers.authorization || "").replace("Bearer ", "")); if (!uid) return res.status(401).json({ error: "Qaytadan kiring" }); req.uid = uid; next(); });
app.get("/api/me", h(async (req, res) => { const u = await User.findById(req.uid); if (!u) return res.status(401).json({ error: "Qaytadan kiring" }); res.json({ user: uj(u), status: status() }); }));
app.put("/api/me", h(async (req, res) => {
  const { shopName, telegramChatId } = req.body;
  if (!shopName || shopName.trim().length < 2 || shopName.length > 60) return bad(res, "Do'kon nomi 2-60 belgi bo'lsin");
  if (telegramChatId && !/^-?\d{5,15}$/.test(telegramChatId)) return bad(res, "Telegram ID faqat raqam bo'lsin");
  res.json({ user: uj(await User.findByIdAndUpdate(req.uid, { shopName: shopName.trim(), telegramChatId: telegramChatId || "" }, { new: true })) });
}));

// ================= Hisob-kitob =================
function build(toPay, m) {
  const base = Math.round(toPay / m);
  return Array.from({ length: m }, (_, i) => { const d = new Date(); d.setMonth(d.getMonth() + i + 1); return { no: i + 1, due: d.toISOString().slice(0, 10), amount: i === m - 1 ? toPay - base * (m - 1) : base }; });
}
const paidMap = async (owner) => Object.fromEntries((await Payment.aggregate([{ $match: { owner: new mongoose.Types.ObjectId(owner) } }, { $group: { _id: "$saleId", s: { $sum: "$amount" } } }])).map((x) => [String(x._id), x.s]));
function stat(s, paid = 0) {
  const dueSum = s.schedule.filter((r) => r.due <= today()).reduce((a, r) => a + r.amount, 0);
  let cum = 0; const firstUnpaid = s.schedule.find((r) => (cum += r.amount) > paid);
  const next = s.schedule.find((r) => r.due > today());
  return { paid, debt: s.toPay - paid, overdue: Math.max(0, dueSum - paid), nextDue: next ? next.due : null, dueDate: firstUnpaid ? firstUnpaid.due : null };
}
const sj = (s, pm) => ({
  id: s._id, customerId: s.customerId?._id, customer: nm(s.customerId), phone: s.customerId?.phone, product: s.product, imei: s.imei,
  price: s.price, down: s.down, months: s.months, rate: s.rate, interest: s.interest, toPay: s.toPay, monthly: s.monthly, date: s.date,
  ...stat(s, pm[String(s._id)] || 0),
});
const cj = (c) => ({ id: c._id, firstName: c.firstName, lastName: c.lastName, name: nm(c), phone: c.phone });

app.get("/api/rates", (req, res) => res.json(Array.from({ length: 12 }, (_, i) => ({ months: i + 1, rate: rateFor(i + 1) }))));

// ================= Mijozlar =================
app.get("/api/customers", h(async (req, res) => res.json((await Customer.find({ owner: req.uid }).sort({ createdAt: -1 })).map(cj))));
app.get("/api/customers/:id/history", h(async (req, res) => {
  if (!oid(req.params.id)) return bad(res, "Mijoz topilmadi");
  const [sales, pm] = [await Sale.find({ owner: req.uid, customerId: req.params.id }).populate("customerId"), await paidMap(req.uid)];
  res.json(sales.map((s) => sj(s, pm)));
}));

// ================= Yangi nasiya: mijoz + telefon bir yo'la =================
app.post("/api/deals", h(async (req, res) => {
  const { firstName, lastName, phone, product, imei } = req.body, price = +req.body.price, down = +(req.body.down || 0), months = +req.body.months;
  if (!nameOk(firstName)) return bad(res, "Ism noto'g'ri");
  if (!nameOk(lastName)) return bad(res, "Familiya noto'g'ri");
  if (!phoneOk(phone)) return bad(res, "Telefon formati: +998 90 123 45 67");
  if (!product || product.trim().length < 2 || product.length > 60) return bad(res, "Mahsulot nomi noto'g'ri");
  const withImei = isPhone((await User.findById(req.uid))?.sells);
  if (withImei && !imeiOk(imei)) return bad(res, "IMEI 15 ta raqam bo'lishi va to'g'ri bo'lishi kerak");
  if (withImei && await Sale.exists({ owner: req.uid, imei })) return bad(res, "Bu IMEI bilan telefon allaqachon sotilgan");
  if (!isInt(price) || price < 1000 || price > 1e9) return bad(res, "Narx noto'g'ri");
  if (!isInt(down) || down < 0 || down >= price) return bad(res, "Boshlang'ich to'lov noto'g'ri");
  if (!isInt(months) || months < 1 || months > 12) return bad(res, "Muddat 1 dan 12 oygacha bo'lsin");
  let c = await Customer.findOne({ owner: req.uid, phone });
  if (!c) c = await Customer.create({ owner: req.uid, firstName: firstName.trim(), lastName: lastName.trim(), phone });
  const rate = rateFor(months), financed = price - down, interest = Math.round((financed * rate * months) / 100), toPay = financed + interest;
  const s = await Sale.create({ owner: req.uid, customerId: c._id, product: product.trim(), imei: withImei ? imei : "", price, down, months, rate, interest, toPay, monthly: Math.round(toPay / months), date: today(), schedule: build(toPay, months) });
  res.status(201).json({ saleId: s._id, customerId: c._id, name: nm(c), phone: c.phone, product: s.product, rate, interest, toPay, monthly: s.monthly, firstDue: s.schedule[0].due });
}));
app.get("/api/sales", h(async (req, res) => {
  const [sales, pm] = [await Sale.find({ owner: req.uid }).populate("customerId").sort({ _id: -1 }), await paidMap(req.uid)];
  res.json(sales.map((s) => sj(s, pm)));
}));

// ================= To'lovlar =================
app.post("/api/payments", h(async (req, res) => {
  const sale = oid(req.body.saleId) ? await Sale.findOne({ _id: req.body.saleId, owner: req.uid }) : null;
  if (!sale) return bad(res, "Savdo topilmadi");
  const amount = +req.body.amount, paid = (await paidMap(req.uid))[String(sale._id)] || 0, debt = sale.toPay - paid;
  if (!isInt(amount) || amount < 1 || amount > debt) return bad(res, `Summa 1 dan ${debt} gacha bo'lishi kerak`);
  await Payment.create({ owner: req.uid, saleId: sale._id, amount, date: today() });
  res.status(201).json(stat(sale, paid + amount));
}));

// ================= Xabarlar: AI matn + SMS =================
const tpl = (kind, c) => kind === "confirm"
  ? `Hurmatli ${c.customer}! Siz "${c.shop}" do'konidan ${c.product} mahsulotini nasiyaga oldingiz. Har oy ${fmt(c.monthly)} to'laysiz, birinchi to'lov: ${c.dueDate}. Rahmat! Aloqa: ${c.ownerPhone}`
  : `Hurmatli ${c.customer}! Siz "${c.shop}" do'konidan ${c.product} mahsulotini nasiyaga olgansiz. Hozir ${fmt(c.amountDue)} to'lash vaqti keldi (jami qolgan qarz: ${fmt(c.totalDebt)}). Iltimos, to'lovni amalga oshiring. Aloqa: ${c.ownerPhone}`;
async function aiText(kind, c) {
  const fallback = { text: tpl(kind, c), ai: false };
  if (!process.env.ANTHROPIC_API_KEY) return fallback;
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST", headers: { "content-type": "application/json", "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: process.env.AI_MODEL || "claude-haiku-5-5", max_tokens: 300,
        system: "Sen do'konning yordamchisisan. Mijozga yuboriladigan SMS matnini o'zbek tilida (lotin yozuvida) yoz. 2-3 ta qisqa gap, muloyim va aniq bo'lsin. Do'kon nomini, mahsulot nomini va summani aniq ayt. " + (kind === "confirm" ? "Bu nasiya rasmiylashtirilgani haqida tasdiq xabari." : "Bu to'lov muddati kelgani haqida eslatma: mijoz do'kondan qarzi borligini va shuni to'lashi kerakligini bilsin.") + " Oxirida do'kon egasining raqamini ayt. Faqat oddiy ' belgisini ishlat, emoji ishlatma, 450 belgidan oshirma. Faqat xabar matnini yoz.",
        messages: [{ role: "user", content: JSON.stringify(c) }],
      }),
    });
    const t = (await r.json())?.content?.find((x) => x.type === "text")?.text?.trim();
    if (t && t.length <= 480) return { text: t, ai: true };
  } catch (e) { console.warn("AI ishlamadi, tayyor matn ishlatiladi:", e.message); }
  return fallback;
}
const E_MAIL = process.env.ESKIZ_EMAIL, E_PASS = process.env.ESKIZ_PASSWORD; let eToken = null;
async function eskizLogin() { const f = new FormData(); f.append("email", E_MAIL); f.append("password", E_PASS); eToken = (await (await fetch("https://notify.eskiz.uz/api/auth/login", { method: "POST", body: f })).json())?.data?.token; }
async function sendSms(phone, text) {
  if (!E_MAIL || !E_PASS) { console.log("[SMS demo]", phone, "|", text); return { demo: true }; }
  const go = () => { const f = new FormData(); f.append("mobile_phone", phone.replace(/\D/g, "")); f.append("message", text); f.append("from", "4546"); return fetch("https://notify.eskiz.uz/api/message/sms/send", { method: "POST", headers: { Authorization: "Bearer " + eToken }, body: f }); };
  if (!eToken) await eskizLogin();
  let r = await go(); if (r.status === 401) { await eskizLogin(); r = await go(); }
  if (!r.ok) throw new Error("SMS yuborilmadi (" + r.status + ")");
  return { demo: false };
}
const ctxOf = (user, s, c, st) => ({ shop: user.shopName, customer: nm(c), product: s.product, amountDue: st.overdue || s.monthly, totalDebt: st.debt, monthly: s.monthly, dueDate: st.dueDate || s.schedule[0].due, ownerPhone: user.phone });

app.post("/api/sms", h(async (req, res) => {
  const c = oid(req.body.customerId) ? await Customer.findOne({ _id: req.body.customerId, owner: req.uid }) : null, text = String(req.body.text || "").trim();
  if (!c) return bad(res, "Mijoz topilmadi");
  if (text.length < 3 || text.length > 480) return bad(res, "Xabar matni 3 dan 480 belgigacha bo'lsin");
  res.json(await sendSms(c.phone, text));
}));
app.post("/api/sales/:id/ai-text", h(async (req, res) => {
  const s = oid(req.params.id) ? await Sale.findOne({ _id: req.params.id, owner: req.uid }).populate("customerId") : null;
  if (!s) return bad(res, "Savdo topilmadi");
  const [user, pm] = [await User.findById(req.uid), await paidMap(req.uid)];
  res.json(await aiText(req.body.kind === "confirm" ? "confirm" : "reminder", ctxOf(user, s, s.customerId, stat(s, pm[String(s._id)] || 0))));
}));

// To'lov vaqti kelgan mijozlarga AI yozgan xabar SMS orqali boradi (kuniga bir marta)
async function remindOwner(user, force = false) {
  const [sales, pm] = [await Sale.find({ owner: user._id }).populate("customerId"), await paidMap(String(user._id))], items = [];
  for (const s of sales) {
    const st = stat(s, pm[String(s._id)] || 0), c = s.customerId;
    if (!c || st.debt <= 0 || st.overdue <= 0) continue;
    if (!force && (await Reminder.exists({ saleId: s._id, date: today() }))) continue;
    const { text, ai } = await aiText("reminder", ctxOf(user, s, c, st));
    let mode = "sms";
    try { mode = (await sendSms(c.phone, text)).demo ? "demo" : "sms"; } catch (e) { mode = "xato: " + e.message; }
    await Reminder.updateOne({ saleId: s._id, date: today() }, { owner: user._id, text, mode }, { upsert: true });
    items.push({ customer: nm(c), phone: c.phone, text, mode, ai });
  }
  if (process.env.TELEGRAM_BOT_TOKEN && user.telegramChatId && items.length)
    fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: user.telegramChatId, text: `${items.length} ta mijozga eslatma yuborildi:\n` + items.map((i) => i.customer).join(", ") }) }).catch(() => {});
  return items;
}
app.post("/api/reminders/run", h(async (req, res) => res.json({ items: await remindOwner(await User.findById(req.uid), !!req.body.force) })));
// 09:00 dan keyin har daqiqada tekshiradi: kompyuter 09:00 da o'chiq bo'lsa ham, yoqilganda yuboriladi (kuniga bir marta)
let checking = false;
setInterval(async () => {
  if (checking || new Date().getHours() < 9) return;
  checking = true;
  try { for (const u of await User.find()) await remindOwner(u).catch(console.error); } catch (e) { console.error(e); }
  checking = false;
}, 60000);

// ================= Hisobot =================
app.get("/api/report", h(async (req, res) => {
  const [sales, pm, month] = [await Sale.find({ owner: req.uid }).populate("customerId"), await paidMap(req.uid), today().slice(0, 7)];
  let totalDebt = 0, totalOverdue = 0; const by = {};
  for (const s of sales) { const st = stat(s, pm[String(s._id)] || 0); totalDebt += st.debt; totalOverdue += st.overdue; by[nm(s.customerId)] = (by[nm(s.customerId)] || 0) + st.debt; }
  const pays = await Payment.find({ owner: req.uid, date: { $regex: "^" + month } });
  const monthIncome = pays.reduce((a, p) => a + p.amount, 0) + sales.filter((s) => s.date.startsWith(month)).reduce((a, s) => a + s.down, 0);
  res.json({ totalDebt, monthIncome, totalOverdue, byCustomer: Object.entries(by).map(([name, debt]) => ({ name, debt })).filter((x) => x.debt > 0).sort((a, b) => b.debt - a.debt) });
}));

// ================= MongoDB ga ulanish =================
mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/debt", { serverSelectionTimeoutMS: 5000 })
  .then(() => app.listen(process.env.PORT || 3000, () => console.log("Server ishga tushdi")))
  .catch((e) => { console.error("MongoDB ulanmadi:", e.message, "\nYechim: `docker compose up -d` (README ga qarang) yoki MONGO_URI ni yozing."); process.exit(1); });
