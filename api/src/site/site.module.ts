import { Module } from '@nestjs/common';
import { SiteService } from './site.service';
import { TeslaModule } from 'src/tesla/tesla.module';
import { SiteController } from './site.controller';
import { MeteoBlueModule } from 'src/meteoblue/meteoblue.module';
import { PredictionModule } from 'src/prediction/prediction.module';

@Module({
  providers: [
    SiteService,
  ],
  controllers: [
    SiteController,
  ],
  imports: [
    TeslaModule,
    MeteoBlueModule,
    PredictionModule
  ],
  exports: [
    SiteService,
  ],
})
export class SiteModule {}