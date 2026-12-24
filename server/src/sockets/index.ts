import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { env } from '../config/env';
import { verifyToken } from '../middleware/auth';

let io: Server | null = null;

export const initSockets = (server: HttpServer): Server => {
  io = new Server(server, {
    cors: { origin: env.clientUrls, credentials: true },
  });

  io.use((socket: Socket, next) => {
    // Auth is optional: anonymous clients receive public events only.
    const token =
      (socket.handshake.auth?.token as string | undefined) ||
      (socket.handshake.headers.authorization?.startsWith('Bearer ')
        ? socket.handshake.headers.authorization.slice(7)
        : undefined);
    if (token) {
      const user = verifyToken(token);
      if (user) socket.data.user = user;
    }
    next();
  });

  io.on('connection', (socket: Socket) => {
    const user = socket.data.user as { id: string; role: string } | undefined;
    if (user) {
      socket.join(`user:${user.id}`);
      if (user.role === 'admin' || user.role === 'super-admin') socket.join('admins');
      if (user.role === 'field-officer') socket.join('officers');
    }
    socket.emit('connected', { authenticated: Boolean(user), time: new Date().toISOString() });
  });

  return io;
};

export const getIo = () => io;

/** Public events only — never include private user data in payloads passed here. */
export const emitPublic = (event: string, payload: unknown) => {
  io?.emit(event, payload);
};

export const emitToUser = (userId: string, event: string, payload: unknown) => {
  io?.to(`user:${userId}`).emit(event, payload);
};

export const emitToAdmins = (event: string, payload: unknown) => {
  io?.to('admins').emit(event, payload);
};
