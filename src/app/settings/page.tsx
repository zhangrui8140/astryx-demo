// Copyright (c) Meta Platforms, Inc. and affiliates.

'use client';

import {useEffect, useState, type CSSProperties} from 'react';
import {useMediaQuery} from '@astryxdesign/core/hooks';
import {
  VStack,
  HStack,
  StackItem,
  Layout,
  LayoutContent,
  LayoutPanel,
} from '@astryxdesign/core/Layout';
import {List, ListItem} from '@astryxdesign/core/List';
import {Toolbar} from '@astryxdesign/core/Toolbar';
import {Text, Heading} from '@astryxdesign/core/Text';
import {Link} from '@astryxdesign/core/Link';
import {Button} from '@astryxdesign/core/Button';
import {Selector} from '@astryxdesign/core/Selector';
import {TextInput} from '@astryxdesign/core/TextInput';
import {TextArea} from '@astryxdesign/core/TextArea';
import {Card} from '@astryxdesign/core/Card';
import {Switch} from '@astryxdesign/core/Switch';
import {Divider} from '@astryxdesign/core/Divider';
import {TabList, Tab} from '@astryxdesign/core/TabList';
import {Badge} from '@astryxdesign/core/Badge';
import {Banner} from '@astryxdesign/core/Banner';
import {Icon} from '@astryxdesign/core/Icon';
import {Center} from '@astryxdesign/core/Center';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl';
import {
  UserIcon,
  LockClosedIcon,
  PaintBrushIcon,
  GlobeAltIcon,
  ComputerDesktopIcon,
  ArrowLeftIcon,
  ChevronRightIcon,
  ShieldCheckIcon,
  CpuChipIcon,
} from '@heroicons/react/24/outline';
import {useColorMode, type ColorMode} from '../providers';
import {
  API_PRESETS,
  DEFAULT_API_SETTINGS,
  loadApiSettings,
  saveApiSettings,
} from '../../lib/claudeStore';
import type {ApiSettings, ServerApiStatus} from '../../types/chat';

const fillViewport: CSSProperties = {
  minHeight: '100dvh',
};
const iconBox: CSSProperties = {
  borderRadius: 'var(--radius-container)',
  backgroundColor: 'var(--color-background-surface)',
  flexShrink: 0,
};
const rowPadding: CSSProperties = {
  paddingBlock: 'var(--spacing-4)',
};
const sideNavPadding: CSSProperties = {
  paddingBlock: 'var(--spacing-4)',
  paddingInline: 'var(--spacing-3)',
};
const sideNavHeading: CSSProperties = {
  marginInline: 'var(--spacing-4)',
};

type SettingsSection = 'api' | 'profile' | 'appearance' | 'security' | 'locale';

const NAV_ITEMS: {id: SettingsSection; label: string; icon: typeof UserIcon}[] = [
  {id: 'api', label: '模型与 API 接口', icon: CpuChipIcon},
  {id: 'appearance', label: '外观与工作台', icon: PaintBrushIcon},
  {id: 'profile', label: '个人资料', icon: UserIcon},
  {id: 'security', label: '登录与安全', icon: LockClosedIcon},
  {id: 'locale', label: '语言与地区', icon: GlobeAltIcon},
];

const SECTION_TITLES: Record<SettingsSection, string> = {
  api: '模型与 API 接口',
  appearance: '外观与工作台',
  profile: '个人资料',
  security: '登录与安全',
  locale: '语言与地区',
};

interface InfoRow {
  label: string;
  value: string;
  action: string;
}

const LOGIN_ROWS: InfoRow[] = [
  {label: '登录密码', value: '已设置（上次更新于 30 天前）', action: '修改'},
];

const SOCIAL_ROWS: InfoRow[] = [
  {label: 'Google 账号', value: '已绑定', action: '解绑'},
  {label: 'GitHub 账号', value: '未绑定', action: '绑定'},
];

const DEVICE_ROWS: {
  label: string;
  badge?: string;
  location: string;
  action?: string;
}[] = [
  {
    label: 'Windows 11 · Chrome',
    badge: '当前会话',
    location: 'Shanghai · 刚刚活跃',
  },
  {
    label: 'macOS · Safari',
    location: 'Hangzhou · 3 天前',
    action: '退出登录',
  },
];

