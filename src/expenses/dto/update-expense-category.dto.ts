import { IsIn } from 'class-validator';
import {
  EXPENSE_CATEGORY_IDS,
  type ExpenseCategoryId,
} from '../expense-categories.js';

export class UpdateExpenseCategoryDto {
  @IsIn(EXPENSE_CATEGORY_IDS, { message: 'Choose an expense type.' })
  category: ExpenseCategoryId;
}
