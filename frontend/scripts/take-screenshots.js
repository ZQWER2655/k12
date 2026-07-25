import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BASE_URL = 'http://localhost:5179';
const SCREENSHOTS_DIR = path.join(__dirname, '..', 'screenshots');

const MOCK_USER = {
  id: 1,
  username: 'testuser',
  nickname: '测试同学',
  email: 'test@example.com',
  grade_level: 'primary_high',
  avatar: '',
  total_score: 120,
  streak_days: 5,
  created_at: '2024-01-01T00:00:00',
  updated_at: '2024-01-01T00:00:00',
};

// ---------- Mock data ----------
const REPORT = {
  period: 'week',
  start_date: '2024-01-01',
  end_date: '2024-01-07',
  total_learning_days: 12,
  total_completed: 8,
  total_in_progress: 2,
  total_records: 30,
  period_records: 10,
  average_score: 85,
  total_duration: 36000,
  period_duration: 12000,
  trend_data: [
    { date: '01-01', count: 3, duration: 1200, avg_score: 80 },
    { date: '01-02', count: 2, duration: 800, avg_score: 82 },
    { date: '01-03', count: 4, duration: 1500, avg_score: 78 },
    { date: '01-04', count: 1, duration: 600, avg_score: 90 },
    { date: '01-05', count: 5, duration: 2000, avg_score: 88 },
    { date: '01-06', count: 3, duration: 1100, avg_score: 85 },
    { date: '01-07', count: 2, duration: 900, avg_score: 92 },
  ],
  topic_progress: [
    { topic: 'AI基础', value: 90 },
    { topic: '编程', value: 75 },
    { topic: '数学逻辑', value: 60 },
    { topic: '视觉', value: 85 },
    { topic: '语言', value: 70 },
  ],
  achievements: [
    { id: 'a1', name: '初学者', description: '完成第一个课程', icon: '🏆' },
    { id: 'a2', name: '坚持者', description: '连续学习7天', icon: '⭐' },
    { id: 'a3', name: '编程达人', description: '完成10个编程题', icon: '💻' },
  ],
};

const PROGRESS = {
  total_nodes: 20,
  completed_count: 8,
  in_progress_count: 3,
  locked_count: 9,
  total_stars: 24,
  progress_percentage: 40,
  layer_progress: {
    '1': { total: 5, completed: 5, percentage: 100 },
    '2': { total: 6, completed: 3, percentage: 50 },
    '3': { total: 5, completed: 0, percentage: 0 },
    '4': { total: 4, completed: 0, percentage: 0 },
  },
  recent_activity: [
    { id: 'r1', knowledge_point_id: 'k1', title: '什么是人工智能', status: 'completed', score: 90, stars: 3, duration: 600, created_at: '2024-01-05T10:00:00' },
    { id: 'r2', knowledge_point_id: 'k2', title: 'Python基础语法', status: 'completed', score: 80, stars: 2, duration: 900, created_at: '2024-01-04T14:00:00' },
    { id: 'r3', knowledge_point_id: 'k3', title: '机器学习入门', status: 'in_progress', score: null, stars: 0, duration: 300, created_at: '2024-01-03T09:00:00' },
    { id: 'r4', knowledge_point_id: 'k4', title: '神经网络基础', status: 'completed', score: 95, stars: 3, duration: 1200, created_at: '2024-01-02T16:00:00' },
  ],
};