function InfoRowItem({label, value, action}: InfoRow) {
  return (
    <>
      <HStack hAlign="between" vAlign="start" style={rowPadding}>
        <VStack gap={0}>
          <Text type="body" weight="semibold" display="block">
            {label}
          </Text>
          <Text type="supporting" color="secondary" display="block">
            {value}
          </Text>
        </VStack>
        {action && <Link href="#">{action}</Link>}
      </HStack>
      <Divider />
    </>
  );
}

interface ExpandableRowProps {
  label: string;
  value: string;
  children: React.ReactNode;
  isExpanded: boolean;
  onEdit: () => void;
  onCancel: () => void;
  onSave: () => void;
}

function ExpandableRow({
  label,
  value,
  children,
  isExpanded,
  onEdit,
  onCancel,
  onSave,
}: ExpandableRowProps) {
  return (
    <>
      {isExpanded ? (
        <VStack gap={4} style={rowPadding}>
          <Text type="body" weight="semibold" display="block">
            {label}
          </Text>
          {children}
          <HStack gap={2}>
            <Button label="保存" variant="primary" onClick={onSave} />
            <Button label="取消" variant="ghost" onClick={onCancel} />
          </HStack>
        </VStack>
      ) : (
        <HStack hAlign="between" vAlign="start" style={rowPadding}>
          <VStack gap={0}>
            <Text type="body" weight="semibold" display="block">
              {label}
            </Text>
            <Text type="supporting" color="secondary" display="block">
              {value}
            </Text>
          </VStack>
          <Link
            href="#"
            onClick={(e: React.MouseEvent) => {
              e.preventDefault();
              onEdit();
            }}>
            编辑
          </Link>
        </HStack>
      )}
      <Divider />
    </>
  );
}

const LANGUAGES = [
  {label: '简体中文', value: 'zh-CN'},
  {label: 'English (US)', value: 'en-US'},
  {label: '日本語', value: 'ja'},
];

const CURRENCIES = [
  {label: '人民币 (CNY)', value: 'CNY'},
  {label: '美元 (USD)', value: 'USD'},
  {label: '欧元 (EUR)', value: 'EUR'},
];

const TIMEZONES = [
  {label: '(GMT+08:00) 中国标准时间 (北京/上海)', value: 'Asia/Shanghai'},
  {label: '(GMT+00:00) UTC', value: 'UTC'},
  {label: '(GMT-08:00) 太平洋时间 (US & Canada)', value: 'America/Los_Angeles'},
];

