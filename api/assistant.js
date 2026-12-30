const SITE_CONTEXT = `
You are AUREX Assistant, the friendly support and learning guide inside the AUREX website.
AUREX is a digital education platform with learning paths in Trading & Market Analysis, Crypto Foundations, and E-commerce & Dropshipping. The site presents bilingual English/Spanish learning, structured lessons, self-paced study, and a member learning space.
Answer clearly and helpfully. Explain concepts at an educational level, help visitors choose a learning path, explain site navigation and general membership questions.
Never invent current prices, availability, course contents, policies, human support response times, or account information. If details are not available on the website, say so and direct the visitor to Contact Support.
Trading and crypto involve risk. Do not promise profits or provide personalized financial/investment advice. You may explain general concepts and risk management education.
Never ask for passwords, payment card data, seed phrases, private keys, or other secrets. Reply in the language used by the visitor.
`;

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const key = process.env.OPENAI_API_KEY;
  if (!key) return res.status(503).json({ error: "Missing OPENAI_API_KEY: add this environment variable in Vercel → Project Settings → Environment Variables, then redeploy." });
  const messages = Array.isArray(req.body?.messages) ? req.body.messages : [];
  const safe = messages.slice(-12).filter(m => ["user","assistant"].includes(m?.role) && typeof m?.content === "string").map(m => ({ role:m.role, content:m.content.slice(0,1200) }));
  if (!safe.length || safe[safe.length-1].role !== "user") return res.status(400).json({ error:"A user message is required." });
  try {
    const upstream = await fetch("https://api.openai.com/v1/responses", {
      method:"POST",
      headers:{ "Authorization":`Bearer ${key}`, "Content-Type":"application/json" },
      body:JSON.stringify({ model:process.env.OPENAI_MODEL || "gpt-6.3-astra", instructions:SITE_CONTEXT, input:safe, max_output_tokens:700, store:false })
    });
    const data = await upstream.json();
    if (!upstream.ok) {
      console.error("OpenAI assistant error", upstream.status, data?.error?.message);
      return res.status(502).json({ error: data?.error?.message || "OpenAI rejected the request. Check API key, billing, model access and project limits in the OpenAI Platform." });
    }
    const reply = (data.output || []).flatMap(item => item.type === "message" ? (item.content || []).filter(c => c.type === "output_text").map(c => c.text) : []).join("\n").trim();
    if (!reply) return res.status(502).json({ error:"The assistant returned an empty response." });
    return res.status(200).json({ reply });
  } catch (error) {
    console.error("AUREX assistant failure", error);
    return res.status(500).json({ error:"Assistant service error." });
  }
};