const PATH = {
  path: [
    { id: 'n1', title: '人工智能入门', description: '了解AI的基本概念与发展历程', grade_level: 'primary_high', difficulty: 1, topic_layer: 1, subject_area: 'AI基础', content_type: '概念', status: 'completed', stars: 3, score: 95, depth: 1, prerequisites: [], children: ['n2'], is_target: true },
    { id: 'n2', title: '机器学习基础', description: '机器学习的基本方法与流程', grade_level: 'primary_high', difficulty: 2, topic_layer: 2, subject_area: 'AI基础', content_type: '概念', status: 'in_progress', stars: 0, score: null, depth: 2, prerequisites: ['n1'], children: ['n3'] },
    { id: 'n3', title: '深度学习入门', description: '神经网络与深度学习概念', grade_level: 'primary_high', difficulty: 2, topic_layer: 2, subject_area: 'AI进阶', content_type: '概念', status: 'available', stars: 0, score: null, depth: 2, prerequisites: ['n1'], children: [] },
    { id: 'n4', title: 'Python编程', description: 'Python基础语法与编程', grade_level: 'primary_high', difficulty: 1, topic_layer: 1, subject_area: '编程', content_type: '技能', status: 'completed', stars: 2, score: 80, depth: 1, prerequisites: [], children: [] },
    { id: 'n5', title: '卷积神经网络', description: 'CNN原理与应用', grade_level: 'high_school', difficulty: 3, topic_layer: 3, subject_area: 'AI进阶', content_type: '概念', status: 'locked', stars: 0, score: null, depth: 3, prerequisites: ['n2'], children: [] },
    { id: 'n6', title: 'Transformer架构', description: '注意力机制与Transformer', grade_level: 'high_school', difficulty: 3, topic_layer: 4, subject_area: 'AI进阶', content_type: '概念', status: 'locked', stars: 0, score: null, depth: 4, prerequisites: ['n5'], children: [] },
  ],
  total_nodes: 6,
  completed_count: 2,
  available_count: 1,
  progress_percentage: 33,
  grade_level: 'primary_high',
};

const GRAPH = {
  nodes: [
    { id: 'n1', title: 'AI入门', topic_layer: 1, difficulty: 1, subject_area: 'AI', grade_level: 'primary_high' },
    { id: 'n2', title: '机器学习', topic_layer: 2, difficulty: 2, subject_area: 'AI', grade_level: 'primary_high' },
    { id: 'n3', title: '深度学习', topic_layer: 2, difficulty: 2, subject_area: 'AI', grade_level: 'primary_high' },
    { id: 'n4', title: 'Python', topic_layer: 1, difficulty: 1, subject_area: '编程', grade_level: 'primary_high' },
    { id: 'n5', title: 'CNN', topic_layer: 3, difficulty: 3, subject_area: 'AI', grade_level: 'high_school' },
    { id: 'n6', title: 'Transformer', topic_layer: 4, difficulty: 3, subject_area: 'AI', grade_level: 'high_school' },
  ],
  edges: [
    { source: 'n1', target: 'n2' },
    { source: 'n1', target: 'n3' },
    { source: 'n2', target: 'n5' },
    { source: 'n3', target: 'n5' },
    { source: 'n5', target: 'n6' },
  ],
  total_nodes: 6,
  total_edges: 5,
};

const PROFILE = {
  learning_style: 'visual',
  preferred_interaction: '动手实践',
  average_score: 85,
  total_duration: 36000,
  activity_level: 'high',
  topics: {
    '人工智能': { average_score: 90, attempts: 5, duration: 3000 },
    'Python编程': { average_score: 78, attempts: 8, duration: 5000 },
    '机器学习': { average_score: 65, attempts: 3, duration: 2000 },
  },
  interaction_breakdown: { chat: 10, code: 20, quiz: 15 },
};

const WEAK = [
  { topic: '机器学习', average_score: 65, attempts: 3, level: 'needs_review' },
  { topic: '数学逻辑', average_score: 55, attempts: 2, level: 'weak' },
];

