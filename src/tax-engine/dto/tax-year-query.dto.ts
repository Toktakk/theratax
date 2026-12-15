import { Type } from 'class-transformer';
import { IsInt } from 'class-validator';

export class TaxYearQueryDto {
  @Type(() => Number)
  @IsInt()
  taxYear: number;
}
