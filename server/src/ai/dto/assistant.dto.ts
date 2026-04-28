import { ArrayMinSize, IsArray, IsEmail, IsIn, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

class MessageDto {
  @ApiProperty({ enum: ['user', 'assistant'] })
  @IsIn(['user', 'assistant'])
  role!: 'user' | 'assistant';

  @ApiProperty({ example: 'Show me the cases pending in my queue.' })
  @IsString() @MaxLength(8000)
  content!: string;
}

export class AssistantDto {
  @ApiProperty({ type: [MessageDto], description: 'Conversation history; the last message must be from the user.' })
  @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => MessageDto)
  messages!: MessageDto[];

  @ApiProperty({
    required: false,
    enum: ['customer', 'agent', 'ops', 'medical', 'underwriter', 'manager', 'admin', 'regulator'],
    description: 'Caller\'s role — determines which live data slice is fetched and injected into the system prompt.',
  })
  @IsOptional() @IsString()
  role?: string;

  @ApiProperty({
    required: false,
    description: 'Caller\'s email — used to resolve the user when no Bearer token is sent (demo mode).',
  })
  @IsOptional() @IsEmail()
  userEmail?: string;
}
