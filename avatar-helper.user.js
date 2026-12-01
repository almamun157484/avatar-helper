// ==UserScript==
// @name         Avatar Tool Helper (by Mamun)
// @namespace    mamun-avatar
// @version      1.3
// @description  সাইট থেকে ছবি নিয়ে ব্যবহারকারীর নিজের লগইন করা GitHub সেশনে প্রোফাইল ছবি বসায়
// @match        https://github.com/settings/*
// @match        https://almamun157484.github.io/avatar-helper/*
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_deleteValue
// @run-at       document-idle
// ==/UserScript==

(() => {
  'use strict';
  const CH = 'mamun-avatar', KEY = 'pending_job', TTL = 5 * 60 * 1000;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  location.hostname === 'github.com' ? onGithub() : onSite();

  /* ---- সাইটে: ছবি গ্রহণ ---- */
  function onSite() {
    const reply = (type) => window.postMessage(JSON.stringify({ ch: CH, from: 'script', type }), location.origin);
    addEventListener('message', (e) => {
      if (e.origin !== location.origin || typeof e.data !== 'string') return;
      let d; try { d = JSON.parse(e.data); } catch { return; }
      if (d.ch !== CH || d.from !== 'page') return;
      if (d.type === 'ping') reply('ready');
      if (d.type === 'save' && /^data:image\/(jpeg|png);base64,/.test(d.dataUrl || '')) {
        try { GM_setValue(KEY, JSON.stringify({ t: Date.now(), url: d.dataUrl })); reply('saved'); }
        catch (err) { reply('error'); }
      }
    });
    reply('ready');
  }

  /* ---- GitHub-এ: ছবি বসানো ---- */
  async function onGithub() {
    // সাইট থেকে ট্যাব আগে খুলে যেতে পারে, তাই ১০ সেকেন্ড পর্যন্ত ছবির অপেক্ষা
    const job = await until(() => { const r = GM_getValue(KEY, ''); return r ? JSON.parse(r) : null; }, 10000).catch(() => null);
    if (!job) {
      const n = banner('স্ক্রিপ্ট চালু আছে, কিন্তু অপেক্ষায় কোনো ছবি নেই। সাইট থেকে ছবি বেছে "GitHub-এ বসান" চাপুন।');
      setTimeout(() => document.querySelector('div[style*="99999"]')?.remove(), 4000);
      return;
    }
    if (Date.now() - job.t > TTL) { GM_deleteValue(KEY); return; }

    const show = banner('ছবি বসানো শুরু হচ্ছে...');
    try {
      const file = toFile(job.url);

      let input = findInput();
      if (!input) {
        show('Edit মেনু খোলা হচ্ছে...');
        const edit = [...document.querySelectorAll('summary, button')].find((b) => /^\s*edit\s*$/i.test(b.textContent));
        if (edit) edit.click();
        input = await until(findInput, 8000);
      }

      show('ছবি দেওয়া হচ্ছে...');
      const dt = new DataTransfer();
      dt.items.add(file);
      input.files = dt.files;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));

      // ৮ সেকেন্ডে কিছু না হলে ড্রপ ইভেন্ট দিয়ে চেষ্টা
      let tried = false;
      const t0 = Date.now();
      let setBtn = null;
      while (Date.now() - t0 < 40000) {
        const up = btn(/^upload$/i);
        if (up) { up.click(); await sleep(800); continue; }
        setBtn = btn(/set new profile picture/i);
        if (setBtn) break;
        if (!tried && Date.now() - t0 > 8000) { tried = true; dropOn(input, file); }
        await sleep(400);
      }
      if (!setBtn) throw new Error('ক্রপের ধাপ আসেনি');

      show('ছবি সেট করা হচ্ছে...');
      setBtn.click();
      await until(() => !document.contains(setBtn), 15000).catch(() => null);

      GM_deleteValue(KEY);
      show('প্রোফাইল ছবি বসানো হয়েছে। পেজ রিফ্রেশ করে দেখুন।', '#12794a');
    } catch (err) {
      const n = document.querySelectorAll('input[type=file]').length;
      show('অটো হয়নি (' + err.message + '; ফাইল-ইনপুট ' + n + 'টি)। পেজ রিফ্রেশ করলে ৫ মিনিটের মধ্যে আবার চেষ্টা হবে, অথবা নিজে Edit → Upload a photo দিয়ে ছবি দিন।', '#b42318');
    }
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
