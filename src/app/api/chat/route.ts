import {NextRequest, NextResponse} from 'next/server';

export const runtime = 'nodejs';

type ChatMessageInput = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

type ChatRequestBody = {
  messages?: ChatMessageInput[];
  model?: string;
  baseUrl?: string;
  apiKey?: string;
  systemPrompt?: string;
  testOnly?: boolean;
};

function resolveEndpoint(baseUrl: string): string {
  const trimmed = baseUrl.trim().replace(/\/+$/, '');
  if (!trimmed) {
    return 'https://api.openai.com/v1/chat/completions';
  }
  if (trimmed.endsWith('/chat/completions')) {
    return trimmed;
  }
  return `${trimmed}/chat/completions`;
}

function isLocalhostUrl(url: string): boolean {
  return (
    url.includes('localhost') ||
    url.includes('127.0.0.1') ||
    url.includes('0.0.0.0')
  );
}

export async function GET() {
  const serverBaseUrl =
    process.env.OPENAI_BASE_URL?.trim() || 'https://api.openai.com/v1';
  const serverDefaultModel =
    process.env.OPENAI_DEFAULT_MODEL?.trim() || 'gpt-4o-mini';
  const rawModels = process.env.OPENAI_MODELS?.trim();
  const serverModels = rawModels
    ? rawModels
        .split(',')
        .map(m => m.trim())
        .filter(Boolean)
    : [serverDefaultModel];

  return NextResponse.json({
    hasServerKey: Boolean(process.env.OPENAI_API_KEY?.trim()),
    serverBaseUrl,
    serverDefaultModel,
    serverModels,
  });
}

