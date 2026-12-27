// 出口可達性探測（證據用，非產品）：CF 出口能不能打 bilibili Index-Translate 上游。
// 臨時部署用：npx wrangler deploy（在 probes/cf-egress/ 下）。測完刪除。
const UP = "https://index-translate.bilibili.com";
const UA = "Index-Translate-Proxy/0.1 (+https://github.com/Lawlietr/Index-Translate-Proxy)";
const KEEP = ["server", "cf-ray", "cf-cache-status", "x-cache-webcdn", "via", "content-type", "retry-after"];

function pick(headers) {
  const out = {};
  for (const k of KEEP) {
    const v = headers.get(k);
    if (v) out[k] = v.length > 90 ? v.slice(0, 90) + "…" : v;
  }
  return out;
}

export default {
  async fetch(request) {
    const path = new URL(request.url).pathname.replace(/^\//, "");
    if (path === "models") {
      const t0 = Date.now();
      let r, body;
      try {
        r = await fetch(`${UP}/v1/models`, { headers: { "user-agent": UA, accept: "application/json" } });
        body = await r.text();
      } catch (e) {
        return Response.json({ error: String(e).slice(0, 300) }, { status: 502 });
      }
      return Response.json({
        status: r.status,
        headers: pick(r.headers),
        timing_ms: Date.now() - t0,
        body: body.slice(0, 300),
      });
    }
    if (path === "chat") {
      const t0 = Date.now();
      let r, body;
      try {
        r = await fetch(`${UP}/v1/chat/completions`, {
          method: "POST",
          headers: { "content-type": "application/json", "user-agent": UA },
          body: JSON.stringify({
            model: "Index-Translate-35B-A3B",
            messages: [
              { role: "system", content: "把使用者給的每一行譯成繁體中文。只輸出譯文，每行前有原編號。" },
              { role: "user", content: "1. The cat sat on the mat." },
            ],
            temperature: 0,
            stream: true,
            max_tokens: 64,
            stream_options: { include_usage: true },
            chat_template_kwargs: { enable_thinking: false },
          }),
        });
        body = await r.text();
      } catch (e) {
        return Response.json({ error: String(e).slice(0, 300) }, { status: 502 });
      }
      return Response.json({
        status: r.status,
        headers: pick(r.headers),
        timing_ms: Date.now() - t0,
        body: body.slice(0, 400),
      });
    }
    return Response.json({ ok: true, routes: ["models", "chat"] });
  },
};
