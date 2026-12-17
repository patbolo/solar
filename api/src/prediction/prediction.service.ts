import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, MoreThan, MoreThanOrEqual, Repository } from 'typeorm';
import { DateTime } from 'luxon';
import { MeteoBlueResponse } from 'src/meteoblue/meteoblue.types';
import { TeslaApiService, TeslaEnergyHistoryResponse } from 'src/tesla/tesla-api.service';
import { TeslaEnergyHistory } from 'src/tesla/tesla-energy-history.entity';
import { Prediction } from './prediction.entity';

export type TPrediction = {
  siteId: string;
  history: TeslaEnergyHistoryResponse[];
  prediction: {
    timestamp: {
      iso: string;
      hours: number;
      minutes: number;
    },
    // What usage and production will be based on history and solar estimate
    estimation: {
      homeUsage: number;
      solarToHome: number;
      solarToBattery: number;
      gridToHome: number;
      gridToBattery: number;
      batteryToHome: number;
      batteryChargeUnbounded: number;
      batteryCharge: number;
      batteryPercentage: number;
      solarProduction: number;
    }
  }[];
}

export type TEnergyHistory = {
  siteId: string;
  history: TeslaEnergyHistoryResponse[];
}[];

@Injectable()
export class PredictionService {
  constructor(
    private readonly teslaApiService: TeslaApiService,
    @InjectRepository(Prediction)
    private predictionRepository: Repository<Prediction>,
  ) {}

