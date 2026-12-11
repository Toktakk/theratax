import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class CreateTreatmentLogDto {
  @Type(() => Number)
  @IsInt()
  clientNumber: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  hours: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(59)
  minutes: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  treatmentTypeId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  additionalFeeId?: number;
}
