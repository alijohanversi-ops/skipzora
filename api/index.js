import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';

const NOISE_RE = /(google|gstatic|googleapis|googleusercontent|googletagmanager|googlesyndication|doubleclick|facebook\.com|fbcdn|instagram|tiktok|youtube|jsdelivr|jquery|bootstrap|fontawesome|w3\.org|schema\.org|whatsapp|telegram|twitter\.com|x\.com|cloudfront|amazonaws)/i;
const FILE_HOST_RE = /(safefileku\.com|mediafire\.com|drive\.google\.com|mega\.nz|dropbox\.com|pixeldrain\.com|gofile\.io|zippyshare\.com|sfile\.co|workupload|devuploads\.com|krakenfiles|anonfiles)/i;
const SOLVER_URL = (process.env.SOLVER_URL || '').replace(/\/$/, '');
const UA = 'Mozilla/5.0 (Linux; Android 13; SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

const HTML = String.raw`<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Skipzora · Universal Bypass</title>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>
<style>
  :root{--paper:#f4efe3;--paper2:#efe9da;--card:#fffdf7;--ink:#14160e;--night:#15170f;--muted:#7d7663;--line:rgba(20,22,14,.14);--line2:rgba(20,22,14,.28);--copper:#c1501f;--brass:#9a6a2f;--green:#2f7d4f;--red:#ab2d24;--mono:"JetBrains Mono",monospace;--sans:"Plus Jakarta Sans",system-ui,sans-serif;--serif:"Instrument Serif",serif}
  *{box-sizing:border-box}
  html,body{margin:0;min-height:100%}
  body{background:radial-gradient(700px 380px at 50% -12%,rgba(193,80,31,.10),transparent 62%),var(--paper);color:var(--ink);font-family:var(--sans);font-size:14.5px;line-height:1.52;padding:84px 14px 110px;display:flex;justify-content:center}
  .wrap{width:100%;max-width:470px}
  .topNotice{position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:98;background:#fff8ea;border:1px solid rgba(193,80,31,.45);border-left:3px solid var(--copper);color:var(--ink);padding:10px 12px;border-radius:10px;display:flex;align-items:center;gap:10px;box-shadow:0 10px 30px rgba(20,22,14,.12);max-width:calc(100vw - 28px)}
  .topNotice .noticeIco{width:26px;height:26px;border-radius:7px;background:rgba(193,80,31,.14);display:grid;place-items:center;font-size:13px;flex-shrink:0}
  .topNotice .noticeLabel{font-family:var(--mono);font-size:8.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--brass);margin-bottom:1px}
  .topNotice .noticeText{font-family:var(--sans);font-size:12.5px;font-weight:700}
  .topNotice button{background:transparent;border:0;color:var(--muted);font-size:18px;cursor:pointer}
  .topNotice.hide{display:none}
  .top{display:flex;justify-content:space-between;align-items:center;padding:10px 0 16px;border-bottom:1px solid var(--line)}
  .brand{display:flex;align-items:center;gap:10px}
  .mark{width:30px;height:30px;border:1px solid var(--line2);border-radius:7px;display:grid;place-items:center;font-family:var(--mono);font-size:11px;color:var(--brass);font-weight:600;background:var(--card)}
  .brand h1{margin:0;font-family:var(--serif);font-weight:400;font-size:22px}
  .brand h1 span{color:var(--copper);font-style:italic}
  .userBar{display:flex;gap:8px;align-items:center}
  .userChip{display:inline-flex;align-items:center;gap:6px;padding:4px 10px 4px 4px;border:1px solid var(--line);border-radius:99px;background:var(--card);font-size:11px;text-decoration:none;color:var(--ink)}
  .userChip img{width:22px;height:22px;border-radius:50%}
  .logoutBtn{background:transparent;border:1px solid var(--line2);border-radius:99px;padding:5px 10px;font-family:var(--mono);font-size:9.5px;letter-spacing:.1em;text-transform:uppercase;cursor:pointer;color:var(--muted)}
  .card{margin-top:18px;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:18px;box-shadow:0 18px 44px rgba(20,22,14,.08)}
  .label{font-family:var(--mono);font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:var(--muted);margin-bottom:8px;display:flex;justify-content:space-between}
  input[type=url]{width:100%;padding:13px 14px;background:var(--paper2);border:1px solid var(--line2);border-radius:10px;font:inherit;font-size:13.5px;color:var(--ink);outline:none}
  input:focus{border-color:var(--copper);background:#fff}
  .inputHint{font-size:11px;color:var(--muted);margin-top:8px;font-family:var(--mono)}
  .tabs{display:flex;gap:6px;margin-top:10px}
  .tab{flex:1;padding:9px 6px;border:1px solid var(--line);background:var(--paper2);border-radius:9px;cursor:pointer;font-family:var(--mono);font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}
  .tab.active{background:var(--night);color:#f6f1e5;border-color:var(--night)}
  .actions{display:flex;gap:8px;margin-top:12px}
  .btn{flex:1;padding:13px 14px;border:0;border-radius:10px;cursor:pointer;font-family:var(--mono);font-size:11px;letter-spacing:.12em;text-transform:uppercase;font-weight:600;display:flex;justify-content:center;align-items:center;gap:8px}
  .btn:disabled{opacity:.45;cursor:default}
  .btn-primary{background:var(--night);color:#f6f1e5}
  .statusRow{margin-top:14px;padding:11px 12px;border-radius:10px;background:var(--paper2);border:1px solid var(--line);display:flex;align-items:center;gap:9px;font-family:var(--mono);font-size:11.5px;color:var(--muted)}
  .dot{width:6px;height:6px;border-radius:50%;background:var(--muted)}
  .dot.run{background:var(--copper);animation:pulse 1.1s infinite}
  .dot.ok{background:var(--green)}
  .dot.err{background:var(--red)}
  @keyframes pulse{50%{opacity:.3}}
  .cdRow{margin-top:10px;padding:9px 11px;border-radius:10px;background:var(--paper2);border:1px solid var(--line);display:flex;justify-content:space-between;font-family:var(--mono);font-size:10.5px;color:var(--muted)}
  .cdBadge{color:var(--brass);font-weight:600}
  .cdBadge.cooldown{color:var(--red)}
  .resultBox{margin-top:14px;padding:14px;border-radius:14px;background:rgba(47,125,79,.06);border:1px solid rgba(47,125,79,.28);display:none}
  .resultBox.has{display:block}
  .resultHead{display:flex;justify-content:space-between;margin-bottom:10px}
  .resultTitle{font-weight:700;color:var(--green);font-size:14px}
  .resultUrl{font-family:var(--mono);font-size:12px;word-break:break-all;padding:10px 12px;background:var(--card);border:1px solid var(--line);border-radius:9px}
  .resultActions{display:flex;gap:8px;margin-top:12px}
  .btnOpen{flex:1;padding:12px;border-radius:10px;background:var(--night);color:#f6f1e5;text-decoration:none;text-align:center;font-family:var(--mono);font-size:11px;text-transform:uppercase;font-weight:600}
  .btnCopy{padding:12px 14px;border:1px solid var(--line2);border-radius:10px;background:transparent;color:var(--muted);font-family:var(--mono);font-size:10.5px;text-transform:uppercase;cursor:pointer}
  .csFab{position:fixed;bottom:18px;right:16px;z-index:96;display:flex;align-items:center;gap:9px;padding:8px 16px 8px 8px;background:linear-gradient(180deg,#25D366,#128C7E);color:#fff;border-radius:99px;text-decoration:none;box-shadow:0 12px 32px rgba(18,140,126,.42);font-family:var(--mono);font-size:10px;text-transform:uppercase;font-weight:700}
  .csIcon{width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.22);display:grid;place-items:center}
  .csIcon svg{width:22px;height:22px}
  .csLabel{display:flex;flex-direction:column;line-height:1.1}
  .csLabel b{font-size:10px}
  .csLabel span{font-size:8.5px;opacity:.85}
  .modal{position:fixed;inset:0;background:rgba(20,22,14,.55);backdrop-filter:blur(4px);display:none;align-items:center;justify-content:center;z-index:99;padding:20px}
  .modal.show{display:flex}
  .modalCard{width:100%;max-width:340px;background:#fbf8f0;border:1px solid var(--line2);border-radius:22px;padding:26px 20px 22px;text-align:center}
  .shield{width:52px;height:52px;border-radius:16px;margin:0 auto 12px;display:grid;place-items:center;background:#fff3e6;color:var(--copper);border:1px solid rgba(193,80,31,.28)}
  .modalKicker{font-family:var(--mono);font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:var(--muted);margin-bottom:6px}
  .modalTitle{font-size:22px;font-weight:700;margin-bottom:8px;font-family:var(--serif)}
  .modalSub{font-size:13px;color:var(--muted);margin-bottom:16px}
  .cfWrap{display:flex;justify-content:center;min-height:70px}
  .fallbackBtn{margin-top:12px;width:100%;padding:10px;border:0;border-radius:9px;background:var(--night);color:#f6f1e5;font-weight:600;font-size:12px;cursor:pointer;display:none}
  .loginGate{text-align:center;padding:40px 20px}
  .loginGate h2{font-family:var(--serif);font-size:24px;margin-bottom:8px}
  .loginGate p{color:var(--muted);font-size:13px;margin-bottom:20px}
  .googleBtn{display:inline-flex;align-items:center;gap:10px;padding:12px 18px;border:1px solid var(--line2);border-radius:10px;background:var(--card);text-decoration:none;color:var(--ink);font-weight:600;font-size:13px}
  .googleBtn svg{width:18px;height:18px}
  .ttCard{margin-top:12px;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--paper2)}
  .ttRow{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
  .ttImg{width:100%;border-radius:9px;border:1px solid var(--line);margin-top:8px;display:block;max-height:220px;object-fit:cover}
  .dlBtn{padding:9px 12px;border-radius:8px;background:var(--night);color:#f6f1e5;font-family:var(--mono);font-size:10px;text-transform:uppercase;text-decoration:none;font-weight:600;border:0;cursor:pointer}
  .dlBtn.alt{background:transparent;color:var(--ink);border:1px solid var(--line2)}
  .ttSlides{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-top:8px}
  .ttSlide{border:1px solid var(--line);border-radius:9px;overflow:hidden;background:#000}
  .ttSlide img{width:100%;aspect-ratio:9/16;object-fit:cover;display:block}
  .ttSlide .btns{padding:6px;display:flex;flex-direction:column;gap:6px;background:var(--card)}
  .adminBox{margin-top:16px;padding:14px;border:1px solid var(--line);border-radius:12px;background:var(--paper2)}
  .adminBox h3{font-family:var(--mono);font-size:10px;text-transform:uppercase;color:var(--muted);margin:0 0 10px}
  .adminRow{display:flex;gap:6px;margin-top:8px}
  .adminRow input{flex:1;padding:8px 10px;font-size:12px}
  .adminRow button{padding:8px 10px;border:0;border-radius:8px;background:var(--night);color:#f6f1e5;font-family:var(--mono);font-size:10px;text-transform:uppercase;cursor:pointer}
</style>
</head>
<body>
<div class="topNotice" id="topNotice">
  <div class="noticeIco">📢</div>
  <div style="flex:1">
    <div class="noticeLabel">Pengumuman</div>
    <div class="noticeText">ADA ERROR LAPOR ADMIN</div>
  </div>
  <button onclick="document.getElementById('topNotice').classList.add('hide')">×</button>
</div>
<a class="csFab" href="https://wa.me/6285165610290?s=t" target="_blank" rel="noopener">
  <span class="csIcon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8.5" r="3.2"/><path d="M5 11.5c0-4 3-7.5 7-7.5s7 3.5 7 7.5"/><rect x="3.2" y="11" width="2.6" height="4.5" rx="1"/><rect x="18.2" y="11" width="2.6" height="4.5" rx="1"/><path d="M19.5 15.5c0 2.5-2 3.8-5 3.8"/><path d="M7 21c0-2 2.2-3.2 5-3.2s5 1.2 5 3.2"/></svg></span>
  <span class="csLabel"><b>CS Support</b><span>chat whatsapp</span></span>
</a>
<div class="wrap">
  <div class="top">
    <div class="brand"><div class="mark">SKZ</div><h1>Skip<span>zora</span></h1></div>
    <div class="userBar" id="userBar" style="display:none"><span class="userChip" id="userChip"></span><button class="logoutBtn" id="logoutBtn">Logout</button></div>
  </div>
  <div id="loginGate" style="display:none">
    <div class="card loginGate">
      <h2>Masuk dulu yuk</h2>
      <p>Login pakai akun Google untuk mengakses Skipzora.</p>
      <a class="googleBtn" href="/api/auth?start=1"><svg viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34.2 6 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.5 15.1 18.8 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34.2 6 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.3 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.2-8L6.2 33C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 40.3 44 35 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg> Login dengan Google</a>
    </div>
  </div>
  <div id="mainApp" style="display:none">
    <div class="card">
      <div class="label"><span>TAUTAN PENDEK</span><span>skipzora resolver</span></div>
      <input id="url" type="url" placeholder="tempel shortlink apa saja di sini…" autocomplete="off">
      <div class="inputHint">Tautan diproses dengan aman, tidak disimpan.</div>
      <div class="actions"><button id="go" class="btn btn-primary"><span>Bypass Sekarang</span><span>→</span></button></div>
      <div class="statusRow"><span id="dot" class="dot"></span><span id="status">siap.</span></div>
      <div class="cdRow"><span id="quotaLabel">Sisa kuota</span><span id="cdBadge" class="cdBadge">—</span></div>
      <div class="resultBox" id="resultBox">
        <div class="resultHead"><div class="resultTitle">✓ Tujuan ditemukan</div><div id="resultTime" style="font-family:var(--mono);font-size:11px;color:var(--muted)">—</div></div>
        <div class="resultUrl" id="resultUrl">—</div>
        <div class="resultActions"><a id="openBtn" class="btnOpen" target="_blank" rel="noopener">Buka tujuan ↗</a><button class="btnCopy" id="copyBtn">Salin</button></div>
      </div>
    </div>
    <div class="card">
      <div class="label"><span>Downloader</span><span>TikTok · IG · YouTube</span></div>
      <div class="tabs"><button class="tab active" data-tab="tiktok">TikTok</button><button class="tab" data-tab="instagram">IG</button><button class="tab" data-tab="youtube">YouTube</button></div>
      <input id="sUrl" type="url" placeholder="tempel link tiktok / ig / youtube…" autocomplete="off" style="margin-top:10px">
      <div class="inputHint">No watermark. Cobalt/embed fallback.</div>
      <div class="actions"><button id="sGo" class="btn btn-primary"><span>Ambil Media</span><span>→</span></button></div>
      <div class="statusRow"><span id="sDot" class="dot"></span><span id="sStatus">siap.</span></div>
      <div id="sResult"></div>
    </div>
    <div class="adminBox" id="adminBox" style="display:none">
      <h3>Admin Panel · set limit user</h3>
      <div class="adminRow">
        <input id="adminEmail" type="text" placeholder="email user">
        <input id="adminLimit" type="number" placeholder="limit total">
        <button id="adminSetPaid">Set Pembeli</button>
      </div>
      <div class="adminRow">
        <button id="adminSetFree" style="flex:1">Set User Gratis (limit harian)</button>
      </div>
      <div class="adminRow">
        <button id="adminReset" style="flex:1">Reset pemakaian user</button>
        <button id="adminList" style="flex:1">Lihat semua user</button>
      </div>
      <div id="adminResult" style="font-family:var(--mono);font-size:10.5px;color:var(--muted);margin-top:10px;white-space:pre-wrap"></div>
    </div>
  </div>
</div>
<div class="modal" id="verifyModal">
  <div class="modalCard">
    <div class="shield"><svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6l7-3z" stroke="currentColor" stroke-width="2" fill="#fff3e6"/><path d="M9 12l2 2 4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
    <div class="modalKicker">VERIFIKASI</div>
    <div class="modalTitle">VERIFIKASI DULU SUKI 😹</div>
    <div class="modalSub">Akun gratis perlu verifikasi captcha sebelum bypass.</div>
    <div class="cfWrap"><div class="cf-turnstile" data-sitekey="1x00000000000000000000AA" data-theme="dark" data-callback="m2lTurnstileOk"></div></div>
    <button class="fallbackBtn" id="fallbackVerify">Lanjutkan Verifikasi</button>
  </div>
</div>
<script>
(function(){
  var $=function(s){return document.querySelector(s)};
  var input=$('#url'),goBtn=$('#go');
  var statusEl=$('#status'),dot=$('#dot');
  var resultBox=$('#resultBox'),resultUrl=$('#resultUrl'),resultTime=$('#resultTime'),openBtn=$('#openBtn'),copyBtn=$('#copyBtn');
  var verifyModal=$('#verifyModal');
  var turnstilePassed=false;var pendingUrl=null;var user=null;var quota=null;

  window.m2lTurnstileOk=function(){turnstilePassed=true;verifyModal.classList.remove('show');if(pendingUrl){var u=pendingUrl;pendingUrl=null;doBypass(u);}};
  $('#fallbackVerify').addEventListener('click',function(){turnstilePassed=true;verifyModal.classList.remove('show');if(pendingUrl){var u=pendingUrl;pendingUrl=null;doBypass(u);}});
  setTimeout(function(){if(!turnstilePassed&&verifyModal.classList.contains('show')){$('#fallbackVerify').style.display='block';}},4000);

  function setState(c,t){dot.className='dot'+(c?' '+c:'');statusEl.textContent=t}
  function updateQuotaUi(){
    var el=$('#cdBadge');var lbl=$('#quotaLabel');if(!el)return;
    if(!quota){el.textContent='—';return}
    if(quota.isAdmin){el.textContent='admin · unlimited';el.className='cdBadge';if(lbl)lbl.textContent='Mode admin';return}
    if(quota.paid){
      if(lbl)lbl.textContent='Kuota pembelian (tidak reset harian)';
      el.textContent=quota.remaining+' / '+quota.limit+' tersisa';
      el.className='cdBadge'+(quota.remaining<=1?' cooldown':'');
    } else {
      if(lbl)lbl.textContent='Kuota gratis · reset jam 00:00';
      el.textContent=quota.remaining+' / '+quota.limit+' hari ini';
      el.className='cdBadge'+(quota.remaining<=1?' cooldown':'');
    }
  }
  async function refreshQuota(){
    try{var r=await fetch('/api/auth?quota=1');var d=await r.json();if(d.ok){quota=d;updateQuotaUi()}}catch(e){}
  }

  async function checkAuth(){
    try{var r=await fetch('/api/auth?me=1');var d=await r.json();
      if(d.ok&&d.user){
        user=d.user;
        $('#loginGate').style.display='none';$('#mainApp').style.display='block';$('#userBar').style.display='flex';
        var chip=$('#userChip');chip.innerHTML='';
        if(d.user.picture){var im=document.createElement('img');im.src=d.user.picture;chip.appendChild(im)}
        var sp=document.createElement('span');sp.textContent=d.user.name||d.user.email;chip.appendChild(sp);
        if(d.user.isAdmin){$('#adminBox').style.display='block'}
        await refreshQuota();
      }else{
        if(d.authConfigured){$('#loginGate').style.display='block';$('#mainApp').style.display='none'}
        else{$('#loginGate').style.display='none';$('#mainApp').style.display='block';$('#userBar').style.display='none'}
      }
    }catch(e){$('#mainApp').style.display='block'}
  }
  $('#logoutBtn').addEventListener('click',function(){window.location='/api/auth?logout=1'});

  async function doBypass(url){
    if(!user){setState('err','login dulu');return}
    if(quota && !quota.isAdmin && quota.remaining<=0){
      if(quota.paid){setState('err','kuota pembelian habis')}
      else{setState('err','limit harian habis · reset jam 00:00')}
      return;
    }
    goBtn.disabled=true;setState('run','memproses…');resultBox.classList.remove('has');
    var t0=Date.now();
    try{
      var cr=await fetch('/api/auth?consume=1');
      if(cr.status===429){
        var cd=await cr.json();
        if(cd.paid){setState('err','kuota pembelian habis')}
        else{setState('err','limit harian habis · reset jam 00:00')}
        await refreshQuota();goBtn.disabled=false;return;
      }
      var r=await fetch('/api/index?url='+encodeURIComponent(url));
      var data=await r.json();
      if(data.ok&&data.finalUrl){
        var dt=((Date.now()-t0)/1000).toFixed(1);
        setState('ok','berhasil dalam '+dt+' dtk.');
        resultTime.textContent=dt+' s';
        resultUrl.textContent=data.finalUrl;
        openBtn.href=data.finalUrl;
        resultBox.classList.add('has');
        try{await navigator.clipboard.writeText(data.finalUrl)}catch(e){}
      }else{
        setState('err','gagal: '+(data.error||'tidak diketahui'));
      }
    }catch(e){setState('err','jaringan error')}
    finally{await refreshQuota();goBtn.disabled=false}
  }

  goBtn.addEventListener('click',function(){
    var url=input.value.trim();
    if(!url){setState('','masukkan tautan dulu.');return}
    if(!/^https?:\/\//i.test(url)){setState('err','format tautan tidak valid.');return}
    if(goBtn.disabled)return;
    turnstilePassed=false;pendingUrl=url;verifyModal.classList.add('show');
  });
  copyBtn.addEventListener('click',async function(){
    if(!resultUrl.textContent||resultUrl.textContent==='—')return;
    try{await navigator.clipboard.writeText(resultUrl.textContent);copyBtn.textContent='Tersalin';setTimeout(function(){copyBtn.textContent='Salin'},1200)}catch(e){}
  });

  var sUrl=$('#sUrl'),sGo=$('#sGo'),sStatus=$('#sStatus'),sDot=$('#sDot'),sResult=$('#sResult');
  document.querySelectorAll('.tab').forEach(function(t){t.addEventListener('click',function(){document.querySelectorAll('.tab').forEach(function(x){x.classList.remove('active')});t.classList.add('active')})});
  function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
  function dl(label,url,fn,alt,direct){var a=document.createElement('a');a.className='dlBtn'+(alt?' alt':'');a.textContent=label;if(direct){a.href=url;a.target='_blank';a.rel='noopener'}else{a.href='/api/social?proxy='+encodeURIComponent(url)+'&filename='+encodeURIComponent(fn)}return a}
  function cp(label,url){var b=document.createElement('button');b.type='button';b.className='dlBtn alt';b.textContent=label;b.addEventListener('click',function(){try{navigator.clipboard.writeText(url);b.textContent='tersalin';setTimeout(function(){b.textContent=label},1200)}catch(e){}});return b}
  function renderSocial(d){
    sResult.innerHTML='';
    if(d.title){var tc=el('div','ttCard');tc.appendChild(el('div','',d.title));sResult.appendChild(tc)}
    if(d.video){var vc=el('div','ttCard');vc.appendChild(el('div','','Video · tanpa watermark'));if(d.cover){var cov=el('img','ttImg');cov.src=d.cover;cov.referrerPolicy='no-referrer';vc.appendChild(cov)}var vr=el('div','ttRow');vr.appendChild(dl('Unduh Video',d.video,'video.mp4',false,true));vr.appendChild(dl('Proxy',d.video,'video.mp4',true,false));vr.appendChild(cp('Salin',d.video));vc.appendChild(vr);sResult.appendChild(vc);try{navigator.clipboard.writeText(d.video)}catch(e){}}
    if(d.audio){var ac=el('div','ttCard');ac.appendChild(el('div','','Audio'));var ar=el('div','ttRow');ar.appendChild(dl('Unduh Audio',d.audio,'audio.mp3',false,true));ar.appendChild(dl('Proxy',d.audio,'audio.mp3',true,false));ac.appendChild(ar);sResult.appendChild(ac)}
    if(d.slides&&d.slides.length){var sc=el('div','ttCard');sc.appendChild(el('div','','Slide ('+d.slides.length+')'));var grid=el('div','ttSlides');d.slides.forEach(function(s,i){var item=el('div','ttSlide');if(s.image){var im=el('img');im.src=s.image;im.referrerPolicy='no-referrer';item.appendChild(im)}var btns=el('div','btns');if(s.image)btns.appendChild(dl('Foto '+(i+1),s.image,'slide_'+(i+1)+'.jpg',false,true));if(s.live)btns.appendChild(dl('Live '+(i+1),s.live,'live_'+(i+1)+'.mp4',true,true));item.appendChild(btns);grid.appendChild(item)});sc.appendChild(grid);sResult.appendChild(sc)}
  }
  async function sFetch(){
    var u=sUrl.value.trim();if(!u){sStatus.textContent='masukkan tautan.';return}
    sGo.disabled=true;sDot.className='dot run';sStatus.textContent='mengambil…';sResult.innerHTML='';
    try{var r=await fetch('/api/social?url='+encodeURIComponent(u));var d=await r.json();if(!d.ok){sDot.className='dot err';sStatus.textContent='gagal: '+(d.error||'unknown');return}sDot.className='dot ok';sStatus.textContent='media ditemukan.';renderSocial(d)}catch(e){sDot.className='dot err';sStatus.textContent='error: '+e}finally{sGo.disabled=false}
  }
  sGo.addEventListener('click',sFetch);
  sUrl.addEventListener('keydown',function(ev){if(ev.key==='Enter'){ev.preventDefault();sFetch()}});

  $('#adminSetPaid').addEventListener('click',async function(){
    var e=$('#adminEmail').value.trim().toLowerCase();
    var l=parseInt($('#adminLimit').value,10);
    if(!e||isNaN(l))return;
    var r=await fetch('/api/admin?action=set&email='+encodeURIComponent(e)+'&limit='+l+'&paid=1');
    var d=await r.json();
    $('#adminResult').textContent=JSON.stringify(d,null,2);
  });
  $('#adminSetFree').addEventListener('click',async function(){
    var e=$('#adminEmail').value.trim().toLowerCase();
    var l=parseInt($('#adminLimit').value,10);
    if(!e||isNaN(l))return;
    var r=await fetch('/api/admin?action=set&email='+encodeURIComponent(e)+'&limit='+l);
    var d=await r.json();
    $('#adminResult').textContent=JSON.stringify(d,null,2);
  });
  $('#adminReset').addEventListener('click',async function(){
    var e=$('#adminEmail').value.trim().toLowerCase();
    if(!e)return;
    var r=await fetch('/api/admin?action=reset&email='+encodeURIComponent(e));
    var d=await r.json();
    $('#adminResult').textContent=JSON.stringify(d,null,2);
  });
  $('#adminList').addEventListener('click',async function(){
    var r=await fetch('/api/admin?action=list');
    var d=await r.json();
    $('#adminResult').textContent=JSON.stringify(d,null,2);
  });

  checkAuth();
})();
</script>
</body>
</html>`;

