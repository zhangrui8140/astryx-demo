'use client';

import {useEffect, useMemo, useRef, useState} from 'react';
import {AppShell} from '@astryxdesign/core/AppShell';
import {Divider} from '@astryxdesign/core/Divider';
import {
  SideNav,
  SideNavHeading,
  SideNavItem,
  SideNavSection,
} from '@astryxdesign/core/SideNav';
import {NavIcon} from '@astryxdesign/core/NavIcon';
import {Icon} from '@astryxdesign/core/Icon';
import {StatusDot} from '@astryxdesign/core/StatusDot';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl';
import {TextInput} from '@astryxdesign/core/TextInput';
import {MoreMenu} from '@astryxdesign/core/MoreMenu';
import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog';
import {Button} from '@astryxdesign/core/Button';
import {VStack, HStack} from '@astryxdesign/core/Layout';
import {Text} from '@astryxdesign/core/Text';
import {
  SparklesIcon,
  PlusIcon,
  ChatBubbleLeftRightIcon,
  StarIcon,
  Cog6ToothIcon,
  ArrowRightOnRectangleIcon,
  MagnifyingGlassIcon,
  PencilIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import {useColorMode, type ColorMode} from './providers';
import {INITIAL_SESSIONS} from '../data/conversations';
import {
  ARTIFACT_SYSTEM_INSTRUCTION,
  DEFAULT_API_SETTINGS,
  loadApiSettings,
  loadSessions,
  saveSessions,
} from '../lib/claudeStore';
import {
  extractArtifactsFromResponse,
  formatStreamingDisplayText,
} from '../lib/artifactParser';
import type {
  ApiSettings,
  AttachmentContext,
  ChatBlock,
  ChatTurn,
  ConversationSession,
  ServerApiStatus,
} from '../types/chat';
import {AiChatDemo} from '../components/AiChatDemo';
import {AiLandingDemo} from '../components/AiLandingDemo';

function buildApiMessages(
  turns: ChatTurn[],
): Array<{role: 'user' | 'assistant'; content: string}> {
  const result: Array<{role: 'user' | 'assistant'; content: string}> = [];
  for (const turn of turns) {
    if (turn.error) continue;
    const textParts = turn.blocks
      .map(b => {
        if (b.type === 'text' || b.type === 'markdown') return b.content;
        if (b.type === 'code') return `\`\`\`${b.language}\n${b.code}\n\`\`\``;
        return '';
      })
      .filter(Boolean);

    let fullContent = textParts.join('\n\n');
    if (turn.attachments && turn.attachments.length > 0) {
      const filesBlock = turn.attachments
        .map(f => `\n\n[附件: ${f.name}]\n\`\`\`\n${f.content}\n\`\`\``)
        .join('');
      fullContent = `${fullContent}${filesBlock}`;
    }
    if (fullContent.trim()) {
      result.push({role: turn.sender, content: fullContent});
    }
  }
  return result;
}

export default function HomePage() {
  const {mode, setMode} = useColorMode();
  const [sessions, setSessions] =
    useState<ConversationSession[]>(INITIAL_SESSIONS);
  const [hasHydrated, setHasHydrated] = useState(false);
  const [activeView, setActiveView] = useState<'landing' | string>('landing');
  const [searchQuery, setSearchQuery] = useState('');
  const [apiSettings, setApiSettings] =
    useState<ApiSettings>(DEFAULT_API_SETTINGS);
  const [serverStatus, setServerStatus] = useState<ServerApiStatus | null>(
    null,
  );
  const [selectedModel, setSelectedModel] = useState('gpt-4o-mini');
  const [enableThinking, setEnableThinking] = useState(true);
  const [generatingSessionId, setGeneratingSessionId] = useState<string | null>(
    null,
  );

  // Rename dialog state
  const [renameTarget, setRenameTarget] = useState<ConversationSession | null>(
    null,
  );
  const [renameDraft, setRenameDraft] = useState('');

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const storedSessions = loadSessions(INITIAL_SESSIONS);
    setSessions(storedSessions);
    const storedApi = loadApiSettings();
    setApiSettings(storedApi);
    if (storedApi.defaultModel) {
      setSelectedModel(storedApi.defaultModel);
    } else if (storedApi.models[0]) {
      setSelectedModel(storedApi.models[0]);
    }
    setHasHydrated(true);

    fetch('/api/chat')
      .then(res => (res.ok ? res.json() : null))
      .then((data: ServerApiStatus | null) => {
        if (data) {
          setServerStatus(data);
          if (!storedApi.defaultModel && data.serverDefaultModel) {
            setSelectedModel(data.serverDefaultModel);
          }
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (hasHydrated) {
      saveSessions(sessions);
    }
  }, [sessions, hasHydrated]);

  const availableModels = useMemo(() => {
    const combined = new Set<string>([
      ...apiSettings.models,
      ...(serverStatus?.serverModels ?? []),
    ]);
    if (apiSettings.defaultModel) combined.add(apiSettings.defaultModel);
    if (selectedModel) combined.add(selectedModel);
    return Array.from(combined).filter(Boolean);
  }, [apiSettings.models, apiSettings.defaultModel, serverStatus, selectedModel]);

  const effectiveBaseUrl =
    apiSettings.baseUrl.trim() || serverStatus?.serverBaseUrl || '';
  const isLocalEndpoint =
    effectiveBaseUrl.includes('localhost') ||
    effectiveBaseUrl.includes('127.0.0.1');
  const isApiReady = Boolean(
    apiSettings.apiKey.trim() || serverStatus?.hasServerKey || isLocalEndpoint,
  );

  const activeSession =
    sessions.find(s => s.id === activeView) ?? sessions[0] ?? null;

  const handleStopGeneration = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setGeneratingSessionId(null);
  };

  const streamAssistantTurn = async (
    sessionId: string,
    historyTurns: ChatTurn[],
    modelToUse: string,
    previousArtifacts: ConversationSession['artifacts'],
  ) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const assistantTurnId = `assistant-${Date.now()}`;
    const thinkingStartRef = {current: 0};

    const placeholderTurn: ChatTurn = {
      id: assistantTurnId,
      sender: 'assistant',
      timestamp: new Date().toISOString(),
      model: modelToUse,
      isStreaming: true,
      footer: `${modelToUse} · 正在生成…`,
      blocks: [{type: 'markdown', content: ''}],
    };

    setSessions(prev =>
      prev.map(s =>
        s.id === sessionId
          ? {
              ...s,
              updatedAt: new Date().toISOString(),
              turns: [...s.turns, placeholderTurn],
            }
          : s,
      ),
    );
    setGeneratingSessionId(sessionId);

    let accumulatedText = '';
    let accumulatedThinking = '';
    let lastUiError: string | null = null;

    const systemPromptParts = [apiSettings.systemPrompt.trim()];
    if (apiSettings.enableArtifactPrompt) {
      systemPromptParts.push(ARTIFACT_SYSTEM_INSTRUCTION.trim());
    }
    const systemPrompt = systemPromptParts.filter(Boolean).join('\n\n');

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          messages: buildApiMessages(historyTurns),
          model: modelToUse,
          baseUrl: apiSettings.baseUrl,
          apiKey: apiSettings.apiKey,
          systemPrompt,
        }),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        const errPayload = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(
          errPayload?.error || `请求失败（HTTP ${response.status}）`,
        );
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let sseBuffer = '';

      const updateStreamingTurn = (isDone: boolean) => {
        const thinkingDurationMs =
          thinkingStartRef.current > 0
            ? Date.now() - thinkingStartRef.current
            : undefined;

        if (!isDone) {
          const {visibleText, isGeneratingArtifact} =
            formatStreamingDisplayText(accumulatedText);
          const displayContent = isGeneratingArtifact
            ? `${visibleText}\n\n> 正在生成右侧 Artifact 产物…`
            : visibleText;

          setSessions(prev =>
            prev.map(s =>
              s.id === sessionId
                ? {
                    ...s,
                    turns: s.turns.map(t =>
                      t.id === assistantTurnId
                        ? {
                            ...t,
                            thinking: accumulatedThinking || undefined,
                            isThinking:
                              Boolean(accumulatedThinking) &&
                              accumulatedText.length === 0,
                            thinkingDurationMs,
                            blocks: [
                              {
                                type: 'markdown',
                                content: displayContent || '…',
                              },
                            ],
                          }
                        : t,
                    ),
                  }
                : s,
            ),
          );
        } else {
          const {displayMarkdown, extracted} = extractArtifactsFromResponse(
            accumulatedText,
            previousArtifacts,
          );
          const nextBlocks: ChatBlock[] = [];
          if (displayMarkdown) {
            nextBlocks.push({type: 'markdown', content: displayMarkdown});
          } else if (extracted.length === 0 && !lastUiError) {
            nextBlocks.push({
              type: 'markdown',
              content: accumulatedText || '（未收到文本内容）',
            });
          }
          for (const art of extracted) {
            nextBlocks.push({type: 'artifact', artifactId: art.id});
          }

          setSessions(prev =>
            prev.map(s => {
              if (s.id !== sessionId) return s;
              const mergedArtifacts = [...s.artifacts];
              for (const art of extracted) {
                const idx = mergedArtifacts.findIndex(a => a.id === art.id);
                if (idx >= 0) {
                  mergedArtifacts[idx] = art;
                } else {
                  mergedArtifacts.push(art);
                }
              }
              return {
                ...s,
                updatedAt: new Date().toISOString(),
                artifacts: mergedArtifacts,
                activeArtifactId:
                  extracted[0]?.id ?? s.activeArtifactId,
                turns: s.turns.map(t =>
                  t.id === assistantTurnId
                    ? {
                        ...t,
                        isStreaming: false,
                        isThinking: false,
                        thinking: accumulatedThinking || undefined,
                        thinkingDurationMs,
                        error: lastUiError ?? undefined,
                        footer: modelToUse,
                        blocks: nextBlocks,
                      }
                    : t,
                ),
              };
            }),
          );
        }
      };

      while (true) {
        const {done, value} = await reader.read();
        if (done) break;
        sseBuffer += decoder.decode(value, {stream: true});
        const lines = sseBuffer.split(/\r?\n/);
        sseBuffer = lines.pop() ?? '';

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith('data:')) continue;
          const payloadStr = line.slice(5).trim();
          if (!payloadStr) continue;
          try {
            const event = JSON.parse(payloadStr) as {
              type: 'thinking' | 'text' | 'done' | 'error';
              delta?: string;
              message?: string;
            };
            if (event.type === 'thinking' && event.delta) {
              if (thinkingStartRef.current === 0) {
                thinkingStartRef.current = Date.now();
              }
              accumulatedThinking += event.delta;
              updateStreamingTurn(false);
            } else if (event.type === 'text' && event.delta) {
              accumulatedText += event.delta;
              updateStreamingTurn(false);
            } else if (event.type === 'error') {
              lastUiError = event.message || '模型返回未知错误';
            } else if (event.type === 'done') {
              updateStreamingTurn(true);
            }
          } catch {
            // Ignore partial JSON line
          }
        }
      }

      updateStreamingTurn(true);
    } catch (err) {
      if (controller.signal.aborted) {
        setSessions(prev =>
          prev.map(s =>
            s.id === sessionId
              ? {
                  ...s,
                  turns: s.turns.map(t =>
                    t.id === assistantTurnId
                      ? {
                          ...t,
                          isStreaming: false,
                          isThinking: false,
                          footer: `${modelToUse} · 已停止生成`,
                          blocks: [
                            {
                              type: 'markdown',
                              content: accumulatedText || '（已手动停止生成）',
                            },
                          ],
                        }
                      : t,
                  ),
                }
              : s,
          ),
        );
      } else {
        const message = err instanceof Error ? err.message : '请求异常';
        setSessions(prev =>
          prev.map(s =>
            s.id === sessionId
              ? {
                  ...s,
                  turns: s.turns.map(t =>
                    t.id === assistantTurnId
                      ? {
                          ...t,
                          isStreaming: false,
                          isThinking: false,
                          error: message,
                          footer: `${modelToUse} · 请求失败`,
                          blocks: [],
                        }
                      : t,
                  ),
                }
              : s,
          ),
        );
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setGeneratingSessionId(null);
    }
  };

  const handleSendMessage = (
    sessionId: string,
    text: string,
    attachments: AttachmentContext[],
  ) => {
    const targetSession = sessions.find(s => s.id === sessionId);
    if (!targetSession) return;

    const userTurn: ChatTurn = {
      id: `user-${Date.now()}`,
      sender: 'user',
      timestamp: new Date().toISOString(),
      tokens:
        attachments.length > 0 ? attachments.map(a => a.name) : undefined,
      attachments: attachments.length > 0 ? attachments : undefined,
      status: 'delivered',
      blocks: [{type: 'text', content: text}],
    };

    const nextTurns = [...targetSession.turns, userTurn];
    setSessions(prev =>
      prev.map(s =>
        s.id === sessionId
          ? {...s, updatedAt: new Date().toISOString(), turns: nextTurns}
          : s,
      ),
    );

    void streamAssistantTurn(
      sessionId,
      nextTurns,
      selectedModel,
      targetSession.artifacts,
    );
  };

  const handleRegenerateLast = (sessionId: string) => {
    const targetSession = sessions.find(s => s.id === sessionId);
    if (!targetSession || targetSession.turns.length === 0) return;

    const lastTurn = targetSession.turns[targetSession.turns.length - 1];
    const trimmedTurns =
      lastTurn.sender === 'assistant'
        ? targetSession.turns.slice(0, -1)
        : targetSession.turns;

    if (trimmedTurns.length === 0) return;

    setSessions(prev =>
      prev.map(s =>
        s.id === sessionId ? {...s, turns: trimmedTurns} : s,
      ),
    );

    void streamAssistantTurn(
      sessionId,
      trimmedTurns,
      selectedModel,
      targetSession.artifacts,
    );
  };

  const handleStartConversation = (
    prompt: string,
    attachments: AttachmentContext[],
  ) => {
    const id = `session-${Date.now()}`;
    const cleanTitle = prompt.replace(/\s+/g, ' ').trim();
    const shortTitle =
      cleanTitle.length > 26 ? `${cleanTitle.slice(0, 26)}…` : cleanTitle;

    const userTurn: ChatTurn = {
      id: `u-${id}`,
      sender: 'user',
      timestamp: new Date().toISOString(),
      tokens:
        attachments.length > 0 ? attachments.map(a => a.name) : undefined,
      attachments: attachments.length > 0 ? attachments : undefined,
      status: 'delivered',
      blocks: [{type: 'text', content: prompt}],
    };

    const newSession: ConversationSession = {
      id,
      title: shortTitle || '新对话',
      updatedAt: new Date().toISOString(),
      isStarred: false,
      model: selectedModel,
      group: 'Active',
      status: 'success',
      statusLabel: '对话中',
      dividerLabel: '今天',
      artifacts: [],
      turns: [userTurn],
    };

    setSessions(prev => [newSession, ...prev]);
    setActiveView(id);

    void streamAssistantTurn(id, [userTurn], selectedModel, []);
  };

  const toggleStarSession = (sessionId: string) => {
    setSessions(prev =>
      prev.map(s =>
        s.id === sessionId ? {...s, isStarred: !s.isStarred} : s,
      ),
    );
  };

  const deleteSession = (sessionId: string) => {
    setSessions(prev => {
      const remaining = prev.filter(s => s.id !== sessionId);
      if (activeView === sessionId) {
        setActiveView('landing');
      }
      return remaining;
    });
  };

  const submitRename = () => {
    if (!renameTarget) return;
    const nextTitle = renameDraft.trim();
    if (nextTitle) {
      setSessions(prev =>
        prev.map(s =>
          s.id === renameTarget.id ? {...s, title: nextTitle} : s,
        ),
      );
    }
    setRenameTarget(null);
  };

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter(
      s =>
        s.title.toLowerCase().includes(q) ||
        s.turns.some(t =>
          t.blocks.some(
            b =>
              (b.type === 'text' || b.type === 'markdown') &&
              b.content.toLowerCase().includes(q),
          ),
        ),
    );
  }, [sessions, searchQuery]);

  const starredSessions = filteredSessions.filter(s => s.isStarred);
  const recentSessions = filteredSessions.filter(s => !s.isStarred);

  const renderSessionItem = (session: ConversationSession) => (
    <SideNavItem
      key={session.id}
      label={session.title}
      icon={session.isStarred ? StarIcon : ChatBubbleLeftRightIcon}
      isSelected={activeView === session.id}
      onClick={() => setActiveView(session.id)}
      actions={
        <MoreMenu
          label="会话操作"
          size="sm"
          items={[
            {
              label: session.isStarred ? '取消收藏' : '收藏会话',
              icon: StarIcon,
              onClick: () => toggleStarSession(session.id),
            },
            {
              label: '重命名',
              icon: PencilIcon,
              onClick: () => {
                setRenameTarget(session);
                setRenameDraft(session.title);
              },
            },
            {type: 'divider'},
            {
              label: '删除对话',
              icon: TrashIcon,
              onClick: () => deleteSession(session.id),
            },
          ]}
        />
      }
    />
  );

  return (
    <>
      <AppShell
        height="fill"
        contentPadding={0}
        sideNav={
          <SideNav
            aria-label="Claude 工作台导航"
            collapsible
            resizable={{defaultWidth: 272, minWidth: 220, maxWidth: 360}}
            header={
              <SideNavHeading
                heading="Claude"
                subheading={isApiReady ? selectedModel : '待配置 API Key'}
                icon={<NavIcon icon={<Icon icon={SparklesIcon} size="sm" />} />}
              />
            }
            topContent={
              <VStack gap={2} padding={2}>
                <SideNavItem
                  label="新建对话"
                  icon={PlusIcon}
                  isSelected={activeView === 'landing'}
                  onClick={() => setActiveView('landing')}
                />
                <TextInput
                  label="搜索历史对话"
                  isLabelHidden
                  type="search"
                  size="sm"
                  hasClear
                  startIcon={MagnifyingGlassIcon}
                  placeholder="搜索历史对话..."
                  value={searchQuery}
                  onChange={setSearchQuery}
                />
              </VStack>
            }
            footer={
              <VStack gap={2} padding={2}>
                <HStack gap={2} vAlign="center">
                  <StatusDot
                    variant={isApiReady ? 'success' : 'warning'}
                    label={isApiReady ? '接口已就绪' : '未配置 Key'}
                  />
                  <Text type="supporting" color="secondary" size="sm">
                    {isApiReady ? 'API 已连接' : '未配置接口 Key'}
                  </Text>
                </HStack>
                <SegmentedControl
                  label="色彩模式"
                  size="sm"
                  layout="fill"
                  value={mode}
                  onChange={next => setMode(next as ColorMode)}>
                  <SegmentedControlItem value="system" label="自动" />
                  <SegmentedControlItem value="light" label="浅色" />
                  <SegmentedControlItem value="dark" label="深色" />
                </SegmentedControl>
              </VStack>
            }>
            {starredSessions.length > 0 && (
              <SideNavSection title="已收藏">
                {starredSessions.map(renderSessionItem)}
              </SideNavSection>
            )}

            <SideNavSection title="最近对话">
              {recentSessions.length > 0 ? (
                recentSessions.map(renderSessionItem)
              ) : (
                <Text type="supporting" color="secondary" size="sm">
                  暂无匹配对话
                </Text>
              )}
            </SideNavSection>

            <Divider />

            <SideNavSection title="账户与配置">
              <SideNavItem
                label="模型与设置"
                icon={Cog6ToothIcon}
                href="/settings"
              />
              <SideNavItem
                label="登录 / 切换账号"
                icon={ArrowRightOnRectangleIcon}
                href="/login"
              />
            </SideNavSection>
          </SideNav>
        }>
        {activeView === 'landing' || !activeSession ? (
          <AiLandingDemo
            models={availableModels}
            selectedModel={selectedModel}
            onSelectModel={setSelectedModel}
            enableThinking={enableThinking}
            onToggleThinking={() => setEnableThinking(v => !v)}
            isApiReady={isApiReady}
            onStartConversation={handleStartConversation}
          />
        ) : (
          <AiChatDemo
            key={activeSession.id}
            session={activeSession}
            models={availableModels}
            selectedModel={selectedModel}
            onSelectModel={setSelectedModel}
            enableThinking={enableThinking}
            onToggleThinking={() => setEnableThinking(v => !v)}
            isGenerating={generatingSessionId === activeSession.id}
            isApiReady={isApiReady}
            onToggleStar={() => toggleStarSession(activeSession.id)}
            onSelectArtifact={artifactId =>
              setSessions(prev =>
                prev.map(s =>
                  s.id === activeSession.id
                    ? {...s, activeArtifactId: artifactId}
                    : s,
                ),
              )
            }
            onSendMessage={(text, attachments) =>
              handleSendMessage(activeSession.id, text, attachments)
            }
            onRegenerateLast={() => handleRegenerateLast(activeSession.id)}
            onStopGeneration={handleStopGeneration}
          />
        )}
      </AppShell>

      <Dialog
        isOpen={renameTarget != null}
        onOpenChange={open => {
          if (!open) setRenameTarget(null);
        }}
        purpose="form"
        padding={5}>
        <VStack gap={4}>
          <DialogHeader
            title="重命名对话"
            onOpenChange={open => {
              if (!open) setRenameTarget(null);
            }}
          />
          <TextInput
            label="对话标题"
            value={renameDraft}
            onChange={setRenameDraft}
            onEnter={submitRename}
            hasAutoFocus
          />
          <HStack gap={2} hAlign="end">
            <Button
              label="取消"
              variant="ghost"
              onClick={() => setRenameTarget(null)}
            />
            <Button label="保存" variant="primary" onClick={submitRename} />
          </HStack>
        </VStack>
      </Dialog>
    </>
  );
}
