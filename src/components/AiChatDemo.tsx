'use client';

import {useRef, useState, type ChangeEvent, type CSSProperties} from 'react';
import {
  HStack,
  VStack,
  StackItem,
  Layout,
  LayoutContent,
} from '@astryxdesign/core/Layout';
import {Text, Heading} from '@astryxdesign/core/Text';
import {
  ChatComposer,
  ChatComposerDrawer,
  ChatComposerInput,
  ChatLayout,
  ChatMessage,
  ChatMessageBubble,
  ChatMessageList,
  ChatMessageMetadata,
  ChatSystemMessage,
  ChatTokenizedText,
  ChatToolCalls,
  type ChatComposerInputHandle,
} from '@astryxdesign/core/Chat';
import {Avatar} from '@astryxdesign/core/Avatar';
import {Badge} from '@astryxdesign/core/Badge';
import {Banner} from '@astryxdesign/core/Banner';
import {Card} from '@astryxdesign/core/Card';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {Collapsible} from '@astryxdesign/core/Collapsible';
import {Section} from '@astryxdesign/core/Section';
import {Markdown} from '@astryxdesign/core/Markdown';
import {CodeBlock} from '@astryxdesign/core/CodeBlock';
import {Timestamp} from '@astryxdesign/core/Timestamp';
import {Token} from '@astryxdesign/core/Token';
import {Button} from '@astryxdesign/core/Button';
import {Icon} from '@astryxdesign/core/Icon';
import {Link} from '@astryxdesign/core/Link';
import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog';
import {DropdownMenu} from '@astryxdesign/core/DropdownMenu';
import {MoreMenu} from '@astryxdesign/core/MoreMenu';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl';
import {Toolbar} from '@astryxdesign/core/Toolbar';
import {useResizable, ResizeHandle} from '@astryxdesign/core/Resizable';
import {
  DocumentTextIcon,
  ClipboardDocumentIcon,
  CheckIcon,
  PaperClipIcon,
  XMarkIcon,
  ChevronRightIcon,
  LightBulbIcon,
  ArrowPathIcon,
  ArrowDownTrayIcon,
  StarIcon,
  CodeBracketIcon,
} from '@heroicons/react/24/outline';
import {StarIcon as StarSolidIcon} from '@heroicons/react/24/solid';
import {composerTriggers, MENTION_TOKENS} from '../data/composerTriggers';
import {readUploadedFiles} from './AiLandingDemo';
import type {
  ArtifactDoc,
  AttachmentContext,
  ConversationSession,
} from '../types/chat';

// Below this width the split-pane collapses to a single chat column.
const MOBILE_MAX_WIDTH = 767;

const root: CSSProperties = {
  height: '100%',
  width: '100%',
  containerType: 'inline-size',
  containerName: 'artifact',
};
const chatColumn: CSSProperties = {
  flex: 1,
  width: '100%',
  minWidth: 0,
  height: '100%',
};
const chatLayout: CSSProperties = {
  flex: 1,
  minHeight: 0,
};
const artifactScroll: CSSProperties = {
  flex: 1,
  overflowY: 'auto',
};
const articleBody: CSSProperties = {
  maxWidth: 720,
  marginInline: 'auto',
};
const iframeStyle: CSSProperties = {
  width: '100%',
  height: '100%',
  minHeight: 480,
  border: 'none',
  backgroundColor: 'var(--color-background-card)',
};
const hiddenFileInput: CSSProperties = {
  display: 'none',
};
const thinkingContentStyle: CSSProperties = {
  whiteSpace: 'pre-wrap',
};

const artifactPanelWidthVar = (size: number | string): CSSProperties =>
  ({
    '--artifact-panel-width': typeof size === 'number' ? `${size}px` : size,
  }) as CSSProperties;

const AI_CHAT_CSS = `
.ai-chat-resize-handle {
  display: flex;
}
.ai-chat-artifact-panel {
  overflow: hidden;
  display: flex;
  flex-direction: column;
  width: var(--artifact-panel-width);
  flex-shrink: 0;
}
@container artifact (max-width: ${MOBILE_MAX_WIDTH}px) {
  .ai-chat-resize-handle {
    display: none;
  }
  .ai-chat-artifact-panel {
    display: none;
    width: 100%;
    flex-shrink: 1;
  }
}
`;

