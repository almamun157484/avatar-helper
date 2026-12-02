# প্রজেক্ট স্পেক: GitHub প্রোফাইল স্টুডিও (v1.9)

এই ফাইলটা অন্য কোনো AI-কে দিলে সে পুরো প্রজেক্ট আবার বানাতে পারবে। ভাষা: UI-র সব লেখা বাংলা, কোড ও আইডি ইংরেজি।

## 1. লক্ষ্য
- একটি স্ট্যাটিক সাইট (GitHub Pages) এবং একটি Tampermonkey ইউজারস্ক্রিপ্ট।
- সাইটে র‍্যান্ডম পশু/পাখির অবতার, র‍্যান্ডম ইংরেজি (USA ধাঁচের) নাম এবং ইমোজিসহ র‍্যান্ডম বায়ো তৈরি হবে।
- এক বাটনে ব্যবহারকারীর **নিজের লগইন করা** GitHub সেশনে ছবি, নাম ও বায়ো বসবে এবং সেভ হবে।
- পাসওয়ার্ড, টোকেন বা GitHub API লাগবে না। সব কাজ ব্যবহারকারীর ব্রাউজারে।

## 2. সীমা (বদলানো যাবে না)
- সরাসরি ওয়েবসাইট থেকে GitHub-এ আপলোড অসম্ভব (CORS, সেশন কুকি, CSRF)। তাই ব্রাউজার-স্ক্রিপ্টই একমাত্র মাধ্যম।
- ছবির উৎস শুধু পশু ও পাখি (ইমোজি দিয়ে canvas-এ আঁকা)। ওয়েব বা গুগল থেকে আনা মানুষের ছবি **ব্যবহার করা হবে না**। কারণ সেগুলো অন্য কারও মুখ, আর র‍্যান্ডম নামের সঙ্গে মিলে নকল পরিচয় তৈরি হয়। গুগল ইমেজের ছবি ব্রাউজার থেকে সরাসরি আনাও যায় না।
- মোবাইল Chrome-এ এক্সটেনশন চলে না। Firefox (Android) বা Kiwi Browser লাগবে।
- Chrome/Edge ডেস্কটপে Tampermonkey-র "Allow User Scripts" বা Developer mode চালু করতে হতে পারে।

## 3. ফাইল ও হোস্টিং
- রিপোজিটরি: `almamun157484/avatar-helper` (পাবলিক), GitHub Pages: branch `main`, `/ (root)`।
- ফাইল: `index.html`, `avatar-helper.user.js`, `README.md`, `github_avatar.py` (ঐচ্ছিক Playwright স্ক্রিপ্ট, শুধু নিজের জন্য)।
- সাইটের ঠিকানা: `https://almamun157484.github.io/avatar-helper/`
- সাইটের ইনস্টল লিংক: `<a href="avatar-helper.user.js">`। Tampermonkey `.user.js` ধরে ইনস্টল প্রম্পট দেয়।

## 4. ইউজারস্ক্রিপ্ট হেডার
```
// @name         Avatar Tool Helper (by Mamun)
// @namespace    mamun-avatar
// @version      1.9
// @match        https://github.com/settings/*
// @match        https://almamun157484.github.io/avatar-helper/*
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_deleteValue
// @run-at       document-idle
```
`@version` বাড়ালে Tampermonkey আপডেট দেখায়। একই স্ক্রিপ্ট দুই জায়গায় চলে: `location.hostname === 'github.com' ? onGithub() : onSite()`।

