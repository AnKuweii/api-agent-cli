import { useChat, type Message } from '@ai-sdk/react';
import { useEffect, useMemo, useReducer, useRef, useState, type FormEvent } from 'react';
import ReactMarkdown from 'react-markdown';
import rehypeHighlight from 'rehype-highlight';
import remarkGfm from 'remark-gfm';
import {
  createInitialSessionState,
  createSession,
  saveSessions,
  sessionReducer,
} from './session-state.js';
import type { ChatSession, PublicAgentConfig, StoredUser } from './types.js';

interface ChatProps {
  config: PublicAgentConfig;
  token: string;
  user: StoredUser;
  onLogout: () => void;
  onAuthenticationError: (message: string) => void;
}

interface ToolInvocationView {
  toolCallId: string;
  toolName: string;
  args: unknown;
  state: 'partial-call' | 'call' | 'result';
  result?: unknown;
}

const THEME_STORAGE_KEY = 'api-agent.theme';

function isAuthenticationErrorEvent(value: unknown): value is {
  type: 'authentication-error';
  statusCode: number;
  toolCallId: string;
} {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const event = value as Record<string, unknown>;
  return event.type === 'authentication-error'
    && typeof event.statusCode === 'number'
    && typeof event.toolCallId === 'string';
}

function collectToolInvocations(message: Message): ToolInvocationView[] {
  const direct = message.toolInvocations ?? [];
  const fromParts = (message.parts ?? [])
    .filter((part) => part.type === 'tool-invocation')
    .map((part) => part.toolInvocation);
  const unique = new Map<string, ToolInvocationView>();

  for (const invocation of [...direct, ...fromParts]) {
    unique.set(invocation.toolCallId, {
      toolCallId: invocation.toolCallId,
      toolName: invocation.toolName,
      args: invocation.args,
      state: invocation.state,
      result: invocation.state === 'result' ? invocation.result : undefined,
    });
  }
  return [...unique.values()];
}

function JsonBlock({ value }: { value: unknown }) {
  return <pre className="json-block">{JSON.stringify(value, null, 2)}</pre>;
}

function ToolPanel({ invocation }: { invocation: ToolInvocationView }) {
  return (
    <details className="tool-panel">
      <summary>
        🔧 {invocation.state === 'result' ? '已调用' : '正在调用'}：{invocation.toolName}
      </summary>
      <div className="tool-panel-content">
        <strong>入参</strong>
        <JsonBlock value={invocation.args} />
        <strong>API 返回结果</strong>
        {invocation.state === 'result'
          ? <JsonBlock value={invocation.result} />
          : <p className="muted">等待 API 返回…</p>}
      </div>
    </details>
  );
}

