import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom, of } from 'rxjs';
import { TeslaEnergyHistory } from './tesla-energy-history.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TeslaAuthService } from './tesla-auth.service';
import { TeslaFleetAPIToken } from './tesla-fleet-api-token.entity';
import { DateTime } from 'luxon';

// ── Products ─────────────────────────────────────────────────────────────────

export interface TeslaProductComponents {
  battery: boolean;
  solar: boolean;
  solar_type: string;
  grid: boolean;
  load_meter: boolean;
  market_type: string;
}

export interface TeslaProduct {
  energy_site_id: number;
  resource_type: string;
  id: string;
  asset_site_id: string;
  site_name: string;
  gateway_id: string;
  components: TeslaProductComponents;
  // Solar-specific
  solar_power?: number;
  solar_type?: string;
  // Battery-specific
  energy_left?: number;
  total_pack_energy?: number;
  percentage_charged?: number;
  battery_type?: string;
  backup_capable?: boolean;
  battery_power?: number;
  storm_mode_enabled?: boolean;
  powerwall_onboarding_settings_set?: boolean;
  sync_grid_alert_enabled?: boolean;
  breaker_alert_enabled?: boolean;
}

export interface TeslaProductsResponse {
  response: TeslaProduct[];
  count: number;
}

export type TeslaBatteryProduct = TeslaProduct & {
  resource_type: 'battery';
};

export interface TeslaEnergyHistoryResponse {
  response: {
    serial_number: string;
    period: string;
    time_zone_offset: number;
    time_series: TeslaEnergyHistory[];
  };
}

export interface TeslaEnergyLiveStatus {
  response: {
    solar_power: number;
    energy_left: number;
    total_pack_energy: number;
    percentage_charged: number;
    backup_capable: boolean;
    battery_power: number;
    load_power: number;
    grid_status: string; //"Active",
    grid_power: number;
    island_status: string; //"on_grid",
    storm_mode_active: boolean;
    timestamp: string;
  };
}

// ── Service ───────────────────────────────────────────────────────────────────

@Injectable()
export class TeslaApiService {
  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    @InjectRepository(TeslaEnergyHistory)
    private teslaEnergyHistoryRepository: Repository<TeslaEnergyHistory>,
    @InjectRepository(TeslaFleetAPIToken)
    private teslaFleetAPITokenRepository: Repository<TeslaFleetAPIToken>,
    private readonly teslaAuthService: TeslaAuthService,
  ) {}

  async sendRequest<T = unknown>(
    user: { id: number },
    verb: string,
    relativeUrl: string,
    params?: Record<string, any>,
    payload?: Record<string, any>,
  ): Promise<T> {
    const baseUrl = this.configService.getOrThrow<string>('TESLA_BASE_API_URL');

    let tokenRecord = await this.teslaFleetAPITokenRepository.findOneBy({user_id: user.id});
    if (!tokenRecord) {
      // TODO Handle better
      console.log('Token not found');
      //throw new Error('No token record found');
      tokenRecord = this.teslaFleetAPITokenRepository.create({
        expires: new Date('1970-01-01T00:00:00Z')
      });
    }

    const now = DateTime.now();
    const expires = DateTime.fromJSDate(tokenRecord.expires);

    if (expires < now) {
      console.log('Token expired - renewing');
      const newToken = await this.teslaAuthService.refreshToken(tokenRecord);
      tokenRecord.timestamp = now.toJSDate();
      tokenRecord.access_token = newToken.access_token as string;
      tokenRecord.expires = now.plus({seconds: newToken.expires_in}).toJSDate();
      tokenRecord.id_token = newToken.id_token as string;
      tokenRecord.refresh_token = newToken.refresh_token as string;
      await this.teslaFleetAPITokenRepository.save(tokenRecord);
    }

    const { data } = await firstValueFrom(
      this.httpService.request<T>({
        method: verb,
        url: `${baseUrl}${relativeUrl}`,
        headers: {
          Authorization: `Bearer ${tokenRecord.access_token}`,
          Accept: 'application/json'
        },
        params,
        data: payload,
      }),
    );

    return data;
  }

  async getProducts(user: {id: number}): Promise<TeslaProductsResponse> {
    return this.sendRequest<TeslaProductsResponse>(user, 'GET', '/api/1/products');
  }

  async getBatteryProducts(user: {id: number}): Promise<TeslaBatteryProduct[]> {
    const { response } = await this.getProducts(user);
    return response.filter(
      (p): p is TeslaBatteryProduct => p.resource_type === 'battery',
    );
  }

  async getEnergyHistory(
    user: {id: number},
    energySiteId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<TeslaEnergyHistoryResponse> {
    
    return this.sendRequest<TeslaEnergyHistoryResponse>(
      user,
      'GET',
      `/api/1/energy_sites/${energySiteId}/calendar_history`,
      {
        kind: 'energy',
        start_date: startDate.toISOString(),
        end_date: endDate.toISOString(),
        period: 'day',
        time_zone: 'Pacific/Auckland',
      },
    );
  }

  async getLiveStatus(
    user: {id: number},
    energySiteId: string,
  ): Promise<TeslaEnergyLiveStatus> {
    
    return this.sendRequest<TeslaEnergyLiveStatus>(
      user,
      'GET',
      `/api/1/energy_sites/${energySiteId}/live_status`,
    );
  }

  async getSiteInfo(
    user: {id: number},
    energySiteId: string,
  ): Promise<any> {
    
    return this.sendRequest<TeslaEnergyLiveStatus>(
      user,
      'GET',
      `/api/1/energy_sites/${energySiteId}/site_info`,
    );
  }

  async persistEnergyHistory(
    energySiteId: string,
    historyResponse: {
      siteId: string;
      history: TeslaEnergyHistoryResponse;
    }[]
  ): Promise<any> {
    const siteData = historyResponse.find((item) => item.siteId === energySiteId);
    //console.log(JSON.stringify(siteData?.history, null, 2));
    const timeSeries = siteData?.history.response.time_series;
    if (!timeSeries) {
      return of(null);
    }
    return Promise.all(
      timeSeries?.map((serie) => this.teslaEnergyHistoryRepository.save(this.teslaEnergyHistoryRepository.create(serie)))
    );
  }

  async setOperation(
    user: {id: number},
    energySiteId: string,
    defaultRealMode: 'autonomous'|'self_consumption',
  ): Promise<any> {
    
    return this.sendRequest<any>(
      user,
      'POST',
      `/api/1/energy_sites/${energySiteId}/operation`,
      {},
      {
        default_real_mode: defaultRealMode
      }
    );
  }

  async setBackupReserve(
    user: {id: number},
    energySiteId: string,
    backupReservePercent: number,
  ): Promise<any> {
    
    return this.sendRequest<any>(
      user,
      'POST',
      `/api/1/energy_sites/${energySiteId}/backup`,
      {},
      {
        backup_reserve_percent: backupReservePercent
      }
    ).catch((reason) => console.log(reason));
  }
}
