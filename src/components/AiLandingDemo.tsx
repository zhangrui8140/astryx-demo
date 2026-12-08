'use client';

import {useRef, useState, type ChangeEvent, type CSSProperties} from 'react';
import {Layout, LayoutContent, VStack, HStack} from '@astryxdesign/core/Layout';
import {Text, Heading} from '@astryxdesign/core/Text';
import {
  ChatComposer,
  ChatComposerDrawer,
  ChatComposerInput,
  type ChatComposerInputHandle,
} from '@astryxdesign/core/Chat';
import {ToggleButton, ToggleButtonGroup} from '@astryxdesign/core/ToggleButton';
import {Token} from '@astryxdesign/core/Token';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {Grid} from '@astryxdesign/core/Grid';
import {Icon} from '@astryxdesign/core/Icon';
import {Button} from '@astryxdesign/core/Button';
import {Banner} from '@astryxdesign/core/Banner';
import {Link} from '@astryxdesign/core/Link';
import {DropdownMenu} from '@astryxdesign/core/DropdownMenu';
import {
  SparklesIcon,
  PencilSquareIcon,
  CodeBracketIcon,
  MagnifyingGlassIcon,
  LightBulbIcon,
  PaperClipIcon,
  GlobeAltIcon,
} from '@heroicons/react/24/outline';
import {composerTriggers} from '../data/composerTriggers';
import type {AttachmentContext} from '../types/chat';

const pageStyle: CSSProperties = {minHeight: '100%'};
const composerInput: CSSProperties = {minHeight: 88};
const categories: CSSProperties = {paddingInline: 'var(--spacing-1)'};
const hiddenFileInput: CSSProperties = {display: 'none'};

const CATEGORY_SUGGESTIONS: Record<
  string,
  Array<{heading: string; body: string; prompt: string}>
> = {
  prototype: [
    {
      heading: '生成一个交互式网页卡片',
      body: '自动生成单文件 HTML，在右侧 Artifact 面板实时预览',
      prompt:
        '帮我制作一个极简暖色调的在线待办看板网页（单文件 HTML），支持添加、勾选和筛选任务，放到 Artifact 里方便预览。',
    },
    {
      heading: '设计一个数据可视化仪表盘',
      body: '带统计指标与 SVG 图表卡片的响应式页面',
      prompt:
        '用单文件 HTML + 内联 SVG 帮我设计一个清爽的产品周报数据面板，包含留存率曲线和关键指标卡。',
    },
  ],
  coding: [
    {
      heading: '编写 TypeScript 工具函数与单测',
      body: '输出带边界处理与完整类型定义的代码模块',
      prompt:
        '请用 TypeScript 写一个支持并发限制和失败重试的异步任务队列类，并给出关键测试用例。',
    },
    {
      heading: '排查并重构复杂函数',
      body: '分析潜在竞态条件、内存泄漏与性能优化建议',
      prompt:
        '请帮我总结前端 React 应用中常见的 useEffect 竞态条件与内存泄漏场景，并给出优雅的修复模板。',
    },
  ],
  analysis: [
    {
      heading: '上传文件并提炼核心结论',
      body: '点击左下角回形针上传本地 .md / .ts / .json 文件',
      prompt:
        '请帮我分析这份文档的核心目标、潜在风险以及下一步可落地的行动清单。',
    },
    {
      heading: '输出技术选型对比方案',
      body: '按维度对比优缺点并生成结构化 Markdown 文档',
      prompt:
        '请对比 Next.js App Router 与纯静态 SPA 在 AI 工具类产品中的适用场景，生成一份结构化决策文档。',
    },
  ],
  writing: [
    {
      heading: '撰写产品发布更新日志',
      body: '清晰可读、面向用户的 Release Notes',
      prompt:
        '帮我把「上线流式对话、Artifact 实时预览、自定义 OpenAI 接口配置」这三项更新，写成一段克制优雅的产品更新公告。',
    },
    {
      heading: '润色结构化工作汇报',
      body: '把零散要点整理成重点突出的周报摘要',
      prompt:
        '请帮我把本周的进展整理成一份结构清晰、重点突出的周报模板（包含已完成、进行中与风险同步）。',
    },
  ],
};

const CATEGORIES = [
  {key: 'prototype', label: '网页原型', icon: GlobeAltIcon},
  {key: 'coding', label: '写代码', icon: CodeBracketIcon},
  {key: 'analysis', label: '分析文档', icon: MagnifyingGlassIcon},
  {key: 'writing', label: '润色写作', icon: PencilSquareIcon},
] as const;

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 6) return '夜深了';
  if (hour < 12) return '早上好';
  if (hour < 18) return '下午好';
  return '晚上好';
}

export async function readUploadedFiles(
  files: FileList | File[],
): Promise<AttachmentContext[]> {
  const list = Array.from(files);
  const results: AttachmentContext[] = [];
  for (const file of list) {
    try {
      const text = await file.text();
      results.push({
        name: file.name,
        content: text.slice(0, 24000),
        size: file.size,
      });
    } catch {
      // Skip unreadable binary files gracefully
    }
  }
  return results;
}

type AiLandingDemoProps = {
  models: string[];
  selectedModel: string;
  onSelectModel: (model: string) => void;
  enableThinking: boolean;
  onToggleThinking: () => void;
  isApiReady: boolean;
  onStartConversation: (
    prompt: string,
    attachments: AttachmentContext[],
  ) => void;
};

