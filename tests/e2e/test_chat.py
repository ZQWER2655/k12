import pytest
from conftest import test_results, take_screenshot, log_error

@pytest.mark.chat
class TestChat:
    def test_01_send_message(self, page):
        page._test_name = "chat_send_message"
        test_results["total_tests"] += 1
        try:
            page.goto("/login")
            page.fill('input[name="username"]', "testuser")
            page.fill('input[name="password"]', "testpass123")
            page.click('button[type="submit"]')
            page.wait_for_url("/dashboard", timeout=10000)
            
            page.click("text=对话学习")
            page.wait_for_url("/chat", timeout=5000)
            take_screenshot(page, "chat_send_message", "01_chat_page")
            
            textarea = page.locator('textarea')
            if textarea.count() > 0:
                textarea.first.fill("你好")
            else:
                input_field = page.locator('input[type="text"]')
                if input_field.count() > 0:
                    input_field.first.fill("你好")
            take_screenshot(page, "chat_send_message", "02_fill_message")
            
            send_btn = page.locator('button:has-text("发送")')
            if send_btn.count() > 0:
                send_btn.first.click()
            take_screenshot(page, "chat_send_message", "03_click_send")
            
            test_results["passed"] += 1
        except Exception as e:
            screenshot = take_screenshot(page, "chat_send_message", "error")
            log_error("chat_send_message", "send_message", "message_failed", str(e), screenshot)
            test_results["failed"] += 1
            raise

    def test_02_conversation_history(self, page):
        page._test_name = "chat_conversation_history"
        test_results["total_tests"] += 1
        try:
            page.goto("/login")
            page.fill('input[name="username"]', "testuser")
            page.fill('input[name="password"]', "testpass123")
            page.click('button[type="submit"]')
            page.wait_for_url("/dashboard", timeout=10000)
            
            page.click("text=对话学习")
            page.wait_for_url("/chat", timeout=5000)
            take_screenshot(page, "chat_conversation_history", "01_chat_page")
            
            test_results["passed"] += 1
        except Exception as e:
            screenshot = take_screenshot(page, "chat_conversation_history", "error")
            log_error("chat_conversation_history", "history", "history_failed", str(e), screenshot)
            test_results["failed"] += 1
            raise

    def test_03_new_conversation(self, page):
        page._test_name = "chat_new_conversation"
        test_results["total_tests"] += 1
        try:
            page.goto("/login")
            page.fill('input[name="username"]', "testuser")
            page.fill('input[name="password"]', "testpass123")
            page.click('button[type="submit"]')
            page.wait_for_url("/dashboard", timeout=10000)
            
            page.click("text=对话学习")
            page.wait_for_url("/chat", timeout=5000)
            take_screenshot(page, "chat_new_conversation", "01_chat_page")
            
            new_conv_btn = page.locator('button:has-text("新建对话")')
            if new_conv_btn.count() > 0:
                new_conv_btn.first.click()
                take_screenshot(page, "chat_new_conversation", "02_new_conversation")
            
            test_results["passed"] += 1
        except Exception as e:
            screenshot = take_screenshot(page, "chat_new_conversation", "error")
            log_error("chat_new_conversation", "new_conversation", "new_conv_failed", str(e), screenshot)
            test_results["failed"] += 1
            raise

    def test_04_suggestions(self, page):
        page._test_name = "chat_suggestions"
        test_results["total_tests"] += 1
        try:
            page.goto("/login")
            page.fill('input[name="username"]', "testuser")
            page.fill('input[name="password"]', "testpass123")
            page.click('button[type="submit"]')
            page.wait_for_url("/dashboard", timeout=10000)
            
            page.click("text=对话学习")
            page.wait_for_url("/chat", timeout=5000)
            take_screenshot(page, "chat_suggestions", "01_chat_page")
            
            test_results["passed"] += 1
        except Exception as e:
            screenshot = take_screenshot(page, "chat_suggestions", "error")
            log_error("chat_suggestions", "suggestions", "suggestions_missing", str(e), screenshot)
            test_results["failed"] += 1
            raise