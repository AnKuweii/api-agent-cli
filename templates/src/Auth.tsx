import { useMemo, useState, type FormEvent } from 'react';
import type { AuthFlowConfig, PublicAgentConfig, StoredUser } from './types.js';

interface AuthProps {
  config: PublicAgentConfig;
  onAuthenticated: (token: string, user: StoredUser) => void;
  initialNotice?: string;
}

type AuthMode = 'login' | 'registration';

const FIELD_LABELS: Record<string, string> = {
  username: '用户名',
  user: '用户名',
  password: '密码',
  pass: '密码',
  email: '邮箱',
  phone: '手机号',
  captcha: '验证码',
};

function joinUrl(baseUrl: string, endpoint: string): string {
  return `${baseUrl.replace(/\/$/, '')}/${endpoint.replace(/^\//, '')}`;
}

function getByPath(source: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((current, segment) => {
    if (current === null || typeof current !== 'object') return undefined;
    return (current as Record<string, unknown>)[segment];
  }, source);
}

function normalizeFieldName(mappingKey: string): string {
  return mappingKey.replace(/Field$/i, '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
}

function fieldLabel(mappingKey: string): string {
  const normalized = normalizeFieldName(mappingKey);
  return FIELD_LABELS[normalized] ?? normalized.replace(/^./, (value) => value.toUpperCase());
}

function inputType(mappingKey: string): 'text' | 'password' | 'email' | 'tel' {
  const normalized = normalizeFieldName(mappingKey);
  if (normalized.includes('password') || normalized === 'pass') return 'password';
  if (normalized.includes('email')) return 'email';
  if (normalized.includes('phone')) return 'tel';
  return 'text';
}

function responseMessage(data: unknown, fallback: string): string {
  if (data && typeof data === 'object') {
    const record = data as Record<string, unknown>;
    const candidate = record.message ?? record.error ?? record.detail;
    if (typeof candidate === 'string' && candidate.trim()) return candidate;
  }
  return fallback;
}

function buildStoredUser(values: Record<string, string>): StoredUser {
  const usernameEntry = Object.entries(values).find(([key]) =>
    /^(username|user)(field)?$/i.test(key),
  );
  const emailEntry = Object.entries(values).find(([key]) => /email/i.test(key));
  return {
    displayName: usernameEntry?.[1] || emailEntry?.[1] || '已登录用户',
    email: emailEntry?.[1] || undefined,
  };
}

function normalizeAccessToken(token: string): string {
  return token.trim().replace(/^Bearer[\t ]+/i, '').trim();
}

export function Auth({ config, onAuthenticated, initialNotice }: AuthProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [values, setValues] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(initialNotice ?? '');
  const [submitting, setSubmitting] = useState(false);

  const flow = useMemo<AuthFlowConfig>(() => {
    if (mode === 'registration' && config.auth.registration) {
      return config.auth.registration;
    }
    return config.auth.login;
  }, [config, mode]);

  const switchMode = (nextMode: AuthMode): void => {
    setMode(nextMode);
    setValues({});
    setError('');
    setNotice('');
  };

  // 登录注册的通用提交函数
  const submit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setError('');
    setNotice('');
    setSubmitting(true);

    const payload = Object.fromEntries(
      Object.entries(flow.requestMapping).map(([frontendField, backendField]) => [
        backendField,
        values[frontendField] ?? '',
      ]),
    );
    const url = joinUrl(config.server.baseUrl, flow.endpoint);

    try {
      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, url, method: flow.method, payload }),
      });
      const data: unknown = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(responseMessage(data, `${mode === 'login' ? '登录' : '注册'}失败`));
      }

      if (mode === 'registration' && !flow.responseTokenPath) {
        switchMode('login');
        setNotice('注册成功，请登录。');
        return;
      }

      const token = flow.responseTokenPath
        ? getByPath(data, flow.responseTokenPath)
        : undefined;
      const normalizedToken = typeof token === 'string' ? normalizeAccessToken(token) : '';
      if (!normalizedToken) {
        throw new Error(
          `认证成功，但未能从响应路径 “${flow.responseTokenPath ?? '未配置'}” 提取 Token。`,
        );
      }
      onAuthenticated(normalizedToken, buildStoredUser(values));
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : '认证请求失败，请稍后重试。');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <div className="brand-mark">A</div>
        <h1 id="auth-title">{config.frontend.appName}</h1>
        <p className="auth-subtitle">登录后，用自然语言调用你的 API</p>

        {config.auth.registration && (
          <div className="auth-tabs" role="tablist" aria-label="认证模式">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={mode === 'login' ? 'active' : ''}
              onClick={() => switchMode('login')}
            >
              登录
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'registration'}
              className={mode === 'registration' ? 'active' : ''}
              onClick={() => switchMode('registration')}
            >
              注册
            </button>
          </div>
        )}

        <form onSubmit={(event) => void submit(event)}>
          {Object.keys(flow.requestMapping).map((mappingKey) => (
            <label className="field" key={mappingKey}>
              <span>{fieldLabel(mappingKey)}</span>
              <input
                name={mappingKey}
                type={inputType(mappingKey)}
                value={values[mappingKey] ?? ''}
                onChange={(event) => setValues((current) => ({
                  ...current,
                  [mappingKey]: event.target.value,
                }))}
                autoComplete={inputType(mappingKey) === 'password' ? 'current-password' : 'on'}
                required
              />
            </label>
          ))}

          {notice && <p className="form-notice" role="status">{notice}</p>}
          {error && <p className="form-error" role="alert">{error}</p>}

          <button className="primary-button" type="submit" disabled={submitting}>
            {submitting ? '请稍候…' : mode === 'login' ? '登录' : '注册'}
          </button>
        </form>
      </section>
    </main>
  );
}
