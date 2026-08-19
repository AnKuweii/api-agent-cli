import type { Message } from '@ai-sdk/react';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH';

export interface AuthFlowConfig {
  endpoint: string;
  method: HttpMethod;
  requestMapping: Record<string, string>;
  responseTokenPath?: string;
}

export interface PublicAgentConfig {
  auth: {
    storageNamespace: string;
    login: AuthFlowConfig;
    registration?: AuthFlowConfig;
  };
  server: {
    baseUrl: string;
  };
  frontend: {
    appName: string;
  };
}

export interface StoredUser {
  displayName: string;
  email?: string;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
}
