import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

export class UpdateTreatmentLogDto {
  @Type(() => Number)
  @IsInt()
  @Min(0)
  hours: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(59)
  minutes: number;
}
