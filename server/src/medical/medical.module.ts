import { Module } from '@nestjs/common';
import { ApplicationsModule } from '../applications/applications.module';
import { MedicalController } from './medical.controller';
import { MedicalService } from './medical.service';
import { MedicalSummaryService } from './medical-summary.service';

@Module({
  imports: [ApplicationsModule],
  controllers: [MedicalController],
  providers: [MedicalService, MedicalSummaryService],
  exports: [MedicalService],
})
export class MedicalModule {}
