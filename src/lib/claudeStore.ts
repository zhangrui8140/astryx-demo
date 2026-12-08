import type {ApiSettings, ConversationSession} from '../types/chat';

export const SESSIONS_STORAGE_KEY = 'claude-studio:sessions:v1';
export const API_SETTINGS_STORAGE_KEY = 'claude-studio:api-settings:v1';

export const DEFAULT_API_SETTINGS: ApiSettings = {
  baseUrl: '',
  apiKey: '',
  defaultModel: '',
  models: [
    'gpt-4o-mini',
    'gpt-4o',
    'deepseek-chat',
    'deepseek-reasoner',
    'claude-sonnet-4-5',
  ],
  systemPrompt:
    '你是 Claude，一个严谨、有条理且乐于协作的 AI 助手。请使用清晰自然的中文（或跟随用户的语言）作答。',
  enableArtifactPrompt: true,
};

export const ARTIFACT_SYSTEM_INSTRUCTION = `
当用户要求编写完整网页（HTML/CSS/JS）、SVG 图形、独立 React 组件或较长结构化文档时，优先将完整产物包裹在如下标签中以便右侧预览面板直接渲染：
<antArtifact identifier="唯一短ID" type="text/html" title="简短中文标题">
...完整代码或内容...
</antArtifact>
对于普通对话或简短代码片段，直接使用常规 Markdown 回复即可。`;

export const API_PRESETS = [
  {
    label: 'OpenAI 官方',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    models: ['gpt-4o-mini', 'gpt-4o', 'o3-mini'],
  },
  {
    label: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
    models: ['deepseek-chat', 'deepseek-reasoner'],
  },
  {
    label: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'anthropic/claude-sonnet-4.5',
    models: [
      'anthropic/claude-sonnet-4.5',
      'openai/gpt-4o-mini',
      'deepseek/deepseek-r1',
    ],
  },
  {
    label: '本地 Ollama',
    baseUrl: 'http://127.0.0.1:11434/v1',
    defaultModel: 'qwen2.5:7b',
    models: ['qwen2.5:7b', 'deepseek-r1:7b', 'llama3.2'],
  },
] as const;

export function loadApiSettings(): ApiSettings {
  if (typeof window === 'undefined') {
    return DEFAULT_API_SETTINGS;
  }
  try {
    const raw = window.localStorage.getItem(API_SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_API_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<ApiSettings>;
    return {
      ...DEFAULT_API_SETTINGS,
      ...parsed,
      models:
        Array.isArray(parsed.models) && parsed.models.length > 0
          ? parsed.models
          : DEFAULT_API_SETTINGS.models,
    };
  } catch {
    return DEFAULT_API_SETTINGS;
  }
}

export function saveApiSettings(settings: ApiSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      API_SETTINGS_STORAGE_KEY,
      JSON.stringify(settings),
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSessions(
  fallback: ConversationSession[],
): ConversationSession[] {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(SESSIONS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as ConversationSession[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function saveSessions(sessions: ConversationSession[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
  } catch {
    // Ignore storage quota errors
  }
}
