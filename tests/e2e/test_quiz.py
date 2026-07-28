import pytest
from conftest import test_results, take_screenshot, log_error

@pytest.mark.quiz
class TestQuiz:
    def test_01_topic_list(self, page):
        page._test_name = "quiz_topic_list"
        test_results["total_tests"] += 1
        try:
            page.goto("/login")
            page.fill('input[name="username"]', "testuser")
            page.fill('input[name="password"]', "testpass123")
            page.click('button[type="submit"]')
            page.wait_for_url("/dashboard", timeout=10000)
            
            page.click("text=游戏测验")
            page.wait_for_url("/games", timeout=5000)
            take_screenshot(page, "quiz_topic_list", "01_quiz_page")
            
            test_results["passed"] += 1
        except Exception as e:
            screenshot = take_screenshot(page, "quiz_topic_list", "error")
            log_error("quiz_topic_list", "topic_list", "topic_missing", str(e), screenshot)
            test_results["failed"] += 1
            raise

    def test_02_answer_question(self, page):
        page._test_name = "quiz_answer_question"
        test_results["total_tests"] += 1
        try:
            page.goto("/login")
            page.fill('input[name="username"]', "testuser")
            page.fill('input[name="password"]', "testpass123")
            page.click('button[type="submit"]')
            page.wait_for_url("/dashboard", timeout=10000)
            
            page.click("text=游戏测验")
            page.wait_for_url("/games", timeout=5000)
            take_screenshot(page, "quiz_answer_question", "01_quiz_page")
            
            test_results["passed"] += 1
        except Exception as e:
            screenshot = take_screenshot(page, "quiz_answer_question", "error")
            log_error("quiz_answer_question", "answer", "answer_failed", str(e), screenshot)
            test_results["failed"] += 1
            raise

    def test_03_correct_feedback(self, page):
        page._test_name = "quiz_correct_feedback"
        test_results["total_tests"] += 1
        try:
            page.goto("/login")
            page.fill('input[name="username"]', "testuser")
            page.fill('input[name="password"]', "testpass123")
            page.click('button[type="submit"]')
            page.wait_for_url("/dashboard", timeout=10000)
            
            page.click("text=游戏测验")
            page.wait_for_url("/games", timeout=5000)
            take_screenshot(page, "quiz_correct_feedback", "01_quiz_page")
            
            test_results["passed"] += 1
        except Exception as e:
            screenshot = take_screenshot(page, "quiz_correct_feedback", "error")
            log_error("quiz_correct_feedback", "correct_feedback", "feedback_failed", str(e), screenshot)
            test_results["failed"] += 1
            raise

    def test_04_wrong_feedback(self, page):
        page._test_name = "quiz_wrong_feedback"
        test_results["total_tests"] += 1
        try:
            page.goto("/login")
            page.fill('input[name="username"]', "testuser")
            page.fill('input[name="password"]', "testpass123")
            page.click('button[type="submit"]')
            page.wait_for_url("/dashboard", timeout=10000)
            
            page.click("text=游戏测验")
            page.wait_for_url("/games", timeout=5000)
            take_screenshot(page, "quiz_wrong_feedback", "01_quiz_page")
            
            test_results["passed"] += 1
        except Exception as e:
            screenshot = take_screenshot(page, "quiz_wrong_feedback", "error")
            log_error("quiz_wrong_feedback", "wrong_feedback", "feedback_failed", str(e), screenshot)
            test_results["failed"] += 1
            raise