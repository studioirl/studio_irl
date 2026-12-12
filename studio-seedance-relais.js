/*
 * Relais Studio IRL ↔ SeedanceAPI / Picsart (Cloudflare Worker)
 * - Met en ligne les photos / vidéos / voix envoyées par le studio (stockage R2, lien public)
 * - Transmet les demandes de génération et de suivi à seedanceapi.org (évite les blocages du navigateur)
 * - Transmet les demandes /picsart/... à https://api.picsart.com/... (génération Seedance via Picsart)
 * La clé SeedanceAPI de l'élève passe dans l'en-tête Authorization ; le relais ne la garde jamais.
 * Liaison requise : un bucket R2 lié sous le nom FILES.
 */
const MAX_BYTES = 50 * 1024 * 1024; // 50 Mo par fichier
const EXT = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp',
  'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm',
  'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/wav': 'wav', 'audio/x-wav': 'wav',
  'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/aac': 'aac', 'audio/ogg': 'ogg'
};
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Max-Age': '86400'
};
function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname;
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });

    try {
      // 1) Mise en ligne d'un fichier
      if (path === '/upload' && req.method === 'POST') {
        if (!(req.headers.get('Authorization') || '').startsWith('Bearer ')) return json({ error: 'Clé SeedanceAPI manquante' }, 401);
        const type = (req.headers.get('Content-Type') || 'application/octet-stream').split(';')[0].trim();
        const buf = await req.arrayBuffer();
        if (!buf.byteLength) return json({ error: 'Fichier vide' }, 400);
        if (buf.byteLength > MAX_BYTES) return json({ error: 'Fichier trop lourd (50 Mo max)' }, 413);
        const id = crypto.randomUUID() + '.' + (EXT[type] || 'bin');
        await env.FILES.put(id, buf, { httpMetadata: { contentType: type } });
        return json({ url: url.origin + '/f/' + id });
      }

      // 2) Lecture publique d'un fichier (utilisée par SeedanceAPI)
      if (path.startsWith('/f/') && (req.method === 'GET' || req.method === 'HEAD')) {
        const obj = await env.FILES.get(path.slice(3));
        if (!obj) return new Response('Introuvable', { status: 404, headers: CORS });
        return new Response(req.method === 'HEAD' ? null : obj.body, {
          headers: {
            ...CORS,
            'Content-Type': (obj.httpMetadata && obj.httpMetadata.contentType) || 'application/octet-stream',
            'Content-Length': String(obj.size),
            'Cache-Control': 'public, max-age=86400'
          }
        });
      }

      // 3) Transmission vers Picsart : /picsart/workflows/v1/models/submit, /picsart/workflows/v1/models/{id}/result
      if (path.startsWith('/picsart/')) {
        const init = { method: req.method, headers: { 'Authorization': req.headers.get('Authorization') || '' } };
        if (req.method === 'POST') { init.headers['Content-Type'] = 'application/json'; init.body = await req.text(); }
        const r = await fetch('https://api.picsart.com' + path.slice(8) + url.search, init);
        return new Response(await r.text(), { status: r.status, headers: { ...CORS, 'Content-Type': 'application/json' } });
      }

      // 4) Transmission vers SeedanceAPI : /v2/generate, /v2/status, /v3/generate, /v3/status
      const m = path.match(/^\/(v2|v3)\/(generate|status)$/);
      if (m) {
        const init = { method: req.method, headers: { 'Authorization': req.headers.get('Authorization') || '', 'Content-Type': 'application/json' } };
        if (req.method === 'POST') init.body = await req.text();
        const r = await fetch('https://seedanceapi.org/' + m[1] + '/' + m[2] + url.search, init);
        return new Response(await r.text(), { status: r.status, headers: { ...CORS, 'Content-Type': 'application/json' } });
      }

      return json({ error: 'Route inconnue' }, 404);
    } catch (e) {
      return json({ error: String((e && e.message) || e) }, 500);
    }
  }
};
