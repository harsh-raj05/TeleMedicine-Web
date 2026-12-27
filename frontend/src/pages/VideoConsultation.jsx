import { useEffect, useState, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import io from "socket.io-client";
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  PhoneOff,
  Maximize2,
  Minimize2,
  ArrowLeft,
  User,
  Stethoscope,
  Calendar,
  Clock,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Hourglass,
  RefreshCw,
  FileText,
  Wifi
} from "lucide-react";
import api from "../services/api";
import WaitNotice from "../components/WaitNotice";
import { useToast } from "../context/ToastContext";

const SOCKET_URL = import.meta.env.VITE_API_URL || "https://telemedicine-web.onrender.com";

const CONSULTATION_STATUS_UI = {
  scheduled: {
    label: "Scheduled",
    badge: "bg-[#EFEAE0] text-[#3C423D] border-[#DDD6C8]",
  },
  waiting: {
    label: "Waiting",
    badge: "bg-[#FBF3E2] text-[#8F5A12] border-[#EAD3A8]",
  },
  in_progress: {
    label: "In Progress",
    badge: "bg-[#E6F2EA] text-[#175938] border-[#BBDAC6]",
  },
  completed: {
    label: "Completed",
    badge: "bg-[#EEF3EF] text-[#12372A] border-[#C6D8CB]",
  },
};

const CONNECTION_LABEL = {
  idle: { text: "Initializing", dot: "bg-[#C98A2C]" },
  waiting: { text: "Waiting for Participant", dot: "bg-[#C98A2C] animate-pulse" },
  connecting: { text: "Connecting Video...", dot: "bg-[#E9B8A6] animate-pulse" },
  connected: { text: "Connected", dot: "bg-[#4ADE80]" },
  disconnected: { text: "Reconnecting...", dot: "bg-[#F59E0B] animate-pulse" },
  failed: { text: "Connection Lost", dot: "bg-[#EF4444]" },
};

const formatSpec = (spec) =>
  spec
    ? spec
        .split("-")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ")
    : "";

const formatDuration = (seconds) => {
  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");
  return `${mins}:${secs}`;
};

