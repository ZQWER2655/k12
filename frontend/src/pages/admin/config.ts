/**
 * 后台模块注册表（唯一真源）。
 *
 * 每个模块对应后端一个资源（key 与后端 REGISTRY 一致）。这里只做「界面美化」：
 * 中文标签、表格列、表单控件与枚举选项；即便某字段未在此登记，通用资源页也会
 * 依据后端 schema 自动渲染，保证不遗漏、不出错。
 */
import type { LucideIcon } from 'lucide-react'
import {
  Users,
  BookOpen,
  Code2,
  ListChecks,
  HelpCircle,
  Trophy,
  Image as ImageIcon,
  FileImage,
  NotebookPen,
  MessageSquare,
  MessagesSquare,
  Users2,
  ThumbsUp,
  ClipboardList,
  Gift,
  Award,
  GraduationCap,
} from 'lucide-react'

export type Widget =
  | 'text'
  | 'textarea'
  | 'number'
  | 'checkbox'
  | 'select'
  | 'json'
  | 'datetime'
  | 'image'
  | 'audio'
  | 'password'

export interface FieldConfig {
  label?: string
  widget?: Widget
  options?: { value: string; label: string }[]
  help?: string
}

export interface ModuleConfig {
  key: string
  label: string
  icon: LucideIcon
  group: string
  columns?: string[]
  fields?: Record<string, FieldConfig>
}

// 常用枚举
const GRADE = [
  { value: 'primary_low', label: '小学低年级' },
  { value: 'primary_high', label: '小学高年级' },
  { value: 'middle_school', label: '初中' },
  { value: 'high_school', label: '高中' },
]
const ROLE = [
  { value: 'student', label: '学生' },
  { value: 'teacher', label: '教师' },
  { value: 'admin', label: '管理员' },
]
const STYLE = [
  { value: 'visual', label: '视觉型' },
  { value: 'auditory', label: '听觉型' },
  { value: 'kinesthetic', label: '动觉型' },
  { value: 'reading', label: '阅读型' },
]

