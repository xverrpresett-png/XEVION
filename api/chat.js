const MODELS = ["gemini-flash-latest", "gemini-2.5-flash-lite"];

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function callGemini(model, body) {
  const r = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent",
    {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
      body: JSON.stringify(body)
    }
  );
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.error) {
    console.error("Gemini error:", model, r.status, JSON.stringify(d.error || d));
    return { ok: false, status: r.status };
  }
  const cand = d.candidates && d.candidates[0];
  if (cand && cand.finishReason && cand.finishReason !== "STOP") console.error("finishReason:", model, cand.finishReason);
  const parts = (cand && cand.content && cand.content.parts) || [];
  const text = parts.filter(p => p.text && !p.thought).map(p => p.text).join("").trim();
  return text ? { ok: true, text } : { ok: false, status: 0 };
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", process.env.ALLOWED_ORIGIN || "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ reply: "Method not allowed" });
  if (!process.env.GEMINI_API_KEY) {
    console.error("GEMINI_API_KEY kosong");
    return res.status(502).json({ error: "no-key" });
  }

  const { messages = [], context = "" } = req.body || {};
  const contents = messages.slice(-10).map(m => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: String(m.content).slice(0, 1000) }]
  }));
  const system = "Kamu Xevion, asisten ramah XVEER STORE. Jawab singkat dalam bahasa Indonesia santai, tanpa markdown. Hanya bahas toko ini. Kalau tidak tahu, arahkan ke admin WhatsApp. Data toko:\n" + String(context).slice(0, 6000);
  const body = {
    systemInstruction: { parts: [{ text: system }] },
    contents,
    generationConfig: { maxOutputTokens: 1024 }
  };

  try {
    for (const model of MODELS) {
      for (let attempt = 0; attempt < 2; attempt++) {
        const out = await callGemini(model, body);
        if (out.ok) return res.status(200).json({ reply: out.text });
        if (out.status && ![429, 500, 503].includes(out.status)) break; // error permanen, ganti model
        await sleep(600);
      }
    }
  } catch (e) {
    console.error("chat error:", e);
  }
  // Semua gagal: website otomatis pakai jawaban offline
  res.status(502).json({ error: "upstream" });
}