const RECS = {
  next: [
    { id: 'x1', title: '深度学习基础', description: 'd', grade_level: 'primary_high', difficulty: 2, topic_layer: 2, subject_area: 'AI', content_type: '概念', reason: '基于你的学习进度，建议继续学习深度学习', type: 'next' },
    { id: 'x2', title: '数据预处理', description: 'd', grade_level: 'primary_high', difficulty: 2, topic_layer: 2, subject_area: 'AI', content_type: '技能', reason: '强化数据处理能力', type: 'next' },
    { id: 'x3', title: '模型评估', description: 'd', grade_level: 'middle_school', difficulty: 3, topic_layer: 3, subject_area: 'AI', content_type: '概念', reason: '学习如何评估模型效果', type: 'next' },
  ],
  review: [
    { id: 'y1', title: '复习：Python循环', description: 'd', grade_level: 'primary_high', difficulty: 1, topic_layer: 1, subject_area: '编程', content_type: '技能', reason: '你最近在循环结构上得分较低', type: 'review', score: 70 },
    { id: 'y2', title: '复习：条件判断', description: 'd', grade_level: 'primary_high', difficulty: 1, topic_layer: 1, subject_area: '编程', content_type: '技能', reason: '巩固基础语法', type: 'review', score: 72 },
  ],
  challenge: [
    { id: 'z1', title: '挑战：图像分类', description: 'd', grade_level: 'high_school', difficulty: 3, topic_layer: 3, subject_area: 'AI', content_type: '项目', reason: '尝试完成一个完整的图像分类项目', type: 'challenge' },
    { id: 'z2', title: '挑战：聊天机器人', description: 'd', grade_level: 'high_school', difficulty: 3, topic_layer: 4, subject_area: 'AI', content_type: '项目', reason: '构建一个简单对话机器人', type: 'challenge' },
  ],
};

const REC_ITEMS = [
  { id: 'r1', title: '深度学习基础', description: 'd', grade_level: 'primary_high', difficulty: 2, topic_layer: 2, subject_area: 'AI', content_type: '概念', reason: '建议继续学习' },
  { id: 'r2', title: '数据预处理', description: 'd', grade_level: 'primary_high', difficulty: 2, topic_layer: 2, subject_area: 'AI', content_type: '技能', reason: '强化能力' },
];

const TOPICS = [
  { id: 't1', name: 'AI基础知识', description: '人工智能入门核心概念', unlock_stars: 0, unlocked: true, best_stars: 2, levels: 3 },
  { id: 't2', name: '编程基础', description: 'Python编程入门', unlock_stars: 3, unlocked: true, best_stars: 1, levels: 3 },
  { id: 't3', name: '机器学习', description: '常见机器学习算法', unlock_stars: 6, unlocked: true, best_stars: 0, levels: 4 },
  { id: 't4', name: '深度学习', description: '神经网络与深度学习', unlock_stars: 10, unlocked: false, levels: 4 },
  { id: 't5', name: '数据科学', description: '数据分析与可视化', unlock_stars: 15, unlocked: false, levels: 3 },
];

const LEVELS = [
  { level: 1, unlocked: true, best_stars: 2, completed: true, time_limit: 60, question_count: 5 },
  { level: 2, unlocked: true, best_stars: 1, completed: false, time_limit: 90, question_count: 5 },
  { level: 3, unlocked: true, best_stars: 0, completed: false, time_limit: 120, question_count: 8 },
  { level: 4, unlocked: false, best_stars: 0, completed: false, time_limit: 150, question_count: 10 },
];

const LEADERBOARD = [
  { username: '学霸小明', total_points: 2500, total_stars: 45, rank: 1 },
  { username: '编程小王', total_points: 2100, total_stars: 38, rank: 2 },
  { username: 'AI探索者', total_points: 1800, total_stars: 33, rank: 3 },
  { username: '智慧星', total_points: 1500, total_stars: 28, rank: 4 },
  { username: '学习委员', total_points: 1200, total_stars: 22, rank: 5 },
];

const QUIZ_DATA = {
  id: 'q1',
  title: 'AI基础知识测验',
  topic: 'AI基础',
  grade_level: 'primary_high',
  questions_count: 3,
  time_limit: 90,
  is_active: true,
  questions: [
    { id: 'q1', type: 'choice', content: '人工智能的英文缩写是？', options: ['AI', 'ML', 'DL', 'NN'], correct_answer: 'A', score: 10 },
    { id: 'q2', type: 'choice', content: '以下哪个属于机器学习算法？', options: ['冒泡排序', '决策树', '快速排序', '二分查找'], correct_answer: 'B', score: 10 },
    { id: 'q3', type: 'bool', content: '神经网络的设计灵感来自人脑。', options: ['正确', '错误'], correct_answer: 'A', score: 10 },
  ],
};

