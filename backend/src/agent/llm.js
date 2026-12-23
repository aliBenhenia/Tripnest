/**
 * One chat call with tool calling, tried on several free or keyless providers
 * in turn. The first that answers stays in use for the rest of the request.
 *
 *  1. Vercel AI Gateway: signs in with the deployment's own OIDC token, no key.
 *  2. OpenRouter: only if OPENROUTER_API_KEY is set (free models).
 *  3. Pollinations: free and keyless.
 *
 * If all fail, the caller builds the plan without a model (see planner.js),
 * so a trip plan always comes back.
 */

// A provider that failed is skipped for a few minutes, so one outage doesn't slow every request.
const resting = new Map();
const REST_MS = 5 * 60 * 1000;

function providers(req) {
  const list = [];
  const oidc = req.get('x-vercel-oidc-token') || process.env.VERCEL_OIDC_TOKEN;
  const gatewayKey = process.env.AI_GATEWAY_API_KEY || oidc;
  if (gatewayKey) {
    list.push({
      name: 'vercel-ai-gateway',
      url: 'https://ai-gateway.vercel.sh/v1/chat/completions',
      headers: { Authorization: `Bearer ${gatewayKey}` },
      model: process.env.AGENT_MODEL || 'openai/gpt-4.1-mini',
    });
  }
  if (process.env.OPENROUTER_API_KEY) {
    list.push({
      name: 'openrouter',
      url: 'https://openrouter.ai/api/v1/chat/completions',
      headers: { Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`, 'HTTP-Referer': 'https://tripnest-app-tawny.vercel.app', 'X-Title': 'Tripnest' },
      model: process.env.OPENROUTER_MODEL || 'openai/gpt-oss-20b:free',
    });
  }
  list.push({
    name: 'pollinations',
    url: process.env.POLLINATIONS_URL || 'https://text.pollinations.ai/openai',
    headers: {},
    model: 'openai',
  });
  return list;
}

/** Reads a tool call out of plain text, for models that write JSON instead of calling tools. */
function toolFromText(content) {
  if (!content) return null;
  const m = content.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    const j = JSON.parse(m[0]);
    const name = j.tool || j.name || j.function;
    const args = j.args || j.arguments || j.parameters;
    if (typeof name === 'string' && args && typeof args === 'object') {
      return [{ id: `t${Date.now()}`, type: 'function', function: { name, arguments: JSON.stringify(args) } }];
    }
  } catch { /* not JSON */ }
  return null;
}

function createChat(req) {
  const all = providers(req);
  let sticky = null;

  return async function chat(messages, tools, { timeout = 25000 } = {}) {
    const order = sticky ? [sticky, ...all.filter((p) => p !== sticky)] : all;
    const errors = [];
    for (const p of order) {
      if (p !== sticky && (resting.get(p.name) || 0) > Date.now()) continue;
      try {
        const res = await fetch(p.url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...p.headers },
          body: JSON.stringify({ model: p.model, messages, tools, tool_choice: 'auto', temperature: 0.4, max_tokens: 1800 }),
          signal: AbortSignal.timeout(timeout),
        });
        if (!res.ok) throw new Error(`${res.status} ${(await res.text().catch(() => '')).slice(0, 200)}`);
        const data = await res.json();
        const msg = data.choices?.[0]?.message;
        if (!msg) throw new Error('empty answer');
        if (!msg.tool_calls?.length) {
          const parsed = toolFromText(msg.content);
          if (parsed) msg.tool_calls = parsed;
        }
        sticky = p;
        resting.delete(p.name);
        return { message: msg, engine: p.name };
      } catch (e) {
        errors.push(`${p.name}: ${e.message}`);
        console.warn(`AI provider ${p.name} failed:`, e.message);
        resting.set(p.name, Date.now() + REST_MS);
        if (p === sticky) sticky = null;
      }
    }
    const err = new Error(`No AI provider answered (${errors.join('; ')})`);
    err.noModel = true;
    throw err;
  };
}

module.exports = { createChat };
