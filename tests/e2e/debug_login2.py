from playwright.sync_api import sync_playwright
import time

with sync_playwright() as p:
    browser = p.chromium.launch(headless=False, slow_mo=500)
    page = browser.new_page()
    
    page.on("request", lambda req: print(f"Request: {req.method} {req.url}"))
    page.on("response", lambda resp: print(f"Response: {resp.status} {resp.url}"))
    page.on("console", lambda msg: print(f"Console: [{msg.type}] {msg.text}"))
    
    page.goto('http://localhost:5177/login')
    
    time.sleep(2)
    print('Current URL:', page.url)
    
    page.fill('input[name="username"]', 'testuser')
    page.fill('input[name="password"]', 'testpass123')
    
    time.sleep(2)
    
    page.click('button[type="submit"]')
    
    time.sleep(5)
    
    print('After login URL:', page.url)
    print('Page title:', page.title())
    
    body_text = page.text_content('body')
    if body_text:
        print('Body preview:', body_text[:500])
    
    browser.close()