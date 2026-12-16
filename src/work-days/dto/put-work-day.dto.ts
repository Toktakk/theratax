import { Type } from 'class-transformer';
import { IsArray, IsInt, IsOptional, Matches } from 'class-validator';

export class PutWorkDayDto {
  @Matches(/^\d{2}-\d{2}-\d{4}$/)
  occurredOn: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  workplaceId?: number;

  @IsArray()
  @IsInt({ each: true })
  clientIds: number[];
}
