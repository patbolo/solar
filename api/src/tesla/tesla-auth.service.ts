import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { TeslaFleetAPIToken } from './tesla-fleet-api-token.entity';

export type TeslaFleetAPITokenResponse = {
  "access_token": string;
  "expires_in": number;
  "id_token": string;
  "refresh_token": string;
  "token_type": "Bearer"
}

@Injectable()
export class TeslaAuthService {
  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  async getCodeExchange(authorizationCode: string): Promise<Partial<TeslaFleetAPITokenResponse>> {
    const baseUrl = this.configService.getOrThrow<string>('TESLA_AUTH_URL');
    const clientId = this.configService.getOrThrow<string>('TESLA_API_CLIENT_ID');
    const clientSecret = this.configService.getOrThrow<string>('TESLA_API_CLIENT_SECRET');
    const redirectUri = this.configService.getOrThrow<string>('TESLA_API_REDIRECT_URL');

    const { data } = await firstValueFrom(
      this.httpService.post<{ access_token: string }>(
        `${baseUrl}/oauth2/v3/token`,
        {
          grant_type: 'authorization_code',
          client_id: clientId,
          client_secret: clientSecret,
          code: authorizationCode,
          audience: baseUrl,
          redirect_uri: redirectUri,
        },
        {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
        }
      ),
    );

    return data;
  }

  async refreshToken(oldTokenRecord: TeslaFleetAPIToken): Promise<Partial<TeslaFleetAPITokenResponse>> {
    const baseUrl = this.configService.getOrThrow<string>('TESLA_AUTH_URL');
    const clientId = this.configService.getOrThrow<string>('TESLA_API_CLIENT_ID');

    const { data } = await firstValueFrom(
      this.httpService.post<{ access_token: string }>(
        `${baseUrl}/oauth2/v3/token`,
        {
          grant_type: 'refresh_token',
          client_id: clientId,
          refresh_token: oldTokenRecord.refresh_token,
        },
        {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
        }
      ),
    );

    return data;
  }
}