function VideoConsultation() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const token = localStorage.getItem("token");
  const isDoctor = user.role === "doctor";
  const dashboardPath = isDoctor ? "/doctor-dashboard" : "/patient-dashboard";

  const [loading, setLoading] = useState(true);
  const [accessError, setAccessError] = useState("");
  const [appointment, setAppointment] = useState(null);
  const [iceServers, setIceServers] = useState([
    { urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] },
  ]);
  const [consultationStatus, setConsultationStatus] = useState("scheduled");

  // Media & WebRTC states
  const [mediaError, setMediaError] = useState("");
  const [micEnabled, setMicEnabled] = useState(true);
  const [camEnabled, setCamEnabled] = useState(true);
  const [hasLocalStream, setHasLocalStream] = useState(false);
  const [peerPresent, setPeerPresent] = useState(false);
  const [hasRemoteVideo, setHasRemoteVideo] = useState(false);
  const [remoteMediaState, setRemoteMediaState] = useState({ micEnabled: true, camEnabled: true });
  const [connectionState, setConnectionState] = useState("idle");
  const [callSeconds, setCallSeconds] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);
  const [endingCall, setEndingCall] = useState(false);
  const [startingCall, setStartingCall] = useState(false);
  const [replacedMessage, setReplacedMessage] = useState("");

  // Refs for WebRTC & DOM elements
  const callStageRef = useRef(null);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const peerConnectionRef = useRef(null);
  const socketRef = useRef(null);
  const pendingCandidatesRef = useRef([]);
  const iceServersRef = useRef(iceServers);

  useEffect(() => {
    iceServersRef.current = iceServers;
  }, [iceServers]);

  const cleanupPeerConnection = useCallback(() => {
    if (peerConnectionRef.current) {
      peerConnectionRef.current.onicecandidate = null;
      peerConnectionRef.current.ontrack = null;
      peerConnectionRef.current.onconnectionstatechange = null;
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
    pendingCandidatesRef.current = [];
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }
    remoteStreamRef.current = null;
    setHasRemoteVideo(false);
  }, []);

  const stopLocalMedia = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }
    setHasLocalStream(false);
  }, []);

  const attachLocalPreview = useCallback(() => {
    if (localVideoRef.current && localStreamRef.current) {
      localVideoRef.current.srcObject = localStreamRef.current;
      localVideoRef.current.play().catch(() => {});
    }
  }, []);

  const requestLocalMedia = useCallback(
    async ({ audio = true, video = true, isCancelled } = {}) => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setMediaError(
          "Your browser does not support camera/microphone access or this page is not served over HTTPS/localhost."
        );
        return null;
      }

      const applyStream = async (stream, warningMessage = "") => {
        if (isCancelled?.()) {
          stream.getTracks().forEach((t) => t.stop());
          return null;
        }

        stopLocalMedia();
        localStreamRef.current = stream;
        setHasLocalStream(true);

        const hasAudio = stream.getAudioTracks().length > 0;
        const hasVideo = stream.getVideoTracks().length > 0;
        setMicEnabled(hasAudio);
        setCamEnabled(hasVideo);
        setMediaError(warningMessage);

        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
          localVideoRef.current.play().catch(() => {});
        }

        // If a PeerConnection already exists (e.g., user granted permission mid-call), update tracks & renegotiate if needed
        const pc = peerConnectionRef.current;
        if (pc) {
          const transceivers = pc.getTransceivers();
          let needsRenegotiation = false;

          for (const track of stream.getTracks()) {
            const matching = transceivers.find(
              (t) =>
                t.sender?.track?.kind === track.kind ||
                t.receiver?.track?.kind === track.kind
            );
            if (matching && matching.sender) {
              if (matching.direction === "recvonly") {
                matching.direction = "sendrecv";
                needsRenegotiation = true;
              }
              await matching.sender.replaceTrack(track);
            } else {
              pc.addTrack(track, stream);
              needsRenegotiation = true;
            }
          }

          if (
            needsRenegotiation &&
            pc.signalingState === "stable" &&
            socketRef.current?.connected
          ) {
            try {
              const offer = await pc.createOffer();
              await pc.setLocalDescription(offer);
              socketRef.current.emit("consultation:offer", { appointmentId: id, offer });
            } catch (renegErr) {
              console.error("Error renegotiating local tracks:", renegErr);
            }
          }
        }

        if (socketRef.current?.connected) {
          socketRef.current.emit("consultation:media-state", {
            appointmentId: id,
            micEnabled: hasAudio,
            camEnabled: hasVideo,
          });
        }

        return stream;
      };

      try {
        setMediaError("");
        const stream = await navigator.mediaDevices.getUserMedia({ audio, video });
        return await applyStream(stream);
      } catch (err) {
        if (isCancelled?.()) return null;

        // If camera is unavailable/in-use (common when testing two browsers on one machine), fall back to audio-only
        const canFallbackToAudio =
          video &&
          audio &&
          ["NotReadableError", "TrackStartError", "NotFoundError", "DevicesNotFoundError", "OverconstrainedError"].includes(
            err.name
          );

        if (canFallbackToAudio) {
          try {
            const audioOnlyStream = await navigator.mediaDevices.getUserMedia({
              audio: true,
              video: false,
            });
            return await applyStream(
              audioOnlyStream,
              "Camera is unavailable or in use by another window — joined with microphone only."
            );
          } catch (audioErr) {
            console.error("Audio fallback error:", audioErr);
          }
        }

        console.error("Media permission error:", err);
        let msg = "Unable to access camera and microphone.";
        if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
          msg =
            "Camera and microphone access was denied. Please allow permissions in your browser address bar and click Retry.";
        } else if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
          msg =
            "No camera or microphone was detected on this device. Connect a device or join in listen-only mode.";
        } else if (err.name === "NotReadableError" || err.name === "TrackStartError") {
          msg =
            "Your camera or microphone is currently in use by another application or browser tab.";
        }
        setMediaError(msg);
        setMicEnabled(false);
        setCamEnabled(false);
        return null;
      }
    },
    [id, stopLocalMedia]
  );

  const flushPendingCandidates = useCallback(async (pc) => {
    while (pendingCandidatesRef.current.length > 0) {
      const candidate = pendingCandidatesRef.current.shift();
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (err) {
        console.error("Error adding queued ICE candidate:", err);
      }
    }
  }, []);

  const createPeerConnection = useCallback(() => {
    cleanupPeerConnection();

    const pc = new RTCPeerConnection({
      iceServers: iceServersRef.current,
    });
    peerConnectionRef.current = pc;

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current);
      });
    } else {
      // Allow receiving remote audio/video even if this participant has no local mic/camera
      pc.addTransceiver("video", { direction: "recvonly" });
      pc.addTransceiver("audio", { direction: "recvonly" });
    }

    pc.onicecandidate = (event) => {
      if (event.candidate && socketRef.current?.connected) {
        socketRef.current.emit("consultation:ice-candidate", {
          appointmentId: id,
          candidate: event.candidate,
        });
      }
    };

    pc.ontrack = (event) => {
      if (!remoteStreamRef.current) {
        remoteStreamRef.current = new MediaStream();
      }
      if (event.streams && event.streams[0]) {
        remoteStreamRef.current = event.streams[0];
      } else if (event.track) {
        remoteStreamRef.current.addTrack(event.track);
      }

      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = remoteStreamRef.current;
        remoteVideoRef.current.play().catch(() => {});
      }
      setHasRemoteVideo(true);
    };

    pc.onconnectionstatechange = () => {
      const state = pc.connectionState;
      if (state === "connected") {
        setConnectionState("connected");
      } else if (state === "connecting") {
        setConnectionState("connecting");
      } else if (state === "disconnected") {
        setConnectionState("disconnected");
      } else if (state === "failed") {
        setConnectionState("failed");
      }
    };

    return pc;
  }, [cleanupPeerConnection, id]);

  // 1. Load consultation details & ICE config
  useEffect(() => {
    let active = true;

    const init = async () => {
      try {
        setLoading(true);
        setAccessError("");
        const res = await api.get(`/appointments/${id}/consultation`);
        if (!active) return;

        setAppointment(res.data.appointment);
        setConsultationStatus(res.data.appointment.consultationStatus || "scheduled");
        if (Array.isArray(res.data.iceServers) && res.data.iceServers.length > 0) {
          setIceServers(res.data.iceServers);
        }
      } catch (err) {
        if (!active) return;
        setAccessError(
          err.response?.data?.message ||
            "You do not have permission to access this consultation."
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    init();
    return () => {
      active = false;
    };
  }, [id]);

  // 2. Acquire local media & connect Socket.IO signaling once appointment is authorized
  useEffect(() => {
    if (!appointment || consultationStatus === "completed" || replacedMessage) return;

    let unmounted = false;

    const setupCall = async () => {
      await requestLocalMedia({
        audio: true,
        video: true,
        isCancelled: () => unmounted,
      });
      if (unmounted) return;

      const socket = io(SOCKET_URL, {
        auth: { token },
        transports: ["websocket", "polling"],
      });
      socketRef.current = socket;

      socket.on("connect", () => {
        socket.emit("consultation:join", { appointmentId: id });
      });

      socket.on("consultation:joined", (data) => {
        setConsultationStatus(data.consultationStatus);
        setPeerPresent(Boolean(data.peerPresent));
        setConnectionState(data.peerPresent ? "connecting" : "waiting");
        socket.emit("consultation:media-state", {
          appointmentId: id,
          micEnabled: localStreamRef.current?.getAudioTracks().some((t) => t.enabled) ?? false,
          camEnabled: localStreamRef.current?.getVideoTracks().some((t) => t.enabled) ?? false,
        });
      });

      socket.on("consultation:status", (data) => {
        if (data.appointmentId === id) {
          setConsultationStatus(data.consultationStatus);
        }
      });

      socket.on("consultation:peer-joined", () => {
        setPeerPresent(true);
        setConnectionState("connecting");
        showToast(
          `${isDoctor ? "Patient" : "Doctor"} joined the consultation room.`,
          "info",
          "Participant Connected"
        );
        socket.emit("consultation:media-state", {
          appointmentId: id,
          micEnabled: localStreamRef.current?.getAudioTracks().some((t) => t.enabled) ?? false,
          camEnabled: localStreamRef.current?.getVideoTracks().some((t) => t.enabled) ?? false,
        });
      });

      socket.on("consultation:ready", async ({ initiatorId }) => {
        setPeerPresent(true);
        // Deterministic offerer (Doctor initiates offer so both peers never collide)
        if (String(user.id) !== String(initiatorId)) {
          setConnectionState("connecting");
          return;
        }

        try {
          setConnectionState("connecting");
          const pc = createPeerConnection();
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          socket.emit("consultation:offer", { appointmentId: id, offer });
        } catch (err) {
          console.error("Error creating WebRTC offer:", err);
        }
      });

      socket.on("consultation:offer", async ({ offer }) => {
        try {
          setConnectionState("connecting");
          const pc = createPeerConnection();
          await pc.setRemoteDescription(new RTCSessionDescription(offer));
          await flushPendingCandidates(pc);

          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          socket.emit("consultation:answer", { appointmentId: id, answer });
        } catch (err) {
          console.error("Error handling WebRTC offer:", err);
        }
      });

      socket.on("consultation:answer", async ({ answer }) => {
        try {
          const pc = peerConnectionRef.current;
          if (!pc) return;
          await pc.setRemoteDescription(new RTCSessionDescription(answer));
          await flushPendingCandidates(pc);
        } catch (err) {
          console.error("Error handling WebRTC answer:", err);
        }
      });

      socket.on("consultation:ice-candidate", async ({ candidate }) => {
        try {
          const pc = peerConnectionRef.current;
          if (pc && pc.remoteDescription) {
            await pc.addIceCandidate(new RTCIceCandidate(candidate));
          } else if (candidate) {
            pendingCandidatesRef.current.push(candidate);
          }
        } catch (err) {
          console.error("Error handling ICE candidate:", err);
        }
      });

      socket.on("consultation:media-state", ({ micEnabled: rMic, camEnabled: rCam }) => {
        setRemoteMediaState({ micEnabled: rMic, camEnabled: rCam });
      });

      socket.on("consultation:peer-left", () => {
        cleanupPeerConnection();
        setPeerPresent(false);
        setConnectionState("waiting");
        showToast(
          `${isDoctor ? "Patient" : "Doctor"} disconnected or left the call.`,
          "info",
          "Participant Left"
        );
      });

      socket.on("consultation:replaced", ({ message }) => {
        setReplacedMessage(message || "This consultation was opened in another window.");
        cleanupPeerConnection();
        stopLocalMedia();
      });

      socket.on("consultation:ended", () => {
        cleanupPeerConnection();
        stopLocalMedia();
        setConsultationStatus("completed");
        setPeerPresent(false);
        showToast("The video consultation has ended.", "success", "Consultation Completed");
      });

      socket.on("consultation:error", ({ message }) => {
        setAccessError(message || "Unable to connect to consultation.");
      });
    };

    setupCall();

    return () => {
      unmounted = true;
      if (socketRef.current) {
        socketRef.current.emit("consultation:leave", { appointmentId: id });
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      cleanupPeerConnection();
      stopLocalMedia();
    };
  }, [
    appointment?._id,
    consultationStatus === "completed",
    replacedMessage,
    id,
    token,
    user.id,
    isDoctor,
    requestLocalMedia,
    createPeerConnection,
    flushPendingCandidates,
    cleanupPeerConnection,
    stopLocalMedia,
    showToast,
  ]);

  // Re-attach local preview if video element remounts when toggling views
  useEffect(() => {
    attachLocalPreview();
  }, [attachLocalPreview, camEnabled, consultationStatus, peerPresent]);

  // Call duration timer while connected
  useEffect(() => {
    if (connectionState !== "connected") return;
    const timer = setInterval(() => {
      setCallSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [connectionState]);

  // Fullscreen listener
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleMic = () => {
    const stream = localStreamRef.current;
    if (!stream || stream.getAudioTracks().length === 0) {
      showToast("No active microphone track available.", "error", "Microphone Unavailable");
      return;
    }
    const next = !micEnabled;
    stream.getAudioTracks().forEach((t) => {
      t.enabled = next;
    });
    setMicEnabled(next);
    socketRef.current?.emit("consultation:media-state", {
      appointmentId: id,
      micEnabled: next,
      camEnabled,
    });
  };

  const toggleCam = () => {
    const stream = localStreamRef.current;
    if (!stream || stream.getVideoTracks().length === 0) {
      showToast("No active camera track available.", "error", "Camera Unavailable");
      return;
    }
    const next = !camEnabled;
    stream.getVideoTracks().forEach((t) => {
      t.enabled = next;
    });
    setCamEnabled(next);
    socketRef.current?.emit("consultation:media-state", {
      appointmentId: id,
      micEnabled,
      camEnabled: next,
    });
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && callStageRef.current) {
        await callStageRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch (err) {
      console.error("Fullscreen toggle failed:", err);
    }
  };

  const handleDoctorStartConsultation = async () => {
    try {
      setStartingCall(true);
      const res = await api.post(`/appointments/${id}/consultation/start`);
      setConsultationStatus(res.data.appointment.consultationStatus);
      socketRef.current?.emit("consultation:join", { appointmentId: id });
      showToast("Consultation started! Waiting for patient to join.", "success", "Session Started");
    } catch (err) {
      showToast(
        err.response?.data?.message || "Failed to start consultation.",
        "error",
        "Start Failed"
      );
    } finally {
      setStartingCall(false);
    }
  };

  const handleEndAndComplete = async () => {
    try {
      setEndingCall(true);
      if (isDoctor) {
        await api.post(`/appointments/${id}/consultation/end`);
        socketRef.current?.emit("consultation:end", { appointmentId: id });
        setConsultationStatus("completed");
      } else {
        socketRef.current?.emit("consultation:leave", { appointmentId: id });
      }
      cleanupPeerConnection();
      stopLocalMedia();
      setConfirmEndOpen(false);
      if (!isDoctor) {
        navigate(dashboardPath);
      }
    } catch (err) {
      showToast(
        err.response?.data?.message || "Error ending consultation.",
        "error",
        "End Call Failed"
      );
    } finally {
      setEndingCall(false);
    }
  };

  const handleLeaveTemporarily = () => {
    socketRef.current?.emit("consultation:leave", { appointmentId: id });
    cleanupPeerConnection();
    stopLocalMedia();
    setConfirmEndOpen(false);
    navigate(dashboardPath);
  };

  const otherParty = appointment
    ? isDoctor
      ? appointment.patient
      : appointment.doctor
    : null;

  const otherProfilePicture = otherParty?.profilePicture
    ? `${SOCKET_URL}${otherParty.profilePicture}`
    : null;

  const statusUI = CONSULTATION_STATUS_UI[consultationStatus] || CONSULTATION_STATUS_UI.scheduled;
  const connUI = CONNECTION_LABEL[connectionState] || CONNECTION_LABEL.idle;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F6F3EC] flex items-center justify-center p-6">
        <div className="max-w-md w-full">
          <WaitNotice
            loading={true}
            title="Preparing Consultation Room..."
            initialMessage="Verifying appointment authorization and WebRTC connection..."
            slowMessage="Connecting to cloud server... This may take a few moments."
          />
        </div>
      </div>
    );
  }

  if (accessError) {
    return (
      <div className="min-h-screen bg-[#F6F3EC] flex items-center justify-center p-6">
        <div className="bg-[#FCFBF8] border border-[#EBC6BE] rounded-3xl p-8 max-w-md w-full text-center shadow-lg space-y-4">
          <AlertCircle size={36} className="mx-auto text-[#C44536]" />
          <h1 className="font-serif text-2xl font-semibold text-[#171A18]">
            Consultation Unavailable
          </h1>
          <p className="text-sm text-[#5A625C] leading-relaxed">{accessError}</p>
          <button
            onClick={() => navigate(dashboardPath)}
            className="w-full py-3 rounded-xl bg-[#12372A] hover:bg-[#0B241B] text-[#FAF8F4] text-sm font-semibold cursor-pointer transition"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (replacedMessage) {
    return (
      <div className="min-h-screen bg-[#F6F3EC] flex items-center justify-center p-6">
        <div className="bg-[#FCFBF8] border border-[#DDD6C8] rounded-3xl p-8 max-w-md w-full text-center shadow-lg space-y-4">
          <AlertCircle size={36} className="mx-auto text-[#C46345]" />
          <h1 className="font-serif text-2xl font-semibold text-[#171A18]">
            Session Moved
          </h1>
          <p className="text-sm text-[#5A625C] leading-relaxed">{replacedMessage}</p>
          <button
            onClick={() => navigate(dashboardPath)}
            className="w-full py-3 rounded-xl bg-[#12372A] hover:bg-[#0B241B] text-[#FAF8F4] text-sm font-semibold cursor-pointer transition"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (consultationStatus === "completed") {
    return (
      <div className="min-h-screen bg-[#F6F3EC] flex items-center justify-center p-6">
        <div className="bg-[#FCFBF8] border border-[#DDD6C8] rounded-3xl p-8 max-w-lg w-full text-center shadow-lg space-y-5 animate-fade-up">
          <div className="w-14 h-14 rounded-2xl bg-[#E6F2EA] border border-[#BBDAC6] text-[#175938] flex items-center justify-center mx-auto">
            <CheckCircle2 size={28} />
          </div>
          <div>
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#1E6B45] font-semibold">
              Session Ended
            </span>
            <h1 className="font-serif text-3xl font-semibold text-[#171A18] mt-1">
              Consultation Completed
            </h1>
            <p className="text-sm text-[#5A625C] mt-2">
              Your video consultation with{" "}
              <strong className="text-[#171A18]">
                {isDoctor ? otherParty?.name : `Dr. ${otherParty?.name}`}
              </strong>{" "}
              for {appointment?.date} ({appointment?.time}) has ended.
            </p>
          </div>

          {callSeconds > 0 && (
            <div className="inline-flex items-center gap-2 font-mono text-xs bg-[#F6F3EC] border border-[#DDD6C8] px-4 py-2 rounded-xl text-[#3C423D]">
              <Clock size={14} className="text-[#C46345]" />
              <span>Session Duration: {formatDuration(callSeconds)}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              onClick={() => navigate(dashboardPath)}
              className="flex-1 py-3 rounded-xl bg-[#EFEAE0] hover:bg-[#E4DDD0] border border-[#DDD6C8] text-[#171A18] text-xs font-semibold cursor-pointer transition"
            >
              Return to Dashboard
            </button>
            {isDoctor && (
              <button
                onClick={() => navigate(`/write-prescription/${id}`)}
                className="flex-1 py-3 rounded-xl bg-[#12372A] hover:bg-[#0B241B] text-[#FAF8F4] text-xs font-semibold cursor-pointer transition flex items-center justify-center gap-2"
              >
                <FileText size={15} />
                <span>Write Prescription</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F3EC] text-[#171A18] flex flex-col">
      {/* End Call Confirmation Modal */}
      {confirmEndOpen && (
        <div className="fixed inset-0 bg-[#12372A]/55 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-[#FCFBF8] border border-[#DDD6C8] rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-fade-up">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#FDF2F0] border border-[#EBC6BE] text-[#C44536] flex items-center justify-center flex-shrink-0">
                <PhoneOff size={20} />
              </div>
              <div>
                <h3 className="font-serif text-xl font-semibold text-[#171A18]">
                  {isDoctor ? "End Video Consultation?" : "Leave Video Call?"}
                </h3>
                <p className="text-xs text-[#5A625C] mt-0.5">
                  {isDoctor
                    ? "Completing the session will disconnect both participants and close this consultation."
                    : "You can rejoin anytime while the doctor keeps the consultation open."}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                disabled={endingCall}
                onClick={() => setConfirmEndOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-[#EFEAE0] hover:bg-[#E4DDD0] border border-[#DDD6C8] text-xs font-semibold text-[#171A18] cursor-pointer"
              >
                Stay in Call
              </button>

              {isDoctor && (
                <button
                  type="button"
                  disabled={endingCall}
                  onClick={handleLeaveTemporarily}
                  className="flex-1 py-2.5 rounded-xl bg-[#FCFBF8] hover:bg-[#EFEAE0] border border-[#DDD6C8] text-xs font-semibold text-[#12372A] cursor-pointer"
                >
                  Leave Temporarily
                </button>
              )}

              <button
                type="button"
                disabled={endingCall}
                onClick={handleEndAndComplete}
                className="flex-1 py-2.5 rounded-xl bg-[#C44536] hover:bg-[#9E3320] text-white text-xs font-semibold cursor-pointer flex items-center justify-center gap-1.5"
              >
                {endingCall && <Loader2 size={14} className="animate-spin" />}
                <span>{isDoctor ? "End & Complete" : "Leave Call"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top Clinical Consultation Header */}
      <header className="bg-[#FCFBF8] border-b border-[#E2DCD0] px-4 sm:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setConfirmEndOpen(true)}
              className="p-2 rounded-xl bg-[#F6F3EC] hover:bg-[#EFEAE0] border border-[#DDD6C8] text-[#171A18] cursor-pointer transition"
              title="Back to Dashboard"
            >
              <ArrowLeft size={17} />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#EFEAE0] border border-[#DDD6C8] overflow-hidden flex items-center justify-center flex-shrink-0">
                {otherProfilePicture ? (
                  <img
                    src={otherProfilePicture}
                    alt={otherParty?.name}
                    className="w-full h-full object-cover"
                  />
                ) : isDoctor ? (
                  <User size={18} className="text-[#12372A]" />
                ) : (
                  <Stethoscope size={18} className="text-[#12372A]" />
                )}
              </div>

              <div>
                <h1 className="font-serif text-lg sm:text-xl font-semibold text-[#171A18] leading-tight">
                  {isDoctor ? otherParty?.name : `Dr. ${otherParty?.name}`}
                </h1>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A625C]">
                  {!isDoctor && otherParty?.specialization && (
                    <span className="text-[#C46345] font-semibold">
                      {formatSpec(otherParty.specialization)}
                    </span>
                  )}
                  {!isDoctor && otherParty?.degreeQualification && (
                    <span>· {otherParty.degreeQualification}</span>
                  )}
                  <span className="hidden sm:inline-flex items-center gap-1 font-mono text-[11px]">
                    · <Calendar size={11} /> {appointment?.date} · {appointment?.time}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Consultation Status */}
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold border ${statusUI.badge}`}
            >
              {statusUI.label}
            </span>

            {/* Connection Status */}
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F6F3EC] border border-[#DDD6C8] text-xs font-medium text-[#171A18]">
              <span className={`w-2 h-2 rounded-full ${connUI.dot}`} />
              <span>{connUI.text}</span>
              {connectionState === "connected" && (
                <span className="font-mono text-[11px] text-[#5A625C] pl-1 border-l border-[#DDD6C8]">
                  {formatDuration(callSeconds)}
                </span>
              )}
            </span>
          </div>
        </div>
      </header>

      {/* Media Permission Error Banner */}
      {mediaError && (
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-8 pt-4">
          <div className="bg-[#FDF2F0] border border-[#EBC6BE] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#9E3320]">
            <div className="flex items-start gap-2.5">
              <AlertCircle size={18} className="text-[#C44536] flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Camera / Microphone Access Issue</p>
                <p className="mt-0.5 leading-relaxed">{mediaError}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={() => requestLocalMedia({ audio: true, video: true })}
                className="px-3.5 py-2 rounded-xl bg-[#12372A] text-[#FAF8F4] font-semibold cursor-pointer flex items-center gap-1.5"
              >
                <RefreshCw size={13} /> Retry Camera & Mic
              </button>
              <button
                type="button"
                onClick={() => requestLocalMedia({ audio: true, video: false })}
                className="px-3.5 py-2 rounded-xl bg-[#FCFBF8] border border-[#DDD6C8] text-[#171A18] font-semibold cursor-pointer"
              >
                Audio Only
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Video Theater */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 flex flex-col">
        <div
          ref={callStageRef}
          className="relative flex-1 min-h-[440px] sm:min-h-[540px] bg-[#0F2C22] rounded-3xl overflow-hidden border border-[#1E4738] shadow-xl flex flex-col justify-between"
        >
          {/* Remote Participant Video */}
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className={`absolute inset-0 w-full h-full object-cover transition-opacity ${
              hasRemoteVideo && peerPresent && remoteMediaState.camEnabled
                ? "opacity-100"
                : "opacity-0 pointer-events-none"
            }`}
          />

          {/* Waiting / Camera-Off Overlay on Main Stage */}
          {(!peerPresent || !hasRemoteVideo || !remoteMediaState.camEnabled) && (
            <div className="relative z-10 flex-1 flex items-center justify-center p-6 text-center text-[#FAF8F4]">
              <div className="max-w-md space-y-4">
                <div className="w-20 h-20 rounded-3xl bg-[#FAF8F4]/10 border border-[#FAF8F4]/20 flex items-center justify-center mx-auto overflow-hidden">
                  {otherProfilePicture ? (
                    <img
                      src={otherProfilePicture}
                      alt={otherParty?.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User size={36} className="text-[#E9B8A6]" />
                  )}
                </div>

                {consultationStatus === "scheduled" && !isDoctor ? (
                  <>
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FAF8F4]/10 border border-[#FAF8F4]/20 font-mono text-[11px] text-[#E9B8A6]">
                      <Hourglass size={13} className="animate-pulse" />
                      Waiting Room
                    </div>
                    <h2 className="font-serif text-2xl sm:text-3xl font-medium">
                      Waiting for Dr. {otherParty?.name} to start the consultation
                    </h2>
                    <p className="text-xs sm:text-sm text-[#CFE0D4] leading-relaxed">
                      Stay on this screen—your video call will connect automatically as soon as the doctor begins the session.
                    </p>
                  </>
                ) : consultationStatus === "scheduled" && isDoctor ? (
                  <>
                    <h2 className="font-serif text-2xl sm:text-3xl font-medium">
                      Ready to consult with {otherParty?.name}?
                    </h2>
                    <p className="text-xs sm:text-sm text-[#CFE0D4]">
                      Click below to open the room and notify the patient to join.
                    </p>
                    <button
                      onClick={handleDoctorStartConsultation}
                      disabled={startingCall}
                      className="px-6 py-3 rounded-xl bg-[#C46345] hover:bg-[#AA5237] text-white text-sm font-semibold cursor-pointer inline-flex items-center gap-2 shadow-md transition"
                    >
                      {startingCall ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <Video size={16} />
                      )}
                      <span>Start Consultation Now</span>
                    </button>
                  </>
                ) : !peerPresent ? (
                  <>
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FAF8F4]/10 border border-[#FAF8F4]/20 font-mono text-[11px] text-[#E9B8A6]">
                      <Wifi size={13} className="animate-pulse" />
                      Room Ready
                    </div>
                    <h2 className="font-serif text-2xl font-medium">
                      Waiting for {isDoctor ? otherParty?.name : `Dr. ${otherParty?.name}`} to join...
                    </h2>
                    <p className="text-xs text-[#CFE0D4]">
                      Reason: {appointment?.reason}
                    </p>
                  </>
                ) : (
                  <>
                    <h2 className="font-serif text-2xl font-medium">
                      {isDoctor ? otherParty?.name : `Dr. ${otherParty?.name}`}
                    </h2>
                    <p className="text-xs text-[#CFE0D4]">
                      {!remoteMediaState.camEnabled
                        ? "Participant turned off their camera"
                        : "Establishing encrypted peer-to-peer video..."}
                    </p>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Top-Left Remote Participant Muted Badge */}
          {peerPresent && !remoteMediaState.micEnabled && (
            <div className="absolute top-4 left-4 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/60 backdrop-blur-md text-white text-xs font-medium border border-white/15">
              <MicOff size={14} className="text-[#E9B8A6]" />
              <span>
                {isDoctor ? otherParty?.name : `Dr. ${otherParty?.name}`} is muted
              </span>
            </div>
          )}

          {/* Floating Self-Camera Preview (Bottom Right) */}
          <div className="absolute bottom-24 right-4 sm:right-6 z-20 w-32 sm:w-48 aspect-video rounded-2xl overflow-hidden bg-[#173D30] border-2 border-[#FAF8F4]/30 shadow-2xl flex items-center justify-center">
            <video
              ref={localVideoRef}
              autoPlay
              muted
              playsInline
              className={`w-full h-full object-cover scale-x-[-1] ${
                camEnabled && hasLocalStream ? "block" : "hidden"
              }`}
            />
            {(!camEnabled || !hasLocalStream) && (
              <div className="flex flex-col items-center gap-1 text-[#CFE0D4] text-[11px] p-2 text-center">
                <VideoOff size={18} />
                <span>Camera Off</span>
              </div>
            )}
            <span className="absolute bottom-1.5 left-2 font-mono text-[10px] px-1.5 py-0.5 rounded bg-black/55 text-white">
              You
            </span>
          </div>

          {/* Bottom Control Dock */}
          <div className="relative z-20 mt-auto p-4 sm:p-5 bg-gradient-to-t from-black/75 via-black/40 to-transparent flex items-center justify-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={toggleMic}
              className={`p-3.5 rounded-2xl border transition cursor-pointer flex items-center gap-2 text-xs font-semibold ${
                micEnabled
                  ? "bg-[#FCFBF8]/15 hover:bg-[#FCFBF8]/25 text-white border-white/20 backdrop-blur-md"
                  : "bg-[#C44536] hover:bg-[#9E3320] text-white border-[#C44536]"
              }`}
              title={micEnabled ? "Mute Microphone" : "Unmute Microphone"}
            >
              {micEnabled ? <Mic size={19} /> : <MicOff size={19} />}
              <span className="hidden sm:inline">{micEnabled ? "Mic On" : "Muted"}</span>
            </button>

            <button
              type="button"
              onClick={toggleCam}
              className={`p-3.5 rounded-2xl border transition cursor-pointer flex items-center gap-2 text-xs font-semibold ${
                camEnabled
                  ? "bg-[#FCFBF8]/15 hover:bg-[#FCFBF8]/25 text-white border-white/20 backdrop-blur-md"
                  : "bg-[#C44536] hover:bg-[#9E3320] text-white border-[#C44536]"
              }`}
              title={camEnabled ? "Turn Camera Off" : "Turn Camera On"}
            >
              {camEnabled ? <Video size={19} /> : <VideoOff size={19} />}
              <span className="hidden sm:inline">{camEnabled ? "Cam On" : "Cam Off"}</span>
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              className="p-3.5 rounded-2xl bg-[#FCFBF8]/15 hover:bg-[#FCFBF8]/25 text-white border border-white/20 backdrop-blur-md transition cursor-pointer"
              title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
            >
              {isFullscreen ? <Minimize2 size={19} /> : <Maximize2 size={19} />}
            </button>

            <button
              type="button"
              onClick={() => setConfirmEndOpen(true)}
              className="px-5 py-3.5 rounded-2xl bg-[#C44536] hover:bg-[#9E3320] text-white font-semibold text-xs sm:text-sm shadow-lg transition cursor-pointer flex items-center gap-2"
            >
              <PhoneOff size={18} />
              <span>{isDoctor ? "End Call" : "Leave"}</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

export default VideoConsultation;
