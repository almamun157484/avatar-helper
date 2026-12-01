"""শুধু নিজের GitHub অ্যাকাউন্টের ছবি স্ক্রিপ্ট দিয়ে বদলানো (Playwright)।

ইনস্টল:  pip install playwright && playwright install chromium
চালান:    python github_avatar.py avatar.png
প্রথমবার ব্রাউজারে হাতে লগইন করুন, সেশন সেভ থাকবে।
"""
import re
import sys
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

if len(sys.argv) != 2:
    sys.exit("ব্যবহার: python github_avatar.py <ছবির-ফাইল>")
img = Path(sys.argv[1]).resolve()
if not img.exists():
    sys.exit(f"ফাইল পাওয়া যায়নি: {img}")

with sync_playwright() as p:
    ctx = p.chromium.launch_persistent_context(str(Path.home() / ".github-avatar-profile"), headless=False)
    page = ctx.pages[0] if ctx.pages else ctx.new_page()
    page.goto("https://github.com/settings/profile")
    if "/login" in page.url or "/session" in page.url:
        print("ব্রাউজারে GitHub-এ লগইন করুন, অপেক্ষা করছি...")
        page.wait_for_url("**/settings/profile", timeout=300_000)
    page.wait_for_load_state("networkidle")

    files = page.locator("input[type=file]")
    if files.count() == 0:
        page.locator("summary, button", has_text=re.compile(r"^\s*Edit\s*$")).first.click()
        page.wait_for_timeout(800)
    files.first.set_input_files(str(img))

    done = False
    end = time.time() + 40
    while time.time() < end and not done:
        up = page.get_by_role("button", name=re.compile(r"^Upload$"))
        if up.count():
            up.first.click()
        setb = page.get_by_role("button", name="Set new profile picture")
        if setb.count():
            setb.first.click()
            done = True
        page.wait_for_timeout(500)
    print("সম্পন্ন। GitHub-এ ছবি বদলেছে কি না দেখে নিন।" if done else "ক্রপের ধাপ আসেনি, নিজে চেষ্টা করুন।")
    page.wait_for_timeout(2000)
    ctx.close()
