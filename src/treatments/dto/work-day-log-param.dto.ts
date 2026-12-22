import { Type } from 'class-transformer';
import { IsInt, Matches, Min } from 'class-validator';

export class WorkDayLogParamDto {
  @Matches(/^\d{2}-\d{2}-\d{4}$/)
  date: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  id: number;
}
