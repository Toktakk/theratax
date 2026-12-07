import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {
    return 'TheraTax. Calm books. Clear mind.';
  }
}
