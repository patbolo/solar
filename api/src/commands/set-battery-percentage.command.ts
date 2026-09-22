import { Command, CommandRunner, Option } from 'nest-commander';
import { PredictionService } from 'src/prediction/prediction.service';
import { DateTime } from 'luxon';
import { MeteoBlueService } from 'src/meteoblue/meteoblue.service';
import { SiteService } from 'src/site/site.service';
import { TeslaApiService } from 'src/tesla/tesla-api.service';

interface SetBatteryPercentageOptions {
  dryRun?: boolean;
}

/**
 * Running this command: nest build && node dist/cmd set-battery-percentage
 */
@Command({ name: 'set-battery-percentage', description: 'Optimize power settings based on projected usage' })
export class SetBatteryPercentageCommand extends CommandRunner {
  constructor(
    private siteService: SiteService,
    private readonly teslaApiService: TeslaApiService,
    private predictionService: PredictionService,
    private readonly meteoBlueService: MeteoBlueService
  ) {
    super()
  }

  @Option({
    flags: '--dry-run',
    description: 'Do not update the percentage for the battery, only calculate',
  })
  parseDryRun(val: boolean): boolean {
    return val;
  }

  async run(
    passedParam: string[],
    options?: SetBatteryPercentageOptions,
  ): Promise<void> {
    let today = DateTime.now();
    const params = this.siteService.getSite();
    const dryRun = !!options?.dryRun;

    const useMock = 'true';
    const forecast = await this.meteoBlueService.getSolarForecast(
      today,
      {
        ...params,
        useMock: useMock === 'true',
      }
    );

    if (!this.meteoBlueService.hasMockResponse(today, params)) {
      this.meteoBlueService.saveAsMockResponse(today, params, forecast);
    }
    this.meteoBlueService.persistSolarForecast(forecast);

    today = today.set({ hour: 23, minute: 59, second: 0 });
    const tomorrow = today.plus({ day: 1 });

    const energyHistory = await this.predictionService.fetchEnergyHistory(tomorrow);

    const batteryProtectionThreshold = 5/100;
    const batteryCapacity = 14004; // Battery capacity in kWh
    let batteryCharge = batteryCapacity;

    energyHistory.forEach((history) => {
      const energyUsageTimeslots = this.predictionService.getEnergyUsageTimeslots(tomorrow, history.history);
      const solarGenerationTimeslots = this.predictionService.getSolarGenerationTimeslots(tomorrow, forecast);

      batteryCharge = this.predictionService.getBatteryChargeLevelForPeakHour(
        tomorrow,
        energyUsageTimeslots,
        solarGenerationTimeslots,
        batteryCapacity,
        batteryProtectionThreshold
      );
    });

    let batteryPercentage = batteryCharge / batteryCapacity * 100;

    if (batteryPercentage < 0) {
      throw new Error('Calculated battery percentage below 0');
    }

    batteryPercentage = Math.ceil(Math.min(batteryPercentage, 100));


    const operation = 'self_consumption';

    

    if (!dryRun) {
      console.log(DateTime.now().toFormat('yyyy-LL-dd HH:mm') + ' Setting battery percentage to '+batteryPercentage +'%');
      const batteryProducts = await this.teslaApiService.getBatteryProducts({id: 1});
      try {
        await Promise.all(
          batteryProducts.map((product) =>
            Promise.all([
              this.teslaApiService.setOperation({id: 1}, String(product.energy_site_id), operation),
              this.teslaApiService.setBackupReserve({id: 1}, String(product.energy_site_id), batteryPercentage || 20),
            ])
          ),
        ) as any;
      } catch (e) {
        console.log('Issue while talking to Powerwall: '+e.getMessage());
      }
    } else {
      console.log('Dry run - would set battery percentage to '+batteryPercentage +'%');
    }

    const predictions = await this.predictionService.predict(today, forecast);
    await this.predictionService.persistPrediction(predictions);
  }

  
}