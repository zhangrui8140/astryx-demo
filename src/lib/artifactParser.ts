import type {ArtifactDoc, ArtifactKind} from '../types/chat';

/**
 * Extracts <antArtifact> blocks and substantial fenced code blocks (e.g. html/svg/tsx/markdown)
 * from assistant markdown so they render as clickable Claude-style Artifact cards and live previews.
 */
export function extractArtifactsFromResponse(
  rawText: string,
  previousArtifacts: ArtifactDoc[],
): {
  displayMarkdown: string;
  extracted: ArtifactDoc[];
} {
  const extracted: ArtifactDoc[] = [];
  let displayMarkdown = rawText;

  // 1. Parse explicit <antArtifact identifier="..." type="..." title="...">...</antArtifact>
  const antArtifactRegex =
    /<antArtifact\s+([^>]*)>([\s\S]*?)<\/antArtifact>/gi;
  displayMarkdown = displayMarkdown.replace(
    antArtifactRegex,
    (_full, attrs: string, body: string) => {
      const idMatch = attrs.match(/identifier=["']([^"']+)["']/i);
      const titleMatch = attrs.match(/title=["']([^"']+)["']/i);
      const typeMatch = attrs.match(/type=["']([^"']+)["']/i);
      const langMatch = attrs.match(/language=["']([^"']+)["']/i);

      const id = idMatch?.[1] || `artifact-${Date.now()}-${extracted.length}`;
      const title = titleMatch?.[1] || '生成产物';
      const rawType = (typeMatch?.[1] || '').toLowerCase();
      const language =
        langMatch?.[1] ||
        (rawType.includes('html')
          ? 'html'
          : rawType.includes('svg')
            ? 'svg'
            : rawType.includes('markdown')
              ? 'markdown'
              : 'tsx');

      const kind: ArtifactKind =
        language === 'html' || language === 'svg'
          ? 'html'
          : language === 'markdown' || language === 'md'
            ? 'markdown'
            : 'code';

      const trimmed = body.trim();
      const existing = previousArtifacts.find(a => a.id === id);
      const doc: ArtifactDoc = {
        id,
        title,
        kind,
        language,
        subtitle:
          kind === 'html'
            ? '可交互网页预览 · HTML'
            : kind === 'markdown'
              ? '文档产物 · Markdown'
              : `代码产物 · ${language.toUpperCase()}`,
        contentV2: trimmed,
        contentV1: existing ? existing.contentV2 : trimmed,
      };
      extracted.push(doc);
      return '';
    },
  );

  // 2. If no explicit <antArtifact> tags were emitted, promote large/previewable code blocks
  if (extracted.length === 0) {
    const codeBlockRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
    let matchIndex = 0;
    const candidates: Array<{
      full: string;
      lang: string;
      code: string;
      index: number;
    }> = [];

    for (const match of displayMarkdown.matchAll(codeBlockRegex)) {
      const lang = (match[1] || 'text').toLowerCase();
      const code = match[2] || '';
      const lineCount = code.split('\n').length;
      const isWebPreview = lang === 'html' || lang === 'svg';
      const isSubstantialCode =
        lineCount >= 12 &&
        [
          'tsx',
          'jsx',
          'typescript',
          'ts',
          'javascript',
          'js',
          'python',
          'py',
          'css',
          'json',
          'markdown',
          'md',
        ].includes(lang);

      if (isWebPreview || isSubstantialCode) {
        candidates.push({
          full: match[0],
          lang,
          code: code.trim(),
          index: matchIndex++,
        });
      }
    }

    if (candidates.length > 0) {
      // Promote the primary/longest candidate into a live Artifact panel
      const primary = candidates.reduce((best, cur) =>
        cur.code.length > best.code.length ? cur : best,
      );
      const kind: ArtifactKind =
        primary.lang === 'html' || primary.lang === 'svg'
          ? 'html'
          : primary.lang === 'markdown' || primary.lang === 'md'
            ? 'markdown'
            : 'code';
      const id = `artifact-auto-${Date.now()}`;
      const title =
        kind === 'html'
          ? '网页交互预览'
          : kind === 'markdown'
            ? 'Markdown 文档'
            : `${primary.lang.toUpperCase()} 代码片段`;
      const prevSameKind = previousArtifacts[0];
      extracted.push({
        id,
        title,
        kind,
        language: primary.lang,
        subtitle:
          kind === 'html'
            ? '实时 HTML 预览'
            : kind === 'markdown'
              ? '文档产物'
              : `代码产物 · ${primary.lang.toUpperCase()}`,
        contentV2: primary.code,
        contentV1: prevSameKind ? prevSameKind.contentV2 : primary.code,
      });
    }
  }

  return {
    displayMarkdown: displayMarkdown.trim(),
    extracted,
  };
}

/**
 * Strips incomplete trailing <antArtifact ...> during streaming so users don't see raw XML tags
 * while the artifact is still being generated.
 */
export function formatStreamingDisplayText(rawText: string): {
  visibleText: string;
  isGeneratingArtifact: boolean;
} {
  const openIdx = rawText.indexOf('<antArtifact');
  if (openIdx === -1) {
    return {visibleText: rawText, isGeneratingArtifact: false};
  }
  const closeIdx = rawText.indexOf('</antArtifact>', openIdx);
  if (closeIdx === -1) {
    return {
      visibleText: rawText.slice(0, openIdx).trim(),
      isGeneratingArtifact: true,
    };
  }
  // Remove completed <antArtifact> blocks from inline prose
  const cleaned = rawText
    .replace(/<antArtifact\s+[^>]*>[\s\S]*?<\/antArtifact>/gi, '')
    .trim();
  return {visibleText: cleaned, isGeneratingArtifact: false};
}
