import { Injectable } from '@nestjs/common';

@Injectable()
export class SiteService {
  constructor() {}

  getSite() {
    return {
      lat: -39.496772,
      lon: 176.894769,
      kwp: 7.68,
      slope: 30,
      facing: 317,
      powerEfficiency: 1,
      tracker: 0,
      asl: 0
    };
  }
}
