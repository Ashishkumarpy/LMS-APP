import { Server as SocketIOServer } from "socket.io";
import http from "http";
import jwt, { JwtPayload } from "jsonwebtoken";

export const initSocketServer = (server: http.Server) => {
  const allowedOrigins = process.env.ORIGIN
    ? process.env.ORIGIN.split(",").map((o) => o.trim()).filter(Boolean)
    : ["http://localhost:3000", "http://localhost:8081"];

  const io = new SocketIOServer(server, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
    },
  });

  // Authenticate socket handshake when token is provided
  io.use((socket, next) => {
    try {
      const token =
        (socket.handshake.auth?.token as string) ||
        (socket.handshake.headers["access-token"] as string);

      if (token && process.env.ACCESS_TOKEN) {
        const decoded = jwt.verify(
          token,
          process.env.ACCESS_TOKEN
        ) as JwtPayload;
        (socket as any).user = decoded;
      }
      next();
    } catch {
      next(new Error("Unauthorized socket connection"));
    }
  });

  io.on("connection", (socket) => {
    const user = (socket as any).user;
    if (user?.tenantId) {
      socket.join(`tenant:${user.tenantId}`);
    }
    if (user?.role === "admin" || user?.role === "tenant_admin" || user?.role === "super_admin") {
      socket.join("admins");
    }

    socket.on("notification", (data) => {
      if (!user) return;
      if (user.tenantId) {
        io.to(`tenant:${user.tenantId}`).emit("newNotification", data);
      } else {
        io.to("admins").emit("newNotification", data);
      }
    });

    socket.on("disconnect", () => {});
  });
};
