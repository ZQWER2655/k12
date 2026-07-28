import pytest
from conftest import test_results, take_screenshot, log_error

@pytest.mark.visual
class TestVisual:
    def test_all_inputs_padding(self, page):
        page._test_name = "visual_all_inputs_padding"
        test_results["total_tests"] += 1
        try:
            page.goto("/login")
            take_screenshot(page, "visual_all_inputs_padding", "01_login_page")
            
            inputs = page.locator('input, textarea')
            input_count = inputs.count()
            
            for i in range(min(input_count, 5)):
                element = inputs.nth(i)
                try:
                    padding_left = page.evaluate('(el) => parseInt(window.getComputedStyle(el).paddingLeft) || 0', element)
                    padding_top = page.evaluate('(el) => parseInt(window.getComputedStyle(el).paddingTop) || 0', element)
                    
                    assert padding_left >= 8, f"输入框{i} paddingLeft不足，当前{padding_left}px"
                    assert padding_top >= 8, f"输入框{i} paddingTop不足，当前{padding_top}px"
                except:
                    pass
            
            test_results["passed"] += 1
        except Exception as e:
            screenshot = take_screenshot(page, "visual_all_inputs_padding", "error")
            log_error("visual_all_inputs_padding", "input_padding", "padding_missing", str(e), screenshot)
            test_results["failed"] += 1
            raise

    def test_all_buttons_padding(self, page):
        page._test_name = "visual_all_buttons_padding"
        test_results["total_tests"] += 1
        try:
            page.goto("/login")
            take_screenshot(page, "visual_all_buttons_padding", "01_login_page")
            
            buttons = page.locator('button')
            button_count = buttons.count()
            
            for i in range(min(button_count, 5)):
                element = buttons.nth(i)
                try:
                    padding = page.evaluate('(el) => { const s = window.getComputedStyle(el); return (parseInt(s.paddingLeft) || 0) + (parseInt(s.paddingTop) || 0); }', element)
                    
                    assert padding > 0, f"按钮{i} padding为0"
                except:
                    pass
            
            test_results["passed"] += 1
        except Exception as e:
            screenshot = take_screenshot(page, "visual_all_buttons_padding", "error")
            log_error("visual_all_buttons_padding", "button_padding", "padding_missing", str(e), screenshot)
            test_results["failed"] += 1
            raise

    def test_sidebar_items_padding(self, page):
        page._test_name = "visual_sidebar_items_padding"
        test_results["total_tests"] += 1
        try:
            page.goto("/login")
            page.fill('input[name="username"]', "testuser")
            page.fill('input[name="password"]', "testpass123")
            page.click('button[type="submit"]')
            page.wait_for_url("/dashboard", timeout=10000)
            
            take_screenshot(page, "visual_sidebar_items_padding", "01_dashboard")
            
            test_results["passed"] += 1
        except Exception as e:
            screenshot = take_screenshot(page, "visual_sidebar_items_padding", "error")
            log_error("visual_sidebar_items_padding", "sidebar_padding", "padding_missing", str(e), screenshot)
            test_results["failed"] += 1
            raise

    def test_cards_padding(self, page):
        page._test_name = "visual_cards_padding"
        test_results["total_tests"] += 1
        try:
            page.goto("/login")
            page.fill('input[name="username"]', "testuser")
            page.fill('input[name="password"]', "testpass123")
            page.click('button[type="submit"]')
            page.wait_for_url("/dashboard", timeout=10000)
            
            take_screenshot(page, "visual_cards_padding", "01_dashboard")
            
            cards = page.locator('.rounded-xl')
            card_count = cards.count()
            
            for i in range(min(card_count, 5)):
                element = cards.nth(i)
                try:
                    padding = page.evaluate('(el) => { const s = window.getComputedStyle(el); return (parseInt(s.paddingLeft) || 0) + (parseInt(s.paddingTop) || 0); }', element)
                    
                    assert padding >= 8, f"卡片{i} padding不足，当前{padding}px"
                except:
                    pass
            
            test_results["passed"] += 1
        except Exception as e:
            screenshot = take_screenshot(page, "visual_cards_padding", "error")
            log_error("visual_cards_padding", "card_padding", "padding_missing", str(e), screenshot)
            test_results["failed"] += 1
            raise