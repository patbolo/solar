import { Controller, Get } from '@nestjs/common';
import { TeslaApiService, TeslaEnergyHistoryResponse } from '../tesla/tesla-api.service';
import { DateTime } from 'luxon';
import { PredictionService } from 'src/prediction/prediction.service';
import { SiteService } from 'src/site/site.service';
import { MeteoBlueService } from 'src/meteoblue/meteoblue.service';
import { IGetEnergyTodayResponse, TPredictionEstimation, TMeteoBlueSolar, TActuals, ITimeslot } from './types';

@Controller('api/v1/site')
export class SiteController {
  constructor(
    private readonly siteService: SiteService,
    private readonly meteoBlueService: MeteoBlueService,
    private readonly predictionService: PredictionService,
    private readonly teslaApiService: TeslaApiService,
  ) {}

  @Get()
  async getEnergyToday(): Promise<IGetEnergyTodayResponse> {
    const day = DateTime.now();
    const predictions = await this.predictionService.getPredictionsForDay(day);
    const meteobluePredictions = await this.meteoBlueService.getPredictionsForDay(day);

    const batteryProducts = await this.teslaApiService.getBatteryProducts({id: 1});

    const now = new Date();
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() -1);

    const energyHistoryResults = await Promise.all(
      batteryProducts.map((product) =>
        this.teslaApiService
          .getEnergyHistory({id: 1}, String(product.energy_site_id), yesterday, now)
          .then((history) => ({ siteId: String(product.energy_site_id), history })),
      ),
    );
    //console.log(JSON.stringify(energyHistoryResults, null, 2))

    const timeslots: Record<string, ITimeslot> = {};
    for (let h=0; h< 24; h++) {
      for (let mn=0; mn< 60; mn+=5) {
        const timestamp = day.set({ hour: h, minute: mn, second: 0, millisecond: 0 });
        //const solarProductionTimestamp = timestamp.toFormat('yyyy-MM-dd') + ' ' + (new String(h)).padStart(2, '0') + ':' + (new String(mn)).padStart(2, '0')
        const predictionIndex = predictions.findIndex((entry) => DateTime.fromJSDate(entry.timestamp).equals(timestamp));
        const meteobluePredictionIndex = meteobluePredictions.findIndex((entry) => DateTime.fromJSDate(entry.timestamp).equals(timestamp));
        const energyHistoryIndex = energyHistoryResults[0].history.response.time_series.findIndex((entry) => DateTime.fromISO(entry.timestamp).equals(timestamp));
        timeslots[timestamp.toISO({precision: 'second'})!] = (
          {
            timestamp: timestamp.toISO({precision: 'second'}) || '',
            hours: h,
            minutes: mn,
            prediction: predictions[predictionIndex],
            actuals: energyHistoryResults[0].history.response.time_series[energyHistoryIndex] as TActuals
          }
        );           
      }
    }
    return timeslots;
  }
}