export async function POST(request: NextRequest) {
  let body: ChatRequestBody;
  try {
    body = (await request.json()) as ChatRequestBody;
  } catch {
    return NextResponse.json({error: '无效的 JSON 请求体。'}, {status: 400});
  }

  const baseUrl =
    body.baseUrl?.trim() ||
    process.env.OPENAI_BASE_URL?.trim() ||
    'https://api.openai.com/v1';
  const apiKey = body.apiKey?.trim() || process.env.OPENAI_API_KEY?.trim() || '';
  const model =
    body.model?.trim() ||
    process.env.OPENAI_DEFAULT_MODEL?.trim() ||
    'gpt-4o-mini';
  const endpoint = resolveEndpoint(baseUrl);

  if (!apiKey && !isLocalhostUrl(endpoint)) {
    return NextResponse.json(
      {
        error:
          '未检测到 API Key。请前往“设置 → 模型与 API 接口”填写，或在 .env.local 中配置 OPENAI_API_KEY。',
      },
      {status: 400},
    );
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  if (body.testOnly) {
    const start = Date.now();
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model,
          messages: [{role: 'user', content: 'Reply with OK'}],
          max_tokens: 16,
          stream: false,
        }),
        signal: request.signal,
      });
      if (!res.ok) {
        const text = await res.text();
        return NextResponse.json(
          {error: `上游接口返回 HTTP ${res.status}: ${text.slice(0, 300)}`},
          {status: res.status},
        );
      }
      return NextResponse.json({
        ok: true,
        model,
        endpoint,
        latencyMs: Date.now() - start,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : '连接失败';
      return NextResponse.json(
        {error: `无法连接到 ${endpoint}: ${message}`},
        {status: 502},
      );
    }
  }

  const incomingMessages = Array.isArray(body.messages) ? body.messages : [];
  if (incomingMessages.length === 0) {
    return NextResponse.json({error: '消息列表不能为空。'}, {status: 400});
  }

  const outboundMessages: ChatMessageInput[] = [];
  if (body.systemPrompt?.trim()) {
    outboundMessages.push({role: 'system', content: body.systemPrompt.trim()});
  }
  for (const msg of incomingMessages) {
    if (msg.role && typeof msg.content === 'string') {
      outboundMessages.push({role: msg.role, content: msg.content});
    }
  }

  let upstreamRes: Response;
  try {
    upstreamRes = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        messages: outboundMessages,
        stream: true,
      }),
      signal: request.signal,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : '网络请求失败';
    return NextResponse.json(
      {error: `连接模型接口失败：${message}`},
      {status: 502},
    );
  }

  if (!upstreamRes.ok || !upstreamRes.body) {
    const errorText = await upstreamRes.text().catch(() => '');
    return NextResponse.json(
      {
        error: `上游模型服务报错 (${upstreamRes.status})：${errorText.slice(0, 400) || upstreamRes.statusText}`,
      },
      {status: upstreamRes.status || 502},
    );
  }

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const upstreamReader = upstreamRes.body.getReader();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (payload: Record<string, unknown>) => {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(payload)}\n\n`),
        );
      };

      let buffer = '';
      let insideThinkTag = false;
      let pendingTagBuffer = '';

      const emitTextWithThinkTags = (chunkText: string) => {
        pendingTagBuffer += chunkText;
        while (pendingTagBuffer.length > 0) {
          if (!insideThinkTag) {
            const openIdx = pendingTagBuffer.indexOf('<think>');
            if (openIdx !== -1) {
              const before = pendingTagBuffer.slice(0, openIdx);
              if (before) send({type: 'text', delta: before});
              pendingTagBuffer = pendingTagBuffer.slice(openIdx + '<think>'.length);
              insideThinkTag = true;
              continue;
            }
            // Keep potential partial "<think>" prefix buffered
            const partialIdx = pendingTagBuffer.lastIndexOf('<');
            if (
              partialIdx !== -1 &&
              '<think>'.startsWith(pendingTagBuffer.slice(partialIdx))
            ) {
              const safe = pendingTagBuffer.slice(0, partialIdx);
              if (safe) send({type: 'text', delta: safe});
              pendingTagBuffer = pendingTagBuffer.slice(partialIdx);
              break;
            }
            send({type: 'text', delta: pendingTagBuffer});
            pendingTagBuffer = '';
          } else {
            const closeIdx = pendingTagBuffer.indexOf('</think>');
            if (closeIdx !== -1) {
              const thought = pendingTagBuffer.slice(0, closeIdx);
              if (thought) send({type: 'thinking', delta: thought});
              pendingTagBuffer = pendingTagBuffer.slice(
                closeIdx + '</think>'.length,
              );
              insideThinkTag = false;
              continue;
            }
            const partialIdx = pendingTagBuffer.lastIndexOf('<');
            if (
              partialIdx !== -1 &&
              '</think>'.startsWith(pendingTagBuffer.slice(partialIdx))
            ) {
              const safe = pendingTagBuffer.slice(0, partialIdx);
              if (safe) send({type: 'thinking', delta: safe});
              pendingTagBuffer = pendingTagBuffer.slice(partialIdx);
              break;
            }
            send({type: 'thinking', delta: pendingTagBuffer});
            pendingTagBuffer = '';
          }
        }
      };

      try {
        while (true) {
          const {done, value} = await upstreamReader.read();
          if (done) break;

          buffer += decoder.decode(value, {stream: true});
          const lines = buffer.split(/\r?\n/);
          buffer = lines.pop() ?? '';

          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line || !line.startsWith('data:')) continue;
            const dataStr = line.slice(5).trim();
            if (dataStr === '[DONE]') {
              if (pendingTagBuffer) {
                send({
                  type: insideThinkTag ? 'thinking' : 'text',
                  delta: pendingTagBuffer,
                });
                pendingTagBuffer = '';
              }
              send({type: 'done'});
              controller.close();
              return;
            }

            try {
              const json = JSON.parse(dataStr) as {
                choices?: Array<{
                  delta?: {
                    content?: string;
                    reasoning_content?: string;
                    reasoning?: string;
                  };
                  finish_reason?: string | null;
                }>;
                error?: {message?: string};
              };
              if (json.error?.message) {
                send({type: 'error', message: json.error.message});
                continue;
              }
              const delta = json.choices?.[0]?.delta;
              if (!delta) continue;

              const reasoningChunk =
                delta.reasoning_content || delta.reasoning || '';
              if (reasoningChunk) {
                send({type: 'thinking', delta: reasoningChunk});
              }
              if (typeof delta.content === 'string' && delta.content.length > 0) {
                emitTextWithThinkTags(delta.content);
              }
            } catch {
              // Ignore malformed intermediate SSE line
            }
          }
        }

        if (pendingTagBuffer) {
          send({
            type: insideThinkTag ? 'thinking' : 'text',
            delta: pendingTagBuffer,
          });
        }
        send({type: 'done'});
      } catch (err) {
        if (!request.signal.aborted) {
          const message = err instanceof Error ? err.message : '流式读取异常';
          send({type: 'error', message});
        }
      } finally {
        controller.close();
      }
    },
    cancel() {
      upstreamReader.cancel().catch(() => {});
    },
  });

  return new NextResponse(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
