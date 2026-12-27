const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const Appointment = require("../models/Appointment");

/**
 * Registers JWT socket authentication and room-isolated WebRTC signaling
 * for appointment-based video consultations.
 */
function registerVideoSignaling(io) {
  // Track active sockets per appointmentId: Map<appointmentId, Map<userId, socketId>>
  const activeRooms = new Map();

  // Authenticate every Socket.IO connection via JWT
  io.use((socket, next) => {
    try {
      const authToken = socket.handshake.auth?.token;
      const headerAuth = socket.handshake.headers?.authorization;
      const bearerToken =
        headerAuth && headerAuth.startsWith("Bearer ")
          ? headerAuth.split(" ")[1]
          : null;
      const token = authToken || bearerToken;

      if (!token) {
        return next(new Error("Authentication token required"));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = {
        id: String(decoded.id),
        role: decoded.role
      };
      return next();
    } catch {
      return next(new Error("Invalid or expired authentication token"));
    }
  });

  const leaveConsultationRoom = (socket, appointmentId) => {
    if (!appointmentId) return;
    const roomKey = String(appointmentId);
    const roomName = `consultation:${roomKey}`;
    const participants = activeRooms.get(roomKey);

    socket.leave(roomName);
    if (socket.data.activeConsultationId === roomKey) {
      socket.data.activeConsultationId = null;
    }

    if (!participants) return;

    // Only remove if this socket is still the active socket for this user
    if (participants.get(socket.user.id) === socket.id) {
      participants.delete(socket.user.id);
      io.to(roomName).emit("consultation:peer-left", {
        appointmentId: roomKey,
        userId: socket.user.id
      });
    }

    if (participants.size === 0) {
      activeRooms.delete(roomKey);
    }
  };

  io.on("connection", (socket) => {
    socket.on("consultation:join", async ({ appointmentId } = {}) => {
      try {
        const roomKey = String(appointmentId || "");
        if (!mongoose.Types.ObjectId.isValid(roomKey)) {
          return socket.emit("consultation:error", {
            code: "INVALID_ID",
            message: "Invalid appointment ID."
          });
        }

        const appointment = await Appointment.findById(roomKey);
        if (!appointment) {
          return socket.emit("consultation:error", {
            code: "NOT_FOUND",
            message: "Appointment not found."
          });
        }

        const userId = socket.user.id;
        const doctorId = String(appointment.doctor);
        const patientId = String(appointment.patient);
        const isDoctor = userId === doctorId;
        const isPatient = userId === patientId;

        if (!isDoctor && !isPatient) {
          return socket.emit("consultation:error", {
            code: "UNAUTHORIZED",
            message: "You are not authorized to join this consultation."
          });
        }

        if (appointment.status !== "approved") {
          return socket.emit("consultation:error", {
            code: "NOT_APPROVED",
            message: "Consultation is only available for approved appointments."
          });
        }

        if (appointment.consultationStatus === "completed") {
          return socket.emit("consultation:ended", {
            appointmentId: roomKey,
            consultationStatus: "completed",
            consultationEndedAt: appointment.consultationEndedAt
          });
        }

        // Leave any previous consultation room if this socket switched calls
        if (
          socket.data.activeConsultationId &&
          socket.data.activeConsultationId !== roomKey
        ) {
          leaveConsultationRoom(socket, socket.data.activeConsultationId);
        }

        if (!activeRooms.has(roomKey)) {
          activeRooms.set(roomKey, new Map());
        }
        const participants = activeRooms.get(roomKey);
        const roomName = `consultation:${roomKey}`;

        // Evict duplicate tab/session for the same user inside the same appointment
        const existingSocketId = participants.get(userId);
        if (existingSocketId && existingSocketId !== socket.id) {
          const oldSocket = io.sockets.sockets.get(existingSocketId);
          if (oldSocket) {
            oldSocket.emit("consultation:replaced", {
              appointmentId: roomKey,
              message: "This consultation was opened in another tab or window."
            });
            oldSocket.leave(roomName);
            oldSocket.data.activeConsultationId = null;
          }
        }

        participants.set(userId, socket.id);
        socket.data.activeConsultationId = roomKey;
        socket.join(roomName);

        const otherUserId = isDoctor ? patientId : doctorId;
        const peerPresent = participants.has(otherUserId);

        let statusChanged = false;
        if (isDoctor && appointment.consultationStatus === "scheduled") {
          appointment.consultationStatus = "waiting";
          if (!appointment.consultationStartedAt) {
            appointment.consultationStartedAt = new Date();
          }
          statusChanged = true;
        }

        // Once doctor has started (or is present) and both participants are in the room -> in_progress
        if (
          peerPresent &&
          appointment.consultationStatus !== "scheduled" &&
          appointment.consultationStatus !== "in_progress"
        ) {
          appointment.consultationStatus = "in_progress";
          statusChanged = true;
        } else if (peerPresent && isDoctor && appointment.consultationStatus !== "in_progress") {
          appointment.consultationStatus = "in_progress";
          statusChanged = true;
        }

        if (statusChanged) {
          await appointment.save();
          const statusPayload = {
            appointmentId: roomKey,
            consultationStatus: appointment.consultationStatus,
            consultationStartedAt: appointment.consultationStartedAt
          };
          io.to(patientId).emit("consultation:status", statusPayload);
          io.to(doctorId).emit("consultation:status", statusPayload);
          io.to(roomName).emit("consultation:status", statusPayload);
        }

        socket.emit("consultation:joined", {
          appointmentId: roomKey,
          consultationStatus: appointment.consultationStatus,
          role: isDoctor ? "doctor" : "patient",
          peerPresent,
          doctorId
        });

        // Notify peer & signal ready when both participants are inside the room
        // and the doctor has initiated or joined the consultation
        if (peerPresent && appointment.consultationStatus !== "scheduled") {
          const otherSocketId = participants.get(otherUserId);
          if (otherSocketId) {
            io.to(otherSocketId).emit("consultation:peer-joined", {
              appointmentId: roomKey,
              peerUserId: userId,
              peerRole: isDoctor ? "doctor" : "patient"
            });
          }
          io.to(roomName).emit("consultation:ready", {
            appointmentId: roomKey,
            initiatorId: doctorId
          });
        }
      } catch (err) {
        console.error("consultation:join error:", err);
        socket.emit("consultation:error", {
          code: "SERVER_ERROR",
          message: "Unable to join video consultation."
        });
      }
    });

    const isAuthorizedInRoom = (appointmentId) => {
      const roomKey = String(appointmentId || "");
      return (
        roomKey &&
        socket.data.activeConsultationId === roomKey &&
        socket.rooms.has(`consultation:${roomKey}`)
      );
    };

    socket.on("consultation:offer", ({ appointmentId, offer } = {}) => {
      if (!isAuthorizedInRoom(appointmentId) || !offer) return;
      socket.to(`consultation:${appointmentId}`).emit("consultation:offer", {
        appointmentId: String(appointmentId),
        offer,
        fromUserId: socket.user.id
      });
    });

    socket.on("consultation:answer", ({ appointmentId, answer } = {}) => {
      if (!isAuthorizedInRoom(appointmentId) || !answer) return;
      socket.to(`consultation:${appointmentId}`).emit("consultation:answer", {
        appointmentId: String(appointmentId),
        answer,
        fromUserId: socket.user.id
      });
    });

    socket.on("consultation:ice-candidate", ({ appointmentId, candidate } = {}) => {
      if (!isAuthorizedInRoom(appointmentId) || !candidate) return;
      socket.to(`consultation:${appointmentId}`).emit("consultation:ice-candidate", {
        appointmentId: String(appointmentId),
        candidate,
        fromUserId: socket.user.id
      });
    });

    socket.on("consultation:media-state", ({ appointmentId, micEnabled, camEnabled } = {}) => {
      if (!isAuthorizedInRoom(appointmentId)) return;
      socket.to(`consultation:${appointmentId}`).emit("consultation:media-state", {
        appointmentId: String(appointmentId),
        micEnabled: Boolean(micEnabled),
        camEnabled: Boolean(camEnabled),
        userId: socket.user.id
      });
    });

    socket.on("consultation:leave", ({ appointmentId } = {}) => {
      leaveConsultationRoom(socket, appointmentId || socket.data.activeConsultationId);
    });

    socket.on("consultation:end", async ({ appointmentId } = {}) => {
      try {
        const roomKey = String(appointmentId || socket.data.activeConsultationId || "");
        if (!mongoose.Types.ObjectId.isValid(roomKey)) return;

        const appointment = await Appointment.findById(roomKey);
        if (!appointment) return;

        if (String(appointment.doctor) !== socket.user.id) {
          return socket.emit("consultation:error", {
            code: "FORBIDDEN",
            message: "Only the doctor can mark this consultation as completed."
          });
        }

        appointment.consultationStatus = "completed";
        appointment.consultationEndedAt = new Date();
        await appointment.save();

        const payload = {
          appointmentId: roomKey,
          consultationStatus: "completed",
          consultationEndedAt: appointment.consultationEndedAt
        };
        const roomName = `consultation:${roomKey}`;
        io.to(String(appointment.patient)).emit("consultation:status", payload);
        io.to(String(appointment.doctor)).emit("consultation:status", payload);
        io.to(roomName).emit("consultation:ended", payload);
        activeRooms.delete(roomKey);
      } catch (err) {
        console.error("consultation:end error:", err);
      }
    });

    socket.on("disconnect", () => {
      if (socket.data.activeConsultationId) {
        leaveConsultationRoom(socket, socket.data.activeConsultationId);
      }
    });
  });

  return { activeRooms };
}

module.exports = { registerVideoSignaling };
