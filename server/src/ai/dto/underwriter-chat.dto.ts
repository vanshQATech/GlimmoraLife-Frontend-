import { ArrayMinSize, IsArray, IsIn, IsString, MaxLength, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

class MessageDto {
  @ApiProperty({ enum: ['user', 'assistant'] })
  @IsIn(['user', 'assistant'])
  role!: 'user' | 'assistant';

  @ApiProperty({ example: 'Show me high risk cases waiting on docs.' })
  @IsString() @MaxLength(8000)
  content!: string;
}

export class UnderwriterChatDto {
  @ApiProperty({ type: [MessageDto] })
  @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => MessageDto)
  messages!: MessageDto[];
}
