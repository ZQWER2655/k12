from playwright.sync_api import sync_playwright
import time

with sync_playwright() as p:
    browser = p.chromium.launch(headless=False, slow_mo=500)
    page = browser.new_page()
    
    page.on("console", lambda msg: print(f"Console: [{msg.type}] {msg.text}"))
    
    page.goto('http://localhost:5177/login')
    page.evaluate("localStorage.clear()")
    page.goto('http://localhost:5177/login')
    
    time.sleep(2)
    
    page.fill('input[name="username"]', 'testuser')
    page.fill('input[name="password"]', 'wrongpassword')
    
    time.sleep(2)
    
    page.click('button[type="submit"]')
    
    time.sleep(5)
    
    print('Current URL:', page.url)
    
    all_divs = page.locator('div')
    count = all_divs.count()
    print(f'Total divs: {count}')
    
    for i in range(min(count, 50)):
        div = all_divs.nth(i)
        text = div.text_content()
        if text and ('失败' in text or '错误' in text or '密码' in text or '检查' in text):
            print(f'Div {i}: {text[:200]}')
    
    error_divs = page.locator('div.bg-red-50')
    print(f'bg-red-50 divs: {error_divs.count()}')
    
    error_spans = page.locator('span.text-red-600')
    print(f'text-red-600 spans: {error_spans.count()}')
    
    browser.close()