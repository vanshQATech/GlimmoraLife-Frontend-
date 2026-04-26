import { ArrayMinSize, IsArray, IsIn, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

class MessageDto {
  @ApiProperty({ enum: ['user', 'assistant'] })
  @IsIn(['user', 'assistant'])
  role!: 'user' | 'assistant';

  @ApiProperty({ example: 'How is my Term Life Pro premium calculated?' })
  @IsString() @MaxLength(8000)
  content!: string;
}

export class ChatDto {
  @ApiProperty({ type: [MessageDto], description: 'Conversation history; the last message must be from the user.' })
  @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => MessageDto)
  messages!: MessageDto[];

  @ApiProperty({
    required: false,
    description: 'Optional plaintext snapshot of the live platform state (apps, claims, plans). The frontend builds this from its own store and pastes it here so the AI can reference the user\'s real situation.',
  })
  @IsOptional() @IsString() @MaxLength(50_000)
  caseContext?: string;

  @ApiProperty({
    required: false,
    enum: ['customer', 'agent', 'ops', 'medical', 'underwriter', 'manager', 'admin', 'regulator'],
    description: 'Caller\'s role — tunes the tone of the system prompt.',
  })
  @IsOptional() @IsString()
  role?: string;
}
