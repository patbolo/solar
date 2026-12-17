import * as fs from 'fs';
import * as path from 'path';
import { Injectable, NotFoundException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { Between, Repository } from 'typeorm';
import { MeteoBlueResponse, SolarForecastParams } from './meteoblue.types';
import { MeteobluePrediction } from './meteoblue-prediction.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { DateTime } from 'luxon';

const METEOBLUE_BASE_URL = 'https://my.meteoblue.com/v2/packages/pvpro-5min';
const MOCKS_DIR = path.join(process.cwd(), 'mocks');

@Injectable()
export class MeteoBlueService {
  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    @InjectRepository(MeteobluePrediction)
    private meteoBluePredictionRepository: Repository<MeteobluePrediction>,
  ) {}

  async getSolarForecast(date, params: SolarForecastParams): Promise<MeteoBlueResponse> {
    if (params.useMock && this.hasMockResponse(date, params)) {
      return this.getMockResponse(date, params);
    }

    const apiKey = this.configService.getOrThrow<string>('METEO_BLUE_API_KEY');

    const { data } = await firstValueFrom(
      this.httpService.get<MeteoBlueResponse>(METEOBLUE_BASE_URL, {
        params: {
          lat: params.lat,
          lon: params.lon,
          kwp: params.kwp,
          slope: params.slope,
          facing: params.facing,
          power_efficiency: params.powerEfficiency,
          tracker: params.tracker ?? 0,
          ...(params.asl !== undefined && { asl: params.asl }),
          forecastDays: 2,
          apikey: apiKey,
        },
      }),
    );

    return data;
  }

  public saveAsMockResponse(date: DateTime, params: SolarForecastParams, forecast: MeteoBlueResponse): void {
    const filename = this.buildMockFilename(date, params);
    const filepath = path.join(MOCKS_DIR, filename);

    console.log('Saving mock file for meteoblue forecast');
    const raw = fs.writeFileSync(filepath, JSON.stringify(forecast, null, 2));
  }

  public hasMockResponse(date: DateTime, params: SolarForecastParams): boolean {
    const filename = this.buildMockFilename(date, params);
    const filepath = path.join(MOCKS_DIR, filename);

    return fs.existsSync(filepath);
  }

  private getMockResponse(date: DateTime, params: SolarForecastParams): MeteoBlueResponse {
    const filename = this.buildMockFilename(date, params);
    const filepath = path.join(MOCKS_DIR, filename);

    if (!fs.existsSync(filepath)) {
      console.log('Mock file for meteoblue forecast not found', filepath);
      throw new NotFoundException(
        `Mock file not found: ${filename}. Place it in the mocks/ directory.`,
      );
    }
    console.log('Using mock file for meteoblue forecast');
    const raw = fs.readFileSync(filepath, 'utf-8');
    return JSON.parse(raw) as MeteoBlueResponse;
  }

  private buildMockFilename(date: DateTime, params: SolarForecastParams): string {
    const parts: string[] = [
      date.toFormat('yyyy-LL-dd'),
      `lat${params.lat}`,
      `lon${params.lon}`,
      `kwp${params.kwp}`,
      `slope${params.slope}`,
      `facing${params.facing}`,
      `powerEfficiency${params.powerEfficiency}`,
    ];

    if (params.tracker !== undefined) parts.push(`tracker${params.tracker}`);
    if (params.asl !== undefined) parts.push(`asl${params.asl}`);

    return `mock-${parts.join('-')}.json`;
  }

  async persistSolarForecast(
    forecast: MeteoBlueResponse
  ): Promise<any> {
    return Promise.all(
      forecast.data_xmin.pvpower_instant?.map(async (power, index) => {
        const timestamp = new Date(forecast.data_xmin.time[index]);
        power = Math.round(power*1000/12);
        let record = await this.meteoBluePredictionRepository.findOneBy({timestamp});
        if (!record) {
          record = this.meteoBluePredictionRepository.create({
            timestamp,
            power
          });
        } else {
          record.power = power;
        }
        return await this.meteoBluePredictionRepository.save(record);
      })
    );
  }

  async getPredictionsForDay(day: DateTime) {
    const midnight = day.set({hour: 0, minute: 0, second: 0, millisecond: 0});
    const endOfDay = day.set({hour: 23, minute: 55, second: 0, millisecond: 0});
    return await this.meteoBluePredictionRepository.find({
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