export const ADMIN_MODULES: ModuleConfig[] = [
  // —— 用户与学习 ——
  {
    key: 'users',
    label: '用户管理',
    icon: Users,
    group: '用户与学习',
    columns: ['id', 'username', 'nickname', 'role', 'grade_level', 'total_score', 'created_at'],
    fields: {
      password: { label: '密码', widget: 'password', help: '新建必填；编辑留空表示不修改' },
      role: { label: '角色', widget: 'select', options: ROLE },
      grade_level: { label: '学段', widget: 'select', options: GRADE },
      learning_style: { label: '学习风格', widget: 'select', options: STYLE },
      avatar: { label: '头像', widget: 'image' },
      username: { label: '用户名' },
      nickname: { label: '昵称' },
      email: { label: '邮箱' },
      total_score: { label: '总积分' },
      streak_days: { label: '连续天数' },
    },
  },
  {
    key: 'learning_records',
    label: '学习记录',
    icon: NotebookPen,
    group: '用户与学习',
    columns: ['id', 'user_id', 'topic', 'status', 'interaction_type', 'score', 'created_at'],
    fields: {
      status: {
        label: '状态',
        widget: 'select',
        options: [
          { value: 'not_started', label: '未开始' },
          { value: 'in_progress', label: '进行中' },
          { value: 'completed', label: '已完成' },
        ],
      },
      interaction_type: {
        label: '互动类型',
        widget: 'select',
        options: [
          { value: 'dialogue', label: '对话' },
          { value: 'quiz', label: '测验' },
          { value: 'coding', label: '编程' },
          { value: 'reading', label: '阅读' },
        ],
      },
      topic: { label: '主题' },
      score: { label: '得分' },
      duration: { label: '时长(分)' },
    },
  },
  {
    key: 'error_book_items',
    label: '错题本',
    icon: ClipboardList,
    group: '用户与学习',
    columns: ['id', 'user_id', 'knowledge_point', 'error_type', 'source', 'reviewed', 'created_at'],
    fields: {
      question_content: { label: '题目内容', widget: 'textarea' },
      user_answer: { label: '学生答案', widget: 'textarea' },
      correct_answer: { label: '正确答案', widget: 'textarea' },
      notes: { label: '笔记', widget: 'textarea' },
      knowledge_point: { label: '知识点' },
      error_type: { label: '错误类型' },
      source: { label: '来源' },
      reviewed: { label: '已复习', widget: 'checkbox' },
      review_count: { label: '复习次数' },
    },
  },
  {
    key: 'achievements',
    label: '成就',
    icon: Award,
    group: '用户与学习',
    columns: ['id', 'user_id', 'type', 'name', 'earned_at'],
    fields: {
      description: { label: '描述', widget: 'textarea' },
      type: { label: '类型' },
      name: { label: '名称' },
    },
  },

  // —— 内容资源 ——
  {
    key: 'knowledge_points',
    label: '知识点/课程',
    icon: BookOpen,
    group: '内容资源',
    columns: ['id', 'title', 'subject_area', 'grade_level', 'difficulty', 'content_type', 'created_at'],
    fields: {
      title: { label: '标题' },
      description: { label: '简介', widget: 'textarea' },
      content: { label: '正文', widget: 'textarea' },
      examples: { label: '示例', widget: 'json' },
      tags: { label: '标签', widget: 'json' },
      prerequisites: { label: '前置知识', widget: 'json' },
      grade_level: { label: '学段', widget: 'select', options: GRADE },
      difficulty: { label: '难度', widget: 'number' },
      topic_layer: { label: '层级', widget: 'number' },
      subject_area: { label: '学科' },
      content_type: {
        label: '内容类型',
        widget: 'select',
        options: [
          { value: 'concept', label: '概念' },
          { value: 'algorithm', label: '算法' },
          { value: 'practice', label: '练习' },
          { value: 'project', label: '项目' },
        ],
      },
      parent_id: { label: '父级ID' },
    },
  },
  {
    key: 'coding_exercises',
    label: '编程练习',
    icon: Code2,
    group: '内容资源',
    columns: ['id', 'title', 'grade_level', 'difficulty', 'category', 'created_at'],
    fields: {
      title: { label: '标题' },
      grade_level: { label: '学段', widget: 'select', options: GRADE },
      difficulty: { label: '难度', widget: 'number' },
      description: { label: '题目描述', widget: 'textarea' },
      starter_code: { label: '初始代码', widget: 'textarea' },
      solution: { label: '参考解答', widget: 'textarea' },
      test_cases: { label: '测试用例', widget: 'json' },
      hints: { label: '提示', widget: 'json' },
      category: { label: '分类' },
    },
  },
  {
    key: 'quizzes',
    label: '闯关测验',
    icon: ListChecks,
    group: '内容资源',
    columns: ['id', 'title', 'topic', 'grade_level', 'level', 'is_active', 'created_at'],
    fields: {
      title: { label: '标题' },
      topic: { label: '主题' },
      grade_level: { label: '学段', widget: 'select', options: GRADE },
      difficulty: { label: '难度', widget: 'number' },
      level: { label: '关卡', widget: 'number' },
      questions_count: { label: '题目数', widget: 'number' },
      time_limit: { label: '限时(秒)', widget: 'number' },
      is_active: { label: '启用', widget: 'checkbox' },
    },
  },
  {
    key: 'questions',
    label: '测验题目',
    icon: HelpCircle,
    group: '内容资源',
    columns: ['id', 'quiz_id', 'type', 'score', 'order', 'created_at'],
    fields: {
      quiz_id: { label: '所属测验ID' },
      type: {
        label: '题型',
        widget: 'select',
        options: [
          { value: 'choice', label: '选择' },
          { value: 'fill', label: '填空' },
          { value: 'match', label: '匹配' },
          { value: 'bool', label: '判断' },
        ],
      },
      content: { label: '题干', widget: 'textarea' },
      options: { label: '选项', widget: 'json' },
      correct_answer: { label: '正确答案', widget: 'json' },
      explanation: { label: '解析', widget: 'textarea' },
      score: { label: '分值', widget: 'number' },
      order: { label: '排序', widget: 'number' },
    },
  },
  {
    key: 'storybooks',
    label: 'AI 绘本',
    icon: ImageIcon,
    group: '内容资源',
    columns: ['id', 'title', 'topic', 'user_id', 'is_shared', 'created_at'],
    fields: {
      title: { label: '标题' },
      topic: { label: '主题' },
      grade_level: { label: '学段', widget: 'select', options: GRADE },
      is_shared: { label: '公开分享', widget: 'checkbox' },
    },
  },
  {
    key: 'story_pages',
    label: '绘本分页',
    icon: FileImage,
    group: '内容资源',
    columns: ['id', 'storybook_id', 'page_number', 'image_url', 'created_at'],
    fields: {
      storybook_id: { label: '所属绘本ID' },
      page_number: { label: '页码' },
      text: { label: '文字', widget: 'textarea' },
      scene_description: { label: '场景描述', widget: 'textarea' },
      image_url: { label: '插画', widget: 'image' },
      audio_url: { label: '音频', widget: 'audio' },
    },
  },

  // —— 互动数据 ——
  {
    key: 'conversations',
    label: '对话记录',
    icon: MessageSquare,
    group: '互动数据',
    columns: ['id', 'user_id', 'title', 'grade_level', 'created_at'],
    fields: {
      title: { label: '标题' },
      grade_level: { label: '学段', widget: 'select', options: GRADE },
      context: { label: '上下文', widget: 'json' },
    },
  },
  {
    key: 'messages',
    label: '对话消息',
    icon: MessagesSquare,
    group: '互动数据',
    columns: ['id', 'conversation_id', 'role', 'content_type', 'created_at'],
    fields: {
      conversation_id: { label: '会话ID' },
      role: {
        label: '角色',
        widget: 'select',
        options: [
          { value: 'user', label: '用户' },
          { value: 'assistant', label: '助手' },
          { value: 'system', label: '系统' },
        ],
      },
      content: { label: '内容', widget: 'textarea' },
      content_type: {
        label: '内容类型',
        widget: 'select',
        options: [
          { value: 'text', label: '文本' },
          { value: 'image', label: '图片' },
          { value: 'code', label: '代码' },
          { value: 'markdown', label: 'Markdown' },
        ],
      },
      msg_metadata: { label: '元数据', widget: 'json' },
    },
  },
  {
    key: 'community_posts',
    label: '社区帖子',
    icon: Users2,
    group: '互动数据',
    columns: ['id', 'title', 'user_id', 'category', 'likes_count', 'comments_count', 'created_at'],
    fields: {
      title: { label: '标题' },
      content: { label: '正文', widget: 'textarea' },
      category: {
        label: '分类',
        widget: 'select',
        options: [
          { value: 'share', label: '分享' },
          { value: 'question', label: '提问' },
          { value: 'showcase', label: '作品' },
        ],
      },
      tags: { label: '标签', widget: 'json' },
      likes_count: { label: '点赞数', widget: 'number' },
      comments_count: { label: '评论数', widget: 'number' },
    },
  },
  {
    key: 'community_comments',
    label: '社区评论',
    icon: MessageSquare,
    group: '互动数据',
    columns: ['id', 'post_id', 'user_id', 'likes_count', 'created_at'],
    fields: {
      post_id: { label: '所属帖子ID' },
      content: { label: '内容', widget: 'textarea' },
      likes_count: { label: '点赞数', widget: 'number' },
    },
  },
  {
    key: 'community_likes',
    label: '社区点赞',
    icon: ThumbsUp,
    group: '互动数据',
    columns: ['id', 'user_id', 'post_id', 'comment_id', 'created_at'],
    fields: {
      post_id: { label: '帖子ID' },
      comment_id: { label: '评论ID' },
    },
  },
  {
    key: 'quiz_results',
    label: '测验成绩',
    icon: GraduationCap,
    group: '互动数据',
    columns: ['id', 'user_id', 'quiz_id', 'score', 'stars', 'is_passed', 'created_at'],
    fields: {
      score: { label: '得分', widget: 'number' },
      total_score: { label: '总分', widget: 'number' },
      stars: { label: '星星', widget: 'number' },
      is_passed: { label: '是否通过', widget: 'checkbox' },
      answers: { label: '作答', widget: 'json' },
    },
  },

  // —— 游戏化 ——
  {
    key: 'tasks',
    label: '游戏化任务',
    icon: Trophy,
    group: '游戏化',
    columns: ['id', 'code', 'title', 'task_type', 'reward_stars', 'reward_score', 'is_active'],
    fields: {
      code: { label: '业务标识' },
      title: { label: '标题' },
      desc: { label: '描述' },
      task_type: {
        label: '类型',
        widget: 'select',
        options: [
          { value: 'daily', label: '每日' },
          { value: 'weekly', label: '每周' },
        ],
      },
      action_type: { label: '动作类型' },
      target_count: { label: '目标次数', widget: 'number' },
      reward_stars: { label: '奖励星星', widget: 'number' },
      reward_score: { label: '奖励积分', widget: 'number' },
      sort_order: { label: '排序', widget: 'number' },
      is_active: { label: '启用', widget: 'checkbox' },
    },
  },
  {
    key: 'shop_items',
    label: '积分商城',
    icon: Gift,
    group: '游戏化',
    columns: ['id', 'code', 'name', 'cost', 'category', 'is_active'],
    fields: {
      code: { label: '业务标识' },
      name: { label: '名称' },
      desc: { label: '描述' },
      cost: { label: '价格(积分)', widget: 'number' },
      category: {
        label: '分类',
        widget: 'select',
        options: [
          { value: 'theme', label: '主题' },
          { value: 'avatar', label: '头像' },
          { value: 'feature', label: '功能' },
          { value: 'physical', label: '实物' },
        ],
      },
      icon_key: { label: '图标名' },
      sort_order: { label: '排序', widget: 'number' },
      is_active: { label: '启用', widget: 'checkbox' },
    },
  },
]

export const ADMIN_GROUPS: string[] = [
  '用户与学习',
  '内容资源',
  '互动数据',
  '游戏化',
]

export function getModule(key: string): ModuleConfig | undefined {
  return ADMIN_MODULES.find((m) => m.key === key)
}