const QUIZ_RESULT = {
  quiz_id: 'q1',
  score: 30,
  total_score: 30,
  stars: 3,
  correct_count: 3,
  total_count: 3,
  combo: 3,
  max_combo: 3,
  is_passed: true,
  points_earned: 30,
  results: [
    { question_id: 'q1', is_correct: true, correct_answer: 'A', user_answer: 'A', points: 10, combo: 1 },
    { question_id: 'q2', is_correct: true, correct_answer: 'B', user_answer: 'B', points: 10, combo: 2 },
    { question_id: 'q3', is_correct: true, correct_answer: 'A', user_answer: 'A', points: 10, combo: 3 },
  ],
};

const EXERCISES = [
  { id: 'e1', title: 'Hello World', description: '在屏幕上打印 Hello World', grade_level: 'primary_high', difficulty: 1, category: '基础', code_template: 'print("Hello World")', test_cases: [{ input: '', expected: 'Hello World', hidden: false }], hints: ['使用 print 函数'] },
  { id: 'e2', title: '计算两数之和', description: '实现一个函数返回两数之和', grade_level: 'primary_high', difficulty: 2, category: '基础', code_template: 'def add(a, b):\n    return a + b', test_cases: [{ input: '1,2', expected: '3', hidden: false }], hints: ['直接返回 a + b'] },
  { id: 'e3', title: '斐波那契数列', description: '生成前 n 项斐波那契数列', grade_level: 'middle_school', difficulty: 2, category: '算法', code_template: '', test_cases: [], hints: ['用循环或递归'] },
  { id: 'e4', title: '判断质数', description: '判断一个整数是否为质数', grade_level: 'middle_school', difficulty: 3, category: '算法', code_template: '', test_cases: [], hints: ['检查 2 到 sqrt(n) 的因子'] },
];

const ANIMS = [
  { id: 'bubble-sort', title: '冒泡排序', category: 'algorithm', subcategory: 'sorting', description: '通过相邻元素比较交换实现排序', difficulty: 'easy', grade_level: 'middle_school', tags: ['排序'] },
  { id: 'quick-sort', title: '快速排序', category: 'algorithm', subcategory: 'sorting', description: '基于分治思想的高效排序', difficulty: 'medium', grade_level: 'middle_school', tags: ['排序'] },
  { id: 'binary-search', title: '二分查找', category: 'algorithm', subcategory: 'searching', description: '在有序数组中高效查找', difficulty: 'medium', grade_level: 'middle_school', tags: ['查找'] },
  { id: 'neural-network', title: '神经网络', category: 'concept', subcategory: 'ai', description: '模拟人脑的AI核心模型', difficulty: 'hard', grade_level: 'high_school', tags: ['AI'] },
  { id: 'ml-training', title: '模型训练', category: 'concept', subcategory: 'fundamental', description: '了解模型是如何被训练的', difficulty: 'medium', grade_level: 'high_school', tags: ['AI'] },
];

const ANIM_DETAIL = {
  id: 'bubble-sort',
  title: '冒泡排序',
  category: 'algorithm',
  subcategory: 'sorting',
  description: '通过反复比较相邻元素并交换逆序对，将最大元素逐步“冒泡”到末尾。',
  difficulty: 'easy',
  grade_level: 'middle_school',
  duration: 30,
  tags: ['排序', '算法'],
  steps: [
    { step: 1, text: '从第一个元素开始，比较相邻的两个元素。' },
    { step: 2, text: '如果顺序错误（前面大于后面），交换它们。' },
    { step: 3, text: '对每一对相邻元素重复上述操作，最大的元素会“冒泡”到末尾。' },
    { step: 4, text: '排除已排好的末尾元素，对剩余部分重复，直到全部有序。' },
  ],
  data: [64, 34, 25, 12, 22, 11, 90],
};

const EXPLAIN = {
  success: true,
  animation_id: 'bubble-sort',
  title: '冒泡排序讲解',
  content: '**核心思想**\n冒泡排序是一种简单的排序算法。\n- 重复比较相邻元素\n- 逆序就交换\n它属于稳定排序算法。',
  key_points: ['两两比较', '稳定排序', '时间复杂度 O(n²)'],
  grade_level: 'middle_school',
  animation_info: { title: '冒泡排序', description: '简单排序', category: 'algorithm', difficulty: 'easy' },
};