function ArtifactActions({
  version,
  onVersionChange,
  viewMode,
  onViewModeChange,
  canPreview,
  copied,
  onCopy,
  onDownload,
  onClose,
}: {
  version: 'v2' | 'v1';
  onVersionChange: (v: 'v2' | 'v1') => void;
  viewMode: 'preview' | 'code';
  onViewModeChange: (v: 'preview' | 'code') => void;
  canPreview: boolean;
  copied: boolean;
  onCopy: () => void;
  onDownload: () => void;
  onClose?: () => void;
}) {
  return (
    <HStack gap={1} vAlign="center">
      {canPreview && (
        <SegmentedControl
          label="视图模式"
          size="sm"
          value={viewMode}
          onChange={v => onViewModeChange(v as 'preview' | 'code')}>
          <SegmentedControlItem value="preview" label="预览" />
          <SegmentedControlItem value="code" label="代码" />
        </SegmentedControl>
      )}
      <DropdownMenu
        button={{
          label: version,
          variant: 'ghost',
          size: 'sm',
        }}
        items={[
          {label: 'v2 (最新)', onClick: () => onVersionChange('v2')},
          {label: 'v1 (上一版)', onClick: () => onVersionChange('v1')},
        ]}
      />
      <Button
        label={copied ? '已复制' : '复制内容'}
        variant="ghost"
        size="sm"
        icon={
          <Icon icon={copied ? CheckIcon : ClipboardDocumentIcon} size="sm" />
        }
        isIconOnly
        tooltip="复制源码"
        onClick={onCopy}
      />
      <Button
        label="下载文件"
        variant="ghost"
        size="sm"
        icon={<Icon icon={ArrowDownTrayIcon} size="sm" />}
        isIconOnly
        tooltip="下载为文件"
        onClick={onDownload}
      />
      {onClose != null && (
        <Button
          label="关闭面板"
          variant="ghost"
          size="sm"
          icon={<Icon icon={XMarkIcon} size="sm" />}
          isIconOnly
          onClick={onClose}
        />
      )}
    </HStack>
  );
}

function MobileArtifactActions({
  version,
  onVersionChange,
  onCopy,
  onDownload,
}: {
  version: 'v2' | 'v1';
  onVersionChange: (v: 'v2' | 'v1') => void;
  onCopy: () => void;
  onDownload: () => void;
}) {
  return (
    <MoreMenu
      label="产物操作"
      size="sm"
      items={[
        {
          type: 'section',
          title: '版本',
          items: [
            {
              label: version === 'v2' ? 'v2 (最新) ✓' : 'v2 (最新)',
              onClick: () => onVersionChange('v2'),
            },
            {
              label: version === 'v1' ? 'v1 ✓' : 'v1',
              onClick: () => onVersionChange('v1'),
            },
          ],
        },
        {type: 'divider'},
        {label: '复制内容', icon: ClipboardDocumentIcon, onClick: onCopy},
        {label: '下载文件', icon: ArrowDownTrayIcon, onClick: onDownload},
      ]}
    />
  );
}

function ArtifactBody({
  artifact,
  version,
  viewMode,
}: {
  artifact: ArtifactDoc;
  version: 'v2' | 'v1';
  viewMode: 'preview' | 'code';
}) {
  const content = version === 'v2' ? artifact.contentV2 : artifact.contentV1;

  if (viewMode === 'preview' && artifact.kind === 'html') {
    return (
      <Section variant="transparent" padding={0} style={artifactScroll}>
        <iframe
          title={artifact.title}
          srcDoc={content}
          sandbox="allow-scripts"
          style={iframeStyle}
        />
      </Section>
    );
  }

  if (viewMode === 'preview' && artifact.kind === 'markdown') {
    return (
      <Section variant="transparent" style={artifactScroll}>
        <VStack gap={2} style={articleBody}>
          <Heading level={2}>{artifact.title}</Heading>
          <Markdown>{content}</Markdown>
        </VStack>
      </Section>
    );
  }

  return (
    <Section variant="transparent" style={artifactScroll}>
      <CodeBlock
        title={artifact.title}
        language={artifact.language || 'text'}
        code={content}
      />
    </Section>
  );
}

