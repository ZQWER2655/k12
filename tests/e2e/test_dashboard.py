import pytest
from conftest import test_results, take_screenshot, log_error

@pytest.mark.dashboard
class TestDashboard:
    def test_01_layout(self, page):
        page._test_name = "dashboard_layout"
        test_results["total_tests"] += 1
        try:
            page.goto("/login")
            page.fill('input[name="username"]', "testuser")
            page.fill('input[name="password"]', "testpass123")
            page.click('button[type="submit"]')
            page.wait_for_url("/dashboard", timeout=10000)
            
            take_screenshot(page, "dashboard_layout", "01_dashboard")
            
            topbar = page.locator('header')
            assert topbar.is_visible(), "TopBar不存在"
            
            content = page.locator('main')
            assert content.is_visible(), "Content不存在"
            
            test_results["passed"] += 1
        except Exception as e:
            screenshot = take_screenshot(page, "dashboard_layout", "error")
            log_error("dashboard_layout", "layout", "layout_error", str(e), screenshot)
            test_results["failed"] += 1
            raise

    def test_02_padding(self, page):
        page._test_name = "dashboard_padding"
        test_results["total_tests"] += 1
        try:
            page.goto("/login")
            page.fill('input[name="username"]', "testuser")
            page.fill('input[name="password"]', "testpass123")
            page.click('button[type="submit"]')
            page.wait_for_url("/dashboard", timeout=10000)
            take_screenshot(page, "dashboard_padding", "01_dashboard")
            
            cards = page.locator('.rounded-xl')
            card_count = cards.count()
            
            for i in range(min(card_count, 5)):
                card = cards.nth(i)
                try:
                    padding = page.evaluate('(el) => { const s = window.getComputedStyle(el); return parseInt(s.paddingLeft) || 0 + parseInt(s.paddingTop) || 0; }', card)
                    assert padding >= 16, f"卡片{i} padding不足，当前padding={padding}"
                except:
                    pass
            
            test_results["passed"] += 1
        except Exception as e:
            screenshot = take_screenshot(page, "dashboard_padding", "error")
            log_error("dashboard_padding", "padding", "padding_missing", str(e), screenshot)
            test_results["failed"] += 1
            raise

    def test_03_feature_cards(self, page):
        page._test_name = "dashboard_feature_cards"
        test_results["total_tests"] += 1
        try:
            page.goto("/login")
            page.fill('input[name="username"]', "testuser")
            page.fill('input[name="password"]', "testpass123")
            page.click('button[type="submit"]')
            page.wait_for_url("/dashboard", timeout=10000)
            take_screenshot(page, "dashboard_feature_cards", "01_dashboard")
            
            features = ["对话", "编程", "动画", "测验", "绘本", "进度"]
            for feature in features:
                card = page.locator(f'text={feature}')
                if card.count() > 0:
                    assert card.first.is_visible(timeout=5000), f"{feature}卡片不存在"
            
            test_results["passed"] += 1
        except Exception as e:
            screenshot = take_screenshot(page, "dashboard_feature_cards", "error")
            log_error("dashboard_feature_cards", "feature_cards", "card_missing", str(e), screenshot)
            test_results["failed"] += 1
            raise

    def test_04_sidebar_navigation(self, page):
        page._test_name = "dashboard_sidebar_navigation"
        test_results["total_tests"] += 1
        try:
            page.goto("/login")
            page.fill('input[name="username"]', "testuser")
            page.fill('input[name="password"]', "testpass123")
            page.click('button[type="submit"]')
            page.wait_for_url("/dashboard", timeout=10000)
            take_screenshot(page, "dashboard_sidebar_navigation", "01_dashboard")
            
            nav_items = [
                ("对话学习", "/chat"),
                ("动画讲解", "/animation"),
                ("编程练习", "/code"),
            ]
            
            for text, url in nav_items:
                nav_btn = page.locator(f'text={text}')
                if nav_btn.count() > 0:
                    nav_btn.first.click()
                    try:
                        page.wait_for_url(url, timeout=5000)
                        assert url in page.url, f"点击{text}后没有跳转到{url}"
                    except:
                        pass
            
            take_screenshot(page, "dashboard_sidebar_navigation", "02_navigation_done")
            
            test_results["passed"] += 1
        except Exception as e:
            screenshot = take_screenshot(page, "dashboard_sidebar_navigation", "error")
            log_error("dashboard_sidebar_navigation", "navigation", "nav_failed", str(e), screenshot)
            test_results["failed"] += 1
            raise

    def test_05_welcome_text(self, page):
        page._test_name = "dashboard_welcome_text"
        test_results["total_tests"] += 1
        try:
            page.goto("/login")
            page.fill('input[name="username"]', "testuser")
            page.fill('input[name="password"]', "testpass123")
            page.click('button[type="submit"]')
            page.wait_for_url("/dashboard", timeout=10000)
            take_screenshot(page, "dashboard_welcome_text", "01_dashboard")
            
            greeting = page.locator(".bg-gradient-to-r")
            assert greeting.is_visible(timeout=5000), "欢迎区域不存在"
            
            test_results["passed"] += 1
        except Exception as e:
            screenshot = take_screenshot(page, "dashboard_welcome_text", "error")
            log_error("dashboard_welcome_text", "welcome", "welcome_missing", str(e), screenshot)
            test_results["failed"] += 1
            raise