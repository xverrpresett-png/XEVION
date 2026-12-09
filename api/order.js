const { Redis } = require("@upstash/redis");
const crypto = require("crypto");
const redis = Redis.fromEnv();

const PRODUK = {
  "alight-motion": { nama: "Alight Motion Premium", harga: 20000 },
};

const BOLEH = "https://xveerstore.my.id";

module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", BOLEH);
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Harus POST" });

  try {
    const { produk, email } = req.body || {};
    const item = PRODUK[produk];
    if (!item) return res.status(400).json({ error: "Produk nggak ada" });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || ""))
      return res.status(400).json({ error: "Email nggak valid" });

    const orderId = "XV-" + crypto.randomBytes(4).toString("hex").toUpperCase();
    await redis.set(
      "order:" + orderId,
      { orderId, produk, email, total: item.harga, status: "pending" },
      { ex: 86400 }
    );
    res.status(200).json({ orderId, produk: item.nama, total: item.harga });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Server error, coba lagi" });
  }
};