function ArtifactCard({
  artifact,
  onOpen,
}: {
  artifact: ArtifactDoc;
  onOpen: () => void;
}) {
  return (
    <ClickableCard
      label={`打开 ${artifact.title}`}
      onClick={onOpen}
      variant="muted"
      padding={3}
      maxWidth={380}>
      <HStack gap={3} vAlign="center" width="100%">
        <Icon
          icon={artifact.kind === 'code' ? CodeBracketIcon : DocumentTextIcon}
          size="md"
          color="accent"
        />
        <StackItem size="fill">
          <VStack gap={0}>
            <Text type="label" weight="semibold">
              {artifact.title}
            </Text>
            <Text type="supporting" color="secondary">
              {artifact.subtitle} · 点击在右侧预览
            </Text>
          </VStack>
        </StackItem>
        <Icon icon={ChevronRightIcon} size="sm" color="secondary" />
      </HStack>
    </ClickableCard>
  );
}

type AiChatDemoProps = {
  session: ConversationSession;
  models: string[];
  selectedModel: string;
  onSelectModel: (model: string) => void;
  enableThinking: boolean;
  onToggleThinking: () => void;
  isGenerating: boolean;
  isApiReady: boolean;
  onToggleStar: () => void;
  onSelectArtifact: (artifactId: string) => void;
  onSendMessage: (
    text: string,
    attachments: AttachmentContext[],
  ) => void;
  onRegenerateLast: () => void;
  onStopGeneration: () => void;
};

