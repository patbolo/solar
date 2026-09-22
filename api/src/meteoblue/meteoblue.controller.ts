import { Controller, Get, Query, ParseFloatPipe, ParseIntPipe } from '@nestjs/common';
import { MeteoBlueService } from './meteoblue.service';
import { MeteoBlueResponse } from './meteoblue.types';
import { DateTime } from 'luxon';

@Controller('api/v1/forecast')
export class MeteoBlueController {
  constructor(private readonly meteoBlueService: MeteoBlueService) {}

  @Get()
  async getSolarForecast(
    @Query('lat', ParseFloatPipe) lat: number,
    @Query('lon', ParseFloatPipe) lon: number,
    @Query('kwp', ParseFloatPipe) kwp: number,
    @Query('slope', ParseFloatPipe) slope: number,
    @Query('facing', ParseFloatPipe) facing: number,
    @Query('powerEfficiency', ParseFloatPipe) powerEfficiency: number,
    @Query('tracker', new ParseIntPipe({ optional: true })) tracker?: number,
    @Query('asl', new ParseFloatPipe({ optional: true })) asl?: number,
    @Query('useMock') useMock?: string,
  ): Promise<MeteoBlueResponse> {
    const date = DateTime.now();
    const params = { lat, lon, kwp, slope, facing, powerEfficiency, tracker, asl };
    const forecast = await this.meteoBlueService.getSolarForecast(
      date,
      {
        ...params,
        useMock: useMock === 'true',
      }
    );

    if (useMock !== 'true') {
      this.meteoBlueService.saveAsMockResponse(date, params, forecast);
    }
    this.meteoBlueService.persistSolarForecast(forecast);

    return forecast;
  }
}
