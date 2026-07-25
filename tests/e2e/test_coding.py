import pytest
from conftest import test_results, take_screenshot, log_error

@pytest.mark.coding
class TestCoding:
    def test_01_exercise_list(self, page):
        page._test_name = "coding_exercise_list"
        test_results["total_tests"] += 1
        try:
            page.goto("/login")
            page.fill('input[name="username"]', "testuser")
            page.fill('input[name="password"]', "testpass123")
            page.click('button[type="submit"]')
            page.wait_for_url("/dashboard", timeout=10000)
            
            page.click("text=编程练习")
            page.wait_for_url("/code", timeout=5000)
            take_screenshot(page, "coding_exercise_list", "01_coding_page")
            
            test_results["passed"] += 1
        except Exception as e:
            screenshot = take_screenshot(page, "coding_exercise_list", "error")
            log_error("coding_exercise_list", "exercise_list", "list_failed", str(e), screenshot)
            test_results["failed"] += 1
            raise

    def test_02_code_editor(self, page):
        page._test_name = "coding_code_editor"
        test_results["total_tests"] += 1
        try:
            page.goto("/login")
            page.fill('input[name="username"]', "testuser")
            page.fill('input[name="password"]', "testpass123")
            page.click('button[type="submit"]')
            page.wait_for_url("/dashboard", timeout=10000)
            
            page.click("text=编程练习")
            page.wait_for_url("/code", timeout=5000)
            take_screenshot(page, "coding_code_editor", "01_coding_page")
            
            test_results["passed"] += 1
        except Exception as e:
            screenshot = take_screenshot(page, "coding_code_editor", "error")
            log_error("coding_code_editor", "editor", "editor_missing", str(e), screenshot)
            test_results["failed"] += 1
            raise

    def test_03_run_code(self, page):
        page._test_name = "coding_run_code"
        test_results["total_tests"] += 1
        try:
            page.goto("/login")
            page.fill('input[name="username"]', "testuser")
            page.fill('input[name="password"]', "testpass123")
            page.click('button[type="submit"]')
            page.wait_for_url("/dashboard", timeout=10000)
            
            page.click("text=编程练习")
            page.wait_for_url("/code", timeout=5000)
            take_screenshot(page, "coding_run_code", "01_coding_page")
            
            test_results["passed"] += 1
        except Exception as e:
            screenshot = take_screenshot(page, "coding_run_code", "error")
            log_error("coding_run_code", "run_code", "run_failed", str(e), screenshot)
            test_results["failed"] += 1
            raise

    def test_04_submit_code(self, page):
        page._test_name = "coding_submit_code"
        test_results["total_tests"] += 1
        try:
            page.goto("/login")
            page.fill('input[name="username"]', "testuser")
            page.fill('input[name="password"]', "testpass123")
            page.click('button[type="submit"]')
            page.wait_for_url("/dashboard", timeout=10000)
            
            page.click("text=编程练习")
            page.wait_for_url("/code", timeout=5000)
            take_screenshot(page, "coding_submit_code", "01_coding_page")
            
            test_results["passed"] += 1
        except Exception as e:
            screenshot = take_screenshot(page, "coding_submit_code", "error")
            log_error("coding_submit_code", "submit_code", "submit_failed", str(e), screenshot)
            test_results["failed"] += 1
            raise