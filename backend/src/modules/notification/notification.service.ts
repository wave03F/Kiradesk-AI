import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { MailService } from '../mail/mail.service';

interface CreateNotificationInput {
  userId: string;
  title: string;
  body?: string;
  type?: string;
  link?: string;
  /** Also deliver this notification by email. */
  email?: boolean;
}

@Injectable()
export class NotificationService {
  constructor(
    private prisma: PrismaService,
    private realtime: RealtimeGateway,
    private mail: MailService,
  ) {}

  async create(data: CreateNotificationInput) {
    const { email, ...rest } = data;
    const notification = await this.prisma.notification.create({ data: rest });

    // Push to the user's connected clients in realtime.
    this.realtime.emitToUser(data.userId, 'notification', notification);
    const count = await this.unreadCount(data.userId);
    this.realtime.emitToUser(data.userId, 'notification:count', { count });

    // Optionally deliver by email (fire-and-forget).
    if (email) {
      void this.sendEmail(data);
    }

    return notification;
  }

  private async sendEmail(data: CreateNotificationInput) {
    const user = await this.prisma.user.findUnique({
      where: { id: data.userId },
      select: { email: true, name: true },
    });
    if (!user?.email) return;

    const link = data.link ? `${this.mail.appUrl}${data.link}` : undefined;
    const html = `
      <div style="font-family:system-ui,sans-serif;max-width:520px">
        <h2 style="margin:0 0 8px">${escapeHtml(data.title)}</h2>
        ${data.body ? `<p style="color:#444">${escapeHtml(data.body)}</p>` : ''}
        ${link ? `<p><a href="${link}" style="color:#2563eb">เปิดใน KiraDesk</a></p>` : ''}
        <hr style="border:none;border-top:1px solid #eee;margin:16px 0"/>
        <p style="color:#999;font-size:12px">KiraDesk AI</p>
      </div>`;
    await this.mail.send({
      to: user.email,
      subject: data.title,
      text: data.body || data.title,
      html,
    });
  }

  list(userId: string) {
    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  unreadCount(userId: string) {
    return this.prisma.notification.count({ where: { userId, isRead: false } });
  }

  async markRead(userId: string, id: string) {
    const res = await this.prisma.notification.updateMany({
      where: { id, userId },
      data: { isRead: true },
    });
    this.emitCount(userId);
    return res;
  }

  async markAllRead(userId: string) {
    const res = await this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
    this.emitCount(userId);
    return res;
  }

  private async emitCount(userId: string) {
    const count = await this.unreadCount(userId);
    this.realtime.emitToUser(userId, 'notification:count', { count });
  }
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