export function Chat({
  config,
  token,
  user,
  onLogout,
  onAuthenticationError,
}: ChatProps) {
  const sessionStorageKey = `api-agent.sessions.${config.auth.storageNamespace}.v1`;
  const [sessionState, dispatchSessions] = useReducer(
    sessionReducer,
    sessionStorageKey,
    createInitialSessionState,
  );
  const { sessions, activeId } = sessionState;
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [pendingDeleteSession, setPendingDeleteSession] = useState<ChatSession>();
  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
    localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light',
  );
  const handledAuthenticationErrors = useRef(new Set<string>());
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const shouldAutoScrollRef = useRef(true);
  const confirmDeleteButtonRef = useRef<HTMLButtonElement>(null);

  const activeSession = activeId === null
    ? undefined
    : sessions.find((session) => session.id === activeId);
  const headers = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token]);   // React中一中缓存，此处存BearerToken
  const {
    messages,
    input,
    handleInputChange,
    handleSubmit,
    setInput,
    setMessages,
    status,
    error,
    data,
    setData,
    stop,
  } = useChat({         // 就像最开始学 LangChain Memory 一样的消息列表追加 的封装
    api: '/api/chat',
    id: `api-agent.chat.${config.auth.storageNamespace}`,
    initialMessages: activeSession?.messages ?? [],
    headers,
    sendExtraMessageFields: true,
  });

  useEffect(() => {
    const authenticationError = [...(data ?? [])]
      .reverse()
      .find(isAuthenticationErrorEvent);
    if (!authenticationError
      || handledAuthenticationErrors.current.has(authenticationError.toolCallId)) return;
    handledAuthenticationErrors.current.add(authenticationError.toolCallId);
    stop();
    onAuthenticationError(
      `登录凭证已被业务 API 拒绝（HTTP ${authenticationError.statusCode}），请重新登录。`,
    );
  }, [data, onAuthenticationError, stop]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    if (activeId === null) return;
    dispatchSessions({
      type: 'sync-messages',
      sessionId: activeId,
      messages,
      updatedAt: Date.now(),
    });
  }, [messages, activeId]);

  useEffect(() => {
    if (!shouldAutoScrollRef.current) return;
    const frame = window.requestAnimationFrame(() => {
      const container = messagesContainerRef.current;
      if (container) container.scrollTop = container.scrollHeight;
    });
    return () => window.cancelAnimationFrame(frame);
  }, [messages, status, data]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      saveSessions(sessionStorageKey, sessions);
    }, 150);
    return () => window.clearTimeout(timer);
  }, [sessionStorageKey, sessions]);

  useEffect(() => {
    if (!pendingDeleteSession) return;
    const frame = window.requestAnimationFrame(() => confirmDeleteButtonRef.current?.focus());
    const closeOnEscape = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setPendingDeleteSession(undefined);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [pendingDeleteSession]);

  const sortedSessions = useMemo(
    () => [...sessions].sort((left, right) => right.updatedAt - left.updatedAt),
    [sessions],
  );

  const switchSession = (session: ChatSession): void => {
    if (session.id === activeId) return;
    if (status === 'streaming' || status === 'submitted') stop();
    shouldAutoScrollRef.current = true;
    dispatchSessions({ type: 'activate', sessionId: session.id });
    setMessages(session.messages);
    setData(undefined);
    setInput('');
  };

  const newSession = (): void => {
    if (status === 'streaming' || status === 'submitted') stop();
    shouldAutoScrollRef.current = false;
    dispatchSessions({ type: 'show-home' });
    setMessages([]);
    setData(undefined);
    setInput('');
  };

  const confirmDeleteSession = (): void => {
    if (!pendingDeleteSession) return;
    const sessionId = pendingDeleteSession.id;
    const deletingActiveSession = sessionId === activeId;
    const remainingSessions = sessions.filter((session) => session.id !== sessionId);

    if (deletingActiveSession) {
      if (status === 'streaming' || status === 'submitted') stop();
      shouldAutoScrollRef.current = false;
      setMessages([]);
      setData(undefined);
      setInput('');
    }

    saveSessions(sessionStorageKey, remainingSessions);
    dispatchSessions({ type: 'delete-session', sessionId });
    setPendingDeleteSession(undefined);
  };

  const handleMessagesScroll = (): void => {
    const container = messagesContainerRef.current;
    if (!container) return;
    const distanceFromBottom = container.scrollHeight
      - container.scrollTop
      - container.clientHeight;
    shouldAutoScrollRef.current = distanceFromBottom <= 64;
  };

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (!input.trim() || status === 'streaming' || status === 'submitted') return;
    shouldAutoScrollRef.current = true;
    if (activeId === null) {
      dispatchSessions({ type: 'start-session', session: createSession() });
    }
    handleSubmit(event);
  };

  return (
    <div className={`chat-shell ${sidebarOpen ? '' : 'sidebar-collapsed'}`}>
      <aside className="sidebar" aria-label="会话列表">
        <div className="sidebar-header">
          <button className="new-chat-button" type="button" onClick={newSession}>＋ 新建会话</button>
        </div>
        <nav className="session-list">
          {sortedSessions.map((session) => (
            <div className={`session-item ${session.id === activeId ? 'active' : ''}`} key={session.id}>
              <button type="button" onClick={() => switchSession(session)} title={session.title}>
                <span>{session.title}</span>
                <time>{new Date(session.updatedAt).toLocaleDateString()}</time>
              </button>
              <button
                className="delete-session"
                type="button"
                aria-label={`删除会话 ${session.title}`}
                onClick={() => setPendingDeleteSession(session)}
              >
                ×
              </button>
            </div>
          ))}
        </nav>
      </aside>

      <section className="chat-main">
        <header className="topbar">
          <button
            className="sidebar-toggle"
            type="button"
            aria-label={sidebarOpen ? '收起会话列表' : '展开会话列表'}
            onClick={() => setSidebarOpen((current) => !current)}
          >
            ☰
          </button>
          <h1>{config.frontend.appName}</h1>
          <div className="avatar-menu">
            <button className="avatar" type="button" aria-label="用户菜单">
              {user.displayName.slice(0, 1).toUpperCase()}
            </button>
            <div className="user-dropdown">
              <div className="user-summary">
                <strong>{user.displayName}</strong>
                {user.email && <span>{user.email}</span>}
              </div>
              <label className="theme-switch">
                <span>{theme === 'dark' ? '暗色模式' : '亮色模式'}</span>
                <input
                  type="checkbox"
                  checked={theme === 'dark'}
                  onChange={(event) => setTheme(event.target.checked ? 'dark' : 'light')}
                />
              </label>
              <button className="logout-button" type="button" onClick={onLogout}>退出登录</button>
            </div>
          </div>
        </header>

        <div
          className="messages"
          ref={messagesContainerRef}
          onScroll={handleMessagesScroll}
          aria-live="polite"
        >
          <div className="messages-content">
            {messages.length === 0 && (
              <div className="empty-state">
                <div className="robot-avatar">A</div>
                <h2>有什么可以帮你？</h2>
                <p>描述你想完成的操作，我会自动选择并调用 API。</p>
              </div>
            )}

            {messages.map((message) => {
              const invocations = collectToolInvocations(message);
              return (
                <article className={`message-row ${message.role}`} key={message.id}>
                  {message.role === 'assistant' && <div className="message-avatar">A</div>}
                  <div className="message-bubble">
                    {message.content && (
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        rehypePlugins={[rehypeHighlight]}
                      >
                        {message.content}
                      </ReactMarkdown>
                    )}
                    {invocations.map((invocation) => (
                      <ToolPanel invocation={invocation} key={invocation.toolCallId} />
                    ))}
                  </div>
                </article>
              );
            })}

            {activeId !== null && (status === 'submitted' || status === 'streaming') && (
              <div className="stream-status"><span /><span /><span /></div>
            )}
            {activeId !== null && error && (
              <p className="chat-error" role="alert">{error.message}</p>
            )}
          </div>
        </div>

        <div className="composer-wrap">
          <form className="composer" onSubmit={submit}>
            <input
              value={input}
              onChange={handleInputChange}
              placeholder="输入消息…"
              aria-label="聊天消息"
              autoFocus
            />
            <button
              type="submit"
              aria-label="发送消息"
              disabled={!input.trim() || status === 'streaming' || status === 'submitted'}
            >
              ↑
            </button>
          </form>
        </div>
      </section>
      {pendingDeleteSession && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setPendingDeleteSession(undefined);
          }}
        >
          <section
            className="confirm-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-session-title"
            aria-describedby="delete-session-description"
          >
            <h2 id="delete-session-title">删除会话</h2>
            <p id="delete-session-description">
              确定要删除会话「{pendingDeleteSession.title}」吗？此操作不可恢复。
            </p>
            <div className="confirm-dialog-actions">
              <button
                className="dialog-button dialog-button-secondary"
                type="button"
                onClick={() => setPendingDeleteSession(undefined)}
              >
                取消
              </button>
              <button
                className="dialog-button dialog-button-danger"
                type="button"
                ref={confirmDeleteButtonRef}
                onClick={confirmDeleteSession}
              >
                确认删除
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
