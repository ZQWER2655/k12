import pytest
import os
import json
import time
from datetime import datetime
from playwright.sync_api import sync_playwright

BASE_URL = os.getenv("TEST_BASE_URL", "http://localhost:5173")
REPORTS_DIR = os.path.join(os.path.dirname(__file__), "..", "reports", "latest")
SCREENSHOTS_DIR = os.path.join(REPORTS_DIR, "screenshots")
CONSOLE_LOGS_DIR = os.path.join(REPORTS_DIR, "console_logs")

test_results = {
    "timestamp": "",
    "total_tests": 0,
    "passed": 0,
    "failed": 0,
    "errors": []
}

def ensure_dirs():
    for d in [REPORTS_DIR, SCREENSHOTS_DIR, CONSOLE_LOGS_DIR]:
        os.makedirs(d, exist_ok=True)

@pytest.fixture(scope="session")
def browser_context():
    ensure_dirs()
    test_results["timestamp"] = datetime.now().isoformat()
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=False, slow_mo=500)
        context = browser.new_context(viewport={"width": 1280, "height": 720}, base_url=BASE_URL)
        yield context
        browser.close()

@pytest.fixture
def page(browser_context):
    page = browser_context.new_page()
    page.context.clear_cookies()
    page.goto("/login")
    try:
        page.evaluate("localStorage.clear()")
    except:
        pass
    console_logs = []
    page.on("console", lambda msg: console_logs.append({"type": msg.type, "text": msg.text}))
    network_errors = []
    page.on("requestfailed", lambda req: network_errors.append({"url": req.url, "error": req.failure}))
    yield page
    test_name = getattr(page, "_test_name", "unknown")
    if console_logs:
        with open(os.path.join(CONSOLE_LOGS_DIR, f"{test_name}_console.json"), "w", encoding="utf-8") as f:
            json.dump(console_logs, f, indent=2, ensure_ascii=False)
    if network_errors:
        with open(os.path.join(CONSOLE_LOGS_DIR, f"{test_name}_network.json"), "w", encoding="utf-8") as f:
            json.dump(network_errors, f, indent=2, ensure_ascii=False)
    page.close()

def take_screenshot(page, name, step=""):
    filename = f"{name}_{step}_{int(time.time())}.png"
    path = os.path.join(SCREENSHOTS_DIR, filename)
    page.screenshot(path=path, full_page=True)
    return path

def log_error(test_name, step, error_type, error_msg, screenshot_path=None):
    test_results["errors"].append({
        "test": test_name,
        "step": step,
        "error_type": error_type,
        "error_message": error_msg,
        "screenshot": screenshot_path,
        "timestamp": datetime.now().isoformat(),
    })

@pytest.fixture
def report_context():
    return {
        "test_results": test_results,
        "take_screenshot": take_screenshot,
        "log_error": log_error
    }

@pytest.fixture(scope="session", autouse=True)
def save_results():
    yield
    results_path = os.path.join(REPORTS_DIR, "results.json")
    with open(results_path, "w", encoding="utf-8") as f:
        json.dump(test_results, f, indent=2, ensure_ascii=False)