const STORYBOOKS = [
  { id: 's1', title: '小机器人的冒险', topic: '友谊', grade_level: 'primary_low', page_count: 6, created_at: '2024-01-01T00:00:00', cover_image: '' },
  { id: 's2', title: '太空之旅', topic: '宇宙', grade_level: 'primary_low', page_count: 8, created_at: '2024-01-02T00:00:00', cover_image: '' },
  { id: 's3', title: '森林里的朋友', topic: '自然', grade_level: 'primary_high', page_count: 5, created_at: '2024-01-03T00:00:00', cover_image: '' },
];

const STORYBOOK = {
  id: 's1',
  title: '小机器人的冒险',
  topic: '友谊',
  grade_level: 'primary_low',
  pages: [
    { page: 1, text: '从前，有一个小机器人在森林里醒来，它不知道自己从哪里来。', image_url: '', scene_description: '小机器人站在森林中' },
    { page: 2, text: '它遇到了一只小兔子，小兔子害羞地朝它挥了挥手。', image_url: '', scene_description: '小机器人和小兔子' },
    { page: 3, text: '它们一起踏上了寻找家的旅程，一路上帮助了许多朋友。', image_url: '', scene_description: '旅途中的伙伴' },
  ],
};

function bodyFor(url, method) {
  const u = url;
  if (method === 'OPTIONS') return null;

  if (u.includes('/auth/login') || u.includes('/auth/register')) return { access_token: 'fake-token', token_type: 'bearer', user: MOCK_USER };
  if (u.includes('/auth/me')) return MOCK_USER;
  if (u.includes('/auth/')) return { success: true };

  if (/\/chat\/conversations\/\d+/.test(u)) return { id: 1, title: '什么是人工智能？', messages: [{ id: 1, role: 'assistant', content: '人工智能是让机器模拟人类智能的技术。', created_at: new Date().toISOString() }], created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
  if (u.includes('/chat/conversations')) return [
    { id: 1, title: '什么是人工智能？', last_message: '人工智能是让机器模拟人类智能的技术', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
    { id: 2, title: 'Python入门', last_message: 'Python是一种简单易学的编程语言', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  ];
  if (u.includes('/chat/suggestions')) return { suggestions: ['什么是AI？', '机器学习是什么？', '教我编程', 'AI能画画吗？'] };
  if (u.includes('/chat/')) return { message: '你好！这是模拟回复。' };

  if (u.includes('/learning/report')) return REPORT;
  if (u.includes('/learning/path')) return PATH;
  if (u.includes('/learning/progress')) return PROGRESS;
  if (u.includes('/learning/profile')) return { profile: PROFILE, weak_points: WEAK };
  if (u.includes('/learning/recommendation')) return RECS;
  if (u.includes('/learning/recommend')) return { recommendations: REC_ITEMS };
  if (u.includes('/learning/graph')) return GRAPH;
  if (u.includes('/learning/')) return { success: true };

  if (u.includes('/quiz/topics/') && u.includes('/levels')) return { levels: LEVELS, topic: { id: 't1', name: 'AI基础知识', description: '人工智能入门概念' } };
  if (u.includes('/quiz/topics')) return { topics: TOPICS, user_stars: 8 };
  if (u.includes('/quiz/progress')) return PROGRESS;
  if (u.includes('/quiz/leaderboard')) return { leaderboard: LEADERBOARD };
  if (u.includes('/quiz/generate')) return QUIZ_DATA;
  if (u.includes('/quiz/submit')) return QUIZ_RESULT;
  if (u.includes('/quiz/')) return { success: true };

  if (u.includes('/code/exercises')) return { exercises: EXERCISES };
  if (u.includes('/code/')) return { success: true, output: 'Hello World', error: '', time_used: 0.01, memory_used: 1024 };

  if (u.includes('/animation/list')) return { animations: ANIMS };
  if (u.includes('/animation/') && u.includes('/explain')) return EXPLAIN;
  if (u.includes('/animation/categories')) return { categories: [] };
  if (u.includes('/animation/')) return { animation: ANIM_DETAIL };

  if (u.includes('/storybook/list')) return { success: true, storybooks: STORYBOOKS, total: STORYBOOKS.length, page: 1, size: 20 };
  if (u.includes('/storybook/')) return { success: true, storybook: STORYBOOK };

  if (u.includes('/knowledge/')) return { topics: [], results: [] };

  return { success: true };
}

const pages = [
  { path: '/login', name: 'login', isLogin: true, waitFor: null },
  { path: '/dashboard', name: 'dashboard', isLogin: false, waitFor: 'text=你好' },
  { path: '/chat', name: 'chat', isLogin: false, waitFor: 'text=AI' },
  { path: '/code', name: 'coding', isLogin: false, waitFor: 'text=编程' },
  { path: '/games', name: 'quiz', isLogin: false, waitFor: 'text=测验' },
  { path: '/animation', name: 'animation', isLogin: false, waitFor: 'text=动画' },
  { path: '/storybook', name: 'storybook', isLogin: false, waitFor: 'text=绘本' },
  { path: '/learning-path', name: 'learning-path', isLogin: false, waitFor: 'text=路径' },
  { path: '/progress', name: 'progress', isLogin: false, waitFor: 'text=进度' },
];

async function takeScreenshots() {
  if (!fs.existsSync(SCREENSHOTS_DIR)) fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1366, height: 800 }, deviceScaleFactor: 1 });
  const page = await context.newPage();

  const errors = [];
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(`[console] ${msg.text()}`); });
  page.on('pageerror', (err) => errors.push(`[pageerror] ${err.message}`));

  await page.route('**/api/v1/**', async (route) => {
    const req = route.request();
    const method = req.method();
    const url = req.url();
    const headers = {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': '*',
    };
    if (method === 'OPTIONS') {
      await route.fulfill({ status: 204, headers });
      return;
    }
    const data = bodyFor(url, method);
    await route.fulfill({ status: 200, headers, body: JSON.stringify(data) });
  });

  for (const p of pages) {
    try {
      console.log(`\n截图: ${p.name} (${p.path})...`);
      if (p.isLogin) {
        await page.goto(BASE_URL + p.path, { waitUntil: 'domcontentloaded' });
        await page.evaluate(() => { localStorage.removeItem('k12_ai_token'); localStorage.removeItem('k12_ai_user'); });
      } else {
        await page.goto(BASE_URL + '/login', { waitUntil: 'domcontentloaded' });
        await page.evaluate((u) => {
          localStorage.setItem('k12_ai_token', 'fake-token');
          localStorage.setItem('k12_ai_user', JSON.stringify(u));
        }, MOCK_USER);
        await page.goto(BASE_URL + p.path, { waitUntil: 'domcontentloaded' });
      }

      if (p.waitFor) {
        try { await page.waitForSelector(p.waitFor, { timeout: 6000 }); console.log(`  ✓ ${p.waitFor}`); }
        catch { console.log(`  ⚠️ 未找到: ${p.waitFor}`); }
      }
      await page.waitForTimeout(2500);

      const stats = await page.evaluate(() => ({ textLen: document.body.innerText.trim().length, bodyH: document.body.scrollHeight }));
      const screenshotPath = path.join(SCREENSHOTS_DIR, `${p.name}.png`);
      await page.screenshot({ path: screenshotPath, fullPage: true });
      const size = fs.statSync(screenshotPath).size;
      console.log(`  ✅ ${p.name} (${Math.round(size / 1024)}KB, textLen=${stats.textLen}, bodyH=${stats.bodyH})`);
    } catch (e) {
      console.error(`  ❌ ${p.name} 失败:`, e.message);
    }
  }

  fs.writeFileSync(path.join(SCREENSHOTS_DIR, 'console-errors.log'), errors.join('\n') || '（无错误）');
  console.log(`\n记录 ${errors.length} 个错误，详见 screenshots/console-errors.log`);
  await browser.close();
  console.log('\n🎉 截图完成！');
}

takeScreenshots().catch(console.error);
