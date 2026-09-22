import { AppModule } from './app.module';
import 'reflect-metadata';
import * as dotenv from "dotenv";
import { CommandFactory } from 'nest-commander';
dotenv.config({ quiet: true });

async function bootstrap() {
  await CommandFactory.run(AppModule);
}
bootstrap();
