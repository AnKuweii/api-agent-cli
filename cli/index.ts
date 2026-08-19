#!/usr/bin/env node

import { cp, mkdir, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

function printHelp(): void {
  console.log(`
api-agent-cli - 零代码 OpenAPI Agent 项目生成器

用法：
  api-agent-cli init <项目目录>

示例：
  api-agent-cli init my-api-agent
`);
}

function findTemplatesDirectory(): string {
  const currentFile = fileURLToPath(import.meta.url);
  const candidates = [
    resolve(dirname(currentFile), '../templates'),
    resolve(dirname(currentFile), '../../templates'),
    resolve(process.cwd(), 'templates'),
  ];
  const match = candidates.find((candidate) => existsSync(candidate));
  if (!match) {
    throw new Error('CLI 安装不完整：未找到 templates 目录。请重新安装 api-agent-cli。');
  }
  return match;
}

async function initializeProject(targetArgument: string): Promise<void> {
  const targetDirectory = resolve(process.cwd(), targetArgument);
  if (existsSync(targetDirectory)) {
    const entries = await readdir(targetDirectory);
    const detail = entries.length > 0 ? '且目录非空' : '';
    throw new Error(`目标目录已存在${detail}：${targetDirectory}\n请使用一个新的目录名。`);
  }

  const templatesDirectory = findTemplatesDirectory();
  const excludedTemplateEntries = new Set([
    '.env',
    '.git',
    'dist',
    'dist-test',
    'node_modules',
    'tests',
    'tsconfig.test.json',
  ]);
  console.log(`[init] 正在创建项目：${targetDirectory}`);
  await mkdir(dirname(targetDirectory), { recursive: true });

  try {
    await cp(templatesDirectory, targetDirectory, {
      recursive: true,
      errorOnExist: true,
      force: false,
      filter: (source) => {
        const relativePath = relative(templatesDirectory, source);
        if (!relativePath) return true;
        return !relativePath
          .split(sep)
          .some((entry) => excludedTemplateEntries.has(entry) || entry.endsWith('.log'));
      },
    });
  } catch (error) {
    throw new Error(
      `复制项目模板失败：${error instanceof Error ? error.message : String(error)}`,
    );
  }

  console.log(`
项目创建成功！

下一步：
  cd ${targetArgument}
  npm install
  如需使用 AI 对话，复制 .env.example 为 .env 并填写 LLM API Key
  编辑 agent.config.yaml
  替换 openapi.yaml
  npm start
`);
}

async function main(): Promise<void> {
  const [command, target] = process.argv.slice(2);
  if (command === '--help' || command === '-h' || !command) {
    printHelp();
    return;
  }
  if (command !== 'init') {
    throw new Error(`未知命令：${command}\n运行 api-agent-cli --help 查看帮助。`);
  }
  if (!target) {
    throw new Error('缺少项目目录。用法：api-agent-cli init <项目目录>');
  }
  await initializeProject(target);
}

main().catch((error: unknown) => {
  console.error(`\n[api-agent-cli] ${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
