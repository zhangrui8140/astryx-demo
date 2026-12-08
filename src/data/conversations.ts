import type {ConversationSession} from '../types/chat';

const POMODORO_HTML_V2 = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
      background: #FAF9F5;
      color: #1A1917;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .card {
      width: 100%;
      max-width: 360px;
      background: #FFFFFF;
      border: 1px solid #E6E2D8;
      border-radius: 20px;
      padding: 28px;
      text-align: center;
      box-shadow: 0 10px 30px rgba(26, 25, 23, 0.06);
    }
    .badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 999px;
      background: rgba(201, 100, 66, 0.12);
      color: #B85432;
      font-size: 12px;
      font-weight: 600;
      margin-bottom: 16px;
    }
    .timer {
      font-size: 56px;
      font-weight: 600;
      letter-spacing: -2px;
      font-variant-numeric: tabular-nums;
      margin-bottom: 8px;
    }
    .sub {
      color: #6B675E;
      font-size: 13px;
      margin-bottom: 24px;
    }
    .modes {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      margin-bottom: 18px;
    }
    .mode-btn {
      padding: 8px 12px;
      border-radius: 10px;
      border: 1px solid #E6E2D8;
      background: #FAF9F5;
      color: #1A1917;
      font-size: 13px;
      cursor: pointer;
    }
    .mode-btn.active {
      border-color: #C96442;
      background: rgba(201, 100, 66, 0.1);
      color: #B85432;
      font-weight: 600;
    }
    .actions { display: flex; gap: 10px; }
    .primary {
      flex: 1;
      padding: 12px;
      border: none;
      border-radius: 12px;
      background: #C96442;
      color: #FFFFFF;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
    }
    .secondary {
      padding: 12px 16px;
      border: 1px solid #E6E2D8;
      border-radius: 12px;
      background: #FFFFFF;
      color: #1A1917;
      font-size: 14px;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge" id="label">专注时间</div>
    <div class="timer" id="display">25:00</div>
    <div class="sub">Artifact 实时 HTML 预览 · 可直接点击交互</div>
    <div class="modes">
      <button class="mode-btn active" onclick="setMode(25, '专注时间', this)">25 分钟专注</button>
      <button class="mode-btn" onclick="setMode(5, '短休时间', this)">5 分钟休息</button>
    </div>
    <div class="actions">
      <button class="primary" id="toggleBtn" onclick="toggleTimer()">开始计时</button>
      <button class="secondary" onclick="resetTimer()">重置</button>
    </div>
  </div>
  <script>
    let baseMinutes = 25;
    let seconds = 25 * 60;
    let timer = null;
    function render() {
      const m = String(Math.floor(seconds / 60)).padStart(2, '0');
      const s = String(seconds % 60).padStart(2, '0');
      document.getElementById('display').textContent = m + ':' + s;
    }
    function setMode(mins, label, btn) {
      clearInterval(timer); timer = null;
      baseMinutes = mins; seconds = mins * 60;
      document.getElementById('label').textContent = label;
      document.getElementById('toggleBtn').textContent = '开始计时';
      document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      render();
    }
    function toggleTimer() {
      const btn = document.getElementById('toggleBtn');
      if (timer) {
        clearInterval(timer); timer = null; btn.textContent = '继续计时';
      } else {
        btn.textContent = '暂停';
        timer = setInterval(() => {
          if (seconds > 0) { seconds--; render(); }
          else { clearInterval(timer); timer = null; btn.textContent = '已完成'; }
        }, 1000);
      }
    }
    function resetTimer() {
      clearInterval(timer); timer = null;
      seconds = baseMinutes * 60;
      document.getElementById('toggleBtn').textContent = '开始计时';
      render();
    }
  </script>
</body>
</html>`;

const POMODORO_HTML_V1 = `<!DOCTYPE html>
<html lang="zh-CN">
<body style="font-family:sans-serif;padding:24px;text-align:center;">
  <h2>番茄钟 v1</h2>
  <p style="font-size:40px;">25:00</p>
</body>
</html>`;

export const INITIAL_SESSIONS: ConversationSession[] = [
  {
    id: 'claude-artifact-demo',
    title: '交互式番茄钟卡片原型',
    updatedAt: '2026-11-12T10:15:00',
    isStarred: true,
    model: 'gpt-4o-mini',
    group: 'Active',
    status: 'success',
    statusLabel: '示例',
    dividerLabel: '今天',
    activeArtifactId: 'pomodoro-widget',
    artifacts: [
      {
        id: 'pomodoro-widget',
        title: '交互式番茄钟卡片',
        kind: 'html',
        language: 'html',
        subtitle: '可交互网页预览 · HTML',
        contentV2: POMODORO_HTML_V2,
        contentV1: POMODORO_HTML_V1,
      },
    ],
    turns: [
      {
        id: 't1',
        sender: 'user',
        timestamp: '2026-11-12T10:15:00',
        blocks: [
          {
            type: 'text',
            content: '帮我写一个极简暖色调的番茄钟小组件，可以在右侧直接预览交互。',
          },
        ],
      },
      {
        id: 't2',
        sender: 'assistant',
        timestamp: '2026-11-12T10:15:18',
        model: 'Claude Demo',
        footer: '示例会话 · 可前往“设置”配置真实模型 API 后直接开始对话',
        thinking:
          '用户希望得到一个暖色调、极简风格且可直接交互的番茄钟页面。\n1. 配色沿用暖米白 (#FAF9F5) 与陶土橙 (#C96442)。\n2. 提供 25 分钟专注 / 5 分钟休息两种模式，支持开始、暂停与重置。\n3. 封装为单文件 HTML 以便右侧 Artifact 面板直接沙盒渲染。',
        thinkingDurationMs: 1800,
        blocks: [
          {
            type: 'markdown',
            content: `已为你生成一个极简暖色调 **番茄钟小组件**，你可以直接在右侧预览面板中点击 **开始计时** 或切换模式测试效果。

### 核心特性
1. **双模式切换**：支持「25 分钟专注」与「5 分钟休息」。
2. **版本对比与源码查看**：点击右侧面板顶部的 **预览 / 代码** 或 **v2 / v1** 即可切换查看源码与历史版本。
3. **接入真实模型**：点击左下角 **模型与设置** 填入你的 OpenAI 兼容接口（如 DeepSeek / OpenAI / OpenRouter / Ollama）后，即可像正式版 Claude 一样实时流式对话并自动生成 Artifact。`,
          },
          {
            type: 'artifact',
            artifactId: 'pomodoro-widget',
          },
        ],
      },
    ],
  },
  {
    id: 'jwt-review',
    title: 'API 网关 JWT 无感刷新方案',
    updatedAt: '2026-11-12T09:40:00',
    isStarred: false,
    model: 'gpt-4o-mini',
    group: 'Templates',
    status: 'accent',
    statusLabel: '文档',
    dividerLabel: '历史参考',
    activeArtifactId: 'jwt-doc',
    artifacts: [
      {
        id: 'jwt-doc',
        title: 'JWT 无感刷新设计文档',
        kind: 'markdown',
        language: 'markdown',
        subtitle: '文档产物 · Markdown',
        contentV2: `## 方案概述

API 网关对每个请求校验短期 Access Token。当捕获到 \`TokenExpiredError\` 时，若客户端持有有效 Refresh Token，则静默换取新 Token 并重放请求，避免前端直接跳回登录页。

### 关键场景矩阵

| 场景 | 网关动作 | 返回状态 |
|---|---|---|
| Access Token 有效 | 直接透传上游 | \`200\` |
| Access 过期 + Refresh 有效 | 静默刷新并下发新 Cookie | \`200\` + 新 Token |
| Access 过期 + Refresh 失效 | 清理会话并拒绝 | \`401\` |

### 并发防重（Single-Flight）

当同一页面并发发出 5 个请求且 Token 刚过期时，使用客户端 Promise 锁确保只发起一次 \`/auth/refresh\`，其余 4 个请求等待同一结果。`,
        contentV1: `## 方案概述 (v1)\n\n初版中间件处理逻辑：捕获 TokenExpiredError 后调用 refreshToken() 并重放请求。`,
      },
    ],
    turns: [
      {
        id: 'j1',
        sender: 'user',
        timestamp: '2026-11-12T09:40:00',
        tokens: ['auth-service.ts', 'middleware.ts'],
        blocks: [
          {
            type: 'text',
            content:
              '帮我梳理一下 API 网关如何做 JWT Token 过期无感刷新，并输出一份简明设计文档。',
          },
        ],
      },
      {
        id: 'j2',
        sender: 'assistant',
        timestamp: '2026-11-12T09:40:25',
        model: 'Claude Demo',
        footer: '示例会话',
        blocks: [
          {
            type: 'markdown',
            content:
              '已为你整理好 **JWT 无感刷新设计文档**，涵盖状态矩阵与并发请求 Single-Flight 锁机制，可在右侧面板直接阅读或复制 Markdown。',
          },
          {
            type: 'artifact',
            artifactId: 'jwt-doc',
          },
        ],
      },
    ],
  },
];
