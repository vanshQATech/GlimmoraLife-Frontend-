import { Injectable, Logger } from '@nestjs/common';

export interface AnthropicMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface CompleteOptions {
  model?: string;
  maxTokens?: number;
  temperature?: number;
  system?: string;
}

/**
 * Thin Anthropic Messages API wrapper. Used for medical-summary generation
 * now and will be reused by the AI chat module in the next phase.
 *
 * If `ANTHROPIC_API_KEY` is unset, callers should fall back to a heuristic —
 * `hasApiKey()` lets them check before calling.
 */
@Injectable()
export class AnthropicService {
  private readonly logger = new Logger('Anthropic');
  private readonly defaultModel = 'claude-haiku-4-5-20251001';

  hasApiKey(): boolean {
    return !!process.env.ANTHROPIC_API_KEY;
  }

  async complete(messages: AnthropicMessage[], opts: CompleteOptions = {}): Promise<string> {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error('ANTHROPIC_API_KEY is not set');

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: opts.model ?? this.defaultModel,
        max_tokens: opts.maxTokens ?? 1024,
        temperature: opts.temperature ?? 0.2,
        system: opts.system,
        messages,
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      this.logger.error(`Anthropic ${res.status}: ${text}`);
      throw new Error(`Anthropic error ${res.status}`);
    }

    const data = (await res.json()) as { content?: Array<{ type: string; text?: string }> };
    const block = (data.content ?? []).find(b => b.type === 'text');
    if (!block?.text) throw new Error('Anthropic returned no text content');
    return block.text;
  }

  /** Convenience: single-prompt, system+user. */
  async ask(userPrompt: string, opts: CompleteOptions = {}): Promise<string> {
    return this.complete([{ role: 'user', content: userPrompt }], opts);
  }

  /**
   * Stream text deltas from Anthropic. Yields plain text chunks (already
   * decoded from Anthropic's SSE wire format). Caller writes each chunk
   * directly to the HTTP response — the frontend reads the stream as
   * `text/plain` (no SSE parsing needed on the client side).
   */
  async *stream(
    messages: AnthropicMessage[],
    opts: CompleteOptions = {},
  ): AsyncIterable<string> {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error('ANTHROPIC_API_KEY is not set');

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: opts.model ?? this.defaultModel,
        max_tokens: opts.maxTokens ?? 1024,
        temperature: opts.temperature ?? 0.7,
        system: opts.system,
        messages,
        stream: true,
      }),
    });

    if (!res.ok || !res.body) {
      const text = await res.text().catch(() => '');
      this.logger.error(`Anthropic stream ${res.status}: ${text}`);
      throw new Error(`Anthropic stream error ${res.status}`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        // Anthropic SSE: events separated by "\n\n", each event has lines.
        // We only care about lines that start with "data: ".
        let eolIdx: number;
        while ((eolIdx = buffer.indexOf('\n')) !== -1) {
          const line = buffer.slice(0, eolIdx);
          buffer = buffer.slice(eolIdx + 1);
          if (!line.startsWith('data:')) continue;
          const payload = line.slice(5).trim();
          if (!payload || payload === '[DONE]') continue;
          try {
            const evt = JSON.parse(payload);
            if (evt.type === 'content_block_delta' && evt.delta?.type === 'text_delta') {
              const text = evt.delta.text;
              if (typeof text === 'string' && text.length > 0) yield text;
            } else if (evt.type === 'message_stop') {
              return;
            }
          } catch {
            // Ignore malformed events; never break the stream on a single bad line.
          }
        }
      }
    } finally {
      try { reader.releaseLock(); } catch { /* noop */ }
    }
  }
}
