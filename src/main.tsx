import React from 'react';
import ReactDOM from 'react-dom/client';
import 'highlight.js/styles/github-dark.css';
import { Auth } from './Auth.js';
import { Chat } from './Chat.js';
import './styles.css';
import type { PublicAgentConfig, StoredUser } from './types.js';

const LEGACY_TOKEN_STORAGE_KEY = 'api-agent.token';
const LEGACY_USER_STORAGE_KEY = 'api-agent.user';
const DEFAULT_USER: StoredUser = { displayName: '已登录用户' };

function authStorageKeys(config: PublicAgentConfig) {
  const prefix = `api-agent.auth.${config.auth.storageNamespace}`;
  return { token: `${prefix}.token`, user: `${prefix}.user` };
}

function normalizeAccessToken(token: string): string {
  return token.trim().replace(/^Bearer[\t ]+/i, '').trim();
}

function isExpiredJwt(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const bytes = Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
    const payload = JSON.parse(new TextDecoder().decode(bytes)) as { exp?: unknown };
    return typeof payload.exp === 'number' && payload.exp * 1_000 <= Date.now();
  } catch {
    return false;
  }
}

function loadStoredUser(storageKey: string): StoredUser | undefined {
  const raw = localStorage.getItem(storageKey);
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredUser>;
    return typeof parsed.displayName === 'string'
      ? { displayName: parsed.displayName, email: parsed.email }
      : undefined;
  } catch {
    return undefined;
  }
}

function App() {
  const [config, setConfig] = React.useState<PublicAgentConfig>();
  const [startupError, setStartupError] = React.useState('');
  const [authReady, setAuthReady] = React.useState(false);
  const [authNotice, setAuthNotice] = React.useState('');
  const [token, setToken] = React.useState('');
  const [user, setUser] = React.useState<StoredUser>(DEFAULT_USER);

  React.useEffect(() => {
    const controller = new AbortController();
    fetch('/api/config', { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<PublicAgentConfig>;
      })
      .then((loadedConfig) => {
        const storageKeys = authStorageKeys(loadedConfig);
        const storedToken = normalizeAccessToken(
          localStorage.getItem(storageKeys.token) ?? '',
        );
        const validToken = storedToken && !isExpiredJwt(storedToken) ? storedToken : '';
        if (!validToken) {
          localStorage.removeItem(storageKeys.token);
          localStorage.removeItem(storageKeys.user);
        }
        // 旧版本使用跨项目共享 key；禁止迁移，避免把其他项目的 Token 带入当前后端。
        localStorage.removeItem(LEGACY_TOKEN_STORAGE_KEY);
        localStorage.removeItem(LEGACY_USER_STORAGE_KEY);
        document.title = loadedConfig.frontend.appName;
        setToken(validToken);
        setUser(validToken ? loadStoredUser(storageKeys.user) ?? DEFAULT_USER : DEFAULT_USER);
        setConfig(loadedConfig);
        setAuthReady(true);
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === 'AbortError') return;
        setStartupError(
          `无法加载应用配置：${error instanceof Error ? error.message : String(error)}`,
        );
      });
    return () => controller.abort();
  }, []);

  const authenticated = (nextToken: string, nextUser: StoredUser): void => {
    if (!config) return;
    const storageKeys = authStorageKeys(config);
    const normalizedToken = normalizeAccessToken(nextToken);
    localStorage.setItem(storageKeys.token, normalizedToken);
    localStorage.setItem(storageKeys.user, JSON.stringify(nextUser));
    setAuthNotice('');
    setToken(normalizedToken);
    setUser(nextUser);
  };

  const clearAuthentication = (notice = ''): void => {
    if (config) {
      const storageKeys = authStorageKeys(config);
      localStorage.removeItem(storageKeys.token);
      localStorage.removeItem(storageKeys.user);
    }
    setAuthNotice(notice);
    setToken('');
    setUser(DEFAULT_USER);
  };

  if (startupError) {
    return <main className="fatal-error" role="alert">{startupError}</main>;
  }
  if (!config || !authReady) {
    return <main className="loading-page">正在加载 API Agent…</main>;
  }
  if (!token) {
    return <Auth config={config} onAuthenticated={authenticated} initialNotice={authNotice} />;
  }
  return (
    <Chat
      config={config}
      token={token}
      user={user}
      onLogout={() => clearAuthentication()}
      onAuthenticationError={(message) => clearAuthentication(message)}
    />
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
