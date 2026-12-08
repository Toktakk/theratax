import { Type } from 'class-transformer';
import { IsInt, IsOptional, Min } from 'class-validator';

export class GuaranteeDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  weekdayGuaranteePence?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  weekendGuaranteePence?: number;
}
