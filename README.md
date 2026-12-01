# GitHub প্রোফাইল ছবি অটোমেশন (সবার জন্য)

ফাইল: `index.html` (সাইট) + `avatar-helper.user.js` (ব্যবহারকারীর ব্রাউজারে চলা স্ক্রিপ্ট)।

## লাইভ করার আগে
`avatar-helper.user.js`-এর এই লাইন বদলান:
    // @match https://YOUR-USERNAME.github.io/avatar-helper/*
আপনার আসল GitHub Pages ঠিকানা বসান (শেষে /* রাখুন)।

## লাইভ
1. পাবলিক রিপোজিটরি (নাম avatar-helper) খুলে দুটি ফাইলই আপলোড করুন।
2. Settings → Pages → Branch: main, / (root) → Save।
3. লিংক: https://YOUR-USERNAME.github.io/avatar-helper/

## ব্যবহারকারীর ধাপ
Tampermonkey ইনস্টল → "স্ক্রিপ্ট ইনস্টল করুন" → ছবি বাছা → "অটো সেট করুন"।