  getBatteryCharge(batteryLevel: number, homeUsage: number, solarProduction: number, batteryCapacity: number, batteryProtectionThreshold: number, maxChargingThroughput: number) {
    // batteryCharge gets negative when battery is discharging
    let batteryCharge = Math.min(maxChargingThroughput, solarProduction - homeUsage);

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

  async fetchEnergyHistory(tomorrow: DateTime): Promise<TEnergyHistory> {
    const batteryProducts = await this.teslaApiService.getBatteryProducts({id: 1});
    let today = DateTime.now();
    
    const dates = [
      tomorrow.minus({ day: 20 }),
      tomorrow.minus({ day: 19 }),
      tomorrow.minus({ day: 18 }),
      tomorrow.minus({ day: 17 }),
      tomorrow.minus({ day: 16 }),
      tomorrow.minus({ day: 15 }),
      tomorrow.minus({ day: 13 }),
      tomorrow.minus({ day: 12 }),
      tomorrow.minus({ day: 11 }),
      tomorrow.minus({ day: 10 }),
      tomorrow.minus({ day: 9 }),
      tomorrow.minus({ day: 8 }),
      tomorrow.minus({ day: 6 }),
      tomorrow.minus({ day: 5 }),
      tomorrow.minus({ day: 4 }),
      tomorrow.minus({ day: 3 }),
      tomorrow.minus({ day: 2 }),
      tomorrow.minus({ day: 1 }),
      tomorrow.minus({ day: 21 }),
      tomorrow.minus({ day: 14 }),
      tomorrow.minus({ day: 7 }),
    ];
    //const today = tomorrow.minus({ day: 1 });

    

    const energyHistory = await Promise.all(
      batteryProducts.map((product) => {
        const requests: Promise<TeslaEnergyHistoryResponse>[] = [];
        for (const date of dates) {
          requests.push(this.teslaApiService.getEnergyHistory({id: 1}, String(product.energy_site_id), date.toJSDate(), date.toJSDate()));
        }
        return Promise.all(requests).then((history) => ({ siteId: String(product.energy_site_id), history }))
        }
      ),
    );

    return energyHistory;
  }

  getEnergyUsageTimeslots(day: DateTime, history: TeslaEnergyHistoryResponse[]) {
    const timeslots: Record<string, any> = {};
    for (let h=0; h< 24; h++) {
      for (let mn=0; mn< 60; mn+=5) {
        const acc:{
          energyUse: TeslaEnergyHistory|undefined,
          //solarProduction: number
        }[] = [];
        history.forEach((history) =>{
          const timeseries = history.response.time_series;
          const energyUseEntry = timeseries.find((entry) => entry.timestamp.toString().includes('T'+ (new String(h)).padStart(2, '0') + ':' + (new String(mn)).padStart(2, '0')));
          //const solarProductionIndex = solar.data_xmin.time.findIndex((entry) => entry.toString().includes(' ' + (new String(h)).padStart(2, '0') + ':' + (new String(mn)).padStart(2, '0')))
          //const solarProductionPower = (solarProductionIndex ? solar.data_xmin.pvpower_instant[solarProductionIndex] : 0) * 1000 / 12;
          acc.push({
            energyUse: energyUseEntry,
            //solarProduction: solarProductionPower
          });
        });
        const timestamp = day.set({ hour: h, minute: mn });
        const sum = (acc.length * (acc.length+1))/2;
        timeslots[timestamp.toISO({precision: 'second'})!] = (
          acc.reduce((prev, current, index) => {
            const coef = (index+1) / sum;
            prev.energyUse.total_battery_discharge += (current.energyUse?.total_battery_discharge || 0) * coef;
            prev.energyUse.total_home_usage += (current.energyUse?.total_home_usage || 0) * coef;
            //prev.solarProduction = current.solarProduction;

            return prev;
          }, {
            timestamp: timestamp.toISO({precision: 'second'}) || '',
            hours: h,
            minutes: mn,
            energyUse: {
              total_battery_discharge: 0,
              total_home_usage: 0
            },
            //solarProduction: 0
          })
        );           
      }
    }
    return timeslots;
  }

  getSolarGenerationTimeslots(day: DateTime, solar: MeteoBlueResponse) {
    const timeslots: Record<string, any> = {};
    for (let h=0; h< 24; h++) {
      for (let mn=0; mn< 60; mn+=5) {
        const timestamp = day.set({ hour: h, minute: mn });
        const solarProductionTimestamp = timestamp.toFormat('yyyy-MM-dd') + ' ' + (new String(h)).padStart(2, '0') + ':' + (new String(mn)).padStart(2, '0')
        const solarProductionIndex = solar.data_xmin.time.findIndex((entry) => entry.toString().includes(solarProductionTimestamp));
        timeslots[timestamp.toISO({precision: 'second'})!] = (
          {
            timestamp: timestamp.toISO({precision: 'second'}) || '',
            hours: h,
            minutes: mn,
            solarProduction: (solarProductionIndex ? solar.data_xmin.pvpower_instant[solarProductionIndex] : 0) * 1000 / 12
          }
        );           
      }
    }
    return timeslots;
  }

  /**
   * Calculate the ideal charge in kWh for the start of peak hour, so that the charge doesn't go below the battery protection threshold
   * @param tomorrow 
   * @param energyUsageTimeslots 
   * @param solarGenerationTimeslots 
   * @param batteryCapacity 
   * @param batteryProtectionThreshold 
   * @returns Battery energy in kWh
   */
  getBatteryChargeLevelForPeakHour(
    tomorrow: DateTime,
    energyUsageTimeslots: Record<string, any>,
    solarGenerationTimeslots: Record<string, any>,
    batteryCapacity: number,
    batteryProtectionThreshold: number
  ) {
    let offgridBattery = 0;
    let localMinima = batteryCapacity;
    let localMaxima = -batteryCapacity;
    let fullBatteryBySolar = false;
    for (let h=0; h< 24; h++) {
      for (let mn=0; mn< 60; mn+=5) {
        const isPeakHour = ((h * 60 + mn) >= 7*60) && ((h * 60 + mn) < 23*60);
        if (!isPeakHour) {
          continue;
        }

        const timestamp = tomorrow.set({ hour: h, minute: mn });

        const timeslotKey = timestamp.toISO({precision: 'second'})!;

        const energyUsageTimeslot = energyUsageTimeslots[timeslotKey];
        const solarGenerationTimeslot = solarGenerationTimeslots[timeslotKey];

        const homeUsage = energyUsageTimeslot.energyUse.total_home_usage;
        const solarToHome = Math.min(solarGenerationTimeslot.solarProduction, homeUsage);
        const solarToBattery = solarGenerationTimeslot.solarProduction-solarToHome;
        offgridBattery = offgridBattery - (homeUsage-solarToHome) + solarToBattery;

        if (!fullBatteryBySolar) {
          localMinima = Math.min(localMinima, offgridBattery);
          localMaxima = Math.max(localMaxima, offgridBattery);
          fullBatteryBySolar = (localMaxima - localMinima) > batteryCapacity;
        }          
      }
    }

    return Math.abs(localMinima) + batteryCapacity*batteryProtectionThreshold;
  }

  async predict(today: DateTime, solar: MeteoBlueResponse): Promise<TPrediction[]> {
    const results: TPrediction[] = [];

    today = today.set({ hour: 23, minute: 59, second: 0 });
    const tomorrow = today.plus({ day: 1 });

    const energyHistory = await this.fetchEnergyHistory(tomorrow);

    energyHistory.forEach((history) => {
      const predictions: TPrediction['prediction'] = [];

      const energyUsageTimeslots = this.getEnergyUsageTimeslots(tomorrow, history.history);
      const solarGenerationTimeslots = this.getSolarGenerationTimeslots(tomorrow, solar);

      
      const batteryProtectionThreshold = 5/100;
      const batteryCapacity = 14004; // Battery capacity in kWh
      let batteryChargeUnbounded = batteryCapacity;
      let batteryCharge = batteryCapacity;
      let batteryPercentage = batteryCharge / batteryCapacity * 100;

      const batteryChargingFromGridThroughput = {
        self_consumption: 1500/60*5, // 1500Wh, within a 5mn interval
        autonomous: 5000/60*5, // 5000Wh, within a 5mn interval
      }

      const batteryChargeLevelForPeakHour = this.getBatteryChargeLevelForPeakHour(
        tomorrow,
        energyUsageTimeslots,
        solarGenerationTimeslots,
        batteryCapacity,
        batteryProtectionThreshold
      );

      batteryCharge = batteryChargeUnbounded = 0;

      console.log({batteryChargeLevelForPeakHour});

      for (let h=0; h< 24; h++) {
        for (let mn=0; mn< 60; mn+=5) {
          const isPeakHour = ((h * 60 + mn) >= 7*60) && ((h * 60 + mn) < 23*60);
          const timestamp = tomorrow.set({ hour: h, minute: mn });

          const timeslotKey = timestamp.toISO({precision: 'second'})!;

          const energyUsageTimeslot = energyUsageTimeslots[timeslotKey];
          const solarGenerationTimeslot = solarGenerationTimeslots[timeslotKey];

          const homeUsage = energyUsageTimeslot.energyUse.total_home_usage;
          const solarToHome = Math.min(solarGenerationTimeslot.solarProduction, homeUsage);
          const solarToBattery = batteryCharge<batteryCapacity ? solarGenerationTimeslot.solarProduction-solarToHome : 0;

          
          const gridToHome = isPeakHour ? 
            (batteryCharge<=batteryCapacity*batteryProtectionThreshold ? Math.min(homeUsage, batteryCapacity*batteryProtectionThreshold-batteryCharge) : 0) :
            homeUsage;
          const batteryToHome = isPeakHour ? 
            (batteryCharge>batteryCapacity*batteryProtectionThreshold ? homeUsage-solarToHome : 0) :
            0;
          const gridToBattery = isPeakHour ? 
            (batteryCharge<=batteryCapacity*batteryProtectionThreshold ? Math.min(batteryChargingFromGridThroughput.self_consumption, batteryCapacity*batteryProtectionThreshold-batteryCharge) : 0) :
            (batteryCharge<=batteryChargeLevelForPeakHour ? Math.min(batteryChargingFromGridThroughput.autonomous, batteryChargeLevelForPeakHour-batteryCharge) : 0);

          batteryChargeUnbounded = batteryChargeUnbounded + solarToBattery + gridToBattery - batteryToHome;
          batteryCharge = Math.max(batteryCapacity*batteryProtectionThreshold, Math.min(batteryCapacity, batteryChargeUnbounded));
          batteryPercentage = batteryCharge / batteryCapacity * 100;

          predictions.push({
            timestamp: {
              iso: timeslotKey,
              hours: h,
              minutes: mn,
            },
            estimation: {
              homeUsage,
              solarToHome,
              solarToBattery,
              gridToHome,
              gridToBattery,
              batteryToHome,
              batteryChargeUnbounded,
              batteryCharge,
              batteryPercentage,
              solarProduction: solarGenerationTimeslot.solarProduction,
            }
          });
        }
      }

      results.push({
        siteId: history.siteId,
        history: history.history,
        prediction: predictions
      })
    }); 

    return results;
  }

  async persistPrediction(
    sites: TPrediction[]
  ): Promise<any> {
    const dbOps: Promise<Prediction>[] = [];
    for(let site of sites) {
      for (let prediction of site.prediction) {
        const timestamp = new Date(prediction.timestamp.iso);
        let record = await this.predictionRepository.findOneBy({timestamp});
        let data = {
          siteId: site.siteId,
          timestamp,
          homeUsage: Math.round(prediction.estimation.homeUsage),
          solarToHome: Math.round(prediction.estimation.solarToHome),
          solarToBattery: Math.round(prediction.estimation.solarToBattery),
          gridToHome: Math.round(prediction.estimation.gridToHome),
          gridToBattery: Math.round(prediction.estimation.gridToBattery),
          batteryToHome: Math.round(prediction.estimation.batteryToHome),
          batteryCharge: Math.round(prediction.estimation.batteryCharge),
          batteryPercentage: Math.round(prediction.estimation.batteryPercentage),
          solarProduction: Math.round(prediction.estimation.solarProduction),
        };
        if (!record) {
          record = this.predictionRepository.create(data);
        } else {
          record = { ...record, ...data };
        }
        
        dbOps.push(this.predictionRepository.save(record));
      }      
    }
    return Promise.all(dbOps);
  }

  async getPredictionsForDay(day: DateTime) {
    const midnight = day.set({hour: 0, minute: 0, second: 0, millisecond: 0});
    const endOfDay = day.set({hour: 23, minute: 55, second: 0, millisecond: 0});
    return await this.predictionRepository.find({
      where: [
        {
          timestamp: Between(midnight.toJSDate(), endOfDay.toJSDate()),
        }
      ],
      order: {
        timestamp: 'ASC',
      },
    });
  }
}
