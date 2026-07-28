import { useState, useCallback, useEffect, useRef } from 'react';
import { ChatMessage, Conversation, ConversationDetail, chatApi } from '../api/chat';
import { GradeLevel } from '../types';
import { cacheGet, cacheSet } from '../lib/cache';
export interface UseChatState {
 conversations: Conversation[];
 activeConversation: ConversationDetail | null;
 messages: ChatMessage[];
 isTyping: boolean;
 isLoading: boolean;
 error: string | null;
 isLoadingConversations: boolean;
 streamingContent: string;
 waitingTip: string;
}

/**
 * 生成唯一 ID — 使用递增计数器避免 Date.now() 同毫秒冲突
 */
let messageIdCounter = Date.now();
const generateId = (): number => ++messageIdCounter;

const aiRoles: Record<GradeLevel, {
 name: string;
}> = {
 primary_low: { name: '小AI' },
 primary_high: { name: 'AI助手' },
 middle_school: { name: 'AI导师' },
 high_school: { name: 'AI教授' },
};
const placeholderMessages: Record<GradeLevel, {
  title: string;
  content: string;
}> = {
  primary_low: {
    title: '欢迎来到AI世界！',
    content: '你好呀！我是小AI，很高兴认识你！今天我们要一起探索神奇的人工智能世界哦~ 你想知道什么呢？',
  },
  primary_high: {
    title: '准备好探索了吗？',
    content: '嗨！我是AI助手，随时准备为你解答问题。无论是编程还是AI知识，快来问我吧！',
  },
  middle_school: {
    title: '深入AI之旅',
    content: '你好！我是AI导师，让我们一起深入探索人工智能的奥秘。从算法到神经网络，一切皆有可能！',
  },
  high_school: {
    title: '专业AI指导',
    content: '欢迎！我是AI教授，将为你提供专业的AI学习指导。无论是深度学习还是项目实战，我都可以帮你！',
  },
};

