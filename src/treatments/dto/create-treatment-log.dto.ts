import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class CreateTreatmentLogDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  clientNumber?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  clientId?: number;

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
