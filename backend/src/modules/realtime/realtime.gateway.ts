import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

/**
 * Realtime gateway. Clients connect with a JWT (handshake auth token or
 * `Authorization` header) and are placed into per-user and per-role rooms so
 * the backend can push notifications, ticket updates and chat tokens.
 */
@WebSocketGateway({
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
  },
})
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(RealtimeGateway.name);

  @WebSocketServer()
  server: Server;

  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  private extractToken(client: Socket): string | undefined {
    const auth = client.handshake.auth?.token as string | undefined;
    if (auth) return auth.replace(/^Bearer\s+/i, '');
    const header = client.handshake.headers?.authorization;
    if (header) return header.replace(/^Bearer\s+/i, '');
    const query = client.handshake.query?.token;
    if (typeof query === 'string') return query;
    return undefined;
  }

  handleConnection(client: Socket) {
    try {
      const token = this.extractToken(client);
      if (!token) throw new Error('missing token');
      const payload = this.jwt.verify(token, {
        secret: this.config.get<string>('jwt.secret'),
      });
      const userId = payload.sub as string;
      const role = payload.role as string;
      client.data.userId = userId;
      client.data.role = role;
      client.join(`user:${userId}`);
      if (role) client.join(`role:${role}`);
      this.logger.debug(`Socket connected: user=${userId} role=${role}`);
    } catch {
      // Reject unauthenticated sockets.
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket) {
    const userId = client.data?.userId;
    if (userId) this.logger.debug(`Socket disconnected: user=${userId}`);
  }

  /** Emit an event to a single user (all of their connected devices). */
  emitToUser(userId: string, event: string, payload: unknown) {
    if (!userId) return;
    this.server?.to(`user:${userId}`).emit(event, payload);
  }

  /** Emit an event to everyone holding a given role. */
  emitToRole(role: string, event: string, payload: unknown) {
    if (!role) return;
    this.server?.to(`role:${role}`).emit(event, payload);
  }

  /** Broadcast to all connected clients. */
  broadcast(event: string, payload: unknown) {
    this.server?.emit(event, payload);
  }
}
