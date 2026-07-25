import pytest
import time
from conftest import test_results, take_screenshot, log_error

@pytest.mark.login
class TestLogin:
    def test_01_register_new_user(self, page):
        page._test_name = "register_new_user"
        test_results["total_tests"] += 1
        try:
            page.goto("/login")
            take_screenshot(page, "register_new_user", "01_login_page")
            
            page.click("text=注册新账号")
            take_screenshot(page, "register_new_user", "02_click_register")
            
            timestamp = int(time.time())
            username = f"testuser_{timestamp}"
            password = "testpass123"
            
            page.fill('input[name="username"]', username)
            page.fill('input[name="password"]', password)
            page.fill('input[name="nickname"]', "测试用户")
            take_screenshot(page, "register_new_user", "03_fill_form")
            
            page.click('button:has-text("小学低年级")')
            take_screenshot(page, "register_new_user", "04_select_grade")
            
            page.click('button[type="submit"]')
            take_screenshot(page, "register_new_user", "05_click_submit")
            
            page.wait_for_url("/dashboard", timeout=10000)
            assert "/dashboard" in page.url, "注册后没有跳转到首页"
            
            test_results["passed"] += 1
        except Exception as e:
            screenshot = take_screenshot(page, "register_new_user", "error")
            log_error("register_new_user", "register", "register_failed", str(e), screenshot)
            test_results["failed"] += 1
            raise

    def test_02_register_duplicate(self, page):
        page._test_name = "register_duplicate"
        test_results["total_tests"] += 1
        try:
            page.goto("/login")
            take_screenshot(page, "register_duplicate", "01_login_page")
            
            page.click("text=注册新账号")
            take_screenshot(page, "register_duplicate", "02_click_register")
            
            page.fill('input[name="username"]', "testuser")
            page.fill('input[name="password"]', "testpass123")
            page.fill('input[name="nickname"]', "重复用户")
            take_screenshot(page, "register_duplicate", "03_fill_form")
            
            page.click('button:has-text("小学低年级")')
            take_screenshot(page, "register_duplicate", "04_select_grade")
            
            page.click('button[type="submit"]')
            take_screenshot(page, "register_duplicate", "05_click_submit")
            
            error_msg = page.locator(".bg-red-50")
            assert error_msg.is_visible(timeout=5000), "没有显示错误提示"
            
            test_results["passed"] += 1
        except Exception as e:
            screenshot = take_screenshot(page, "register_duplicate", "error")
            log_error("register_duplicate", "register", "duplicate_error", str(e), screenshot)
            test_results["failed"] += 1
            raise

    def test_03_login_correct(self, page):
        page._test_name = "login_correct"
        test_results["total_tests"] += 1
        try:
            page.goto("/login")
            take_screenshot(page, "login_correct", "01_login_page")
            
            page.fill('input[name="username"]', "testuser")
            page.fill('input[name="password"]', "testpass123")
            take_screenshot(page, "login_correct", "02_fill_form")
            
            page.click('button[type="submit"]')
            take_screenshot(page, "login_correct", "03_click_submit")
            
            page.wait_for_url("/dashboard", timeout=10000)
            assert "/dashboard" in page.url, "登录后没有跳转到首页"
            
            greeting = page.locator(".bg-gradient-to-r")
            assert greeting.is_visible(timeout=5000), "没有显示欢迎区域"
            
            test_results["passed"] += 1
        except Exception as e:
            screenshot = take_screenshot(page, "login_correct", "error")
            log_error("login_correct", "login", "login_failed", str(e), screenshot)
            test_results["failed"] += 1
            raise

    def test_04_login_wrong_password(self, page):
        page._test_name = "login_wrong_password"
        test_results["total_tests"] += 1
        try:
            page.goto("/login")
            take_screenshot(page, "login_wrong_password", "01_login_page")
            
            page.fill('input[name="username"]', "testuser")
            page.fill('input[name="password"]', "wrongpassword")
            take_screenshot(page, "login_wrong_password", "02_fill_form")
            
            page.click('button[type="submit"]')
            take_screenshot(page, "login_wrong_password", "03_click_submit")
            
            error_msg = page.locator('.bg-red-50').first
            assert error_msg.is_visible(timeout=5000), "没有显示密码错误提示"
            
            test_results["passed"] += 1
        except Exception as e:
            screenshot = take_screenshot(page, "login_wrong_password", "error")
            log_error("login_wrong_password", "login", "wrong_password", str(e), screenshot)
            test_results["failed"] += 1
            raise

    def test_05_login_then_logout(self, page):
        page._test_name = "login_then_logout"
        test_results["total_tests"] += 1
        try:
            page.goto("/login")
            take_screenshot(page, "login_then_logout", "01_login_page")
            
            page.fill('input[name="username"]', "testuser")
            page.fill('input[name="password"]', "testpass123")
            page.click('button[type="submit"]')
            page.wait_for_url("/dashboard", timeout=10000)
            take_screenshot(page, "login_then_logout", "02_logged_in")
            
            page.click('svg[class*="text-gray-400"]')
            take_screenshot(page, "login_then_logout", "03_click_user_menu")
            
            page.click("text=退出登录")
            take_screenshot(page, "login_then_logout", "04_click_logout")
            
            page.wait_for_url("/login", timeout=10000)
            assert "/login" in page.url, "退出后没有返回登录页"
            
            test_results["passed"] += 1
        except Exception as e:
            screenshot = take_screenshot(page, "login_then_logout", "error")
            log_error("login_then_logout", "logout", "logout_failed", str(e), screenshot)
            test_results["failed"] += 1
            raise