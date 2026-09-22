import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { TeslaAuthService } from './tesla-auth.service';
import { TeslaApiService } from './tesla-api.service';
import { TeslaEnergyController } from './tesla-energy.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TeslaEnergyHistory } from './tesla-energy-history.entity';
import { TeslaFleetAPIToken } from './tesla-fleet-api-token.entity';
import { PredictionModule } from 'src/prediction/prediction.module';
import { SiteModule } from 'src/site/site.module';
import { MeteoBlueModule } from 'src/meteoblue/meteoblue.module';

@Module({
  imports: [
    HttpModule,
    TypeOrmModule.forFeature([TeslaEnergyHistory, TeslaFleetAPIToken]),
    PredictionModule,
    SiteModule,
    MeteoBlueModule,
  ],
  providers: [TeslaAuthService, TeslaApiService],
  exports: [TeslaAuthService, TeslaApiService],
  controllers: [TeslaEnergyController],
})
export class TeslaModule {}
