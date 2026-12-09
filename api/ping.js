module.exports = async (req, res) => {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return res.status(500).json({ ok: false, error: "env belum terbaca" });
  const r = await fetch(`${url}/set/tes/halo`, { headers: { Authorization: `Bearer ${token}` } });
  res.status(200).json({ ok: true, data: await r.json() });
};
