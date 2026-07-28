/**
 * API 相关类型定义
 *
 * 从原 utils/api.ts 迁移，统一类型管理。
 * 与 types/index.ts 中的基础类型（User, GradeLevel 等）互补。
 */
import type { LucideIcon } from 'lucide-react';

// ============ 知识点相关 ============

export interface KnowledgeTopic {
  id: string;
  title: string;
  description: string;
  grade_level: string;
  difficulty: number;
  topic_layer: number;
  subject_area: string;
  content_type: string;
}

export interface PathNode {
  id: string;
  title: string;
  description: string | null;
  grade_level: string;
  difficulty: number;
  topic_layer: number;
  subject_area: string;
  content_type: string;
  status: string;
  stars: number;
  score: number | null;
  depth: number | null;
  prerequisites: string[] | null;
  children: string[] | null;
  is_target?: boolean;
}

export interface LearningPathResponse {
  path: PathNode[];
  total_nodes: number;
  completed_count: number;
  available_count: number | null;
  progress_percentage: number;
  grade_level: string;
  grade_limit?: number;
  target_topics?: string[];
}

export interface KnowledgeGraphData {
  nodes: Array<{
    id: string;
    title: string;
    topic_layer: number;
    difficulty: number;
    subject_area: string;
    grade_level: string;
  }>;
  edges: Array<{
    source: string;
    target: string;
  }>;
  total_nodes: number;
  total_edges: number;
}

// ============ 学习进度相关 ============

export interface ProgressData {
  total_nodes: number;
  completed_count: number;
  in_progress_count: number;
  locked_count: number;
  total_stars: number;
  progress_percentage: number;
  layer_progress: {
    [key: string]: {
      total: number;
      completed: number;
      percentage: number;
    };
  };
  recent_activity: Array<{
    id: string;
    knowledge_point_id: string;
    title: string;
    status: string;
    score: number | null;
    stars: number;
    duration: number | null;
    created_at: string | null;
  }>;
}

export interface RecommendationItem {
  id: string;
  title: string;
  description: string | null;
  grade_level: string;
  difficulty: number;
  topic_layer: number;
  subject_area: string;
  content_type: string;
  reason: string;
  score?: number;
  type?: string;
}

export interface Recommendations {
  next: RecommendationItem[];
  review: RecommendationItem[];
  challenge: RecommendationItem[];
}

export interface LearningProfile {
  learning_style: string;
  preferred_interaction: string;
  average_score: number;
  total_duration: number;
  activity_level: string;
  topics: {
    [key: string]: {
      average_score: number;
      attempts: number;
      duration: number;
    };
  };
  interaction_breakdown: {
    [key: string]: number;
  };
}

export interface WeakPoint {
  topic: string;
  average_score: number;
  attempts: number;
  level: 'weak' | 'needs_review';
}

export interface ReportData {
  period: string;
  start_date: string;
  end_date: string;
  total_learning_days: number;
  total_completed: number;
  total_in_progress: number;
  total_records: number;
  period_records: number;
  average_score: number;
  total_duration: number;
  period_duration: number;
  trend_data: Array<{
    date: string;
    count: number;
    duration: number;
    avg_score: number;
  }>;
  topic_progress: Array<{
    topic: string;
    value: number;
  }>;
  achievements: Array<{
    id: string;
    name: string;
    description: string;
    icon: LucideIcon;
  }>;
}

// ============ 编程练习相关 ============

export interface Exercise {
  id: string;
  title: string;
  description: string;
  grade_level: string;
  difficulty: number;
  category: string;
  code_template: string;
  test_cases: Array<{ input: string; expected: string; hidden: boolean }>;
  hints: string[];
}

export interface GeneratedProblem {
  title: string
  description: string
  difficulty?: string
  starter_code?: string
  test_cases?: Array<{ input: string; expected: string; hidden: boolean }>
  hints?: string[]
}

export interface GenerateProblemResponse {
  knowledge_point_id: string
  knowledge_point_name: string
  problem: GeneratedProblem
  age_hint: string
  knowledge_used: boolean
}

export interface RunCodeResponse {
  success: boolean;
  output: string;
  error: string;
  time_used: number;
  memory_used: number;
}

export interface TestCaseResult {
  case_index: number;
  input: string;
  expected: string;
  actual: string;
  passed: boolean;
  hidden: boolean;
  error: string;
}

export interface SubmitCodeResponse {
  success: boolean;
  total_cases: number;
  passed_cases: number;
  failed_cases?: number;
  all_passed: boolean;
  results: TestCaseResult[];
  encouragement?: string;
  error_summary?: string;    // 兼容保留：未通过时的简短错误提示
  ai_review?: string;        // 新增：AI 基于标准答案的评价（通过/未通过都有）
}

export interface HintResponse {
  hint: string;
  type: string;
}

export interface ExplanationResponse {
  explanation: {
    concept: string;
    explanation: string;
    example: string;
  };
}

// ============ 测验相关 ============

/** 匹配题的一对 {左项, 右项} */
export type MatchPair = { item: string; match: string }

export interface QuizTopic {
  id: string;
  name: string;
  description: string;
  unlock_stars: number;
  completed?: boolean;
  unlocked?: boolean;
  best_stars?: number;
  levels?: number;
}

export interface QuizLevel {
  level: number;
  unlocked: boolean;
  best_stars: number;
  completed: boolean;
  time_limit: number;
  question_count: number;
}

export interface QuizQuestion {
  id?: string;
  type: 'choice' | 'fill' | 'match' | 'bool';
  content: string;
  options?: string[];
  correct_answer: string | number | MatchPair[];
  explanation?: string;
  score?: number;
  order?: number;
}

export interface QuizData {
  id?: string;
  title: string;
  topic: string;
  grade_level: string;
  difficulty?: number;
  questions_count?: number;
  time_limit?: number;
  is_active?: boolean;
  questions?: QuizQuestion[];
}

export interface QuizResult {
  quiz_id?: string;
  score: number;
  total_score: number;
  stars: number;
  correct_count: number;
  total_count: number;
  combo: number;
  max_combo: number;
  is_passed: boolean;
  points_earned: number;
  results: Array<{
    question_id: string;
    is_correct: boolean;
    correct_answer: string | number | MatchPair[];
    user_answer: string | number;
    explanation?: string;
    points: number;
    combo: number;
  }>;
}

export interface UserProgress {
  total_points: number;
  total_stars: number;
  total_quizzes: number;
  total_correct: number;
  total_answered: number;
  max_combo: number;
  daily_streak: number;
}

export interface LeaderboardItem {
  username: string;
  total_points: number;
  total_stars: number;
  total_score: number;
  weekly_score?: number;
  rank: number;
}
