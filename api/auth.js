import { createHmac, randomBytes } from 'node:crypto';

const CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || '';
const AUTH_SECRET = process.env.AUTH_SECRET || '';
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || '').toLowerCase();

export const config = { maxDuration: 30 };

function b64url(s){ return Buffer.from(s).toString('base64url'); }
function sign(payload, secret){
  const h = b64url(JSON.stringify({ alg:'HS256', typ:'JWT' }));
  const p = b64url(JSON.stringify({ ...payload, iat: Math.floor(Date.now()/1000) }));
  const data = h + '.' + p;
  const sig = createHmac('sha256', secret).update(data).digest('base64url');
  return data + '.' + sig;
}
function verify(token, secret){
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
function setCookie(res, name, val, maxAge){
  res.setHeader('Set-Cookie', name + '=' + val + '; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=' + maxAge);
}
function todayKey(){
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth()+1).padStart(2,'0');
  const d = String(now.getDate()).padStart(2,'0');
  return y + '-' + m + '-' + d;
}

export default async function handler(req, res){
  try{
    const u = new URL(req.url, 'http://localhost');
    const q = u.searchParams;

    if(q.get('me') === '1'){
      const token = getCookie(req, 'm2l_session');
      if(!token) return res.status(200).json({ ok: false, user: null, authConfigured: !!CLIENT_ID });
      const data = verify(token, AUTH_SECRET);
      if(!data) return res.status(200).json({ ok: false, user: null, authConfigured: !!CLIENT_ID });
      return res.status(200).json({
        ok: true,
        user: { email: data.email, name: data.name, picture: data.picture, isAdmin: data.email.toLowerCase() === ADMIN_EMAIL },
        authConfigured: !!CLIENT_ID,
      });
    }

    if(q.get('quota') === '1'){
      const token = getCookie(req, 'm2l_session');
      if(!token) return res.status(200).json({ ok: false, quota: 0 });
      const data = verify(token, AUTH_SECRET);
      if(!data) return res.status(200).json({ ok: false, quota: 0 });
      const isAdmin = data.email.toLowerCase() === ADMIN_EMAIL;
      try{
        const { kv } = await import('@vercel/kv');
        const rec = await kv.get('user:' + data.email.toLowerCase()) || {};
        const isPaid = rec.paid === true;
        const today = todayKey();
        const limit = (typeof rec.limit === 'number') ? rec.limit : (isPaid ? 0 : 5);
        let used;
        if(isPaid){
          used = (typeof rec.paidUsed === 'number') ? rec.paidUsed : 0;
          return res.status(200).json({ ok: true, paid: true, limit, used, remaining: Math.max(0, limit - used), today, isAdmin });
        } else {
          used = (rec.day === today && typeof rec.used === 'number') ? rec.used : 0;
          return res.status(200).json({ ok: true, paid: false, limit, used, remaining: Math.max(0, limit - used), today, isAdmin });
        }
      }catch(e){
        return res.status(200).json({ ok: true, paid: false, limit: 5, used: 0, remaining: 5, today: todayKey(), isAdmin });
      }
    }

    if(q.get('consume') === '1'){
      const token = getCookie(req, 'm2l_session');
      if(!token) return res.status(401).json({ ok: false, error: 'no session' });
      const data = verify(token, AUTH_SECRET);
      if(!data) return res.status(401).json({ ok: false, error: 'invalid session' });
      const email = data.email.toLowerCase();
      const isAdmin = email === ADMIN_EMAIL;
      if(isAdmin) return res.status(200).json({ ok: true, paid: true, limit: -1, used: 0, remaining: -1 });
      try{
        const { kv } = await import('@vercel/kv');
        const rec = (await kv.get('user:' + email)) || {};
        const today = todayKey();
        const isPaid = rec.paid === true;

        if(isPaid){
          const limit = (typeof rec.limit === 'number') ? rec.limit : 0;
          let used = (typeof rec.paidUsed === 'number') ? rec.paidUsed : 0;
          if(used >= limit){
            return res.status(429).json({ ok: false, error: 'kuota pembelian habis', paid: true, limit, used, remaining: 0 });
          }
          used += 1;
          await kv.set('user:' + email, { ...rec, paid: true, paidUsed: used, limit });
          return res.status(200).json({ ok: true, paid: true, limit, used, remaining: limit - used });
        } else {
          const limit = (typeof rec.limit === 'number') ? rec.limit : 5;
          let used = (rec.day === today && typeof rec.used === 'number') ? rec.used : 0;
          if(used >= limit){
            return res.status(429).json({ ok: false, error: 'limit harian habis', paid: false, limit, used, remaining: 0, today });
          }
          used += 1;
          await kv.set('user:' + email, { ...rec, day: today, used, limit });
          return res.status(200).json({ ok: true, paid: false, limit, used, remaining: limit - used, today });
        }
      }catch(e){
        return res.status(500).json({ ok: false, error: String(e) });
      }
    }

    if(q.get('logout') === '1'){
      setCookie(res, 'm2l_session', '', 0);
      res.writeHead(302, { Location: '/' });
      return res.end();
    }

    if(q.get('start') === '1'){
      if(!CLIENT_ID) return res.status(500).send('GOOGLE_CLIENT_ID belum diset');
      const proto = req.headers['x-forwarded-proto'] || 'https';
      const host = req.headers['x-forwarded-host'] || req.headers.host;
      const redirectUri = proto + '://' + host + '/api/auth';
      const state = randomBytes(16).toString('hex');
      const authUrl = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
        client_id: CLIENT_ID,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: 'openid email profile',
        state,
        access_type: 'online',
        prompt: 'select_account',
      }).toString();
      res.writeHead(302, { Location: authUrl });
      return res.end();
    }

    const code = q.get('code');
    if(code){
      if(!CLIENT_ID || !CLIENT_SECRET) return res.status(500).send('OAuth belum diset');
      const proto = req.headers['x-forwarded-proto'] || 'https';
      const host = req.headers['x-forwarded-host'] || req.headers.host;
      const redirectUri = proto + '://' + host + '/api/auth';
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: CLIENT_ID,
          client_secret: CLIENT_SECRET,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }),
      });
      if(!tokenRes.ok) return res.status(500).send('token exchange gagal');
      const tok = await tokenRes.json();
      const accessToken = tok.access_token;
      const infoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: 'Bearer ' + accessToken },
      });
      if(!infoRes.ok) return res.status(500).send('userinfo gagal');
      const info = await infoRes.json();
      const session = sign({ email: info.email, name: info.name, picture: info.picture }, AUTH_SECRET);
      setCookie(res, 'm2l_session', session, 60 * 60 * 24 * 30);
      res.writeHead(302, { Location: '/' });
      return res.end();
    }

    res.setHeader('Content-Type', 'application/json');
    return res.status(200).json({ ok: true, authConfigured: !!CLIENT_ID });
  }catch(e){
    return res.status(500).json({ ok: false, error: String(e) });
  }
}
