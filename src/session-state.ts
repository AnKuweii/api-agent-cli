import type { Message } from '@ai-sdk/react';
import type { ChatSession } from './types.js';

export interface SessionState {
  sessions: ChatSession[];
  activeId: string | null;
}

export type SessionAction =
  | { type: 'activate'; sessionId: string }
  | { type: 'show-home' }
  | { type: 'start-session'; session: ChatSession }
  | { type: 'delete-session'; sessionId: string }
  | {
      type: 'sync-messages';
      sessionId: string;
      messages: Message[];
      updatedAt: number;
    };

export function createSession(): ChatSession {
  const now = Date.now();
  return {
    id: crypto.randomUUID(),
    title: '新会话',
    messages: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function loadSessions(storageKey: string, storage: Storage = localStorage): ChatSession[] {
  try {
    const raw = storage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];

    const ids = new Set<string>();
    const validSessions: ChatSession[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const candidate = item as Partial<ChatSession>;
      if (typeof candidate.id !== 'string'
        || ids.has(candidate.id)
        || typeof candidate.title !== 'string'
        || !Array.isArray(candidate.messages)
        || typeof candidate.updatedAt !== 'number') continue;
      ids.add(candidate.id);
      validSessions.push({
        id: candidate.id,
        title: candidate.title,
        messages: candidate.messages,
        createdAt: typeof candidate.createdAt === 'number'
          ? candidate.createdAt
          : candidate.updatedAt,
        updatedAt: candidate.updatedAt,
      });
    }
    return validSessions;
  } catch {
    return [];
  }
}

export function saveSessions(
  storageKey: string,
  sessions: ChatSession[],
  storage: Storage = localStorage,
): void {
  storage.setItem(storageKey, JSON.stringify(sessions));
}

export function createInitialSessionState(storageKey: string): SessionState {
  const sessions = loadSessions(storageKey);
  const mostRecentSession = sessions.reduce<ChatSession | undefined>(
    (latest, session) => !latest || session.updatedAt > latest.updatedAt ? session : latest,
    undefined,
  );
  return { sessions, activeId: mostRecentSession?.id ?? null };
}

function sessionTitle(messages: Message[]): string {
  const firstUserMessage = messages.find((message) => message.role === 'user')?.content.trim();
  if (!firstUserMessage) return '新会话';
  return firstUserMessage.length > 24
    ? `${firstUserMessage.slice(0, 24)}…`
    : firstUserMessage;
}

export function sessionReducer(state: SessionState, action: SessionAction): SessionState {
  switch (action.type) {
    case 'activate':
      return state.sessions.some((session) => session.id === action.sessionId)
        ? { ...state, activeId: action.sessionId }
        : state;
    case 'show-home':
      return state.activeId === null ? state : { ...state, activeId: null };
    case 'start-session':
      return {
        sessions: [action.session, ...state.sessions],
        activeId: action.session.id,
      };
    case 'delete-session': {
      const sessions = state.sessions.filter((session) => session.id !== action.sessionId);
      if (sessions.length === state.sessions.length) return state;
      return {
        sessions,
        activeId: state.activeId === action.sessionId ? null : state.activeId,
      };
    }
    case 'sync-messages': {
      if (state.activeId !== action.sessionId) return state;
      const index = state.sessions.findIndex((session) => session.id === action.sessionId);
      if (index < 0) return state;
      const currentSession = state.sessions[index];
      if (currentSession.messages === action.messages) return state;
      const sessions = [...state.sessions];
      sessions[index] = {
        ...currentSession,
        messages: action.messages,
        title: sessionTitle(action.messages),
        updatedAt: action.updatedAt,
      };
      return { ...state, sessions };
    }
  }
}
