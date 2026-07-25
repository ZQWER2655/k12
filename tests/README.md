# K12教育平台 E2E测试系统

## 简介

本测试系统使用 Playwright(Python) 自动化模拟用户操作，生成测试报告，支持AI修复闭环。

## 测试文件结构

```
tests/
├── e2e/
│   ├── conftest.py          # Playwright配置+共享fixture+错误收集器
│   ├── test_login.py        # 登录注册测试
│   ├── test_dashboard.py    # 首页测试
│   ├── test_chat.py         # 对话页测试
│   ├── test_coding.py       # 编程页测试
│   ├── test_quiz.py         # 测验页测试
│   ├── test_navigation.py   # 全页面导航测试
│   ├── test_visual.py       # UI一致性测试
│   └── run_all.py           # 一键运行所有测试+生成报告
├── reports/
│   └── latest/
│       ├── report.md        # Markdown报告（AI读取）
│       ├── report.html      # HTML报告（人看）
│       ├── screenshots/     # 失败截图
│       └── console_logs/    # 浏览器控制台日志
├── requirements.txt
└── README.md
```

## 使用流程

### 1. 安装依赖

```bash
cd tests
pip install -r requirements.txt
playwright install chromium
```

### 2. 启动前后端服务

```bash
# 终端1: 启动前端
cd frontend
npm run dev

# 终端2: 启动后端
cd backend
uvicorn app.main:app --reload
```

### 3. 运行测试

```bash
cd tests
python e2e/run_all.py
```

### 4. 查看报告

| 报告类型 | 路径 | 用途 |
|---------|------|------|
| HTML报告 | tests/reports/latest/report.html | 人看的可视化报告 |
| Markdown报告 | tests/reports/latest/report.md | AI读取修复 |
| 截图 | tests/reports/latest/screenshots/ | 失败步骤截图 |

## AI修复闭环

```
1. 运行测试 → 生成report.md
2. 复制report.md内容发给AI开发者
3. AI修复代码后，重新运行测试
4. 重复直到所有测试通过（通过率100%）
```

### 发给AI修复时的Prompt模板

```
以下是E2E测试报告，请根据错误详情逐一修复：

[粘贴report.md内容]

修复要求：
1. 按照错误列表逐个修复
2. 参考修复建议中的方向
3. 给出修复后的完整文件代码
4. 特别注意padding类名是否正确添加
```

## 测试用例清单

### test_login.py
- test_01_register_new_user: 注册新用户
- test_02_register_duplicate: 注册重复用户名
- test_03_login_correct: 正确密码登录
- test_04_login_wrong_password: 错误密码登录
- test_05_login_then_logout: 登录后退出

### test_dashboard.py
- test_01_layout: 验证布局结构
- test_02_padding: 检查卡片padding
- test_03_feature_cards: 验证功能卡片存在性
- test_04_sidebar_navigation: 侧边栏导航测试
- test_05_welcome_text: 验证欢迎语

### test_chat.py
- test_01_send_message: 发送消息
- test_02_conversation_history: 历史记录
- test_03_new_conversation: 新建对话
- test_04_suggestions: 推荐问题标签

### test_coding.py
- test_01_exercise_list: 练习列表
- test_02_code_editor: 代码编辑器
- test_03_run_code: 运行代码
- test_04_submit_code: 提交代码

### test_quiz.py
- test_01_topic_list: 测验主题列表
- test_02_answer_question: 答题
- test_03_correct_feedback: 答对反馈
- test_04_wrong_feedback: 答错反馈

### test_navigation.py
- test_all_pages_accessible: 8个页面访问测试

### test_visual.py
- test_all_inputs_padding: 输入框padding检查
- test_all_buttons_padding: 按钮padding检查
- test_sidebar_items_padding: 侧边栏padding检查
- test_cards_padding: 卡片padding检查

## 环境变量

| 变量 | 默认值 | 说明 |
|------|--------|------|
| TEST_BASE_URL | http://localhost:5173 | 前端地址 |
| TEST_BACKEND_URL | http://localhost:8000 | 后端地址 |

## 注意事项

1. 测试前确保前后端服务已启动
2. 首次运行前需要安装Playwright浏览器
3. 测试过程会自动截图，失败步骤会重点截图
4. 测试完成后自动生成报告