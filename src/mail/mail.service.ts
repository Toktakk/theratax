import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { Resend } from 'resend';

const NOT_CONFIGURED = 'Password reset email is not configured';
const SEND_FAILED = 'Could not send the reset email';

function requiredMailEnv(name: string): string {
  const value = process.env[name];
  if (value === undefined || value.trim().length === 0) {
    throw new ServiceUnavailableException(NOT_CONFIGURED);
  }
  return value.trim();
}

@Injectable()
export class MailService {
  ensureConfigured(): void {
    requiredMailEnv('RESEND_API_KEY');
    requiredMailEnv('MAIL_FROM');
    requiredMailEnv('CLIENT_ORIGIN');
  }

  async sendPasswordReset(to: string, token: string): Promise<void> {
    this.ensureConfigured();
    const origin = requiredMailEnv('CLIENT_ORIGIN').replace(/\/+$/, '');
    const link = `${origin}/forgot-password?token=${encodeURIComponent(token)}`;
    const resend = new Resend(requiredMailEnv('RESEND_API_KEY'));

    try {
      const { error } = await resend.emails.send({
        from: requiredMailEnv('MAIL_FROM'),
        to,
        subject: 'Reset your TheraTax password',
        text: [
          'Open this link to set a new password. It expires in 30 minutes.',
          '',
          link,
          '',
          'If you did not ask for this, you can ignore this email.',
        ].join('\n'),
      });
      if (error) {
        throw new ServiceUnavailableException(SEND_FAILED);
      }
    } catch (caught) {
      if (caught instanceof ServiceUnavailableException) {
        throw caught;
      }
      throw new ServiceUnavailableException(SEND_FAILED);
    }
  }
}
