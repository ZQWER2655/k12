/**
 * 闯关测验页（完整流程）
 * - TopicSelect → LevelMap → QuizPlayer → ResultModal
 * - 答对 StarBurst 粒子、答错卡片抖动、连击计分（均在 QuizPlayer 内）
 * - 调用 quizApi.getTopics / getTopicLevels / generateQuiz / submitQuiz
 * - 仅用设计令牌、lucide 线性图标、framer-motion 动画
 */
import React, { useState, useEffect, useCallback, useRef } from 'react'
import { ArrowLeft, Trophy, Target } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import type { GradeLevel } from '@/types'
import type { QuizTopic, QuizLevel, QuizData, QuizResult } from '@/types/api'
import { quizApi } from '@/api/quiz'
import PageContainer from '@/components/PageContainer'
import PageHeader from '@/components/PageHeader'
import SectionCard from '@/components/SectionCard'
import TopicSelect from '@/components/quiz/TopicSelect'
import LevelMap from '@/components/quiz/LevelMap'
import QuizPlayer from '@/components/quiz/QuizPlayer'
import type { QuestionValue } from '@/components/quiz/QuestionCard'
import Button from '@/components/Button'
import { useToast } from '@/components/Toast'
import Empty from '@/components/Empty'

type Stage = 'topics' | 'levels' | 'playing'

export default function Quiz() {
  const { user, refreshUser } = useAuth()
  const toast = useToast()
  const grade = (user?.grade_level ?? 'primary_low') as GradeLevel

  const [stage, setStage] = useState<Stage>('topics')
  const [topics, setTopics] = useState<QuizTopic[]>([])
  const [userStars, setUserStars] = useState(0)
  const [topicsLoading, setTopicsLoading] = useState(true)
  const [activeTopicId, setActiveTopicId] = useState<string | null>(null)
  // 学习时长计时：记录开始答题时间点，提交时上报本次答题时长（秒）
  const quizStartRef = useRef<number | null>(null)

  const [levels, setLevels] = useState<QuizLevel[]>([])
  const [levelsLoading, setLevelsLoading] = useState(false)
  const [activeLevel, setActiveLevel] = useState<number | null>(null)

  const [quiz, setQuiz] = useState<QuizData | null>(null)
  const [generating, setGenerating] = useState(false)

  useEffect(() => {
    let alive = true
    setTopicsLoading(true)
    quizApi
      .getTopics(grade)
      .then((res) => {
        if (!alive) return
        setTopics(res.data.topics)
        setUserStars(res.data.user_stars)
      })
      .catch(() => {
        if (alive) {
          setTopics([])
          toast.warning('主题加载失败', '暂无可用的测验主题，请稍后重试')
        }
      })
      .finally(() => {
        if (alive) setTopicsLoading(false)
      })
    return () => {
      alive = false
    }
  }, [grade])

  const handleSelectTopic = useCallback(
    async (topicId: string) => {
      setActiveTopicId(topicId)
      setLevelsLoading(true)
      setActiveLevel(null)
      try {
        const res = await quizApi.getTopicLevels(topicId)
        if (res.data.levels.length > 0) {
          setLevels(res.data.levels)
          setStage('levels')
        } else {
          // 无关卡则直接进入出题
          void startQuiz(topicId)
        }
      } catch {
        setLevels([])
      } finally {
        setLevelsLoading(false)
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  const startQuiz = useCallback(
    async (topicId: string) => {
      setGenerating(true)
      try {
        const res = await quizApi.generateQuiz(topicId, 8)
        setQuiz(res.data)
        quizStartRef.current = Date.now()
        setStage('playing')
      } catch {
        setQuiz(null)
      } finally {
        setGenerating(false)
      }
    },
    [],
  )

  const handleSelectLevel = useCallback(
    (level: number) => {
      setActiveLevel(level)
      if (activeTopicId) void startQuiz(activeTopicId)
    },
    [activeTopicId],
  )

  const handleSubmit = useCallback(
    async (answers: Array<{ question_id: string; answer: QuestionValue }>): Promise<QuizResult> => {
      if (!quiz) throw new Error('测验未就绪')
      const timeUsed = quizStartRef.current ? Math.floor((Date.now() - quizStartRef.current) / 1000) : undefined
      const res = await quizApi.submitQuiz(
        quiz.id ?? '',
        answers.map((a) => ({ question_id: a.question_id, answer: a.answer as string | number })),
        timeUsed,
      )
      // 测验已落账积分，刷新用户态，保证返回首页后横幅与排行榜一致
      void refreshUser().catch(() => {})
      return res.data
    },
    [quiz, refreshUser],
  )

  const reset = useCallback(() => {
    setQuiz(null)
    setActiveLevel(null)
    setStage('topics')
  }, [])

  const backToTopics = () => {
    setStage('topics')
    setActiveTopicId(null)
    setActiveLevel(null)
    setLevels([])
  }

  return (
    <PageContainer animate>
      <PageHeader
        icon={<Trophy size={20} />}
        title="闯关测验"
        subtitle="选择主题，逐关突破，积累星星与积分"
        action={
          stage !== 'topics' ? (
            <Button variant="secondary" leftIcon={<ArrowLeft size={16} />} onClick={backToTopics}>
              返回主题
            </Button>
          ) : undefined
        }
      />

      <div className="mt-6">
        {stage === 'topics' && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <SectionCard
              title="测验主题"
              icon={<Target size={18} />}
              className="lg:col-span-2"
              bodyClassName="max-h-[calc(100vh-16rem)] overflow-y-auto"
            >
              {!topicsLoading && topics.length === 0 ? (
                <Empty
                  icon={<Target size={22} />}
                  title="暂无测验主题"
                  description="当前学段还没有可挑战的主题，稍后再来看看吧"
                />
              ) : (
                <TopicSelect
                  topics={topics}
                  userStars={userStars}
                  loading={topicsLoading}
                  onSelect={handleSelectTopic}
                />
              )}
            </SectionCard>
            <SectionCard title="我的星星" icon={<Trophy size={18} />}>
              <div className="flex flex-col items-center gap-2 py-6">
                <span className="text-24 font-bold text-grade">{userStars}</span>
                <span className="text-13 text-ink-sub">已收集星星，解锁更多主题</span>
              </div>
            </SectionCard>
          </div>
        )}

        {stage === 'levels' && (
          <SectionCard
            title="选择关卡"
            icon={<Target size={18} />}
            bodyClassName="max-h-[calc(100vh-16rem)] overflow-y-auto"
          >
            <LevelMap levels={levels} onSelect={handleSelectLevel} activeLevel={activeLevel ?? undefined} loading={levelsLoading} />
            {generating && <p className="mt-4 text-center text-13 text-ink-sub">正在生成题目…</p>}
          </SectionCard>
        )}

        {stage === 'playing' && quiz && (
          <QuizPlayer quiz={quiz} onSubmit={handleSubmit} onExit={reset} />
        )}
      </div>
    </PageContainer>
  )
}
