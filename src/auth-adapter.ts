import { randomUUID } from 'node:crypto';
import {
  DynamicProviderAuthType,
  type IOpenApiSecurityInjector,
} from 'agentic-openapi-parser';
import type { AgentConfig } from './config.js';

type AuthConfig = AgentConfig['auth'];

type AuthCredential =
  | { kind: 'bearer'; token: string; headerName: string; prefix: string }
  | { kind: 'session'; cookieHeader: string }
  | { kind: 'apiKey'; apiKey: string; headerName: string };

export interface ToolAuthOptions {
  accessToken?: string;
  authType?: DynamicProviderAuthType;
}

export interface AuthenticatedExecution<T> {
  protectedEndpoint: boolean;   // 当前 OpenAPI Operation 是否需要认证，如 login/registration 接口不需要认证，其他接口都需要认证
  requestToken?: string;        // 当前浏览器携带的 JWT
  run: (options: ToolAuthOptions) => Promise<T>;  // 回调函数，随后注入 凭证 和 认证方式
}

interface StoredCookie {
  value: string;
  expiresAt?: number;
}

function isExplicitlyPublic(
  spec: Record<string, unknown>,
  operation: Record<string, unknown>,
): boolean {
  const operationSecurity = operation.security;
  if (Array.isArray(operationSecurity)) return operationSecurity.length === 0;
  const globalSecurity = spec.security;
  return !Array.isArray(globalSecurity) || globalSecurity.length === 0;
}

export class ConfigurableSecurityInjector implements IOpenApiSecurityInjector {
  private readonly credentials = new Map<string, AuthCredential>();

  public register(credential: AuthCredential): string {
    const handle = `api-agent-auth-${randomUUID()}`;
    this.credentials.set(handle, credential);
    return handle;
  }

  public release(handle: string): void {
    this.credentials.delete(handle);
  }

  public inject(
    spec: Record<string, unknown>,
    operation: Record<string, unknown>,
    credentialHandle: string,
    headers: Record<string, string>,
    _queryParams: Record<string, unknown>,
  ): void {
    if (isExplicitlyPublic(spec, operation)) return;
    const credential = this.credentials.get(credentialHandle);
    if (!credential) {
      throw new Error('认证凭证句柄无效或已过期。');
    }

    if (credential.kind === 'session') {
      headers.Cookie = credential.cookieHeader;
      return;
    }
    if (credential.kind === 'apiKey') {
      headers[credential.headerName] = credential.apiKey;
      return;
    }

    const normalizedPrefix = credential.prefix.trim();
    const alreadyPrefixed = normalizedPrefix
      && credential.token.toLowerCase().startsWith(`${normalizedPrefix.toLowerCase()} `);
    headers[credential.headerName] = normalizedPrefix && !alreadyPrefixed
      ? `${normalizedPrefix} ${credential.token}`
      : credential.token;
  }
}

class MemoryCookieJar {
  private readonly cookies = new Map<string, StoredCookie>();

  public clear(): void {
    this.cookies.clear();
  }

  public updateFromResponse(headers: Headers): void {
    for (const setCookie of getSetCookieHeaders(headers)) {
      this.applySetCookie(setCookie);
    }
  }

  public has(name: string): boolean {
    this.removeExpiredCookies();
    return this.cookies.has(name);
  }

  public toRequestHeader(): string {
    this.removeExpiredCookies();
    return [...this.cookies.entries()]
      .map(([name, cookie]) => `${name}=${cookie.value}`)
      .join('; ');
  }

  private applySetCookie(setCookie: string): void {
    const segments = setCookie.split(';').map((segment) => segment.trim());
    const nameValue = segments.shift();
    if (!nameValue) return;
    const separatorIndex = nameValue.indexOf('=');
    if (separatorIndex <= 0) return;

    const name = nameValue.slice(0, separatorIndex).trim();
    const value = nameValue.slice(separatorIndex + 1).trim();
    let expiresAt: number | undefined;
    let shouldDelete = value === '';

    for (const attribute of segments) {
      const [rawName, ...rawValueParts] = attribute.split('=');
      const attributeName = rawName.trim().toLowerCase();
      const attributeValue = rawValueParts.join('=').trim();
      if (attributeName === 'max-age') {
        const maxAgeSeconds = Number(attributeValue);
        if (Number.isFinite(maxAgeSeconds)) {
          shouldDelete = maxAgeSeconds <= 0;
          expiresAt = Date.now() + maxAgeSeconds * 1_000;
        }
      } else if (attributeName === 'expires') {
        const parsedExpiry = Date.parse(attributeValue);
        if (!Number.isNaN(parsedExpiry)) expiresAt = parsedExpiry;
      }
    }

    if (shouldDelete || (expiresAt !== undefined && expiresAt <= Date.now())) {
      this.cookies.delete(name);
    } else {
      this.cookies.set(name, { value, expiresAt });
    }
  }

