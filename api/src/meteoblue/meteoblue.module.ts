import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { MeteoBlueService } from './meteoblue.service';
import { MeteoBlueController } from './meteoblue.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MeteobluePrediction } from './meteoblue-prediction.entity';

@Module({
  imports: [
    HttpModule,
    TypeOrmModule.forFeature([MeteobluePrediction]),
  ],
  controllers: [MeteoBlueController],  
  providers: [MeteoBlueService],
  exports: [MeteoBlueService],
})
export class MeteoBlueModule {}
