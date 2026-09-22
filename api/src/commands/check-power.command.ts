import { Command, CommandRunner, Option } from 'nest-commander';
import { TeslaApiService } from 'src/tesla/tesla-api.service';
import { PredictionService } from 'src/prediction/prediction.service';

interface CheckPowerCommandOptions {
  operation?: 'autonomous'|'self_consumption';
  backupReserve?: number;
}

/**
 * Running this command: nest build && node dist/cmd check-power
 */
@Command({ name: 'check-power', description: 'Optimize power settings based on projected usage' })
export class CheckPowerCommand extends CommandRunner {
  constructor(
    private teslaApiService: TeslaApiService,
    private predictionService: PredictionService,
  ) {
    super()
  }

  @Option({
    flags: '-o, --operation [string]',
    description: 'Type of operation ("autonomous", or "self_consumption")',
  })
  parseOperation(val: string): string {
    return val;
  }

  @Option({
    flags: '-r, --backupReserve [number]',
    description: 'Percentage for backup reserve between 0 and 100',
  })
  parseBackupReserve(val: string): number {
    return Number(val);
  }

  async run(
    passedParam: string[],
    options?: CheckPowerCommandOptions,
  ): Promise<void> {
    const batteryProducts = await this.teslaApiService.getBatteryProducts({id: 1});
    //console.log(batteryProducts);

    const backupReserve = options?.backupReserve;
    const operation = options?.operation;

    if (!backupReserve || !operation) {
      throw new Error ('Invalid parameters');
    }

    console.log({operation, backupReserve});

    const results = await Promise.all(
      batteryProducts.map((product) =>
        Promise.all([
          this.teslaApiService.setOperation({id: 1}, String(product.energy_site_id), operation),
          this.teslaApiService.setBackupReserve({id: 1}, String(product.energy_site_id), backupReserve || 20),
        ])
      ),
    ) as any;
  }
}