## 5. সাইট ↔ স্ক্রিপ্ট যোগাযোগ
- মাধ্যম: `window.postMessage(JSON.stringify(obj), location.origin)`। বার্তা সবসময় **JSON স্ট্রিং**।
- সাইট থেকে: `{ch:'mamun-avatar', from:'page', type:'ping'}` এবং `{..., type:'save', dataUrl, name, bio}`।
- স্ক্রিপ্ট থেকে: `{ch, from:'script', type:'ready'|'saved'|'error', v:'1.9'}`।
- স্ক্রিপ্ট শুরুতেই নিজে থেকে `ready` পাঠায়। সাইট দুবার `ping` দেয় (০ ও ৭০০ms)। ১৮০০ms-এ কিছু না এলে চিপে "পাওয়া যায়নি"।
- **গুরুত্বপূর্ণ:** স্ক্রিপ্টের receive-এ `e.source !== window` যাচাই **রাখা যাবে না**। Firefox-এ sandbox/Xray-এর কারণে সব বার্তা বাদ পড়ে। শুধু `e.origin === location.origin`, `ch` ও `from` যাচাই রাখুন। সাইটের receive-এ `e.source === window` রাখা যায়।
- `save` গ্রহণের শর্ত: `dataUrl` অবশ্যই `/^data:image\/(jpeg|png);base64,/`। `name` সর্বোচ্চ ৬০, `bio` সর্বোচ্চ ১৬০ অক্ষর।
- সংরক্ষণ: `GM_setValue('pending_job', JSON.stringify({t:Date.now(), url, name, bio}))`, সফল হলে `reply('saved')`, ব্যতিক্রমে `reply('error')`।
- সংস্করণ যাচাই: সাইট `d.v !== '1.9'` হলে চিপ "পুরনো সংস্করণ", `hasScript=false`, বাটন বন্ধ, মেসেজ "পুরনো স্ক্রিপ্ট মুছে নতুন 1.9 ইনস্টল করুন।"

