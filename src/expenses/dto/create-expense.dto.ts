import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsString, Matches, Min } from 'class-validator';

export class CreateExpenseDto {
  @Matches(/^\d{2}-\d{2}-\d{4}$/)
  occurredOn: string;

  @IsString()
  @IsNotEmpty()
  payee: string;

  @IsString()
  @IsNotEmpty()
  detail: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  amountPence: number;
}
