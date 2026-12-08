export default {
  async fetch(req, env) {
    const cors = {
      "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    if (req.method !== "POST") return new Response("ok", { headers: cors });
    const { messages = [], context = "" } = await req.json();
    const clean = messages.slice(-10).map(m => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: String(m.content).slice(0, 1000)
    }));
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: "claude-haiku-5-5",
        max_tokens: 500,
        system: "Kamu Veerbot, asisten ramah XVEER STORE. Jawab singkat dalam bahasa Indonesia santai, tanpa markdown. Hanya bahas toko ini. Kalau tidak tahu, arahkan ke admin WhatsApp. Data toko:\n" + context,
        messages: clean
      })
    });
    const d = await r.json();
    const reply = (d.content && d.content[0] && d.content[0].text) || "Maaf, lagi ada gangguan.";
    return new Response(JSON.stringify({ reply }), { headers: { ...cors, "content-type": "application/json" } });
  }
};
