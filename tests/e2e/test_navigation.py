import pytest
from conftest import test_results, take_screenshot, log_error

@pytest.mark.navigation
class TestNavigation:
    def test_all_pages_accessible(self, page):
        page._test_name = "navigation_all_pages"
        test_results["total_tests"] += 1
        try:
            page.goto("/login")
            page.fill('input[name="username"]', "testuser")
            page.fill('input[name="password"]', "testpass123")
            page.click('button[type="submit"]')
            page.wait_for_url("/dashboard", timeout=10000)
            
            pages = [
                ("/dashboard", "首页"),
                ("/chat", "对话学习"),
                ("/code", "编程练习"),
                ("/games", "游戏测验"),
                ("/animation", "动画讲解"),
                ("/storybook", "绘本阅读"),
                ("/progress", "学习进度"),
            ]
            
            for url, expected_text in pages:
                page.goto(url)
                page.wait_for_load_state("networkidle", timeout=10000)
                take_screenshot(page, "navigation_all_pages", f"{url.replace('/', '_')}")
                
                assert url in page.url, f"页面{url}访问失败"
                
                page_text = page.text_content("body")
                assert page_text is not None and len(page_text) > 0, f"页面{url}内容为空"
                
                print(f"✓ 页面 {url} 访问成功")
            
            test_results["passed"] += 1
        except Exception as e:
            screenshot = take_screenshot(page, "navigation_all_pages", "error")
            log_error("navigation_all_pages", "navigation", "nav_failed", str(e), screenshot)
            test_results["failed"] += 1
            raise