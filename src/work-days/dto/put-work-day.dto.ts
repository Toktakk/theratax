import { Type } from 'class-transformer';
import { ArrayNotEmpty, IsInt, Matches } from 'class-validator';

export class PutWorkDayDto {
  @Matches(/^\d{2}-\d{2}-\d{4}$/)
  occurredOn: string;

  @Type(() => Number)
  @IsInt()
  workplaceId: number;

  @ArrayNotEmpty()
  @IsInt({ each: true })
  clientIds: number[];
}
