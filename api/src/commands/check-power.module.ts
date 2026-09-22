import { Module } from '@nestjs/common';
import { CheckPowerCommand } from './check-power.command';
import { TeslaApiService } from 'src/tesla/tesla-api.service';
import { TeslaAuthService } from 'src/tesla/tesla-auth.service';
import { TeslaModule } from 'src/tesla/tesla.module';
import { PredictionModule } from 'src/prediction/prediction.module';
import { SetBatteryPercentageCommand } from './set-battery-percentage.command';
import { MeteoBlueModule } from 'src/meteoblue/meteoblue.module';
import { SiteModule } from 'src/site/site.module';

@Module({
  imports: [
    TeslaModule,
    PredictionModule,
    MeteoBlueModule,
    SiteModule,
  ],
  providers: [
    CheckPowerCommand,
    SetBatteryPercentageCommand,
  ],
})
export class CheckPowerModule {}
