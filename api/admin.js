import { createHmac } from 'node:crypto';

const AUTH_SECRET = process.env.AUTH_SECRET || '';
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || '').toLowerCase();

export const config = { maxDuration: 30 };

function verifyToken(token, secret){
  try{
    const parts = token.split('.');
    if(parts.length !== 3) return null;
    const [h, p, s] = parts;
    const expected = createHmac('sha256', secret).update(h + '.' + p).digest('base64url');
    if(expected !== s) return null;
    return JSON.parse(Buffer.from(p, 'base64url').toString());
  }catch{ return null; }
}
function getCookie(req, name){
  const raw = req.headers.cookie || '';
  const parts = raw.split(';');
  for(const part of parts){
    const [k, ...v] = part.trim().split('=');
    if(k === name) return v.join('=');
  }
  return null;
}
async function requireAdmin(req){
  const token = getCookie(req, 'm2l_session');
  if(!token) return { error: 'no session', status: 401 };
  const data = verifyToken(token, AUTH_SECRET);
  if(!data) return { error: 'invalid session', status: 401 };
  if(data.email.toLowerCase() !== ADMIN_EMAIL) return { error: 'bukan admin', status: 403 };
  return { admin: data };
}

export default async function handler(req, res){
  try{
    const check = await requireAdmin(req);
    if(check.error) return res.status(check.status).json({ ok: false, error: check.error });
    const u = new URL(req.url, 'http://localhost');
    const action = u.searchParams.get('action');
    if(!process.env.KV_REST_API_URL) return res.status(200).json({ ok: false, error: 'Vercel KV belum diset' });
    const { kv } = await import('@vercel/kv');

    if(action === 'list'){
      try{
        const keys = await kv.keys('user:*');
        const users = [];
        for(const k of keys){
          const data = await kv.get(k);
          const email = k.replace('user:', '');
          users.push({ email, ...(data || {}) });
        }
        return res.status(200).json({ ok: true, users });
      }catch(e){ return res.status(500).json({ ok: false, error: String(e) }); }
    }

    if(action === 'set'){
      const email = (u.searchParams.get('email') || '').toLowerCase();
      const limitRaw = u.searchParams.get('limit');
      const paidFlag = u.searchParams.get('paid') === '1';
      if(!email) return res.status(400).json({ ok: false, error: 'email kosong' });
      const limit = parseInt(limitRaw, 10);
      if(isNaN(limit) || limit < 0) return res.status(400).json({ ok: false, error: 'limit invalid' });
      try{
        const existing = (await kv.get('user:' + email)) || {};
        const next = { ...existing, limit, updatedAt: Date.now() };
        if(paidFlag){
          next.paid = true;
          if(typeof existing.paidUsed !== 'number') next.paidUsed = 0;
          delete next.used;
          delete next.day;
        } else {
          next.paid = false;
          delete next.paidUsed;
        }
        await kv.set('user:' + email, next);
        return res.status(200).json({ ok: true, email, limit, paid: paidFlag });
      }catch(e){ return res.status(500).json({ ok: false, error: String(e) }); }
    }

    if(action === 'reset'){
      const email = (u.searchParams.get('email') || '').toLowerCase();
      if(!email) return res.status(400).json({ ok: false, error: 'email kosong' });
      try{
        const existing = (await kv.get('user:' + email)) || {};
        const next = { ...existing };
        if(existing.paid === true){
          next.paidUsed = 0;
        } else {
          next.day = 'reset';
          next.used = 0;
        }
        await kv.set('user:' + email, next);
        return res.status(200).json({ ok: true, email });
      }catch(e){ return res.status(500).json({ ok: false, error: String(e) }); }
    }

    return res.status(400).json({ ok: false, error: 'action tidak valid' });
  }catch(e){ return res.status(500).json({ ok: false, error: String(e) }); }
}