## 6. সাইটের আচরণ (`index.html`, একটাই ফাইল, CSS/JS ইনলাইন)
- **অবতার জেনারেটর:** ৫০০×৫০০ offscreen canvas। র‍্যান্ডম গ্রেডিয়েন্ট ব্যাকগ্রাউন্ড (৮টি জোড়া), মাঝখানে ইমোজি, ফন্ট `330px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji"`, `textAlign=center`, `textBaseline=middle`, y-তে +20। তালিকা: ANIMALS (🦊🐼🐨🐯🦁🐸🐵🐰🐻🐶🐱🦄🐮🐷🦝🐹🦌🐺🦦🦥) ও BIRDS (🦉🦜🐧🦆🦅🐦🦚🦢🦩🐤🕊️🦤)।
- ধরন বাছাই: "সব / পশু / পাখি" (`aria-pressed`), "🎲 নতুন ছবি" বাটন। পেজ লোডে একবার `gen()` চলে।
- ভিউফাইন্ডার: ৩৪০px গোল canvas, চারকোণে হলুদ ব্র্যাকেট (`<i>` ×৪)। ছোট প্রিভিউ ৯৬/৪৮/৩২px।
- **র‍্যান্ডম নাম:** FIRST (৪০টি USA ইংরেজি নাম, ছেলে ও মেয়ে) + LAST (৪০টি) → "James Smith" ধাঁচ।
- **র‍্যান্ডম বায়ো:** ROLES (১৪টি, শেষে একটি হালকা ইমোজি, যেমন "Web developer ☕") + " | " + TAILS (১৪টি, যেমন "Coffee first, code second.") → `slice(0,160)`।
- ফর্ম: নাম input (maxlength 60), বায়ো textarea (maxlength 160), প্রতিটির পাশে "বসাও" চেকবক্স। চেক বন্ধ থাকলে ওই ঘর খালি পাঠানো হয় (স্ক্রিপ্ট তখন বদলায় না)। "🎲 নতুন নাম ও বায়ো" বাটন। পেজ লোডে প্রতিবার নতুন র‍্যান্ডম।
- লাইভ প্রিভিউ কার্ড: ছবি, নাম, ইউজারনেম `almamun157484`, বায়ো। ইনপুট বদলালেই আপডেট।
- স্ট্যাটাস চিপ (যাচাই হচ্ছে / ইনস্টল করা আছে (1.9) / পাওয়া যায়নি / পুরনো সংস্করণ), তিন ধাপের নির্দেশনা, "GitHub-এ বসান" (মূল বাটন), "শুধু ছবি ডাউনলোড করুন" (PNG), `#msg` (aria-live)।
- **বাটন ক্লিক:** বাটন বন্ধ → `out().toDataURL('image/jpeg', .92)` ও নাম/বায়ো `save` হিসেবে পাঠানো → `saved` এলে `location.href = 'https://github.com/settings/profile'` (একই ট্যাব, popup-ব্লকার এড়াতে) → ৩ সেকেন্ডে `saved` না এলে বাটন চালু করে ত্রুটি বার্তা।
- ফন্ট: Google Fonts "Hind Siliguri"। ডিজাইন: কোবাল্ট নীল (#2a3fe0) বাঁ প্যানেল, হলুদ (#ffd84a) অ্যাকসেন্ট, `prefers-color-scheme: dark` ও `prefers-reduced-motion` সমর্থন, `:focus-visible` আউটলাইন, ৮৬০px-এর নিচে এক কলাম।

## 7. GitHub-পাশের ফ্লো (`onGithub`) — সবচেয়ে সংবেদনশীল অংশ
**মূল তথ্য:** "Set new profile picture" চাপলে GitHub পুরো পেজ **রিলোড** করে (ফ্ল্যাশ: "Your profile picture has been updated")। তাই পরের ধাপ রিলোডের আগেই সংরক্ষণ করতে হয়, আর প্রতিটি ধাপ মাত্র একবার তুলে মুছতে হয়। নইলে স্ক্রিপ্ট রিলোডের পর একই কাজ আবার পায় এবং ক্রপ-বক্স অন্তহীন লুপে আসে।

ক্রম:
1. `if (window.__mamunRan) return; window.__mamunRan = true;`
2. `GM_getValue('pending_job')` ১০ সেকেন্ড পর্যন্ত পোল (৪০০ms ব্যবধান)। না পেলে: `sessionStorage.mamun_done` থাকলে সবুজ "সব হয়ে গেছে" ব্যানার, নইলে "কোনো কাজ নেই" ব্যানার, ৫ সেকেন্ডে মুছে ফেলা।
3. **কাজ পেলেই `GM_deleteValue` করুন।** TTL ৫ মিনিট পেরোলে থামুন।
4. `job.url` থাকলে `setAvatar`:
   - `#upload-profile-picture` বা `input[type=file]` (accept খালি বা image) খুঁজুন। না পেলে `summary, button`-এর মধ্যে লেখা `Edit` চাপুন, ৮ সেকেন্ড অপেক্ষা।
   - `DataTransfer` দিয়ে `File` বসিয়ে `input.files` সেট করুন, তারপর `input` ও `change` ইভেন্ট (bubbles)।
   - ৪০ সেকেন্ড লুপ: `Upload` বাটন **একবারই** চাপুন (`upClicked` ফ্ল্যাগ), `Set new profile picture` বাটন দেখলে থামুন। **drop-ইভেন্ট ফলব্যাক রাখবেন না** (দ্বিতীয় আপলোড ঘটায়)।
   - `Set` চাপার ঠিক **আগে** callback: নাম/বায়ো থাকলে `GM_setValue('pending_job', {t:now, name, bio})` (url ছাড়া), না থাকলে `sessionStorage.mamun_done='1'`। তারপর ক্লিক।
   - রিলোড না হলে ১৫ সেকেন্ড বাটন অদৃশ্য হওয়ার অপেক্ষা, তারপর `GM_deleteValue` (রাখা ধাপ মুছে) এবং একই পেজে নাম/বায়োতে এগোনো।
5. `setText` (v1.9: নাম/বায়ো ঘর আইডি ছাড়াও `label` লেখা "Name"/"Bio" ও ফর্মের প্রথম text-input/textarea দিয়ে খোঁজা হয়; বাটন না পেলে `form.requestSubmit()`; ব্যর্থতায় ঠিক কোন অংশ পাওয়া যায়নি তা ব্যানারে লেখা হয়)। মূল সিলেক্টর: `#user_profile_name` / `input[name="user[profile_name]"]` এবং `#user_profile_bio` / `textarea[name="user[profile_bio]"]` খুঁজুন। মান বসান native value-setter দিয়ে (`Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,v)`, ব্যর্থ হলে `el.value=v`), তারপর `input` ও `change` ইভেন্ট। ৬০০ms পর `button, input[type=submit]`-এর মধ্যে লেখা/মান `Update profile` খুঁজে `sessionStorage.mamun_done='1'` রেখে চাপুন (এটাও রিলোড ঘটায়)।
6. ব্যর্থ হলে: `GM_deleteValue`, লাল ব্যানারে কারণ ও ফাইল-ইনপুটের সংখ্যা, "নতুন করে সাইট থেকে বাটন চাপুন"। **স্বয়ংক্রিয় পুনরায় চেষ্টা নেই।**
- ব্যানার: `position:fixed; top:0; z-index:99999`, নীল (চলছে), সবুজ #12794a (সফল), লাল #b42318 (ব্যর্থ)। সাইটের `div[style*="99999"]` দিয়ে মোছা হয়।

- v1.9 যোগ: ফাইল-ইনপুট দেওয়ার আগে ১.৫ সেকেন্ড অপেক্ষা; ক্রপ-বক্স ৭ সেকেন্ডে না এলে সর্বোচ্চ ২ বার ফাইল আবার দেওয়া; ছবি ব্যর্থ হলেও নাম/বায়ো চেষ্টা হয় (`mamun_done='partial'`)।

- v1.9 যোগ: ঐচ্ছিক, হাতে লেখা লোকেশন (`loc`, ≤৬০ অক্ষর) যা `#user_profile_location` ইত্যাদি সিলেক্টরে বসে। ডিজাইন বদলে নিও-ব্রুটালিস্ট (মোটা বর্ডার, হার্ড শ্যাডো, পোলারয়েড ছবি)।

## 8. শেখা পাঠ (ভুল যা আগে হয়েছে)
1. `e.source !== window` দিয়ে incoming বার্তা বাদ পড়ত, তাই "ইনস্টল করা আছে" দেখালেও `save` কখনো পৌঁছাত না।
2. আপলোডের পরে জব মোছা এবং রিলোড-পরবর্তী ধাপ না রাখায় ছবি অন্তহীন লুপে আপলোড হতো আর নাম/বায়ো কখনো বসত না।
3. ৮ সেকেন্ড পরে drop-ইভেন্ট চালানোয় দ্বিতীয়বার আপলোড হতে পারত।
4. পুরনো স্ক্রিপ্ট ইনস্টল থেকে গেলে নতুন সাইটের সঙ্গে বেমানান আচরণ হয়, তাই সংস্করণ হ্যান্ডশেক রাখা হয়েছে।
5. ফোনে window.open পপ-আপ ব্লক হয়, তাই একই ট্যাবে নেভিগেট করা ভালো।

## 9. পরীক্ষার তালিকা
- সাইটে চিপ "ইনস্টল করা আছে (1.9)"।
- বাটন চাপলে একই ট্যাবে GitHub খোলে, ক্রপ-বক্স **একবারই** আসে।
- রিলোডের পর নাম ও বায়ো বসে, "Update profile" আপনাআপনি চাপা হয়, শেষে সবুজ ব্যানার।
- পেজ আবার রিফ্রেশ করলে কিছু আর হয় না (নীল "কোনো কাজ নেই" ব্যানার)।
- GitHub-এর `Edit`, `Set new profile picture`, `Update profile` বা ঘরের আইডি বদলালে স্ক্রিপ্ট ভাঙবে, তখন সিলেক্টর হালনাগাদ করতে হবে।
