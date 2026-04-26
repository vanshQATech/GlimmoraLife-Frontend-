import { Module } from '@nestjs/common';
import { ApplicationsController } from './applications.controller';
import { ApplicationsService } from './applications.service';
import { TransitionService } from './transition.service';

@Module({
  controllers: [ApplicationsController],
  providers: [ApplicationsService, TransitionService],
  exports: [ApplicationsService, TransitionService],
})
export class ApplicationsModule {}
