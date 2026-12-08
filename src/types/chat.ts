export type ToolCallEntry = {
  key?: string;
  name: string;
  target?: string;
  status?: 'pending' | 'running' | 'complete' | 'error';
  duration?: string;
  node?: string;
  additions?: number;
  deletions?: number;
};

export type AttachmentContext = {
  name: string;
  content: string;
  size: number;
};

export type ChatBlock =
  | {type: 'text'; content: string}
  | {type: 'markdown'; content: string}
  | {type: 'code'; title: string; language: string; code: string}
  | {type: 'tools'; calls: ToolCallEntry[]; defaultIsExpanded?: boolean}
  | {type: 'artifact'; artifactId: string};

export type ChatTurn = {
  id: string;
  sender: 'user' | 'assistant';
  timestamp: string;
  model?: string;
  tokens?: string[];
  attachments?: AttachmentContext[];
  thinking?: string;
  thinkingDurationMs?: number;
  isThinking?: boolean;
  isStreaming?: boolean;
  error?: string;
  blocks: ChatBlock[];
  status?: 'delivered' | 'read';
  footer?: string;
};

export type ArtifactKind = 'html' | 'markdown' | 'code';

export type ArtifactDoc = {
  id: string;
  title: string;
  kind: ArtifactKind;
  language: string;
  subtitle: string;
  contentV2: string;
  contentV1: string;
};

export type ConversationSession = {
  id: string;
  title: string;
  updatedAt: string;
  isStarred?: boolean;
  model: string;
  group: 'Active' | 'Templates';
  status: 'success' | 'accent' | 'warning' | 'neutral';
  statusLabel: string;
  dividerLabel: string;
  artifacts: ArtifactDoc[];
  activeArtifactId?: string;
  turns: ChatTurn[];
};

export type ApiSettings = {
  baseUrl: string;
  apiKey: string;
  defaultModel: string;
  models: string[];
  systemPrompt: string;
  enableArtifactPrompt: boolean;
};

export type ServerApiStatus = {
  hasServerKey: boolean;
  serverBaseUrl: string;
  serverDefaultModel: string;
  serverModels: string[];
};