  private removeExpiredCookies(): void {
    const now = Date.now();
    for (const [name, cookie] of this.cookies) {
      if (cookie.expiresAt !== undefined && cookie.expiresAt <= now) {
        this.cookies.delete(name);
      }
    }
  }
}

function getSetCookieHeaders(headers: Headers): string[] {
  const headersWithAccessor = headers as Headers & { getSetCookie?: () => string[] };
  if (typeof headersWithAccessor.getSetCookie === 'function') {
    return headersWithAccessor.getSetCookie();
  }
  const combined = headers.get('set-cookie');
  if (!combined) return [];
  return combined.split(/,(?=\s*[!#$%&'*+.^_`|~0-9A-Za-z-]+=)/);
}

function getAuthFailureStatus(error: unknown): number | undefined {
  if (!error || typeof error !== 'object') return undefined;
  const statusCode = (error as { statusCode?: unknown }).statusCode;
  return typeof statusCode === 'number' ? statusCode : undefined;
}

function isAuthFailure(error: unknown): boolean {
  const status = getAuthFailureStatus(error);
  return status === 401 || status === 403;
}

function joinUrl(baseUrl: string, endpoint: string): string {
  if (/^https?:\/\//i.test(endpoint)) return endpoint;
  return `${baseUrl.replace(/\/$/, '')}/${endpoint.replace(/^\//, '')}`;
}

export class AuthenticationAdapter {
  private readonly cookieJar = new MemoryCookieJar();
  private pendingSessionLogin?: Promise<void>;

  public constructor(
    private readonly config: AuthConfig,
    private readonly serverBaseUrl: string,
    private readonly securityInjector: ConfigurableSecurityInjector,
  ) {}

  public async execute<T>(execution: AuthenticatedExecution<T>): Promise<T> {
    if (!execution.protectedEndpoint || this.config.strategy === 'none') {
      return execution.run({});
    }
    /*
      根据不同安全策略执行不同的认证逻辑，最终都会调用 runWithCredential 注入认证信息
      这里体现了adapter 适配器模式这种设计模式
    */ 
    switch (this.config.strategy) {
      case 'bearer':
        return this.executeWithOptionalBearer(execution);
      case 'session':
        return this.executeWithSession(execution, true);
      case 'apiKey':
        return this.executeWithApiKey(execution);
      case 'auto':
        return this.executeAuto(execution);
    }
  }

  private async executeAuto<T>(execution: AuthenticatedExecution<T>): Promise<T> {
    try {
      return await this.executeWithOptionalBearer(execution);
    } catch (error) {
      if (!isAuthFailure(error) || !this.hasSessionConfiguration()) throw error;
      const status = getAuthFailureStatus(error);
      console.warn(
        `[auth-adapter] Bearer 认证返回 HTTP ${status}，auto 策略降级为 session。`,
      );
      return this.executeWithSession(execution, true);
    }
  }

  private async executeWithOptionalBearer<T>(
    execution: AuthenticatedExecution<T>,
  ): Promise<T> {
    const token = this.config.options.tokenSource === 'config'
      ? this.config.options.token
      : execution.requestToken;
    if (!token) {
      console.warn('[auth-adapter] Bearer 策略未取得 Token，本次请求不注入认证信息。');
      return execution.run({});
    }
    return this.runWithCredential({
      kind: 'bearer',
      token,
      headerName: this.config.options.headerName ?? 'Authorization',
      prefix: this.config.options.prefix,
    }, execution.run);
  }

  private async executeWithApiKey<T>(execution: AuthenticatedExecution<T>): Promise<T> {
    const apiKey = this.config.options.apiKey;
    if (!apiKey) throw new Error('apiKey 策略缺少 auth.options.apiKey。');
    return this.runWithCredential({
      kind: 'apiKey',
      apiKey,
      headerName: this.config.options.headerName ?? 'X-API-Key',
    }, execution.run);
  }

  private async executeWithSession<T>(
    execution: AuthenticatedExecution<T>,
    allowRefresh: boolean,
  ): Promise<T> {
    await this.ensureSession();
    const cookieHeader = this.cookieJar.toRequestHeader();
    try {
      return await this.runWithCredential(
        { kind: 'session', cookieHeader },
        execution.run,
      );
    } catch (error) {
      if (!allowRefresh || !isAuthFailure(error)) throw error;
      console.warn(
        `[auth-adapter] Session 认证返回 HTTP ${getAuthFailureStatus(error)}，清理 Cookie 并重新登录一次。`,
      );
      this.cookieJar.clear();
      await this.ensureSession();
      return this.executeWithSession(execution, false);
    }
  }

  private async runWithCredential<T>(
    credential: AuthCredential,
    run: (options: ToolAuthOptions) => Promise<T>,
  ): Promise<T> {
    /*
      credential 是真实的 JWT，为了隔离 Agent 泄露隐私的问题，将真实的 JWT 明文加密成密文
      Map<UUID, JWT>，然后传入 Agentic-OpenAPI-Parser，Parser 只看到 UUID不会泄露 JWT
      这样就实现了安全的凭证注入，Parser 在调用工具时，会通过 UUID 找到 Map 中对应的 JWT，并注入到请求头中
      由于底层实现是 Map 临时存储，因此不存在密钥等概念，具体实现为 line 41
    */
    const handle = this.securityInjector.register(credential);
    try {
      return await run({
        accessToken: handle,
        authType: DynamicProviderAuthType.BEARER,
      });
    } finally {
      this.securityInjector.release(handle);
    }
  }

  private hasSessionConfiguration(): boolean {
    const credentials = this.config.options.loginCredentials;
    return Boolean(
      this.config.options.loginEndpoint
      && credentials
      && Object.keys(credentials).length > 0,
    );
  }

  private async ensureSession(): Promise<void> {
    if (this.cookieJar.has(this.config.options.sessionCookieName)) return;
    if (!this.hasSessionConfiguration()) {
      throw new Error(
        'Session 认证不可用：请配置 auth.options.loginEndpoint 和 loginCredentials。',
      );
    }
    if (!this.pendingSessionLogin) {
      this.pendingSessionLogin = this.loginForSession().finally(() => {
        this.pendingSessionLogin = undefined;
      });
    }
    await this.pendingSessionLogin;
  }

  private async loginForSession(): Promise<void> {
    const options = this.config.options;
    const endpoint = options.loginEndpoint;
    const credentials = options.loginCredentials;
    if (!endpoint || !credentials) {
      throw new Error('Session 登录配置不完整。');
    }

    const targetUrl = new URL(joinUrl(this.serverBaseUrl, endpoint));
    const request: RequestInit = {
      method: options.loginMethod,
      headers: { Accept: 'application/json' },
      redirect: 'manual',
      signal: AbortSignal.timeout(this.config.requestTimeoutMs),
    };

    if (options.loginMethod === 'GET') {
      for (const [key, value] of Object.entries(credentials)) {
        targetUrl.searchParams.set(key, value);
      }
    } else if (options.loginContentType === 'form') {
      request.headers = {
        ...request.headers,
        'Content-Type': 'application/x-www-form-urlencoded',
      };
      request.body = new URLSearchParams(credentials).toString();
    } else {
      request.headers = { ...request.headers, 'Content-Type': 'application/json' };
      request.body = JSON.stringify(credentials);
    }

    console.log(
      `[auth-adapter] 正在建立 Session：${options.loginMethod} ${targetUrl.origin}${targetUrl.pathname}`,
    );
    const response = await fetch(targetUrl, request);
    this.cookieJar.updateFromResponse(response.headers);

    if (!this.cookieJar.has(options.sessionCookieName)) {
      throw new Error(
        `Session 登录未返回 Cookie “${options.sessionCookieName}”（HTTP ${response.status}）。`,
      );
    }
    console.log(`[auth-adapter] Session 已建立，Cookie Jar 已更新（HTTP ${response.status}）。`);
  }
}
