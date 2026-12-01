# GitHub প্রোফাইল ছবি টুল (ক্রেডিট বাই মামুন)

লাইভ ঠিকানা: https://almamun157484.github.io/avatar-helper/

## লাইভ করা
1. `almamun157484` অ্যাকাউন্টে `avatar-helper` নামে পাবলিক রিপোজিটরি খুলুন।
2. `index.html`, `avatar-helper.user.js` (এবং ইচ্ছা হলে `README.md`, `github_avatar.py`) আপলোড করুন।
3. Settings → Pages → Branch: main, / (root) → Save।

## ব্যবহারকারীর ধাপ
1. Tampermonkey ইনস্টল করুন।
   **Chrome/Edge:** এক্সটেনশনের Details-এ গিয়ে "Allow User Scripts" (বা Developer mode) চালু করতে হতে পারে। না করলে স্ক্রিপ্ট চলে না।
2. সাইটে "এই স্ক্রিপ্টটি ইনস্টল করুন" লিংকে চাপুন, পেজ রিফ্রেশ করুন। "ইনস্টল করা আছে" দেখালে ঠিক আছে।
3. GitHub-এ লগইন থাকা অবস্থায় ছবি বাছুন, কেটে "GitHub-এ ছবি বসান" চাপুন।

## ছবি না বসলে
GitHub-এর ট্যাবের ওপরে লাল বার আসবে, তাতে কারণ লেখা থাকে। সেই লেখাটা আমাকে পাঠালে ঠিক করে দিতে পারব।

## শুধু নিজের জন্য (Playwright)
    pip install playwright && playwright install chromium
    python github_avatar.py avatar.png
