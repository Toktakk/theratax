import { Type } from 'class-transformer';
import { IsIn, IsInt, Matches } from 'class-validator';

export class CreateInvoiceDto {
  @IsIn(['workplace', 'client'])
  recipientType: 'workplace' | 'client';

  @Type(() => Number)
  @IsInt()
  recipientId: number;

  @IsIn(['day', 'week', 'month'])
  periodKind: 'day' | 'week' | 'month';

  @Matches(/^\d{2}-\d{2}-\d{4}$/)
  periodStart: string;
}
