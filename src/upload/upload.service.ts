import {
  CreateBucketCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { receiptContentType } from './receipt-bytes.js';

const MAX_RECEIPT_BYTES = 10 * 1024 * 1024;
const LINK_SECONDS = 60 * 15;
const RECEIPT_REJECTED = 'Receipt must be a JPEG, PNG, WebP, or PDF';

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (value === undefined || value.length === 0) {
    throw new Error(`${name} is not set`);
  }
  return value;
}

function isMissingBucket(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  const status = (error as { $metadata?: { httpStatusCode?: number } })
    .$metadata?.httpStatusCode;
  return status === 404;
}

@Injectable()
export class UploadService implements OnModuleInit {
  private readonly client: S3Client;
  private readonly bucket: string;

  constructor(private readonly prisma: PrismaService) {
    this.bucket = requiredEnv('S3_BUCKET');
    this.client = new S3Client({
      endpoint: requiredEnv('S3_ENDPOINT'),
      region: process.env.S3_REGION || 'us-east-1',
      forcePathStyle: true,
      credentials: {
        accessKeyId: requiredEnv('S3_ACCESS_KEY'),
        secretAccessKey: requiredEnv('S3_SECRET_KEY'),
      },
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
    });
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.client.send(new HeadBucketCommand({ Bucket: this.bucket }));
    } catch (error) {
      if (!isMissingBucket(error)) {
        throw error;
      }
      await this.client.send(new CreateBucketCommand({ Bucket: this.bucket }));
    }
  }

  async saveReceipt(
    userId: number,
    expenseId: number,
    file: { buffer: Buffer } | undefined,
  ) {
    await this.ownedExpense(userId, expenseId);
    if (file === undefined || file.buffer.length > MAX_RECEIPT_BYTES) {
      throw new BadRequestException(RECEIPT_REJECTED);
    }
    const contentType = receiptContentType(file.buffer);
    if (contentType === null) {
      throw new BadRequestException(RECEIPT_REJECTED);
    }
    const storageKey = `receipts/${userId}/${expenseId}`;
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: storageKey,
        Body: file.buffer,
        ContentType: contentType,
      }),
    );
    await this.prisma.receipt.upsert({
      where: { expenseId },
      create: {
        expenseId,
        contentType,
        byteSize: file.buffer.length,
        storageKey,
      },
      update: {
        contentType,
        byteSize: file.buffer.length,
        storageKey,
      },
    });
    return {
      expenseId,
      contentType,
      byteSize: file.buffer.length,
    };
  }

  async receiptLink(userId: number, expenseId: number) {
    const expense = await this.ownedExpense(userId, expenseId);
    if (expense.receipt === null) {
      throw new NotFoundException('Receipt was not found');
    }
    const url = await getSignedUrl(
      this.client,
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: expense.receipt.storageKey,
      }),
      { expiresIn: LINK_SECONDS },
    );
    return {
      url,
      expiresAt: new Date(Date.now() + LINK_SECONDS * 1000).toISOString(),
    };
  }

  private async ownedExpense(userId: number, expenseId: number) {
    const expense = await this.prisma.expense.findFirst({
      where: { id: expenseId, userId },
      include: { receipt: true },
    });
    if (!expense) {
      throw new NotFoundException();
    }
    return expense;
  }
}
