import { Body, Controller, Logger, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { Public } from '../common/decorators/public.decorator';
import { AiService } from './ai.service';
import { ChatDto } from './dto/chat.dto';
import { UnderwriterChatDto } from './dto/underwriter-chat.dto';

@ApiTags('ai')
@ApiBearerAuth()
@Controller('ai')
export class AiController {
  private readonly logger = new Logger('AiController');

  constructor(private readonly ai: AiService) {}

  @Public()
  @Throttle({ default: { ttl: 60_000, limit: 30 } })
  @Post('chat')
  @ApiOperation({
    summary: 'Streaming customer/agent chat (text/plain).',
    description: 'Body: { messages, caseContext?, role? }. Response is streamed plain text — read with `res.body.getReader()` on the client. Returns 503 if ANTHROPIC_API_KEY is unset.',
  })
  async chat(@Body() dto: ChatDto, @Res() res: Response) {
    return this.streamToResponse(res, () => this.ai.chatStream(dto));
  }

  @Public()
  @Throttle({ default: { ttl: 60_000, limit: 30 } })
  @Post('underwriter')
  @ApiOperation({
    summary: 'Streaming underwriter copilot (text/plain).',
    description: 'Body: { messages }. The live application book is auto-injected into the system prompt — no caseContext needed.',
  })
  async underwriter(@Body() dto: UnderwriterChatDto, @Res() res: Response) {
    return this.streamToResponse(res, () => this.ai.underwriterStream(dto));
  }

  // ---- helper ----

  private async streamToResponse(res: Response, source: () => AsyncIterable<string>) {
    // Pull the first chunk BEFORE flushing headers — that way if the source
    // throws (e.g. ServiceUnavailable when ANTHROPIC_API_KEY is missing) we
    // can still respond with the correct status code.
    let iter: AsyncIterator<string>;
    try {
      iter = source()[Symbol.asyncIterator]();
    } catch (err) {
      const e = err as Error & { status?: number };
      res.status(e.status ?? 500).json({ error: e.message });
      return;
    }

    let first: IteratorResult<string>;
    try {
      first = await iter.next();
    } catch (err) {
      const e = err as Error & { status?: number };
      this.logger.error(`AI stream failed before first byte: ${e.message}`);
      res.status(e.status ?? 500).json({ error: e.message });
      return;
    }

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('X-Accel-Buffering', 'no'); // nginx: don't buffer
    res.flushHeaders?.();

    try {
      if (!first.done && first.value) res.write(first.value);
      while (true) {
        const next = await iter.next();
        if (next.done) break;
        if (next.value) res.write(next.value);
      }
      res.end();
    } catch (err) {
      const e = err as Error;
      this.logger.error(`AI stream failed mid-stream: ${e.message}`);
      try {
        res.write(`\n\n[error: ${e.message}]`);
      } finally {
        res.end();
      }
    }
  }
}
