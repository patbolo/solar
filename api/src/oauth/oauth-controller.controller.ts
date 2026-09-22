import { Controller, Get } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

@Controller()
export class OauthControllerController {

    @Get('.well-known/appspecific/com.tesla.3p.public-key.pem')
    getPublicKey(): string {
        return fs.readFileSync(path.join(process.cwd(), 'public-key.pem'), 'utf-8');
    }

    @Get('oauth/redirect')
    getOAuthRedirect(): string {
        return '';
    }
}
