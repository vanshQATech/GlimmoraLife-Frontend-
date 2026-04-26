import { ArrayMinSize, IsArray, IsEmail, IsIn, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

class MessageDto {
  @ApiProperty({ enum: ['user', 'assistant'] })
  @IsIn(['user', 'assistant'])
  role!: 'user' | 'assistant';

  @ApiProperty({ example: 'What is the status of my latest application?' })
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
    description: "Caller's role. Used to scope what live data the assistant fetches and how it phrases answers.",
  })
  @IsOptional() @IsString()
  role?: string;

  @ApiProperty({
    required: false,
    description: 'Caller email (used as a fallback identity when no JWT is present — the demo mode uses this).',
  })
  @IsOptional() @IsEmail()
  userEmail?: string;
}
