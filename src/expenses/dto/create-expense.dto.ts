import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsString,
  Matches,
  Min,
} from 'class-validator';
import {
  EXPENSE_CATEGORY_IDS,
  type ExpenseCategoryId,
} from '../expense-categories.js';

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

  @IsIn(EXPENSE_CATEGORY_IDS, { message: 'Choose an expense type.' })
  category: ExpenseCategoryId;
}
