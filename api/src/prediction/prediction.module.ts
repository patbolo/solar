import { forwardRef, Module } from '@nestjs/common';
import { PredictionService } from './prediction.service';
import { TeslaModule } from 'src/tesla/tesla.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Prediction } from './prediction.entity';

@Module({
  imports: [
    forwardRef(() => TeslaModule),
    TypeOrmModule.forFeature([Prediction]),
  ],
  providers: [
    PredictionService,
  ],
  exports: [
    PredictionService,
  ],
})
export class PredictionModule {}