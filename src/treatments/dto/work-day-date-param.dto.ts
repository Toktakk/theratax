import { Matches } from 'class-validator';

export class WorkDayDateParamDto {
  @Matches(/^\d{2}-\d{2}-\d{4}$/)
  date: string;
}
