export const config = { maxDuration: 60 };

const UA = 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36';
const PROXY_HOST_RE = /(tiktok|tiktokv|tiktokcdn|muscdn|byteoversea|ibytedtos|byteimg|ttwstatic|snssdk|tikwm|akamaized|cloudfront|amazonaws|musical\.ly|cdninstagram|fbcdn|instagram|googlevideo|youtube|ytimg)/i;

function absUrl(u){ if(!u||typeof u!=='string')return null; if(u.startsWith('http'))return u; if(u.startsWith('//'))return 'https:'+u; if(u.startsWith('/'))return 'https://www.tikwm.com'+u; return u; }
function detectPlatform(url){
  const u = (url||'').toLowerCase();
  if(u.includes('tiktok.com') || u.includes('vt.tiktok') || u.includes('vm.tiktok')) return 'tiktok';
  if(u.includes('instagram.com') || u.includes('instagr.am') || u.includes('ig.me')) return 'instagram';
  if(u.includes('youtube.com') || u.includes('youtu.be')) return 'youtube';
  return null;
}
async function followShort(input){
  let url=input;
  for(let i=0;i<6;i++){
    if(/tiktok\.com\/(@[^/]+\/)?(video|photo)\/\d+/.test(url))return url;
    try{ const r=await fetch(url,{method:'GET',redirect:'manual',headers:{'User-Agent':UA,'Accept':'text/html'},signal:AbortSignal.timeout(9000)}); const loc=r.headers.get('location'); if(!loc)break; url=loc.startsWith('http')?loc:new URL(loc,url).href; }catch(e){break}
  }
  return url;
}
function parseTtId(url){ let m=url.match(/\/(?:video|photo)\/(\d+)/);if(m)return m[1]; m=url.match(/[?&]aweme_id=(\d+)/);if(m)return m[1]; m=url.match(/[?&]item_id=(\d+)/);if(m)return m[1]; return null; }
async function tryTikwm(longUrl){
  const bases=['https://www.tikwm.com/api/?url=','https://tikwm.com/api/?url='];
  for(const base of bases){
    try{
      const r=await fetch(base+encodeURIComponent(longUrl),{headers:{'User-Agent':UA,'Accept':'application/json'},signal:AbortSignal.timeout(12000)});
      if(!r.ok)continue; const t=await r.text();if(!t||t[0]!=='{')continue; const j=JSON.parse(t);if(!j||!j.data)continue; const d=j.data;
      const out={ok:true,platform:'tiktok',source:'tikwm',title:d.title||'',author:{nickname:(d.author&&d.author.nickname)||'',username:(d.author&&(d.author.unique_id||d.author.uniqueId))||'',avatar:absUrl((d.author&&d.author.avatar)||null)},video:absUrl(d.play||d.hdplay||d.wmplay||null),audio:absUrl(d.music||null),cover:absUrl(d.cover||d.origin_cover||null),musicTitle:(d.music_info&&d.music_info.title)||'',musicAuthor:(d.music_info&&d.music_info.author)||'',slides:[]};
      if(Array.isArray(d.images)&&d.images.length){d.images.forEach(u=>{if(typeof u==='string')out.slides.push({image:absUrl(u),live:null})})}
      if(d.image_post_info&&Array.isArray(d.image_post_info.images)){d.image_post_info.images.forEach(im=>{const imgUrl=(im.display_image&&im.display_image.url_list&&im.display_image.url_list[0])||(im.thumbnail&&im.thumbnail.url_list&&im.thumbnail.url_list[0])||null;const vv=im.video||im.videoInfo;let live=null;if(vv)live=(vv.play_addr&&vv.play_addr.url_list&&vv.play_addr.url_list[0])||null;if(imgUrl||live)out.slides.push({image:absUrl(imgUrl),live:absUrl(live)})})}
      if(out.video||out.audio||out.slides.length||out.author.avatar)return out;
    }catch(e){}
  }
  return null;
}
async function cobaltCall(url){
  const endpoints = ['https://api.cobalt.tools/','https://api.cobalt.tools/api/json'];
  for(const ep of endpoints){
    try{
      const r = await fetch(ep, {method: 'POST', headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify({ url, videoQuality: '720', downloadMode: 'auto', filenameStyle: 'basic' }), signal: AbortSignal.timeout(28000) });
      if(!r.ok) continue; const t = await r.text(); let j; try { j = JSON.parse(t); } catch(e){ continue; }
      if(j.status === 'error') return { error: 'cobalt: ' + (j.error && j.error.code || 'unknown') };
      if(j.status === 'picker' && Array.isArray(j.picker)) return { picker: j.picker, audio: j.audio || null };
      if((j.status === 'stream' || j.status === 'redirect' || j.status === 'tunnel') && j.url) return { url: j.url };
      return { error: 'cobalt unexpected' };
    }catch(e){}
  }
  return { error: 'cobalt unreachable' };
}
async function igEmbed(shortcode){
  try{
    const r = await fetch('https://www.instagram.com/p/' + shortcode + '/embed/captioned/', { headers: { 'User-Agent': UA, 'Accept': 'text/html' }, signal: AbortSignal.timeout(12000) });
    const html = await r.text();
    const videos = [...html.matchAll(/"video_url":"([^"]+)"/g)].map(m => JSON.parse('"'+m[1]+'"'));
    const images = [...html.matchAll(/"display_url":"([^"]+)"/g)].map(m => JSON.parse('"'+m[1]+'"'));
    const author = (html.match(/"username":"([^"]+)"/) || [])[1] || '';
    const avatar = (html.match(/"profile_pic_url":"([^"]+)"/) || [])[1];
    if(videos.length) return { video: videos[0], images, author, avatar: avatar ? JSON.parse('"'+avatar+'"') : null };
    if(images.length) return { video: null, images, author, avatar: avatar ? JSON.parse('"'+avatar+'"') : null };
    return null;
  }catch(e){ return null; }
}
function parseIgShortcode(url){ const m = url.match(/\/(?:p|reel|reels|tv)\/([A-Za-z0-9_-]+)/); return m ? m[1] : null; }
async function handleInstagram(url){
  const c = await cobaltCall(url);
  if(c.url) return { ok: true, platform: 'instagram', source: 'cobalt', video: c.url, audio: null, cover: null, author: {}, slides: [] };
  if(c.picker && c.picker.length) return { ok: true, platform: 'instagram', source: 'cobalt-picker', video: null, audio: c.audio || null, cover: null, author: {}, slides: c.picker.map(p => ({ image: p.thumb || null, live: p.url || null })) };
  const sc = parseIgShortcode(url);
  if(sc){ const e = await igEmbed(sc); if(e){ const slides = (e.images || []).map(i => ({ image: i, live: null })); return { ok: true, platform: 'instagram', source: 'embed', video: e.video, audio: null, cover: null, author: { nickname: e.author || '', username: e.author || '', avatar: e.avatar || null }, slides }; } }
  return { ok: false, error: c.error || 'instagram tidak dapat diambil' };
}
async function handleYoutube(url){
  const c = await cobaltCall(url);
  if(c.url) return { ok: true, platform: 'youtube', source: 'cobalt', video: c.url, audio: null, cover: null, author: {}, slides: [] };
  if(c.audio) return { ok: true, platform: 'youtube', source: 'cobalt-audio', video: null, audio: c.audio, cover: null, author: {}, slides: [] };
  return { ok: false, error: (c.error || 'youtube gagal') };
}

