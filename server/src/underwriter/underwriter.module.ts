import { Module } from '@nestjs/common';
import { ApplicationsModule } from '../applications/applications.module';
import { UnderwriterController } from './underwriter.controller';
import { UnderwriterService } from './underwriter.service';

@Module({
  imports: [ApplicationsModule],
  controllers: [UnderwriterController],
  providers: [UnderwriterService],
  exports: [UnderwriterService],
})
export class UnderwriterModule {}
