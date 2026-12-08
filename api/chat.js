export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", process.env.ALLOWED_ORIGIN || "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ reply: "Method not allowed" });

  const { messages = [], context = "" } = req.body || {};
  const clean = messages.slice(-10).map(m => ({
    role: m.role === "assistant" ? "assistant" : "user",
    content: String(m.content).slice(0, 1000)
  }));

  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01"
    },
    body: JSON.stringify({
      model: "claude-haiku-5-5",
      max_tokens: 500,
      system: "Kamu Xevion, asisten ramah XVEER STORE. Jawab singkat dalam bahasa Indonesia santai, tanpa markdown. Hanya bahas toko ini. Kalau tidak tahu, arahkan ke admin WhatsApp. Data toko:\n" + context,
      messages: clean
    })
  });
  const d = await r.json();
  const reply = (d.content && d.content[0] && d.content[0].text) || "Maaf, lagi ada gangguan.";
  res.status(200).json({ reply });
}