export default async function handler(req, res){
  try{
    const u = new URL(req.url, 'http://localhost');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    if(req.method === 'OPTIONS') return res.status(200).end();

    const proxyTarget = u.searchParams.get('proxy');
    if(proxyTarget){
      if(!/^https?:\/\//i.test(proxyTarget) || !PROXY_HOST_RE.test(proxyTarget)) return res.status(400).json({ ok: false, error: 'host not allowed' });
      const safeName = (u.searchParams.get('filename') || 'media').replace(/[^a-zA-Z0-9._-]/g, '_');
      try{
        const r = await fetch(proxyTarget, { headers: { 'User-Agent': UA, 'Referer': 'https://www.instagram.com/', 'Accept': '*/*' }, redirect: 'follow', signal: AbortSignal.timeout(28000) });
        if(!r.ok) return res.status(r.status).json({ ok: false, error: 'upstream ' + r.status });
        res.setHeader('Content-Type', r.headers.get('content-type') || 'application/octet-stream');
        res.setHeader('Content-Disposition', 'attachment; filename="' + safeName + '"');
        res.setHeader('Cache-Control', 'no-store');
        if(r.body){ const reader = r.body.getReader(); while(true){ const {done, value} = await reader.read(); if(done) break; res.write(Buffer.from(value)); } res.end(); }
        else { res.end(Buffer.from(await r.arrayBuffer())); }
      }catch(e){ try { res.status(500).json({ ok: false, error: String(e) }); } catch(e2){} }
      return;
    }

    const input = u.searchParams.get('url');
    if(!input || !/^https?:\/\//i.test(input)) return res.status(400).json({ ok: false, error: 'invalid url' });
    const platform = detectPlatform(input);
    if(!platform) return res.status(200).json({ ok: false, error: 'platform tidak dikenali (TikTok/IG/YouTube)' });

    if(platform === 'tiktok'){
      const longUrl = await followShort(input);
      let data = await tryTikwm(longUrl);
      if(!data){ const c = await cobaltCall(longUrl); if(c.url) data = { ok: true, platform: 'tiktok', source: 'cobalt', title: '', author: {}, video: c.url, audio: c.audio || null, cover: null, musicTitle: '', musicAuthor: '', slides: [] }; }
      if(!data) return res.status(200).json({ ok: false, error: 'tiktok gagal diambil, coba lagi' });
      data.awemeId = parseTtId(longUrl);
      return res.status(200).json(data);
    }
    if(platform === 'instagram') return res.status(200).json(await handleInstagram(input));
    if(platform === 'youtube') return res.status(200).json(await handleYoutube(input));
  }catch(outer){ try { return res.status(500).json({ ok: false, error: 'fatal: ' + String(outer) }); } catch(e) { return; } }
}
