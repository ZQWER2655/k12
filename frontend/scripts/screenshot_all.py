import os
from playwright.sync_api import sync_playwright
import time

BASE_URL = "http://127.0.0.1:5173"
SCREENSHOT_DIR = "C:/Users/Zhuan/AppData/Roaming/ClawHiveApp/accounts/acct_7f0b67005cc57fe2/tenants/tnt_886883fd183ddaa9/openclaw/state/workspace-main/screenshots"

os.makedirs(SCREENSHOT_DIR, exist_ok=True)

def take_screenshots():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={'width': 1280, 'height': 900})
        page = context.new_page()
        
        routes = [
            ("/login", "login"),
            ("/dashboard", "dashboard"),
            ("/chat", "chat"),
            ("/code", "code"),
            ("/animation", "animation"),
            ("/storybook", "storybook"),
            ("/games", "games"),
            ("/progress", "progress"),
            ("/settings", "settings"),
        ]
        
        for route, name in routes:
            try:
                url = f"{BASE_URL}{route}"
                print(f"Taking screenshot of {name} ({url})...")
                page.goto(url, wait_until="networkidle", timeout=30000)
                page.wait_for_timeout(2000)
                
                # Save screenshot
                path = os.path.join(SCREENSHOT_DIR, f"{name}.png")
                page.screenshot(path=path, full_page=True)
                print(f"  Saved: {path}")
            except Exception as e:
                print(f"  ERROR for {name}: {e}")
        
        browser.close()
        print("\nAll screenshots saved!")

if __name__ == "__main__":
    take_screenshots()