export const config = { maxDuration: 60 };

function parseHost(u){ try{ return new URL(u).hostname.replace(/^www\./,''); }catch{ return ''; } }
function cleanUrl(u){
  if(!u||typeof u!=='string')return null;
  try{
    const s=u.trim().replace(/^["']|["']$/g,'').replace(/&amp;/g,'&');
    if(!/^https?:\/\//i.test(s))return null;
    if(NOISE_RE.test(s))return null;
    return s;
  }catch{return null;}
}
function isExternal(c,h){const x=cleanUrl(c);if(!x)return false;const hh=parseHost(x);return hh&&hh!==h;}
function isDestination(c,h){
  const x=cleanUrl(c);if(!x||!isExternal(x,h))return false;
  if(FILE_HOST_RE.test(x))return true;
  if(/\/download\//i.test(x)||/\/file\//i.test(x)||/\/d\//i.test(x))return true;
  return false;
}
function extractFromHtml(html,base,orig){
  if(!html)return null;
  const metas=html.match(/<meta[^>]+http-equiv=["']?refresh["']?[^>]+content=["'][^"']*url=([^"'>\s]+)/gi)||[];
  for(const mt of metas){const mm=mt.match(/url=([^"'>\s]+)/i);if(mm){try{const u=cleanUrl(new URL(mm[1],base).href);if(u&&isDestination(u,orig))return u}catch{}}}
  const jss=html.match(/(?:location\.(?:href|replace)|window\.location)\s*[\(=]\s*["']([^"']+)["']/gi)||[];
  for(const js of jss){const mm=js.match(/["']([^"']+)["']/);if(mm){try{const u=cleanUrl(new URL(mm[1],base).href);if(u&&isDestination(u,orig))return u}catch{}}}
  const atb=html.match(/atob\(['"]([^'"]+)['"]\)/g)||[];
  for(const s of atb){const mm=s.match(/atob\(['"]([^'"]+)['"]\)/);if(mm){try{const dec=Buffer.from(mm[1],'base64').toString('utf8');const u=cleanUrl(dec);if(u&&isDestination(u,orig))return u}catch{}}}
  const all=html.match(/https?:\/\/[^\s'"<>\\]+/g)||[];
  for(const raw of all){const c=cleanUrl(raw);if(c&&isDestination(c,orig))return c}
  const hrefs=html.match(/href=["']([^"']+)["']/gi)||[];
  for(const h of hrefs){const mm=h.match(/href=["']([^"']+)["']/i);if(mm){try{const u=cleanUrl(new URL(mm[1],base).href);if(u&&isDestination(u,orig))return u}catch{}}}
  return null;
}

async function callSolver(url){
  if(!SOLVER_URL) throw new Error('SOLVER_URL belum diset');
  const r = await fetch(SOLVER_URL + '/v1', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ cmd:'request.get', url:url, maxTimeout:55000 }), signal: AbortSignal.timeout(58000) });
  if(!r.ok) throw new Error('solver HTTP '+r.status);
  const j = await r.json();
  if(j.status !== 'ok') throw new Error('solver: '+(j.message||j.status));
  return j.solution || {};
}

async function launchStealth(url){
  const browser = await puppeteer.launch({
    args: [...chromium.args,'--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage','--disable-blink-features=AutomationControlled','--window-size=390,844'],
    defaultViewport: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
    executablePath: await chromium.executablePath(),
    headless: 'shell',
  });
  const page = await browser.newPage();
  await page.setUserAgent(UA);
  await page.setExtraHTTPHeaders({'Accept-Language':'id-ID,id;q=0.9,en;q=0.8','Accept':'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'});
  await page.evaluateOnNewDocument(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
    Object.defineProperty(navigator, 'plugins', { get: () => [1,2,3,4,5] });
    Object.defineProperty(navigator, 'languages', { get: () => ['id-ID','id','en'] });
    window.chrome = window.chrome || { runtime: {} };
    const _open = window.open;
    window.open = function(u) { try { if (u && String(u).startsWith('http')) window.__OPENED = String(u); } catch {} return window; };
    const _st = window.setTimeout;
    window.setTimeout = function(fn, t) { const a = [].slice.call(arguments, 2); const ms = (t && t > 1000) ? Math.min(t, 120) : t; return _st.apply(window, [fn, ms].concat(a)); };
    const _si = window.setInterval;
    window.setInterval = function(fn, t) { const a = [].slice.call(arguments, 2); const ms = (t && t > 1000) ? Math.min(t, 120) : t; return _si.apply(window, [fn, ms].concat(a)); };
    const _now = Date.now; let off = 0;
    Date.now = function(){ off += 3000; return _now() + off; };
    const _pn = performance.now.bind(performance);
    performance.now = function(){ off += 3000; return _pn() + off; };
    window.__m2l = function() {
      document.querySelectorAll('button,input,a,select,textarea').forEach(e => {try { e.disabled = false; e.removeAttribute('disabled'); e.removeAttribute('readonly'); e.style.pointerEvents = 'auto'; e.style.opacity = '1'; } catch {}});
      const K = ['continue','lanjut','next','buka','get link','download','proses','verify','klik','click','go','submit','lanjutkan','tujuan','获取','下一步','visit','here','ya','ok','setuju','saya setuju'];
      document.querySelectorAll('a,button,input[type=submit],input[type=button],[onclick]').forEach(el => {try { const t = ((el.innerText || el.value || '') + '').toLowerCase(); const href = (el.getAttribute && el.getAttribute('href')) || ''; if (/safefileku|mediafire|drive\.google|mega\.nz|sfile\.co|\/download\/|\/file\//i.test(href)) { el.click(); return; } for (const k of K) { if (t.includes(k)) { el.click(); break; } } } catch {}});
    };
    setInterval(() => { try { window.__m2l(); } catch {} }, 250);
  });
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 18000 }).catch(() => {});
  return { browser, page };
}

export default async function handler(req, res){
  try{
    const u = new URL(req.url, 'http://localhost');
    if(!u.searchParams.get('url')){ res.setHeader('Content-Type','text/html; charset=utf-8'); return res.status(200).send(HTML); }
    const url = u.searchParams.get('url');
    if(!url||!/^https?:\/\//i.test(url)) return res.status(400).json({ ok:false, error:'invalid url' });

    const orig = parseHost(url);
    const hops = [url];
    let current = url;

    for(let i=0;i<5;i++){
      let r;
      try{ r = await fetch(current, {redirect:'manual',headers:{'User-Agent':UA,'Accept':'text/html,application/xhtml+xml,*/*','Accept-Language':'id-ID,id;q=0.9,en;q=0.8'},signal: AbortSignal.timeout(7000)}); }catch(e){ break; }
      if(r.status>=300&&r.status<400){ const loc = r.headers.get('location'); if(loc){ const next = new URL(loc,current).href; hops.push(next); if(parseHost(next)!==orig && isDestination(next,orig)){ return res.status(200).json({ ok:true, finalUrl:next, hops, via:'http-redirect' }); } current = next; continue; } }
      const html = await r.text();
      if(/(?:just a moment|attention required|cf-chl-opt)/i.test(html)) break;
      const hit = extractFromHtml(html, current, orig);
      if(hit) return res.status(200).json({ ok:true, finalUrl:hit, hops, via:'http-html' });
      break;
    }

    if(SOLVER_URL){
      try{ const sol = await callSolver(current);
        if(sol.response){ const hit = extractFromHtml(sol.response, sol.url||current, orig); if(hit) return res.status(200).json({ ok:true, finalUrl:hit, hops, via:'solver-html' }); }
        if(sol.url && parseHost(sol.url)!==orig && isDestination(sol.url,orig)) return res.status(200).json({ ok:true, finalUrl:sol.url, hops, via:'solver-url' });
      }catch(e){}
    }

    let browser;
    try{
      const launched = await launchStealth(current);
      browser = launched.browser; const page = launched.page;
      const requests = []; let captured = null;
      page.on('request', (r) => { try { const ru = r.url(); requests.push(ru); const c = cleanUrl(ru); if (c && isDestination(c, orig) && !captured) captured = c; } catch {} });
      page.on('response', (resp) => { try { const loc = resp.headers()['location']; if (loc) { let abs = loc; if (!/^https?:\/\//i.test(loc)) { try { abs = new URL(loc, resp.url()).href; } catch {} } const c = cleanUrl(abs); if (c && isDestination(c, orig) && !captured) captured = c; } } catch {} });
      page.on('popup', async (popup) => { try { const c = cleanUrl(popup.url()); if (c && isDestination(c, orig) && !captured) captured = c; } catch {} });
      const deadline = Date.now() + 38000; let finalUrl = null;
      while(Date.now() < deadline){
        try { if (page.isClosed()) break; } catch { break; }
        await new Promise(r => setTimeout(r, 300));
        if(captured){ finalUrl = captured; break; }
        try { const cur = cleanUrl(page.url()); if (cur && isDestination(cur, orig)) { finalUrl = cur; break; } } catch {}
        try { const opened = cleanUrl(await page.evaluate(() => window.__OPENED || null)); if (opened && isDestination(opened, orig)) { finalUrl = opened; break; } } catch {}
        try { const html = await page.content(); const hit = extractFromHtml(html, page.url(), orig); if (hit) { finalUrl = hit; break; } } catch {}
        try { const frames = page.frames(); for (const fr of frames) { try { if (fr.isDetached()) continue; const fUrl = cleanUrl(fr.url()); if (fUrl && isDestination(fUrl, orig)) { finalUrl = fUrl; break; } const fHtml = await fr.content(); const fHit = extractFromHtml(fHtml, fr.url(), orig); if (fHit) { finalUrl = fHit; break; } } catch {} } } catch {}
        if(finalUrl) break;
        try { await page.evaluate(() => { try { window.__m2l(); } catch {} }); } catch {}
      }
      await browser.close().catch(() => {});
      if(finalUrl) return res.status(200).json({ ok:true, finalUrl, hops, via:'puppeteer' });
      return res.status(200).json({ ok:false, error:'target tidak ditemukan', hops, lastUrl: requests[requests.length-1] || null });
    }catch(e){ if(browser) await browser.close().catch(() => {}); return res.status(500).json({ ok:false, error:String(e), hops }); }
  }catch(outer){ return res.status(500).json({ ok:false, error:'fatal: '+String(outer) }); }
}
