import { Global, Module } from '@nestjs/common';
import { AnthropicService } from './anthropic.service';
import { GroqService } from './groq.service';

@Global()
@Module({
  providers: [AnthropicService, GroqService],
  exports: [AnthropicService, GroqService],
})
export class IntegrationsModule {}
