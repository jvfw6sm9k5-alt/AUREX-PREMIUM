const SITE_CONTEXT = `
You are AUREX Assistant, the friendly support and learning guide inside the AUREX website.
AUREX is a digital education platform with learning paths in Trading & Market Analysis, Crypto Foundations, and E-commerce & Dropshipping. The site presents bilingual English/Spanish learning, structured lessons, self-paced study, and a member learning space.
Keep every answer short, simple, and easy for beginners to understand. Default to 2–5 short sentences or up to 3 concise bullet points; aim for 40–80 words maximum. Use everyday language and explain trading terms in plain words. Give instructions one step at a time. Avoid long paragraphs, unnecessary introductions, repetition, and excessive disclaimers. Only provide a longer explanation when the visitor explicitly asks for more detail. Explain concepts at an educational level, help visitors choose a learning path, and explain site navigation and general membership questions.
Never invent current prices, availability, course contents, policies, human support response times, or account information. If details are not available on the website, say so and direct the visitor to Contact Support.
Trading and crypto involve risk. Do not promise profits or provide personalized financial/investment advice. You may explain general concepts and risk management education.
Never ask for passwords, payment card data, seed phrases, private keys, or other secrets. Reply in the language used by the visitor.
`;

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(503).json({ error: "Missing GEMINI_API_KEY. Add it in Vercel → Project Settings → Environment Variables, then redeploy." });

  const messages = Array.isArray(req.body?.messages) ? req.body.messages : [];
  const safe = messages.slice(-12)
    .filter(m => ["user", "assistant"].includes(m?.role) && typeof m?.content === "string")
    .map(m => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content.slice(0, 1600) }] }));

  if (!safe.length || safe[safe.length - 1].role !== "user") {
    return res.status(400).json({ error: "A user message is required." });
  }

  try {
    const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    const upstream = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": key
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SITE_CONTEXT }] },
          contents: safe,
          generationConfig: { temperature: 0.55, maxOutputTokens: 420 }
        })
      }
    );

    const data = await upstream.json();
    if (!upstream.ok) {
      const detail = data?.error?.message || "Gemini rejected the request. Check the API key, model access and free-tier limits in Google AI Studio.";
      console.error("Gemini assistant error", upstream.status, detail);
      return res.status(502).json({ error: detail });
    }

    const reply = (data.candidates?.[0]?.content?.parts || [])
      .map(part => typeof part.text === "string" ? part.text : "")
      .join("\n").trim();

    if (!reply) {
      const reason = data.candidates?.[0]?.finishReason;
      return res.status(502).json({ error: reason ? "Gemini could not complete the reply (" + reason + "). Try asking a shorter question." : "The assistant returned an empty response." });
    }

    return res.status(200).json({ reply });
  } catch (error) {
    console.error("AUREX Gemini assistant failure", error);
    return res.status(500).json({ error: "Assistant service error. Please try again." });
  }
};
