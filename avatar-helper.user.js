// ==UserScript==
// @name         Avatar Tool Helper (by Mamun)
// @namespace    mamun-avatar
// @version      1.9
// @description  সাইট থেকে ছবি, নাম ও বায়ো নিয়ে ব্যবহারকারীর নিজের লগইন করা GitHub সেশনে প্রোফাইল আপডেট করে
// @match        https://github.com/settings/*
// @match        https://almamun157484.github.io/avatar-helper/*
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_deleteValue
// @run-at       document-idle
// ==/UserScript==

(() => {
  'use strict';
  const VER = '1.9', CH = 'mamun-avatar', KEY = 'pending_job', TTL = 5 * 60 * 1000;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  location.hostname === 'github.com' ? onGithub() : onSite();

  /* ---- সাইটে: ছবি, নাম, বায়ো গ্রহণ ---- */
  function onSite() {
    const reply = (type) => window.postMessage(JSON.stringify({ ch: CH, from: 'script', type, v: VER }), location.origin);
    addEventListener('message', (e) => {
      if (e.origin !== location.origin || typeof e.data !== 'string') return;
      let d; try { d = JSON.parse(e.data); } catch { return; }
      if (d.ch !== CH || d.from !== 'page') return;
      if (d.type === 'ping') reply('ready');
      if (d.type === 'save' && /^data:image\/(jpeg|png);base64,/.test(d.dataUrl || '')) {
        try {
          GM_setValue(KEY, JSON.stringify({
            t: Date.now(),
            url: d.dataUrl,
            name: String(d.name || '').slice(0, 60),
            bio: String(d.bio || '').slice(0, 160),
            loc: String(d.loc || '').slice(0, 60)
          }));
          reply('saved');
        } catch (err) { reply('error'); }
      }
    });
    reply('ready');
  }

  /* ---- GitHub-এ: ছবি, নাম, বায়ো বসানো ----
     ছবি সেট করলে GitHub পেজ রিলোড করে। তাই পরের ধাপ (নাম/বায়ো) রিলোডের আগেই রেখে যাওয়া হয়,
     আর প্রতিটি ধাপ মাত্র একবার তুলে নেওয়া হয়, যাতে কিছু বারবার না হয়। */
  async function onGithub() {
    if (window.__mamunRan) return;
    window.__mamunRan = true;

    const job = await until(() => { const r = GM_getValue(KEY, ''); return r ? JSON.parse(r) : null; }, 10000).catch(() => null);
    if (!job) {
      const done = sessionStorage.getItem('mamun_done');
      sessionStorage.removeItem('mamun_done');
      const show = banner(done === 'partial' ? 'নাম ও বায়ো সেভ হয়েছে, কিন্তু ছবি বসেনি। সাইট থেকে আবার চেষ্টা করুন।'
        : done ? 'সব হয়ে গেছে। ছবি, নাম ও বায়ো সেভ হয়েছে।' : 'স্ক্রিপ্ট চালু আছে, কিন্তু অপেক্ষায় কোনো কাজ নেই। সাইট থেকে "GitHub-এ বসান" চাপুন।');
      if (done) show(null, done === 'partial' ? '#b54708' : '#12794a');
      setTimeout(() => document.querySelector('div[style*="99999"]')?.remove(), 5000);
      return;
    }
    GM_deleteValue(KEY); // এই ধাপ এখনই তুলে নেওয়া হলো
    if (Date.now() - job.t > TTL) return;

    const show = banner('কাজ শুরু হচ্ছে...');
    let avatarErr = null;
    try {
      if (job.url) {
        const hasText = !!(job.name || job.bio || job.loc);
        try {
          await setAvatar(job.url, show, () => {
            // "Set new profile picture" চাপলে পেজ রিলোড হয়; তাই পরের ধাপ আগেই রাখা
            if (hasText) GM_setValue(KEY, JSON.stringify({ t: Date.now(), name: job.name, bio: job.bio, loc: job.loc }));
            else sessionStorage.setItem('mamun_done', '1');
          });
        } catch (e) { avatarErr = e.message; }
        // রিলোড না হলে এই পেজেই চালিয়ে যাওয়া (তখন রাখা ধাপ মুছে ফেলা)
        GM_deleteValue(KEY);
        await sleep(1500);
      }
      if (job.name || job.bio || job.loc) await setText(job, show, avatarErr);
      if (avatarErr) throw new Error('ছবি বসেনি: ' + avatarErr);
      show('হয়ে গেছে। ছবি, নাম ও বায়ো সেভ হয়েছে।', '#12794a');
    } catch (err) {
      GM_deleteValue(KEY);
      const n = document.querySelectorAll('input[type=file]').length;
      show('অটো হয়নি (' + err.message + '; ফাইল-ইনপুট ' + n + 'টি)। আবার চেষ্টা করতে সাইট থেকে নতুন করে বাটন চাপুন।', '#b42318');
    }
  }

  async function setAvatar(dataUrl, show, beforeSet) {
    const file = toFile(dataUrl);
    let input = findInput();
    if (!input) {
      show('Edit মেনু খোলা হচ্ছে...');
      const edit = [...document.querySelectorAll('summary, button')].find((b) => /^\s*edit\s*$/i.test(b.textContent));
      if (edit) edit.click();
      input = await until(findInput, 8000);
    }

    show('ছবি দেওয়া হচ্ছে...');
    await sleep(1500); // GitHub-এর ফাইল-ইনপুট প্রস্তুত হওয়ার সময়
    const attach = () => {
      const inp = findInput() || input;
      const dt = new DataTransfer();
      dt.items.add(file);
      inp.files = dt.files;
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      inp.dispatchEvent(new Event('change', { bubbles: true }));
    };
    attach();

    let upClicked = false, setBtn = null, retries = 0, lastTry = Date.now();
    const t0 = Date.now();
    while (Date.now() - t0 < 45000) {
      const up = btn(/^upload$/i);
      if (up && !upClicked) { upClicked = true; up.click(); await sleep(800); continue; }
      setBtn = btn(/set new profile picture/i);
      if (setBtn) break;
      // ক্রপ-বক্স না এলে আবার ফাইল দেওয়া (আপলোড একবারই হয়, "Set" চাপলে)
      if (retries < 2 && !upClicked && Date.now() - lastTry > 7000) { retries++; lastTry = Date.now(); show('ছবি আবার দেওয়া হচ্ছে (' + retries + ')...'); attach(); }
      await sleep(400);
    }
    if (!setBtn) throw new Error('ক্রপের ধাপ আসেনি');

    show('ছবি সেট করা হচ্ছে...');
    beforeSet();
    setBtn.click();
    await until(() => !document.contains(setBtn), 15000).catch(() => null);
  }

  function findName() {
    const hit = document.querySelector('#user_profile_name, input[name="user[profile_name]"], input[id*="profile_name" i], input[name*="profile_name" i]');
    if (hit) return hit;
    const lab = [...document.querySelectorAll('label')].find((l) => /^\s*name\s*$/i.test(l.textContent));
    const c = lab && (lab.control || document.getElementById(lab.htmlFor));
    if (c) return c;
    const ta = [...document.querySelectorAll('textarea')].find((t) => t.form);
    return ta ? [...ta.form.querySelectorAll('input[type=text]')][0] || null : null;
  }

  function findBio(nameEl) {
    const hit = document.querySelector('#user_profile_bio, textarea[name="user[profile_bio]"], textarea[id*="bio" i], textarea[name*="bio" i]');
    if (hit) return hit;
    const lab = [...document.querySelectorAll('label')].find((l) => /^\s*bio\s*$/i.test(l.textContent));
    const c = lab && (lab.control || document.getElementById(lab.htmlFor));
    if (c) return c;
    const scope = (nameEl && nameEl.form) || document;
    return scope.querySelector('textarea');
  }

  async function setText(job, show, avatarErr) {
    show('নাম ও বায়ো বসানো হচ্ছে...');
    const nameEl = await until(findName, 12000).catch(() => { throw new Error('নাম-ঘর পাওয়া যায়নি'); });
    const bioEl = findBio(nameEl);
    if (job.name) fill(nameEl, job.name);
    if (job.bio && bioEl) fill(bioEl, job.bio);
    if (job.loc) {
      const locEl = document.querySelector('#user_profile_location, input[name="user[profile_location]"], input[id*="location" i], input[name*="location" i]')
        || (() => { const l = [...document.querySelectorAll('label')].find((x) => /^\s*location\s*$/i.test(x.textContent)); return l && (l.control || document.getElementById(l.htmlFor)); })();
      if (locEl) fill(locEl, job.loc);
    }
    await sleep(800);
    const save = await until(() =>
      [...document.querySelectorAll('button, input[type=submit]')]
        .find((b) => /update\s+profile/i.test((b.value || b.textContent).trim()) && !b.disabled), 8000).catch(() => null);
    sessionStorage.setItem('mamun_done', avatarErr ? 'partial' : '1');
    if (save) save.click();
    else if (nameEl.form && nameEl.form.requestSubmit) nameEl.form.requestSubmit();
    else throw new Error('Update profile বাটন পাওয়া যায়নি');
    await sleep(3000);
  }

  function fill(el, value) {
    el.focus();
    try {
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, value);
    } catch { el.value = value; }
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function findInput() {
    return document.querySelector('#upload-profile-picture')
      || [...document.querySelectorAll('input[type=file]')].find((i) => !i.accept || /image/i.test(i.accept))
      || null;
  }
  const btn = (re) => [...document.querySelectorAll('button')].find((b) => re.test(b.textContent.trim()) && !b.disabled);

  function dropOn(input, file) {
    const target = input.closest('file-attachment') || input.parentElement || document.body;
    const dt = new DataTransfer();
    dt.items.add(file);
    ['dragenter', 'dragover', 'drop'].forEach((t) =>
      target.dispatchEvent(new DragEvent(t, { bubbles: true, cancelable: true, dataTransfer: dt })));
  }

  function toFile(url) {
    const [head, b64] = url.split(',');
    const mime = head.slice(5, head.indexOf(';'));
    const bin = atob(b64), arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new File([arr], 'avatar.' + (mime === 'image/png' ? 'png' : 'jpg'), { type: mime });
  }

  function until(fn, ms) {
    return new Promise((res, rej) => {
      const t0 = Date.now();
      (function tick() {
        const v = fn();
        if (v) return res(v);
        if (Date.now() - t0 > ms) return rej(new Error('অংশটি পাওয়া যায়নি'));
        setTimeout(tick, 400);
      })();
    });
  }

  function banner(text) {
    const el = document.createElement('div');
    el.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:99999;padding:12px 16px;font:600 15px system-ui,sans-serif;text-align:center;color:#fff;background:#0b6e99';
    el.textContent = text;
    document.body.appendChild(el);
    return (msg, color) => { el.textContent = msg; if (color) el.style.background = color; };
  }
})();