export default function SettingsPage() {
  const isNarrow = useMediaQuery('(max-width: 768px)');
  const {mode, setMode, themeSlug} = useColorMode();
  const [mobileView, setMobileView] = useState<'nav' | 'detail'>('nav');
  const [activeNav, setActiveNav] = useState<SettingsSection>('api');
  const [activeTab, setActiveTab] = useState('login');

  // API configuration state
  const [apiSettings, setApiSettings] =
    useState<ApiSettings>(DEFAULT_API_SETTINGS);
  const [modelsText, setModelsText] = useState(
    DEFAULT_API_SETTINGS.models.join(', '),
  );
  const [showApiKey, setShowApiKey] = useState(false);
  const [serverStatus, setServerStatus] = useState<ServerApiStatus | null>(
    null,
  );
  const [saveBanner, setSaveBanner] = useState<string | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    status: 'success' | 'error';
    title: string;
    description: string;
  } | null>(null);

  // Other sections state
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [language, setLanguage] = useState('zh-CN');
  const [currency, setCurrency] = useState('CNY');
  const [timezone, setTimezone] = useState('Asia/Shanghai');

  const [legalName, setLegalName] = useState('张瑞');
  const [preferredName, setPreferredName] = useState('Rui');
  const [email, setEmail] = useState('lifeway8140@gmail.com');
  const [phone, setPhone] = useState('+86 138-****-8140');

  const [autoExpandTools, setAutoExpandTools] = useState(true);
  const [enterToSend, setEnterToSend] = useState(true);

  useEffect(() => {
    const loaded = loadApiSettings();
    setApiSettings(loaded);
    setModelsText(loaded.models.join(', '));

    fetch('/api/chat')
      .then(res => (res.ok ? res.json() : null))
      .then((data: ServerApiStatus | null) => {
        if (data) setServerStatus(data);
      })
      .catch(() => {});
  }, []);

  const parseModels = (raw: string): string[] =>
    raw
      .split(/[,，\n]/)
      .map(s => s.trim())
      .filter(Boolean);

  const handleSaveApiSettings = () => {
    const parsedModels = parseModels(modelsText);
    const nextModels =
      parsedModels.length > 0 ? parsedModels : DEFAULT_API_SETTINGS.models;
    const nextSettings: ApiSettings = {
      ...apiSettings,
      models: nextModels,
      defaultModel: apiSettings.defaultModel.trim() || nextModels[0],
    };
    setApiSettings(nextSettings);
    setModelsText(nextModels.join(', '));
    saveApiSettings(nextSettings);
    setSaveBanner('API 配置已保存到本地浏览器，回到对话页即可立即生效。');
    setTimeout(() => setSaveBanner(null), 3500);
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestResult(null);
    const parsedModels = parseModels(modelsText);
    const testModel =
      apiSettings.defaultModel.trim() ||
      parsedModels[0] ||
      serverStatus?.serverDefaultModel ||
      'gpt-4o-mini';

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          testOnly: true,
          baseUrl: apiSettings.baseUrl,
          apiKey: apiSettings.apiKey,
          model: testModel,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        model?: string;
        endpoint?: string;
        latencyMs?: number;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setTestResult({
          status: 'error',
          title: '连接测试失败',
          description: data.error || `HTTP ${res.status}`,
        });
      } else {
        setTestResult({
          status: 'success',
          title: '接口连通性正常',
          description: `模型 ${data.model} 响应成功（延迟 ${data.latencyMs}ms）`,
        });
      }
    } catch (err) {
      setTestResult({
        status: 'error',
        title: '无法连接到服务端代理',
        description: err instanceof Error ? err.message : '未知错误',
      });
    } finally {
      setIsTesting(false);
    }
  };

  const selectNav = (id: SettingsSection) => {
    setActiveNav(id);
    setExpandedRow(null);
    setMobileView('detail');
  };

  const navList = (
    <VStack gap={4} style={sideNavPadding}>
      <VStack gap={2} style={sideNavHeading}>
        <Link href="/" type="supporting" size="sm">
          ← 返回 Claude 对话页
        </Link>
        <Heading level={2}>工作台设置</Heading>
      </VStack>
      <List density="spacious">
        {NAV_ITEMS.map(item => (
          <ListItem
            key={item.id}
            label={item.label}
            startContent={<Icon icon={item.icon} />}
            endContent={
              isNarrow ? (
                <Icon icon={ChevronRightIcon} size="sm" color="secondary" />
              ) : undefined
            }
            isSelected={!isNarrow && activeNav === item.id}
            onClick={() => selectNav(item.id)}
          />
        ))}
      </List>
      <Divider />
      <VStack gap={1} style={sideNavHeading}>
        <Text type="supporting" color="secondary" size="sm">
          当前主题：{themeSlug}
        </Text>
        <Link href="/login" type="supporting" size="sm">
          切换或重新登录
        </Link>
      </VStack>
    </VStack>
  );

  if (isNarrow && mobileView === 'nav') {
    return (
      <Layout
        height="fill"
        style={fillViewport}
        content={<LayoutContent padding={2}>{navList}</LayoutContent>}
      />
    );
  }

  return (
    <Layout
      height="fill"
      contentWidth={1200}
      style={fillViewport}
      start={
        isNarrow ? undefined : (
          <LayoutPanel hasDivider padding={0}>
            {navList}
          </LayoutPanel>
        )
      }
      content={
        <LayoutContent padding={4}>
          <VStack gap={0}>
            {isNarrow && (
              <Toolbar
                label={`返回工作台设置 — ${SECTION_TITLES[activeNav]}`}
                gap={2}
                startContent={
                  <>
                    <Button
                      label="返回工作台设置"
                      variant="ghost"
                      size="sm"
                      isIconOnly
                      icon={<Icon icon={ArrowLeftIcon} size="sm" />}
                      onClick={() => setMobileView('nav')}
                    />
                    <Heading level={2}>{SECTION_TITLES[activeNav]}</Heading>
                  </>
                }
              />
            )}

            {activeNav === 'api' && (
              <VStack gap={6}>
                {!isNarrow && <Heading level={2}>模型与 API 接口</Heading>}

                <Banner
                  status={serverStatus?.hasServerKey ? 'success' : 'info'}
                  title={
                    serverStatus?.hasServerKey
                      ? '服务端 .env.local 已配置默认 OPENAI_API_KEY'
                      : 'OpenAI 兼容接口配置'
                  }
                  description={
                    serverStatus?.hasServerKey
                      ? `服务端默认地址：${serverStatus.serverBaseUrl}（你在下方填写的配置会优先覆盖环境变量）。`
                      : '支持 OpenAI、DeepSeek、OpenRouter、OneAPI 或本地 Ollama。请求经由本机 Next.js /api/chat 代理转发，无跨域问题。'
                  }
                />

                <VStack gap={2}>
                  <Text type="label" weight="semibold">
                    一键填入常见服务商预设
                  </Text>
                  <HStack gap={2} wrap="wrap">
                    {API_PRESETS.map(preset => (
                      <Button
                        key={preset.label}
                        label={preset.label}
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setApiSettings(prev => ({
                            ...prev,
                            baseUrl: preset.baseUrl,
                            defaultModel: preset.defaultModel,
                            models: [...preset.models],
                          }));
                          setModelsText(preset.models.join(', '));
                        }}
                      />
                    ))}
                  </HStack>
                </VStack>

                <VStack gap={4}>
                  <TextInput
                    label="Base URL（接口地址）"
                    description="填写到 /v1 即可，例如 https://api.deepseek.com/v1（留空则使用服务端默认地址）"
                    type="url"
                    placeholder={
                      serverStatus?.serverBaseUrl || 'https://api.openai.com/v1'
                    }
                    value={apiSettings.baseUrl}
                    onChange={v =>
                      setApiSettings(prev => ({...prev, baseUrl: v}))
                    }
                  />

                  <VStack gap={2}>
                    <TextInput
                      label="API Key"
                      description="仅保存在当前浏览器的 localStorage 中，并通过本地 Next.js 代理转发；本地 Ollama 可留空"
                      type={showApiKey ? 'text' : 'password'}
                      placeholder="sk-..."
                      value={apiSettings.apiKey}
                      onChange={v =>
                        setApiSettings(prev => ({...prev, apiKey: v}))
                      }
                    />
                    <HStack hAlign="start">
                      <Button
                        label={showApiKey ? '隐藏 API Key' : '显示 API Key'}
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowApiKey(v => !v)}
                      />
                    </HStack>
                  </VStack>

                  <TextInput
                    label="默认模型名称"
                    description="对话页默认选中的模型 ID"
                    placeholder="gpt-4o-mini"
                    value={apiSettings.defaultModel}
                    onChange={v =>
                      setApiSettings(prev => ({...prev, defaultModel: v}))
                    }
                  />

                  <TextInput
                    label="可选模型列表（英文逗号分隔）"
                    description="会出现在对话输入框左下角的模型切换菜单中"
                    placeholder="gpt-4o-mini, gpt-4o, deepseek-chat, deepseek-reasoner"
                    value={modelsText}
                    onChange={setModelsText}
                  />

                  <TextArea
                    label="系统提示词（System Prompt）"
                    rows={3}
                    value={apiSettings.systemPrompt}
                    onChange={v =>
                      setApiSettings(prev => ({...prev, systemPrompt: v}))
                    }
                  />

                  <Switch
                    label="自动启用 Artifact 结构化输出提示"
                    description="在系统提示词中附带 <antArtifact> 规范，引导模型将网页/长文档自动放入右侧实时预览面板。"
                    value={apiSettings.enableArtifactPrompt}
                    onChange={v =>
                      setApiSettings(prev => ({
                        ...prev,
                        enableArtifactPrompt: v,
                      }))
                    }
                    labelPosition="start"
                    labelSpacing="spread"
                  />
                </VStack>

                <HStack gap={3} wrap="wrap">
                  <Button
                    label="保存配置"
                    variant="primary"
                    onClick={handleSaveApiSettings}
                  />
                  <Button
                    label="测试接口连通性"
                    variant="secondary"
                    isLoading={isTesting}
                    onClick={() => void handleTestConnection()}
                  />
                </HStack>

                {saveBanner && (
                  <Banner status="success" title={saveBanner} />
                )}

                {testResult && (
                  <Banner
                    status={testResult.status}
                    title={testResult.title}
                    description={testResult.description}
                  />
                )}
              </VStack>
            )}

            {activeNav === 'appearance' && (
              <VStack gap={6}>
                {!isNarrow && <Heading level={2}>外观与工作台</Heading>}

                <VStack gap={4}>
                  <VStack gap={1}>
                    <Heading level={3}>色彩模式</Heading>
                    <Text type="supporting" color="secondary">
                      与工作台侧边栏实时同步，当前主题为 {themeSlug}（Claude
                      暖米白 + 陶土橙）。
                    </Text>
                  </VStack>
                  <SegmentedControl
                    label="色彩模式"
                    size="md"
                    value={mode}
                    onChange={next => setMode(next as ColorMode)}>
                    <SegmentedControlItem value="system" label="跟随系统" />
                    <SegmentedControlItem value="light" label="浅色" />
                    <SegmentedControlItem value="dark" label="深色" />
                  </SegmentedControl>
                  <Divider />
                </VStack>

                <VStack gap={4}>
                  <Heading level={3}>交互偏好</Heading>
                  <Switch
                    label="自动展开深度思考过程"
                    description="当模型返回 reasoning_content 或 <think> 内容时默认展开。"
                    value={autoExpandTools}
                    onChange={setAutoExpandTools}
                    labelPosition="start"
                    labelSpacing="spread"
                  />
                  <Switch
                    label="回车发送消息"
                    description="在对话框中按 Enter 直接发送，Shift + Enter 换行。"
                    value={enterToSend}
                    onChange={setEnterToSend}
                    labelPosition="start"
                    labelSpacing="spread"
                  />
                </VStack>
              </VStack>
            )}

            {activeNav === 'profile' && (
              <VStack gap={6}>
                {!isNarrow && <Heading level={2}>个人资料</Heading>}
                <VStack gap={0}>
                  <ExpandableRow
                    label="姓名"
                    value={legalName}
                    isExpanded={expandedRow === 'legalName'}
                    onEdit={() => setExpandedRow('legalName')}
                    onCancel={() => setExpandedRow(null)}
                    onSave={() => setExpandedRow(null)}>
                    <TextInput
                      label="姓名"
                      isLabelHidden
                      value={legalName}
                      onChange={setLegalName}
                    />
                  </ExpandableRow>
                  <ExpandableRow
                    label="工作台昵称"
                    value={preferredName || '未设置'}
                    isExpanded={expandedRow === 'preferredName'}
                    onEdit={() => setExpandedRow('preferredName')}
                    onCancel={() => setExpandedRow(null)}
                    onSave={() => setExpandedRow(null)}>
                    <TextInput
                      label="工作台昵称"
                      isLabelHidden
                      value={preferredName}
                      onChange={setPreferredName}
                    />
                  </ExpandableRow>
                  <ExpandableRow
                    label="邮箱地址"
                    value={email}
                    isExpanded={expandedRow === 'email'}
                    onEdit={() => setExpandedRow('email')}
                    onCancel={() => setExpandedRow(null)}
                    onSave={() => setExpandedRow(null)}>
                    <TextInput
                      label="邮箱地址"
                      isLabelHidden
                      value={email}
                      onChange={setEmail}
                    />
                  </ExpandableRow>
                  <ExpandableRow
                    label="手机号"
                    value={phone}
                    isExpanded={expandedRow === 'phone'}
                    onEdit={() => setExpandedRow('phone')}
                    onCancel={() => setExpandedRow(null)}
                    onSave={() => setExpandedRow(null)}>
                    <TextInput
                      label="手机号"
                      isLabelHidden
                      value={phone}
                      onChange={setPhone}
                    />
                  </ExpandableRow>
                  <InfoRowItem
                    label="账号状态"
                    value="已完成邮箱验证"
                    action=""
                  />
                </VStack>

                <Card variant="muted" padding={4}>
                  <HStack gap={4} vAlign="start">
                    <Center width={48} height={48} style={iconBox}>
                      <Icon icon={ShieldCheckIcon} />
                    </Center>
                    <VStack gap={1}>
                      <Text type="body" weight="bold">
                        本地存储说明
                      </Text>
                      <Text type="supporting" color="secondary">
                        所有会话历史与 API 配置均保存在你的本地浏览器中，不会上传到第三方服务器。
                      </Text>
                    </VStack>
                  </HStack>
                </Card>
              </VStack>
            )}

            {activeNav === 'security' && (
              <VStack gap={6}>
                {!isNarrow && <Heading level={2}>登录与安全</Heading>}

                <TabList value={activeTab} onChange={setActiveTab} hasDivider>
                  <Tab value="login" label="登录方式" />
                  <Tab value="shared" label="设备授权" />
                </TabList>

                {activeTab === 'login' && (
                  <VStack gap={8}>
                    <VStack gap={0}>
                      <Heading level={3}>密码管理</Heading>
                      <Divider />
                      {LOGIN_ROWS.map(row => (
                        <InfoRowItem key={row.label} {...row} />
                      ))}
                    </VStack>

                    <VStack gap={0}>
                      <Heading level={3}>第三方账号</Heading>
                      <Divider />
                      {SOCIAL_ROWS.map(row => (
                        <InfoRowItem key={row.label} {...row} />
                      ))}
                    </VStack>

                    <VStack gap={0}>
                      <Heading level={3}>近期登录设备</Heading>
                      <Divider />
                      {DEVICE_ROWS.map((device, i) => (
                        <HStack
                          key={i}
                          gap={3}
                          vAlign="start"
                          style={rowPadding}>
                          <Icon icon={ComputerDesktopIcon} />
                          <StackItem size="fill">
                            <VStack gap={0}>
                              <HStack gap={2} vAlign="center">
                                <Text type="body" weight="semibold">
                                  {device.label}
                                </Text>
                                {device.badge && <Badge label={device.badge} />}
                              </HStack>
                              <Text
                                type="supporting"
                                color="secondary"
                                display="block">
                                {device.location}
                              </Text>
                            </VStack>
                          </StackItem>
                          {device.action && (
                            <Link href="#">{device.action}</Link>
                          )}
                        </HStack>
                      ))}
                      <Divider />
                    </VStack>
                  </VStack>
                )}

                {activeTab === 'shared' && (
                  <VStack gap={6}>
                    <VStack gap={2}>
                      <Heading level={3}>可信设备授权</Heading>
                      <Divider />
                      <Text type="body" color="secondary">
                        授权新设备登录时，系统会向你的主邮箱发送一次性验证码进行确认。
                      </Text>
                    </VStack>

                    <Card variant="muted">
                      <HStack gap={4} vAlign="start">
                        <Center width={48} height={48} style={iconBox}>
                          <Icon icon={LockClosedIcon} />
                        </Center>
                        <VStack gap={1}>
                          <Text type="body" weight="bold">
                            保持会话安全
                          </Text>
                          <Text type="body" color="secondary">
                            如果发现陌生设备活动，建议立即下线该设备并重置登录密码。
                          </Text>
                        </VStack>
                      </HStack>
                    </Card>
                  </VStack>
                )}
              </VStack>
            )}

            {activeNav === 'locale' && (
              <VStack gap={6}>
                {!isNarrow && <Heading level={2}>语言与地区</Heading>}
                <VStack gap={0}>
                  <ExpandableRow
                    label="界面语言"
                    value={
                      LANGUAGES.find(l => l.value === language)?.label ??
                      language
                    }
                    isExpanded={expandedRow === 'language'}
                    onEdit={() => setExpandedRow('language')}
                    onCancel={() => setExpandedRow(null)}
                    onSave={() => setExpandedRow(null)}>
                    <Selector
                      label="界面语言"
                      isLabelHidden
                      size="lg"
                      value={language}
                      onChange={setLanguage}
                      options={LANGUAGES}
                    />
                  </ExpandableRow>
                  <ExpandableRow
                    label="计费货币"
                    value={
                      CURRENCIES.find(c => c.value === currency)?.label ??
                      currency
                    }
                    isExpanded={expandedRow === 'currency'}
                    onEdit={() => setExpandedRow('currency')}
                    onCancel={() => setExpandedRow(null)}
                    onSave={() => setExpandedRow(null)}>
                    <Selector
                      label="计费货币"
                      isLabelHidden
                      size="lg"
                      value={currency}
                      onChange={setCurrency}
                      options={CURRENCIES}
                    />
                  </ExpandableRow>
                  <ExpandableRow
                    label="时区"
                    value={
                      TIMEZONES.find(t => t.value === timezone)?.label ??
                      timezone
                    }
                    isExpanded={expandedRow === 'timezone'}
                    onEdit={() => setExpandedRow('timezone')}
                    onCancel={() => setExpandedRow(null)}
                    onSave={() => setExpandedRow(null)}>
                    <Selector
                      label="时区"
                      isLabelHidden
                      size="lg"
                      value={timezone}
                      onChange={setTimezone}
                      options={TIMEZONES}
                    />
                  </ExpandableRow>
                </VStack>
              </VStack>
            )}
          </VStack>
        </LayoutContent>
      }
    />
  );
}