export function AiLandingDemo({
  models,
  selectedModel,
  onSelectModel,
  enableThinking,
  onToggleThinking,
  isApiReady,
  onStartConversation,
}: AiLandingDemoProps) {
  const [category, setCategory] = useState<string | null>('prototype');
  const [attachments, setAttachments] = useState<AttachmentContext[]>([]);
  const composerInputRef = useRef<ChatComposerInputHandle>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const suggestions = category ? CATEGORY_SUGGESTIONS[category] : null;

  const applySuggestion = (prompt: string) => {
    const input = composerInputRef.current;
    if (!input) return;
    input.focus();
    if (document.activeElement) {
      window.getSelection()?.selectAllChildren(document.activeElement);
    }
    input.insertText(prompt);
  };

  const handleFilesSelected = async (files: FileList | File[]) => {
    const parsed = await readUploadedFiles(files);
    if (parsed.length === 0) return;
    setAttachments(prev => {
      const existingNames = new Set(prev.map(p => p.name));
      return [...prev, ...parsed.filter(p => !existingNames.has(p.name))];
    });
  };

  const handleFileInputChange = async (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      await handleFilesSelected(e.target.files);
      e.target.value = '';
    }
  };

  return (
    <Layout
      height="fill"
      contentWidth={740}
      padding={6}
      content={
        <LayoutContent>
          <VStack gap={6} vAlign="center" style={pageStyle}>
            <VStack gap={2} hAlign="center">
              <HStack gap={2} vAlign="center">
                <Icon icon={SparklesIcon} size="lg" color="accent" />
                <Heading level={1}>
                  {getGreeting()}，Rui
                </Heading>
              </HStack>
              <Text type="body" color="secondary">
                今天想一起构思、编写代码还是整理文档？
              </Text>
            </VStack>

            {!isApiReady && (
              <Banner
                status="info"
                title="尚未配置模型 API Key"
                description="请先前往设置页填入你的 OpenAI 兼容接口（支持 OpenAI / DeepSeek / OpenRouter / 本地 Ollama）与 Key。"
                endContent={
                  <Link href="/settings" type="body">
                    去配置 →
                  </Link>
                }
              />
            )}

            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".txt,.md,.json,.ts,.tsx,.js,.jsx,.py,.css,.html,.csv,.yml,.yaml,.sql"
              style={hiddenFileInput}
              onChange={handleFileInputChange}
            />

            <ChatComposer
              onSubmit={prompt => {
                onStartConversation(prompt, attachments);
                setAttachments([]);
              }}
              placeholder="给 Claude 发送消息…（支持拖拽或上传代码/文档作为上下文）"
              input={
                <ChatComposerInput
                  handleRef={composerInputRef}
                  triggers={composerTriggers}
                  style={composerInput}
                  onFiles={files => {
                    void handleFilesSelected(files);
                  }}
                />
              }
              drawer={
                attachments.length > 0 ? (
                  <ChatComposerDrawer count={attachments.length}>
                    {attachments.map(item => (
                      <Token
                        key={item.name}
                        label={item.name}
                        onRemove={() =>
                          setAttachments(prev =>
                            prev.filter(n => n.name !== item.name),
                          )
                        }
                      />
                    ))}
                  </ChatComposerDrawer>
                ) : undefined
              }
              headerActions={
                <HStack gap={1} vAlign="center">
                  <Button
                    label="上传参考文件"
                    variant="ghost"
                    size="sm"
                    icon={<Icon icon={PaperClipIcon} size="sm" />}
                    isIconOnly
                    tooltip="上传文本/代码文件作为上下文"
                    onClick={() => fileInputRef.current?.click()}
                  />
                  <Button
                    label={enableThinking ? '思考展开：开' : '思考展开：关'}
                    variant={enableThinking ? 'secondary' : 'ghost'}
                    size="sm"
                    icon={<Icon icon={LightBulbIcon} size="sm" />}
                    onClick={onToggleThinking}
                  />
                </HStack>
              }
              footerActions={
                <DropdownMenu
                  button={{
                    label: selectedModel,
                    variant: 'ghost',
                    size: 'sm',
                  }}
                  items={[
                    ...models.map(model => ({
                      label:
                        model === selectedModel ? `${model} ✓` : model,
                      onClick: () => onSelectModel(model),
                    })),
                    {type: 'divider'},
                    {
                      label: '前往设置管理模型…',
                      href: '/settings',
                    },
                  ]}
                />
              }
            />

            <VStack gap={4} style={categories}>
              <HStack hAlign="center">
                <ToggleButtonGroup
                  label="任务场景"
                  value={category}
                  onChange={setCategory}
                  size="md">
                  {CATEGORIES.map(cat => (
                    <ToggleButton
                      key={cat.key}
                      value={cat.key}
                      label={cat.label}
                      icon={<Icon icon={cat.icon} size="sm" />}
                    />
                  ))}
                </ToggleButtonGroup>
              </HStack>

              {suggestions && (
                <Grid columns={{minWidth: 280}} gap={3}>
                  {suggestions.map(suggestion => (
                    <ClickableCard
                      key={suggestion.heading}
                      label={suggestion.heading}
                      variant="muted"
                      padding={3}
                      onClick={() => applySuggestion(suggestion.prompt)}>
                      <VStack gap={0.5}>
                        <Heading level={4}>{suggestion.heading}</Heading>
                        <Text type="body" color="secondary" size="xsm">
                          {suggestion.body}
                        </Text>
                      </VStack>
                    </ClickableCard>
                  ))}
                </Grid>
              )}
            </VStack>
          </VStack>
        </LayoutContent>
      }
    />
  );
}
