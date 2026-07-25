import os
import subprocess
import json
import sys
from datetime import datetime

REPORTS_DIR = os.path.join(os.path.dirname(__file__), "..", "reports", "latest")
SCREENSHOTS_DIR = os.path.join(REPORTS_DIR, "screenshots")

def ensure_dirs():
    for d in [REPORTS_DIR, SCREENSHOTS_DIR]:
        os.makedirs(d, exist_ok=True)

def check_server(url):
    try:
        import urllib.request
        urllib.request.urlopen(url, timeout=5)
        return True
    except:
        return False

def generate_markdown_report(results):
    report_path = os.path.join(REPORTS_DIR, "report.md")
    
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    total = results.get("total_tests", 0)
    passed = results.get("passed", 0)
    failed = results.get("failed", 0)
    errors = results.get("errors", [])
    
    if total > 0:
        rate = round(passed / total * 100, 1)
    else:
        rate = 0
    
    report = f"""# E2E测试报告
**时间**: {timestamp}
**结果**: {passed}通过 / {failed}失败 / 共{total}项 ({rate}%)

## 错误详情
| # | 测试 | 步骤 | 错误类型 | 错误信息 | 截图 |
|---|------|------|----------|----------|------|
"""
    
    for i, error in enumerate(errors, 1):
        screenshot = error.get("screenshot", "")
        screenshot_name = os.path.basename(screenshot) if screenshot else ""
        report += f"|{i}|{error.get('test', '')}|{error.get('step', '')}|{error.get('error_type', '')}|{error.get('error_message', '')}|{screenshot_name}|\n"
    
    report += "\n## 修复建议\n"
    
    error_types = {}
    for error in errors:
        et = error.get("error_type", "")
        if et not in error_types:
            error_types[et] = []
        error_types[et].append(error)
    
    for et, errs in error_types.items():
        report += f"### {et}\n"
        if et == "login_failed":
            report += "- 修复方向: 检查表单preventDefault、token存储、navigate跳转\n"
        elif et == "register_failed":
            report += "- 修复方向: 检查注册API、后端数据库、表单验证\n"
        elif et == "padding_missing":
            report += "- 修复方向: 在元素className中添加 p-4/p-6/px-4 py-3\n"
        elif et == "card_missing":
            report += "- 修复方向: 检查Dashboard页面功能卡片组件\n"
        elif et == "nav_failed":
            report += "- 修复方向: 检查路由配置、Sidebar导航链接\n"
        elif et == "message_failed":
            report += "- 修复方向: 检查WebSocket连接、后端消息处理\n"
        else:
            report += "- 修复方向: 根据错误信息定位问题\n"
        report += "\n"
    
    with open(report_path, "w", encoding="utf-8") as f:
        f.write(report)
    
    print(f"✓ Markdown报告已生成: {report_path}")
    return report_path

