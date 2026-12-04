const express = require("express");
const crypto = require("crypto");
const { Pool } = require("pg");

const app = express();
app.use(express.json({ limit: "20kb" }));
app.use(express.static("public"));

const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const SESSION_SECRET = process.env.SESSION_SECRET;
const DATABASE_URL = process.env.DATABASE_URL;

if (!ADMIN_PASSWORD || !SESSION_SECRET || !DATABASE_URL) {
  console.error("Missing ADMIN_PASSWORD, SESSION_SECRET, or DATABASE_URL environment variable.");
  process.exit(1);
}

const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS feedback (
      id BIGSERIAL PRIMARY KEY,
      player_name VARCHAR(32) NOT NULL,
      category VARCHAR(40) NOT NULL,
      message TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}
const b64 = value => Buffer.from(value).toString("base64url");
function makeToken() {
  const payload = b64(JSON.stringify({ exp: Date.now() + 8 * 60 * 60 * 1000 }));
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  return payload + "." + sig;
}
function validToken(token) {
  if (!token || !token.includes(".")) return false;
  const [payload, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try { return JSON.parse(Buffer.from(payload, "base64url").toString()).exp > Date.now(); }
  catch { return false; }
}
function requireAdmin(req, res, next) {
  const token = (req.headers.cookie || "").split(";").map(x => x.trim()).find(x => x.startsWith("de_admin="))?.slice(9);
  if (!validToken(token)) return res.status(401).json({ error: "Bạn chưa đăng nhập." });
  next();
}

app.post("/api/feedback", async (req, res) => {
  try {
    const player = String(req.body.player_name || "").trim();
    const category = String(req.body.category || "").trim();
    const message = String(req.body.message || "").trim();
    if (!/^[A-Za-z0-9_]{3,32}$/.test(player)) return res.status(400).json({ error: "Tên Minecraft phải dài 3–32 ký tự, chỉ gồm chữ, số và dấu _." });
    if (!["Lỗi máy chủ", "Đề xuất tính năng", "Minigame / Bản đồ", "Báo cáo người chơi", "Khác"].includes(category)) return res.status(400).json({ error: "Danh mục không hợp lệ." });
    if (message.length < 5 || message.length > 3000) return res.status(400).json({ error: "Nội dung phải từ 5 đến 3000 ký tự." });
    await pool.query("INSERT INTO feedback (player_name, category, message) VALUES ($1, $2, $3)", [player, category, message]);
    res.json({ ok: true, message: "Đã gửi góp ý thành công!" });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Máy chủ chưa lưu được góp ý. Hãy thử lại sau." });
  }
});

app.post("/api/admin/login", (req, res) => {
  const password = String(req.body.password || "");
  const a = Buffer.from(password);
  const b = Buffer.from(ADMIN_PASSWORD);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return res.status(401).json({ error: "Mật khẩu không đúng." });
  res.setHeader("Set-Cookie", `de_admin=${makeToken()}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=28800`);
  res.json({ ok: true });
});

app.post("/api/admin/logout", requireAdmin, (req, res) => {
  res.setHeader("Set-Cookie", "de_admin=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0");
  res.json({ ok: true });
});

app.get("/api/admin/players", requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT player_name, COUNT(*)::int AS total, MAX(created_at) AS latest
      FROM feedback GROUP BY player_name ORDER BY latest DESC
    `);
    res.json(result.rows);
  } catch (e) { console.error(e); res.status(500).json({ error: "Không tải được danh sách." }); }
});

app.get("/api/admin/players/:name", requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, player_name, category, message, created_at FROM feedback WHERE LOWER(player_name)=LOWER($1) ORDER BY created_at DESC",
      [req.params.name]
    );
    res.json(result.rows);
  } catch (e) { console.error(e); res.status(500).json({ error: "Không tải được góp ý." }); }
});

initDb().then(() => app.listen(PORT, () => console.log(`DARK EMPIRE feedback server listening on ${PORT}`)))
  .catch(err => { console.error("Database connection failed:", err); process.exit(1); });
