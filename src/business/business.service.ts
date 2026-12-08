import { BadRequestException, Injectable } from '@nestjs/common';
import { toPublicUser, type PublicUser } from '../auth/public-user.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { UpdateBusinessDto } from './dto/update-business.dto.js';

const requiredTextFields = [
  'businessName',
  'addressLine1',
  'city',
  'postcode',
] as const;

type BusinessUpdate = {
  businessName?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  postcode?: string;
  defaultHourlyRatePence?: number;
};

function trimmed(value: string, allowEmpty: boolean): string {
  const text = value.trim();
  if (!allowEmpty && text.length === 0) {
    throw new BadRequestException('Business field is empty');
  }
  return text;
}

@Injectable()
export class BusinessService {
  constructor(private readonly prisma: PrismaService) {}

  async update(userId: number, dto: UpdateBusinessDto): Promise<PublicUser> {
    const data: BusinessUpdate = {};

    for (const key of requiredTextFields) {
      const value = dto[key];
      if (value === undefined) {
        continue;
      }
      data[key] = trimmed(value, false);
    }

    if (dto.addressLine2 !== undefined) {
      data.addressLine2 = trimmed(dto.addressLine2, true);
    }

    if (dto.defaultHourlyRatePence !== undefined) {
      data.defaultHourlyRatePence = dto.defaultHourlyRatePence;
    }

    const user = await this.prisma.user.update({
      where: { id: userId },
      data,
    });
    return toPublicUser(user);
  }
}
