import { Module } from '@nestjs/common';
import { OauthControllerController } from './oauth-controller.controller';

@Module({
  controllers: [OauthControllerController]
})
export class OauthModule {}