def generate_html_report(results):
    report_path = os.path.join(REPORTS_DIR, "report.html")
    
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    total = results.get("total_tests", 0)
    passed = results.get("passed", 0)
    failed = results.get("failed", 0)
    errors = results.get("errors", [])
    
    if total > 0:
        rate = round(passed / total * 100, 1)
    else:
        rate = 0
    
    error_html = ""
    for i, error in enumerate(errors, 1):
        screenshot = error.get("screenshot", "")
        screenshot_name = os.path.basename(screenshot) if screenshot else ""
        screenshot_path = f"screenshots/{screenshot_name}" if screenshot else ""
        
        error_html += f"""
        <tr>
            <td>{i}</td>
            <td>{error.get('test', '')}</td>
            <td>{error.get('step', '')}</td>
            <td><span class="error-type">{error.get('error_type', '')}</span></td>
            <td>{error.get('error_message', '')}</td>
            <td>
                {f'<a href="{screenshot_path}" target="_blank">查看</a>' if screenshot else '-'}
            </td>
        </tr>
        """
    
    html = f"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>E2E测试报告</title>
    <style>
        * {{ margin: 0; padding: 0; box-sizing: border-box; }}
        body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 40px; background: #f5f7fa; }}
        .container {{ max-width: 1200px; margin: 0 auto; background: white; border-radius: 16px; box-shadow: 0 4px 20px rgba(0,0,0,0.1); overflow: hidden; }}
        .header {{ background: linear-gradient(135deg, #6C5CE7, #A29BFE); color: white; padding: 30px; }}
        .header h1 {{ font-size: 28px; margin-bottom: 10px; }}
        .header .stats {{ display: flex; gap: 30px; margin-top: 20px; }}
        .stat {{ text-align: center; }}
        .stat .number {{ font-size: 32px; font-weight: bold; }}
        .stat .label {{ font-size: 14px; opacity: 0.9; }}
        .summary {{ padding: 20px; background: #f8f9fa; border-bottom: 1px solid #eee; display: flex; justify-content: space-between; align-items: center; }}
        .pass-rate {{ font-size: 24px; font-weight: bold; }}
        .pass-rate.pass {{ color: #27AE60; }}
        .pass-rate.fail {{ color: #E74C3C; }}
        .content {{ padding: 30px; }}
        h2 {{ font-size: 20px; margin-bottom: 20px; color: #2c3e50; }}
        table {{ width: 100%; border-collapse: collapse; }}
        th, td {{ padding: 12px; text-align: left; border-bottom: 1px solid #eee; }}
        th {{ background: #f8f9fa; font-weight: 600; color: #7f8c8d; }}
        .error-type {{ background: #fee; color: #c00; padding: 2px 8px; border-radius: 4px; font-size: 12px; }}
        a {{ color: #6C5CE7; text-decoration: none; }}
        a:hover {{ text-decoration: underline; }}
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>K12教育平台 E2E测试报告</h1>
            <div class="stats">
                <div class="stat">
                    <div class="number">{total}</div>
                    <div class="label">总测试数</div>
                </div>
                <div class="stat">
                    <div class="number">{passed}</div>
                    <div class="label">通过</div>
                </div>
                <div class="stat">
                    <div class="number">{failed}</div>
                    <div class="label">失败</div>
                </div>
            </div>
        </div>
        <div class="summary">
            <span>测试时间: {timestamp}</span>
            <span class="pass-rate {'pass' if failed == 0 else 'fail'}">通过率: {rate}%</span>
        </div>
        <div class="content">
            <h2>错误详情</h2>
            <table>
                <tr><th>#</th><th>测试</th><th>步骤</th><th>错误类型</th><th>错误信息</th><th>截图</th></tr>
                {error_html}
            </table>
        </div>
    </div>
</body>
</html>
"""
    
    with open(report_path, "w", encoding="utf-8") as f:
        f.write(html)
    
    print(f"✓ HTML报告已生成: {report_path}")
    return report_path

def main():
    print("=" * 60)
    print("K12教育平台 E2E测试系统")
    print("=" * 60)
    
    ensure_dirs()
    
    frontend_url = os.getenv("TEST_BASE_URL", "http://localhost:5173")
    backend_url = os.getenv("TEST_BACKEND_URL", "http://localhost:8000")
    
    print("\n1. 检查服务状态...")
    frontend_ok = check_server(frontend_url)
    backend_ok = check_server(f"{backend_url}/docs")
    
    if not frontend_ok:
        print(f"⚠️ 前端服务未启动: {frontend_url}")
        print("   请先运行: cd frontend && npm run dev")
    
    if not backend_ok:
        print(f"⚠️ 后端服务未启动: {backend_url}")
        print("   请先运行: cd backend && uvicorn app.main:app --reload")
    
    print("\n2. 运行测试...")
    e2e_dir = os.path.dirname(__file__)
    cmd = [sys.executable, "-m", "pytest", e2e_dir, "-v", "--tb=short"]
    
    try:
        result = subprocess.run(cmd, capture_output=True, text=True, cwd=os.path.join(e2e_dir, ".."))
        print(result.stdout)
        if result.stderr:
            print("STDERR:", result.stderr)
    except Exception as e:
        print(f"测试运行失败: {e}")
        return
    
    print("\n3. 生成报告...")
    results_path = os.path.join(REPORTS_DIR, "results.json")
    if os.path.exists(results_path):
        with open(results_path, "r", encoding="utf-8") as f:
            results = json.load(f)
    else:
        results = {"total_tests": 0, "passed": 0, "failed": 0, "errors": []}
    
    generate_markdown_report(results)
    generate_html_report(results)
    
    print("\n" + "=" * 60)
    print("测试完成！")
    print(f"  - 报告位置: {REPORTS_DIR}")
    print(f"  - HTML报告: {REPORTS_DIR}/report.html")
    print(f"  - Markdown报告: {REPORTS_DIR}/report.md")
    print("=" * 60)
    
    if results.get("failed", 0) > 0:
        print("\n❌ 有测试失败，请查看报告并修复代码后重新运行")
        print("   修复后运行: python e2e/run_all.py")
    else:
        print("\n✅ 所有测试通过！")

if __name__ == "__main__":
    main()