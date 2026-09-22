import { Controller, forwardRef, Get, Inject, Query } from '@nestjs/common';
import { TeslaApiService, TeslaEnergyHistoryResponse } from './tesla-api.service';
import { DateTime } from 'luxon';
import { MeteoBlueResponse } from 'src/meteoblue/meteoblue.types';
import * as fs from 'fs';
import { TeslaEnergyHistory } from './tesla-energy-history.entity';
import { PredictionService } from 'src/prediction/prediction.service';
import { SiteService } from 'src/site/site.service';
import { MeteoBlueService } from 'src/meteoblue/meteoblue.service';

@Controller('api/v1/energy')
export class TeslaEnergyController {
  constructor(
    private readonly siteService: SiteService,
    private readonly meteoBlueService: MeteoBlueService,
    private readonly predictionService: PredictionService,
    private readonly teslaApiService: TeslaApiService,
  ) {}

  @Get('today')
  async getEnergyToday(): Promise<Record<string, TeslaEnergyHistoryResponse>> {
    const batteryProducts = await this.teslaApiService.getBatteryProducts({id: 1});

    const now = new Date();
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() -1);

    const results = await Promise.all(
      batteryProducts.map((product) =>
        this.teslaApiService
          .getEnergyHistory({id: 1}, String(product.energy_site_id), yesterday, now)
          .then((history) => ({ siteId: String(product.energy_site_id), history })),
      ),
    );
    return Object.fromEntries(results.map(({ siteId, history }) => [siteId, history]));
  }

  @Get('history')
  async getEnergyHistory(
    //@Query('authorizationCode') authorizationCode: string,
  ): Promise<Record<string, TeslaEnergyHistoryResponse>> {
    const batteryProducts = await this.teslaApiService.getBatteryProducts({id: 1});

    const now = new Date();
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() -1);
    const eightDaysAgo = new Date(now);
    eightDaysAgo.setDate(now.getDate() -9);
    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setDate(now.getDate() -7);

    const results = await Promise.all(
      batteryProducts.map((product) =>
        this.teslaApiService
          .getEnergyHistory({id: 1}, String(product.energy_site_id), yesterday, now)
          .then((history) => ({ siteId: String(product.energy_site_id), history })),
      ),
    );

    /*await Promise.all(
      batteryProducts.map((product) =>
        this.teslaApiService.persistEnergyHistory(String(product.energy_site_id), results)
      ),
    );*/
//console.log(JSON.stringify(results, null, 2));
    return Object.fromEntries(results.map(({ siteId, history }) => [siteId, history]));
  }

  @Get('history2')
  async getEnergyHistory2(
    //@Query('authorizationCode') authorizationCode: string,
  ): Promise<Record<string, TeslaEnergyHistoryResponse>> {
    const batteryProducts = await this.teslaApiService.getBatteryProducts({id: 1});

    const day1 = DateTime.local(2026, 8, 7, 0, 0);
    const day2 = DateTime.local(2026, 8, 7, 23, 59);
    console.log(day1.toJSDate());

    const results = await Promise.all(
      batteryProducts.map((product) =>
        this.teslaApiService
          .getEnergyHistory({id: 1}, String(product.energy_site_id), day1.toJSDate(), day2.toJSDate())
          .then((history) => ({ siteId: String(product.energy_site_id), history })),
      ),
    );

    /*await Promise.all(
      batteryProducts.map((product) =>
        this.teslaApiService.persistEnergyHistory(String(product.energy_site_id), results)
      ),
    );*/
//console.log(JSON.stringify(results, null, 2));
    return Object.fromEntries(results.map(({ siteId, history }) => [siteId, history]));
  }

  getBatteryCharge(batteryLevel: number, timeslot: any, batteryCapacity: number, batteryProtectionThreshold: number, maxChargingThroughput: number) {
    // batteryCharge gets negative when battery is discharging
    let batteryCharge = Math.min(maxChargingThroughput, timeslot.solarProduction - timeslot.energyUse.total_home_usage);

    // Battery fully charged
    if ( (batteryLevel >= batteryCapacity) && (batteryCharge > 0) ) {
      batteryCharge = 0;
    }

    // Battery reaching full charge during that timeslot - adjust batteryCharge as a portion
    if ((batteryLevel + batteryCharge) > batteryCapacity) {
      batteryCharge = batteryCapacity - batteryLevel;
    }

    // Battery discharging and reaching lowest threshold
    if ((batteryLevel + batteryCharge) < (batteryProtectionThreshold * batteryCapacity)) {
      batteryCharge = (batteryProtectionThreshold * batteryCapacity) - batteryLevel;
    }
    return batteryCharge
  }

  @Get('predict')
  async getEnergyPrediction(): Promise<any> {
    let today = DateTime.now();
    const params = this.siteService.getSite();

    const useMock = 'true';
    const forecast = await this.meteoBlueService.getSolarForecast(
      today,
      {
        ...params,
        useMock: useMock === 'true',
      }
    );
    const results = await this.predictionService.predict(today, forecast);
    //console.log(results);
    const homeUsage = results[0].prediction.map(prediction => prediction.estimation.homeUsage);
    //console.log(homeUsage.join(','))
    return Object.fromEntries(results.map(({ siteId, history, prediction }) => [siteId, {prediction}]));
  }
}
