// Função da Vercel: entrega as credenciais do TURN sem expor a chave da conta no código público.
// Cadastre METERED_API_KEY nas variáveis de ambiente do projeto na Vercel (e METERED_APP, se o app mudar de nome).
let cache = null;
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'private, no-store');
  // Só responde ao próprio site. Não é uma barreira absoluta (fora do navegador dá para forjar), mas evita o uso por outros sites.
  if (req.headers['sec-fetch-site'] !== 'same-origin') return res.status(403).json({ error: 'origem não permitida' });
  const key = process.env.METERED_API_KEY, app = process.env.METERED_APP || 'meutelao';
  if (!key) return res.status(503).json({ error: 'METERED_API_KEY não configurada' });
  try {
    if (!cache || Date.now() - cache.at > 10 * 60e3) {
      const r = await fetch(`https://${app}.metered.live/api/v1/turn/credentials?apiKey=${encodeURIComponent(key)}`, { signal: AbortSignal.timeout(3500) });
      const list = await r.json();
      if (!r.ok || !Array.isArray(list)) throw new Error('resposta ' + r.status);
      cache = { at: Date.now(), list };
    }
    return res.status(200).json(cache.list);
  } catch (e) {
    console.error('turn', e.message);
    return res.status(502).json({ error: 'TURN indisponível' });
  }
};
