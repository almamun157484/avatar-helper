// ==UserScript==
// @name         GitHub Avatar Helper
// @namespace    avatar-helper
// @version      1.0
// @description  সাহায্যকারী সাইট থেকে ছবি নিয়ে GitHub প্রোফাইল ছবি নিজে নিজে সেট করে
// @match        https://github.com/settings/profile*
// @match        https://github.com/fog-hunting-ferris/avatar-helper/*
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_deleteValue
// @run-at       document-idle
// ==/UserScript==
// নোট: উপরের YOUR-USERNAME আর avatar-helper আপনার আসল GitHub Pages ঠিকানা দিয়ে বদলান।

(function () {
  'use strict';
  const KEY = 'avatar_dataurl';

  if (location.hostname === 'github.com') onGithub();
  else onHelperSite();

  /* ---------- সাহায্যকারী সাইটে: ছবি গ্রহণ ---------- */
  function onHelperSite() {
    const say = (type) => window.postMessage({ source: 'avatar-helper-script', type }, location.origin);
    window.addEventListener('message', (e) => {
      if (e.source !== window || e.origin !== location.origin) return;
      const d = e.data || {};
      if (d.source !== 'avatar-helper-page') return;
      if (d.type === 'PING') say('READY');
      if (d.type === 'SET' && typeof d.dataUrl === 'string' && d.dataUrl.startsWith('data:image/')) {
        GM_setValue(KEY, d.dataUrl);
        say('STORED');
      }
    });
    say('READY');
  }

  /* ---------- GitHub-এ: অটোমেশন ---------- */
  async function onGithub() {
    const data = GM_getValue(KEY, '');
    if (!data) return;
    GM_deleteValue(KEY); // একবারই ব্যবহার হবে, পরে সেটিংস খুললে আবার বদলাবে না

    const bar = banner('ছবি সেট করা হচ্ছে…');
    try {
      const file = toFile(data, 'avatar.jpg');

      const input = await waitFor(() => document.querySelector('input[type=file]'), 15000);
      const dt = new DataTransfer();
      dt.items.add(file);
      input.files = dt.files;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));

      const btn = await waitFor(() =>
        [...document.querySelectorAll('button')].find((b) => /set new profile picture/i.test(b.textContent)), 20000);
      btn.click();

      bar('প্রোফাইল ছবি সেট হয়েছে। পেজ রিফ্রেশ করে দেখে নিন।', 'ok');
    } catch (err) {
      bar('অটো সেট হয়নি। নিজে Edit → Upload a photo দিয়ে ছবি দিন। (' + err.message + ')', 'err');
    }
  }

  function toFile(dataUrl, name) {
    const [head, b64] = dataUrl.split(',');
    const mime = head.match(/data:(.*?);/)[1];
    const bin = atob(b64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new File([arr], name, { type: mime });
  }

  function waitFor(fn, ms) {
    return new Promise((resolve, reject) => {
      const t0 = Date.now();
      (function tick() {
        const v = fn();
        if (v) return resolve(v);
        if (Date.now() - t0 > ms) return reject(new Error('পেজে প্রয়োজনীয় অংশ পাওয়া যায়নি'));
        setTimeout(tick, 400);
      })();
    });
  }

  function banner(text) {
    const el = document.createElement('div');
    el.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:99999;padding:12px 16px;font:600 15px system-ui,sans-serif;text-align:center;color:#fff;background:#2457d6';
    el.textContent = text;
    document.body.appendChild(el);
    return (msg, kind) => {
      el.textContent = msg;
      if (kind === 'ok') el.style.background = '#12794a';
      if (kind === 'err') el.style.background = '#b42318';
    };
  }
})();
