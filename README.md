# Astryx Demo — AI Workbench

基于 [Astryx Getting Started](https://astryx.atmeta.com/docs/getting-started) 与 [Working with AI](https://astryx.atmeta.com/docs/working-with-ai) 搭建的独立 Next.js + Astryx Demo 项目，已预配置全套 AI 上下文与主题机制，可直接用于后期 AI 快速迭代。

## 快速启动

```bash
npm run dev
```

打开 [http://localhost:3000](http://localhost:3000) 即可查看当前 AI 工作台 Demo（支持侧边栏切换会话、新建对话页、可拖拽 Artifact 面板、实时浅色/深色/跟随系统模式切换）。

## 已预置的 AI 迭代基础设施

- `AGENTS.md` / `.claude/CLAUDE.md` / `GEMINI.md`：由 `astryx init --all` 生成的官方 AI 规范与工作流指引。
- `.mcp.json` / `.cursor/mcp.json`：已配置 Astryx 官方远程 MCP (`https://astryx.atmeta.com/mcp`)。
- `src/astryx-themes.ts`：由 `astryx theme add neutral` 生成的主题注册模块，已在 `src/app/providers.tsx` 挂载。

## 后期用 AI 快速迭代的标准流

在提示词里直接让 AI 按以下流程生成或修改页面：

```bash
# 1. 根据想法匹配最接近的官方页面模板与积木块
npm run astryx -- build "数据分析后台"

# 2. 将模板脚手架复制到指定页面
npm run astryx -- template dashboard --type page src/app/dashboard/page.tsx

# 3. 查阅组件完整 Props 与规范（支持 --zh 中文文档）
npm run astryx -- component Button --zh

# 4. 切换或新增官方主题（如 matcha / butter / stone / gothic / y2k / chocolate）
npm run astryx -- theme list
npm install @astryxdesign/theme-matcha
npm run astryx -- theme add matcha
npm run astryx -- theme use matcha

# 5. 发布前自检
npm run typecheck
npm run build
npm run astryx -- doctor
```
