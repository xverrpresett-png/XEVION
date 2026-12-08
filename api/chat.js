const MODEL = "gemini-flash-latest";

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", process.env.ALLOWED_ORIGIN || "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ reply: "Method not allowed" });

  const { messages = [], context = "" } = req.body || {};
  const contents = messages.slice(-10).map(m => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: String(m.content).slice(0, 1000) }]
  }));

  const system = "Kamu Xevion, asisten ramah XVEER STORE. Jawab singkat dalam bahasa Indonesia santai, tanpa markdown. Hanya bahas toko ini. Kalau tidak tahu, arahkan ke admin WhatsApp. Data toko:\n" + context;

  try {
    if (!process.env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY kosong");
    const r = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/" + MODEL + ":generateContent",
      {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents,
          generationConfig: { maxOutputTokens: 1024 }
        })
      }
    );
    const d = await r.json();
    if (!r.ok || d.error) console.error("Gemini error:", r.status, JSON.stringify(d.error || d));
    const cand = d.candidates && d.candidates[0];
    if (cand && cand.finishReason && cand.finishReason !== "STOP") console.error("finishReason:", cand.finishReason);
    const parts = (cand && cand.content && cand.content.parts) || [];
    const reply = parts.filter(p => p.text && !p.thought).map(p => p.text).join("").trim();
    res.status(200).json({ reply: reply || "Maaf, lagi ada gangguan." });
  } catch (e) {
    console.error("chat error:", e);
    res.status(200).json({ reply: "Maaf, lagi ada gangguan." });
  }
}