/** 等待 AI 回复时的温馨提示，按学段区分语气 */
const waitingTips: Record<GradeLevel, string> = {
  primary_low: '小AI正在动脑筋，请耐心等待哦~',
  primary_high: 'AI助手正在准备答案，请稍等…',
  middle_school: 'AI导师正在整理思路，请耐心等待',
  high_school: 'AI教授正在推演答案，请稍候',
};
export const useChat = (gradeLevel: GradeLevel, initialTopic?: string) => {
 const [conversations, setConversations] = useState<Conversation[]>([]);
 const [activeConversation, setActiveConversation] = useState<ConversationDetail | null>(null);
 const [messages, setMessages] = useState<ChatMessage[]>([]);
 const [isTyping, setIsTyping] = useState(false);
 const [isLoading, setIsLoading] = useState(false);
 const [error, setError] = useState<string | null>(null);
 const [isLoadingConversations, setIsLoadingConversations] = useState(true);
  const [streamingContent, setStreamingContent] = useState('');
  // 当前智能体类型（由 Chat 页面设置，随消息发送到后端）
  const agentTypeRef = useRef<string | null>(null);
  // 从学习路径等入口带话题跳转时，跳过自动选中已有对话，避免话题会话被覆盖
  const skipAutoSelectRef = useRef(false);
  const lastUserContentRef = useRef('');
  // 学习时长计时：记录上一次发消息时间点，每次发送上报本段页面停留时长（秒）
  const turnStartRef = useRef<number>(Date.now());
  useEffect(() => {
    if (initialTopic) skipAutoSelectRef.current = true;
  }, [initialTopic]);
  const loadConversation = useCallback(async (conversationId: number) => {
 setIsLoading(true);
 setError(null);
 try {
 const conversation = await chatApi.getConversation(conversationId);
 setActiveConversation(conversation);
 setMessages(conversation.messages);
 }
 catch (err) {
 console.error('Failed to load conversation:', err);
 setError('加载对话失败');
 }
 finally {
 setIsLoading(false);
 }
 }, []);
  const loadConversations = useCallback(async () => {
    setIsLoadingConversations(true);
    setError(null);
    try {
      // 短期内存缓存：离开/回到对话页不重复请求
      const cached = cacheGet<Conversation[]>('chat:conversations');
      if (cached && cached.length > 0) {
        setConversations(cached);
        if (!activeConversation && !skipAutoSelectRef.current) {
          loadConversation(cached[0].id);
        }
        setIsLoadingConversations(false);
        return;
      }
      const data = await chatApi.getConversations();
      cacheSet('chat:conversations', data);
      setConversations(data);
      if (data.length > 0 && !activeConversation && !skipAutoSelectRef.current) {
        loadConversation(data[0].id);
      }
    }
    catch (err) {
      console.error('Failed to load conversations:', err);
      setError('加载对话列表失败');
    }
    finally {
      setIsLoadingConversations(false);
    }
  }, [activeConversation, loadConversation]);
 useEffect(() => {
 loadConversations();
 }, [loadConversations]);
const createConversation = useCallback(async () => {
  setIsLoading(true);
  setError(null);
  try {
    const placeholder = placeholderMessages[gradeLevel];
    // [⑩] 新建会话：先调用真实后端接口 POST /chat/conversations 持久化，再本地渲染
    const res = await chatApi.createConversation({ title: placeholder.title });
    const realId = res.id;
    const newConversation: ConversationDetail = {
      id: realId,
      title: res.title ?? placeholder.title,
      messages: [
        {
          id: generateId(),
          role: 'assistant',
          content: placeholder.content,
          created_at: new Date().toISOString(),
        },
      ],
      created_at: res.created_at ?? new Date().toISOString(),
      updated_at: res.updated_at ?? new Date().toISOString(),
    };
    setActiveConversation(newConversation);
    setMessages(newConversation.messages);
    setConversations((prev) => [{
      id: realId,
      title: newConversation.title,
      last_message: placeholder.content.substring(0, 50) + '...',
      created_at: newConversation.created_at,
      updated_at: newConversation.updated_at,
    }, ...prev]);
    return newConversation;
  }
  catch (err) {
    console.error('Failed to create conversation:', err);
    setError('创建对话失败');
    throw err;
  }
  finally {
    setIsLoading(false);
  }
}, [gradeLevel]);
 const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);
 const requestDelete = useCallback((conversationId: number) => {
 setPendingDeleteId(conversationId);
 }, []);
 const cancelDelete = useCallback(() => {
 setPendingDeleteId(null);
 }, []);
 const confirmDelete = useCallback(async () => {
 const conversationId = pendingDeleteId;
 if (conversationId === null)
 return;
 setPendingDeleteId(null);
 try {
 await chatApi.deleteConversation(conversationId);
 setConversations((prev) => prev.filter((c) => c.id !== conversationId));
 if (activeConversation?.id === conversationId) {
 setActiveConversation(null);
 setMessages([]);
 }
 }
 catch (err) {
 console.error('Failed to delete conversation:', err);
 setError('删除对话失败');
 }
 }, [pendingDeleteId, activeConversation]);
  const runStream = useCallback(
    async (content: string, conversationId?: number) => {
      setIsLoading(true);
      setIsTyping(true);
      setError(null);
      setStreamingContent('');
      try {
        const now = Date.now();
        const timeUsed = Math.floor((now - turnStartRef.current) / 1000);
        turnStartRef.current = now;
        const res = await chatApi.sendMessage({
          message: content,
          conversation_id: conversationId,
          agent_type: agentTypeRef.current,
          time_used: timeUsed,
        });
        const fullContent = res.message.content || '';
        const returnedConversationId = res.conversation_id;
        const newAssistantMessage: ChatMessage = {
          id: res.message.id,
          role: 'assistant',
          content: fullContent,
          created_at: res.message.timestamp || new Date().toISOString(),
        };

        setMessages((prev) => [...prev, newAssistantMessage]);
        setActiveConversation((prev) => {
          // 后端可能返回新的 conversation_id（例如前端用临时 ID 新建会话时），
          // 这里统一用后端真实 ID 更新会话，避免刷新后才同步。
          if (!prev || prev.id !== returnedConversationId) {
            return {
              id: returnedConversationId,
              title: prev?.title || content.substring(0, 30) + (content.length > 30 ? '...' : ''),
              messages: [...(prev?.messages || []), newAssistantMessage],
              created_at: prev?.created_at || new Date().toISOString(),
              updated_at: new Date().toISOString(),
            };
          }
          return {
            ...prev,
            messages: [...prev.messages, newAssistantMessage],
            updated_at: new Date().toISOString(),
          };
        });

        // 仅本地更新会话列表预览，避免每次回复都重新拉取整个列表
        setConversations((prev) => {
          const existing = prev.find((c) => c.id === returnedConversationId);
          const preview = fullContent.slice(0, 50) + (fullContent.length > 50 ? '...' : '');
          const updatedAt = new Date().toISOString();
          if (existing) {
            return prev.map((c) =>
              c.id === returnedConversationId
                ? { ...c, last_message: preview, updated_at: updatedAt }
                : c,
            );
          }
          return [
            {
              id: returnedConversationId,
              title: content.substring(0, 30) + (content.length > 30 ? '...' : ''),
              last_message: preview,
              created_at: updatedAt,
              updated_at: updatedAt,
            },
            ...prev,
          ];
        });

        setIsTyping(false);
        setIsLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : '发送消息失败，请重试');
        setIsTyping(false);
        setIsLoading(false);
      }
    },
    [],
  );
  const sendMessage = useCallback(async (messageContent: string) => {
    if (!messageContent.trim())
      return;
    lastUserContentRef.current = messageContent;
    setIsLoading(true);
    setIsTyping(true);
    setError(null);
    setStreamingContent('');
    const newUserMessage: ChatMessage = {
      id: generateId(),
      role: 'user',
      content: messageContent,
      created_at: new Date().toISOString(),
    };
    const updatedMessages = [...messages, newUserMessage];
    setMessages(updatedMessages);
    let conversationId = activeConversation?.id;
    if (!activeConversation) {
      try {
        const title = messageContent.substring(0, 30) + (messageContent.length > 30 ? '...' : '');
        const newConversation: ConversationDetail = {
          id: generateId(),
          title,
          messages: [newUserMessage],
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        setActiveConversation(newConversation);
        conversationId = newConversation.id;
        setConversations((prev) => [{
          id: newConversation.id,
          title: newConversation.title,
          last_message: messageContent.substring(0, 50) + '...',
          created_at: newConversation.created_at,
          updated_at: newConversation.updated_at,
        }, ...prev]);
      }
      catch (err) {
        console.error('Failed to create conversation:', err);
        setIsLoading(false);
        setIsTyping(false);
        setError('创建对话失败，请重试');
        return;
      }
    }
    await runStream(messageContent, conversationId || undefined);
  }, [messages, activeConversation, runStream]);
  const retry = useCallback(async () => {
    const content = lastUserContentRef.current;
    if (!content.trim() || !activeConversation)
      return;
    await runStream(content, activeConversation.id);
  }, [activeConversation, runStream]);
 const selectConversation = useCallback((conversationId: number) => {
 if (activeConversation?.id === conversationId)
 return;
 loadConversation(conversationId);
 }, [activeConversation?.id, loadConversation]);
 const clearError = useCallback(() => {
 setError(null);
 }, []);
 const clearConversation = useCallback(() => {
 if (!activeConversation)
 return;
 const placeholder = placeholderMessages[gradeLevel];
 const clearedMessages: ChatMessage[] = [
 {
 id: generateId(),
 role: 'assistant',
 content: placeholder.content,
 created_at: new Date().toISOString(),
 },
 ];
 setMessages(clearedMessages);
 setActiveConversation((prev) => prev ? {
 ...prev,
 messages: clearedMessages,
 updated_at: new Date().toISOString(),
 } : null);
 }, [activeConversation, gradeLevel]);
 const exportConversation = useCallback(() => {
 if (!activeConversation || messages.length === 0)
 return;
 const exportData = {
 title: activeConversation.title,
 messages: messages.map((m) => ({
 role: m.role,
 content: m.content,
 time: m.created_at,
 })),
 exported_at: new Date().toISOString(),
 };
 const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
 const url = URL.createObjectURL(blob);
 const a = document.createElement('a');
 a.href = url;
 a.download = `conversation-${activeConversation.id}.json`;
 document.body.appendChild(a);
 a.click();
 document.body.removeChild(a);
 URL.revokeObjectURL(url);
 }, [activeConversation, messages]);
 const waitingTip = waitingTips[gradeLevel];
 return {
 conversations,
 activeConversation,
 messages,
 isTyping,
 isLoading,
 error,
 isLoadingConversations,
 streamingContent,
 waitingTip,
 aiRole: aiRoles[gradeLevel],
 pendingDeleteId,
 loadConversations,
 loadConversation,
 createConversation,
 requestDelete,
 confirmDelete,
 cancelDelete,
    sendMessage,
    retry,
    selectConversation,
    clearError,
    clearConversation,
    exportConversation,
    setAgentType: (type: string | null) => { agentTypeRef.current = type; },
 };
};
