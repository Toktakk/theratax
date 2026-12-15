import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

export class TaxSetAsideDto {
  @Type(() => Number)
  @IsInt()
  @Min(0)
  taxSetAsidePence: number;
}
