import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

export interface OtpEmailResult {
  provider: 'ethereal' | 'smtp';
  previewUrl?: string;
}

@Injectable()
export class MailerService {
  private readonly logger = new Logger('Mailer');
  private transporter: nodemailer.Transporter | null = null;
  private provider: 'ethereal' | 'smtp' = 'ethereal';

  private async getTransporter(): Promise<nodemailer.Transporter> {
    if (this.transporter) return this.transporter;

    if (process.env.SMTP_HOST && process.env.SMTP_USER) {
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT ?? '587', 10),
        secure: process.env.SMTP_PORT === '465',
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      });
      this.provider = 'smtp';
      this.logger.log(`Using SMTP host ${process.env.SMTP_HOST}`);
    } else {
      const test = await nodemailer.createTestAccount();
      this.transporter = nodemailer.createTransport({
        host: test.smtp.host,
        port: test.smtp.port,
        secure: test.smtp.secure,
        auth: { user: test.user, pass: test.pass },
        // Some corporate networks / antivirus inject a self-signed cert into
        // outgoing TLS handshakes. Ethereal is for local dev only, so accepting
        // any cert here is acceptable — never do this for real SMTP creds.
        tls: { rejectUnauthorized: false },
      });
      this.provider = 'ethereal';
      this.logger.log('Using Ethereal test SMTP — preview URLs will be returned');
    }
    return this.transporter;
  }

  async sendOtp(email: string, code: string): Promise<OtpEmailResult> {
    const transporter = await this.getTransporter();
    const from = process.env.SMTP_FROM ?? 'Glimmora <no-reply@glimmora.ai>';
    const html = `
      <div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;padding:32px;background:#0f172a;color:#fff;border-radius:12px">
        <h2 style="color:#C4956A;margin:0 0 16px">Glimmora verification code</h2>
        <p>Use the code below to verify your email. It expires in 10 minutes.</p>
        <div style="font-size:36px;letter-spacing:8px;font-weight:700;text-align:center;padding:24px;background:#1e293b;border-radius:8px;margin:24px 0">${code}</div>
        <p style="color:#94a3b8;font-size:12px">If you didn't request this, you can ignore this email.</p>
      </div>`;

    const info = await transporter.sendMail({
      from,
      to: email,
      subject: 'Your Glimmora verification code',
      text: `Your Glimmora verification code is ${code}. It expires in 10 minutes.`,
      html,
    });

    const result: OtpEmailResult = { provider: this.provider };
    if (this.provider === 'ethereal') {
      const url = nodemailer.getTestMessageUrl(info);
      if (url) result.previewUrl = url;
    }
    return result;
  }
}
