import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

interface MailOptions {
  to: string;
  subject: string;
  text?: string;
  html?: string;
}

/**
 * Thin wrapper around nodemailer. When MAIL_ENABLED is false (or no SMTP host
 * is reachable) emails are logged instead of sent so local development and
 * tests never block on a mail server.
 */
@Injectable()
export class MailService implements OnModuleInit {
  private readonly logger = new Logger(MailService.name);
  private transporter?: nodemailer.Transporter;
  private enabled = false;
  private from = 'KiraDesk AI <no-reply@kiradesk.local>';

  constructor(private readonly config: ConfigService) {}

  onModuleInit() {
    const mail = this.config.get('mail');
    this.enabled = !!mail?.enabled;
    this.from = mail?.from || this.from;

    if (!this.enabled) {
      this.logger.log('Mail disabled - emails will be logged only');
      return;
    }

    this.transporter = nodemailer.createTransport({
      host: mail.host,
      port: mail.port,
      secure: mail.secure,
      auth: mail.user ? { user: mail.user, pass: mail.pass } : undefined,
    });
    this.logger.log(`Mail enabled via ${mail.host}:${mail.port}`);
  }

  get appUrl(): string {
    return this.config.get<string>('mail.appUrl') || 'http://localhost:3000';
  }

  async send(options: MailOptions): Promise<void> {
    if (!this.enabled || !this.transporter) {
      this.logger.debug(`[mail:skipped] to=${options.to} subject="${options.subject}"`);
      return;
    }
    try {
      await this.transporter.sendMail({
        from: this.from,
        to: options.to,
        subject: options.subject,
        text: options.text,
        html: options.html,
      });
      this.logger.debug(`Sent email to ${options.to}: ${options.subject}`);
    } catch (err) {
      // Never let email failures break the request flow.
      this.logger.warn(`Failed to send email to ${options.to}: ${(err as Error).message}`);
    }
  }
}
