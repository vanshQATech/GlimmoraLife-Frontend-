import { Injectable, Logger } from '@nestjs/common';

export interface GroqMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface GroqOptions {
  model?: string;
  maxTokens?: number;
  temperature?: number;
  system?: string;
}

/**
 * Thin Groq wrapper. Groq's API is OpenAI-compatible (Chat Completions),
 * so the request shape and SSE stream format match OpenAI exactly. We use
 * Llama 3.3 70B by default — fast on Groq's LPUs and free for ~30 req/min.
 *
 * Used as a free drop-in replacement for Anthropic when GROQ_API_KEY is set.
 */
@Injectable()
export class GroqService {
  private readonly logger = new Logger('Groq');
  private readonly defaultModel = 'llama-3.3-70b-versatile';

  hasApiKey(): boolean {
    return !!process.env.GROQ_API_KEY;
  }

  async complete(messages: GroqMessage[], opts: GroqOptions = {}): Promise<string> {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) throw new Error('GROQ_API_KEY is not set');

    const fullMessages = opts.system
      ? [{ role: 'system' as const, content: opts.system }, ...messages]
      : messages;

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: opts.model ?? this.defaultModel,
        max_tokens: opts.maxTokens ?? 1024,
        temperature: opts.temperature ?? 0.5,
        messages: fullMessages,
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      this.logger.error(`Groq ${res.status}: ${text}`);
      throw new Error(`Groq error ${res.status}`);
    }

    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const text = data.choices?.[0]?.message?.content;
    if (!text) throw new Error('Groq returned no content');
    return text;
  }

  /**
   * Stream text deltas from Groq. Yields plain text chunks (already decoded
   * from OpenAI-compatible SSE wire format). Same contract as
   * AnthropicService.stream() so AiService can swap providers transparently.
   */
  async *stream(
    messages: GroqMessage[],
    opts: GroqOptions = {},
  ): AsyncIterable<string> {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) throw new Error('GROQ_API_KEY is not set');

    const fullMessages = opts.system
      ? [{ role: 'system' as const, content: opts.system }, ...messages]
      : messages;

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: opts.model ?? this.defaultModel,
        max_tokens: opts.maxTokens ?? 1024,
        temperature: opts.temperature ?? 0.5,
        messages: fullMessages,
        stream: true,
      }),
    });

    if (!res.ok || !res.body) {
      const text = await res.text().catch(() => '');
      this.logger.error(`Groq stream ${res.status}: ${text}`);
      throw new Error(`Groq stream error ${res.status}`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        // OpenAI SSE: events separated by "\n\n"; lines start with "data: ".
        let eolIdx: number;
        while ((eolIdx = buffer.indexOf('\n')) !== -1) {
          const line = buffer.slice(0, eolIdx);
          buffer = buffer.slice(eolIdx + 1);
          if (!line.startsWith('data:')) continue;
          const payload = line.slice(5).trim();
          if (!payload) continue;
          if (payload === '[DONE]') return;
          try {
            const evt = JSON.parse(payload);
            const delta: string | undefined = evt?.choices?.[0]?.delta?.content;
            if (typeof delta === 'string' && delta.length > 0) yield delta;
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