export function AiChatDemo({
  session,
  models,
  selectedModel,
  onSelectModel,
  enableThinking,
  onToggleThinking,
  isGenerating,
  isApiReady,
  onToggleStar,
  onSelectArtifact,
  onSendMessage,
  onRegenerateLast,
  onStopGeneration,
}: AiChatDemoProps) {
  const [attachments, setAttachments] = useState<AttachmentContext[]>([]);
  const [artifactVersion, setArtifactVersion] = useState<'v2' | 'v1'>('v2');
  const [artifactViewMode, setArtifactViewMode] = useState<'preview' | 'code'>(
    'preview',
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedArtifact, setCopiedArtifact] = useState(false);
  const [isArtifactDialogOpen, setIsArtifactDialogOpen] = useState(false);
  const [isArtifactOpen, setIsArtifactOpen] = useState(
    session.artifacts.length > 0,
  );
  const rootRef = useRef<HTMLElement>(null);
  const composerInputRef = useRef<ChatComposerInputHandle>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeArtifact =
    session.artifacts.find(a => a.id === session.activeArtifactId) ??
    session.artifacts[0] ??
    null;

  const canPreviewArtifact =
    activeArtifact != null &&
    (activeArtifact.kind === 'html' || activeArtifact.kind === 'markdown');

  const effectiveViewMode: 'preview' | 'code' = canPreviewArtifact
    ? artifactViewMode
    : 'code';

  const artifactResize = useResizable({
    defaultSize: 480,
    minSize: 340,
    maxSize: 780,
    autoSaveId: 'claude-studio-artifact-panel',
  });

  const openArtifact = (artifactId?: string) => {
    if (artifactId) {
      onSelectArtifact(artifactId);
    }
    const width = rootRef.current?.offsetWidth ?? Infinity;
    if (width <= MOBILE_MAX_WIDTH) {
      setIsArtifactDialogOpen(true);
    } else {
      setIsArtifactOpen(true);
    }
  };

  const handleCopyArtifact = async () => {
    if (!activeArtifact) return;
    const content =
      artifactVersion === 'v2'
        ? activeArtifact.contentV2
        : activeArtifact.contentV1;
    try {
      await navigator.clipboard.writeText(content);
      setCopiedArtifact(true);
      setTimeout(() => setCopiedArtifact(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleDownloadArtifact = () => {
    if (!activeArtifact) return;
    const content =
      artifactVersion === 'v2'
        ? activeArtifact.contentV2
        : activeArtifact.contentV1;
    const ext =
      activeArtifact.kind === 'html'
        ? 'html'
        : activeArtifact.kind === 'markdown'
          ? 'md'
          : activeArtifact.language || 'txt';
    const blob = new Blob([content], {type: 'text/plain;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeArtifact.title}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyTurn = async (turnId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(turnId);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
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
    <VStack ref={rootRef} style={root}>
      <style>{AI_CHAT_CSS}</style>
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".txt,.md,.json,.ts,.tsx,.js,.jsx,.py,.css,.html,.csv,.yml,.yaml,.sql"
        style={hiddenFileInput}
        onChange={handleFileInputChange}
      />

      <Layout
        height="fill"
        content={
          <LayoutContent padding={0}>
            <HStack height="100%">
              <VStack style={chatColumn}>
                <Toolbar
                  label="会话操作栏"
                  dividers={['bottom']}
                  startContent={
                    <HStack gap={2} vAlign="center">
                      <Heading level={4}>{session.title}</Heading>
                      <Badge label={selectedModel} />
                    </HStack>
                  }
                  endContent={
                    <HStack gap={1} vAlign="center">
                      <Button
                        label={session.isStarred ? '取消收藏' : '收藏会话'}
                        variant="ghost"
                        size="sm"
                        isIconOnly
                        icon={
                          <Icon
                            icon={session.isStarred ? StarSolidIcon : StarIcon}
                            size="sm"
                            color={session.isStarred ? 'accent' : 'secondary'}
                          />
                        }
                        onClick={onToggleStar}
                      />
                      {activeArtifact && !isArtifactOpen && (
                        <Button
                          label="打开 Artifact"
                          variant="secondary"
                          size="sm"
                          icon={<Icon icon={DocumentTextIcon} size="sm" />}
                          onClick={() => openArtifact()}
                        />
                      )}
                    </HStack>
                  }
                />

                {!isApiReady && (
                  <Section variant="transparent" padding={3}>
                    <Banner
                      status="warning"
                      title="尚未配置真实模型 API Key"
                      description="配置 OpenAI 兼容接口（OpenAI / DeepSeek / OpenRouter / Ollama）后即可在此直接对话。"
                      endContent={
                        <Link href="/settings" type="body">
                          前往配置 →
                        </Link>
                      }
                    />
                  </Section>
                )}

                <ChatLayout
                  density="spacious"
                  style={chatLayout}
                  composer={
                    <ChatComposer
                      onSubmit={text => {
                        onSendMessage(text, attachments);
                        setAttachments([]);
                      }}
                      onStop={onStopGeneration}
                      isStopShown={isGenerating}
                      placeholder="继续向 Claude 提问…（Enter 发送，Shift+Enter 换行）"
                      input={
                        <ChatComposerInput
                          handleRef={composerInputRef}
                          triggers={composerTriggers}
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
                            label={
                              enableThinking ? '思考展开：开' : '思考展开：关'
                            }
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
                  }>
                  <ChatMessageList>
                    <ChatSystemMessage variant="divider">
                      {session.dividerLabel}
                    </ChatSystemMessage>

                    {session.turns.map((turn, turnIndex) => {
                      const isLastTurn =
                        turnIndex === session.turns.length - 1;
                      const copyableText = turn.blocks
                        .map(b =>
                          b.type === 'text' || b.type === 'markdown'
                            ? b.content
                            : b.type === 'code'
                              ? b.code
                              : '',
                        )
                        .filter(Boolean)
                        .join('\n\n');

                      return (
                        <ChatMessage
                          key={turn.id}
                          sender={turn.sender}
                          avatar={
                            turn.sender === 'assistant' ? (
                              <Avatar name="Claude" size="md" />
                            ) : undefined
                          }>
                          {turn.tokens && turn.tokens.length > 0 && (
                            <HStack gap={1} wrap="wrap">
                              {turn.tokens.map(tok => (
                                <Token key={tok} label={tok} />
                              ))}
                            </HStack>
                          )}

                          {turn.sender === 'assistant' && turn.thinking && (
                            <ChatMessageBubble variant="ghost" width="100%">
                              <Card variant="muted" padding={3}>
                                <Collapsible
                                  defaultIsOpen={
                                    enableThinking || Boolean(turn.isThinking)
                                  }
                                  chevronPosition="start"
                                  trigger={
                                    <HStack gap={2} vAlign="center">
                                      <Icon
                                        icon={LightBulbIcon}
                                        size="sm"
                                        color="accent"
                                      />
                                      <Text type="label" weight="semibold">
                                        {turn.isThinking
                                          ? '正在思考中…'
                                          : turn.thinkingDurationMs
                                            ? `已深度思考 ${(turn.thinkingDurationMs / 1000).toFixed(1)} 秒`
                                            : '思考过程'}
                                      </Text>
                                    </HStack>
                                  }>
                                  <Text
                                    type="supporting"
                                    color="secondary"
                                    style={thinkingContentStyle}>
                                    {turn.thinking}
                                  </Text>
                                </Collapsible>
                              </Card>
                            </ChatMessageBubble>
                          )}

                          {turn.error && (
                            <ChatMessageBubble variant="ghost" width="100%">
                              <Banner
                                status="error"
                                title="请求失败"
                                description={turn.error}
                                endContent={
                                  <Link href="/settings" type="body">
                                    检查 API 设置
                                  </Link>
                                }
                              />
                            </ChatMessageBubble>
                          )}

                          {turn.blocks.map((block, index) => {
                            const isLastBlock =
                              index === turn.blocks.length - 1;
                            const metadata = isLastBlock ? (
                              <ChatMessageMetadata
                                timestamp={
                                  <Timestamp
                                    value={turn.timestamp}
                                    format="time"
                                  />
                                }
                                status={turn.status}
                                footer={
                                  turn.sender === 'assistant' &&
                                  !turn.isStreaming ? (
                                    <HStack gap={2} vAlign="center">
                                      {turn.footer && (
                                        <Text
                                          type="supporting"
                                          color="secondary">
                                          {turn.footer}
                                        </Text>
                                      )}
                                      {copyableText && (
                                        <Button
                                          label={
                                            copiedId === turn.id
                                              ? '已复制'
                                              : '复制'
                                          }
                                          variant="ghost"
                                          size="sm"
                                          icon={
                                            <Icon
                                              icon={
                                                copiedId === turn.id
                                                  ? CheckIcon
                                                  : ClipboardDocumentIcon
                                              }
                                              size="sm"
                                            />
                                          }
                                          onClick={() =>
                                            void handleCopyTurn(
                                              turn.id,
                                              copyableText,
                                            )
                                          }
                                        />
                                      )}
                                      {isLastTurn && !isGenerating && (
                                        <Button
                                          label="重新生成"
                                          variant="ghost"
                                          size="sm"
                                          icon={
                                            <Icon
                                              icon={ArrowPathIcon}
                                              size="sm"
                                            />
                                          }
                                          onClick={onRegenerateLast}
                                        />
                                      )}
                                    </HStack>
                                  ) : turn.footer ? (
                                    <Text type="supporting" color="secondary">
                                      {turn.footer}
                                    </Text>
                                  ) : undefined
                                }
                              />
                            ) : undefined;

                            if (block.type === 'text') {
                              return (
                                <ChatMessageBubble
                                  key={index}
                                  variant={
                                    turn.sender === 'assistant'
                                      ? 'ghost'
                                      : undefined
                                  }
                                  metadata={metadata}>
                                  {turn.sender === 'user' ? (
                                    <ChatTokenizedText tokens={MENTION_TOKENS}>
                                      {block.content}
                                    </ChatTokenizedText>
                                  ) : (
                                    block.content
                                  )}
                                </ChatMessageBubble>
                              );
                            }

                            if (block.type === 'markdown') {
                              return (
                                <ChatMessageBubble
                                  key={index}
                                  variant="ghost"
                                  metadata={metadata}>
                                  <Markdown density="compact">
                                    {block.content}
                                  </Markdown>
                                </ChatMessageBubble>
                              );
                            }

                            if (block.type === 'code') {
                              return (
                                <ChatMessageBubble
                                  key={index}
                                  variant="ghost"
                                  metadata={metadata}>
                                  <CodeBlock
                                    title={block.title}
                                    language={block.language}
                                    code={block.code}
                                  />
                                </ChatMessageBubble>
                              );
                            }

                            if (block.type === 'tools') {
                              return (
                                <ChatToolCalls
                                  key={index}
                                  defaultIsExpanded={block.defaultIsExpanded}
                                  calls={block.calls}
                                />
                              );
                            }

                            const targetArtifact =
                              session.artifacts.find(
                                a => a.id === block.artifactId,
                              ) ?? activeArtifact;
                            if (!targetArtifact) return null;

                            return (
                              <ChatMessageBubble
                                key={index}
                                variant="ghost"
                                width="100%"
                                metadata={metadata}>
                                <ArtifactCard
                                  artifact={targetArtifact}
                                  onOpen={() => openArtifact(targetArtifact.id)}
                                />
                              </ChatMessageBubble>
                            );
                          })}
                        </ChatMessage>
                      );
                    })}
                  </ChatMessageList>
                </ChatLayout>
              </VStack>

              {isArtifactOpen && activeArtifact && (
                <>
                  <ResizeHandle
                    direction="horizontal"
                    resizable={artifactResize.props}
                    isReversed
                    pillPlacement="start"
                    hasDivider
                    label="调整 Artifact 面板宽度"
                    className="ai-chat-resize-handle"
                  />

                  <Card
                    variant="transparent"
                    height="100%"
                    className="ai-chat-artifact-panel"
                    style={artifactPanelWidthVar(artifactResize.size)}>
                    <Toolbar
                      label="Artifact 操作栏"
                      dividers={['bottom']}
                      startContent={
                        <HStack gap={2} vAlign="center">
                          <Icon
                            icon={DocumentTextIcon}
                            size="sm"
                            color="accent"
                          />
                          {session.artifacts.length > 1 ? (
                            <DropdownMenu
                              button={{
                                label: activeArtifact.title,
                                variant: 'ghost',
                                size: 'sm',
                              }}
                              items={session.artifacts.map(art => ({
                                label:
                                  art.id === activeArtifact.id
                                    ? `${art.title} ✓`
                                    : art.title,
                                onClick: () => onSelectArtifact(art.id),
                              }))}
                            />
                          ) : (
                            <VStack gap={0}>
                              <Text type="label" weight="semibold">
                                {activeArtifact.title}
                              </Text>
                              <Text type="supporting" color="secondary">
                                {activeArtifact.subtitle}
                              </Text>
                            </VStack>
                          )}
                        </HStack>
                      }
                      endContent={
                        <ArtifactActions
                          version={artifactVersion}
                          onVersionChange={setArtifactVersion}
                          viewMode={effectiveViewMode}
                          onViewModeChange={setArtifactViewMode}
                          canPreview={canPreviewArtifact}
                          copied={copiedArtifact}
                          onCopy={handleCopyArtifact}
                          onDownload={handleDownloadArtifact}
                          onClose={() => setIsArtifactOpen(false)}
                        />
                      }
                    />

                    <ArtifactBody
                      artifact={activeArtifact}
                      version={artifactVersion}
                      viewMode={effectiveViewMode}
                    />
                  </Card>
                </>
              )}
            </HStack>
          </LayoutContent>
        }
      />

      {activeArtifact && (
        <Dialog
          isOpen={isArtifactDialogOpen}
          onOpenChange={setIsArtifactDialogOpen}
          purpose="info"
          variant="fullscreen">
          <Layout
            header={
              <DialogHeader
                title={activeArtifact.title}
                subtitle={activeArtifact.subtitle}
                hasDivider
                onOpenChange={setIsArtifactDialogOpen}
                endContent={
                  <MobileArtifactActions
                    version={artifactVersion}
                    onVersionChange={setArtifactVersion}
                    onCopy={handleCopyArtifact}
                    onDownload={handleDownloadArtifact}
                  />
                }
              />
            }
            content={
              <LayoutContent padding={0}>
                <ArtifactBody
                  artifact={activeArtifact}
                  version={artifactVersion}
                  viewMode={effectiveViewMode}
                />
              </LayoutContent>
            }
          />
        </Dialog>
      )}
    </VStack>
  );
}
