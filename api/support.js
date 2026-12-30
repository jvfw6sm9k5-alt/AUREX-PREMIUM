module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error:"Method not allowed" });
  const { name, email, message } = req.body || {};
  if (typeof name !== "string" || typeof email !== "string" || typeof message !== "string" ||
      name.trim().length < 2 || name.length > 80 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 180 ||
      message.trim().length < 8 || message.length > 3000) {
    return res.status(400).json({ error:"Please provide a valid name, email and message." });
  }
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.SUPPORT_TO_EMAIL;
  const from = process.env.SUPPORT_FROM_EMAIL;
  if (!apiKey || !to || !from) return res.status(503).json({ error:"Support email is not configured. Add RESEND_API_KEY, SUPPORT_TO_EMAIL and SUPPORT_FROM_EMAIL in Vercel." });
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method:"POST",
      headers:{ Authorization:`Bearer ${apiKey}`, "Content-Type":"application/json" },
      body:JSON.stringify({ from, to:[to], reply_to:email, subject:`AUREX support request — ${name.trim()}`, text:`Name: ${name.trim()}\nEmail: ${email.trim()}\n\nMessage:\n${message.trim()}` })
    });
    const data = await r.json();
    if (!r.ok) {
      console.error("Support email error", r.status, data);
      return res.status(502).json({ error:"We couldn't send your request. Please try again later." });
    }
    return res.status(200).json({ ok:true });
  } catch (error) {
    console.error("Support endpoint error", error);
    return res.status(500).json({ error:"Support service error." });
  }
};
