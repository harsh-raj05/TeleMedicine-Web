import { useEffect, useState, useRef } from "react";
import io from "socket.io-client";
import { Send, X, Paperclip, Loader2, User } from "lucide-react";
import api from "../services/api";
import { useToast } from "../context/ToastContext";

const SOCKET_URL = import.meta.env.VITE_API_URL || "https://telemedicine-web.onrender.com";

function ChatBox({ currentUser, receiver, onClose }) {
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState("");
    const [socket, setSocket] = useState(null);
    const [isUploading, setIsUploading] = useState(false);
    const [loadingHistory, setLoadingHistory] = useState(true);
    const messagesEndRef = useRef(null);
    const fileInputRef = useRef(null);
    const { showToast } = useToast();

    useEffect(() => {
        const newSocket = io(SOCKET_URL, {
            auth: { token: localStorage.getItem("token") },
        });
        setSocket(newSocket);

        newSocket.emit("join_room", currentUser.id);

        const fetchHistory = async () => {
            try {
                setLoadingHistory(true);
                const res = await api.get(`/chat/history/${currentUser.id}/${receiver._id}`);
                setMessages(res.data);
                await api.put("/chat/read", { senderId: receiver._id, receiverId: currentUser.id });
            } catch (err) {
                console.error("Error fetching chat history", err);
            } finally {
                setLoadingHistory(false);
            }
        };
        fetchHistory();

        newSocket.on("receive_message", async (data) => {
            if (
                (data.sender === currentUser.id && data.receiver === receiver._id) ||
                (data.sender === receiver._id && data.receiver === currentUser.id)
            ) {
                setMessages((prev) => [...prev, data]);
                if (data.sender === receiver._id) {
                    try {
                        await api.put("/chat/read", { senderId: receiver._id, receiverId: currentUser.id });
                    } catch (err) {
                        console.error("Error marking message as read", err);
                    }
                }
            }
        });

        return () => {
            newSocket.disconnect();
        };
    }, [currentUser.id, receiver._id]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    const sendMessage = async (e) => {
        e.preventDefault();
        if ((!newMessage.trim() && !isUploading) || !socket) return;

        const messageData = {
            sender: currentUser.id,
            receiver: receiver._id,
            message: newMessage,
            createdAt: new Date(),
        };

        await socket.emit("send_message", messageData);
        setNewMessage("");
    };

    const handleFileSelect = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setIsUploading(true);
        const formData = new FormData();
        formData.append("file", file);

        try {
            const res = await api.post("/chat/upload", formData, {
                headers: { "Content-Type": "multipart/form-data" }
            });

            const { fileUrl, fileType } = res.data;

            const messageData = {
                sender: currentUser.id,
                receiver: receiver._id,
                message: fileType === "image" ? "📷 Image" : "📎 File",
                fileUrl,
                fileType,
                createdAt: new Date(),
            };

            await socket.emit("send_message", messageData);
            showToast("File attached and sent!", "success", "File Sent");
        } catch (err) {
            console.error("File upload failed", err);
            showToast("File upload failed. Please try again.", "error", "Upload Error");
        } finally {
            setIsUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = "";
        }
    };

    return (
        <div className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-96 bg-[#FCFBF8] rounded-2xl shadow-2xl border border-[#DDD6C8] z-50 flex flex-col h-[500px] max-h-[85vh] overflow-hidden animate-fade-up">
            {/* Header */}
            <div className="bg-[#12372A] text-[#FAF8F4] px-4 py-3.5 flex justify-between items-center">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#FAF8F4]/15 border border-[#FAF8F4]/20 flex items-center justify-center overflow-hidden">
                        {receiver.profilePicture ? (
                            <img src={`${SOCKET_URL}${receiver.profilePicture}`} className="w-full h-full object-cover" alt="avatar" />
                        ) : (
                            <User size={17} className="text-[#D4E3D7]" />
                        )}
                    </div>
                    <div>
                        <h3 className="font-serif font-semibold text-base leading-tight">{receiver.name}</h3>
                        <span className="text-[11px] font-mono text-[#CFE0D4] flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 bg-[#74C69D] rounded-full animate-pulse"></span>
                            Direct Care Line
                        </span>
                    </div>
                </div>
                <button
                    onClick={onClose}
                    className="p-1.5 hover:bg-[#FAF8F4]/15 rounded-lg transition cursor-pointer"
                    aria-label="Close chat"
                >
                    <X size={18} />
                </button>
            </div>

            {/* Messages Area */}
            <div className="flex-1 p-4 overflow-y-auto bg-[#F6F3EC] flex flex-col gap-3">
                {loadingHistory && (
                    <div className="flex items-center justify-center gap-2 text-xs text-[#5A625C] py-6">
                        <Loader2 size={16} className="animate-spin text-[#12372A]" />
                        <span>Loading conversation...</span>
                    </div>
                )}
                {!loadingHistory && messages.length === 0 && (
                    <div className="text-center text-xs text-[#7A837C] py-8">
                        No messages yet. Start a private consultation note.
                    </div>
                )}
                {messages.map((msg, index) => {
                    const isMe = msg.sender === currentUser.id;
                    return (
                        <div key={index} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                            <div
                                className={`max-w-[80%] p-3 rounded-2xl text-sm ${
                                    isMe
                                        ? "bg-[#12372A] text-[#FAF8F4] rounded-br-sm"
                                        : "bg-[#FCFBF8] border border-[#E2DCD0] text-[#171A18] rounded-bl-sm shadow-xs"
                                }`}
                            >
                                {msg.fileUrl ? (
                                    <div className="mb-1">
                                        {msg.fileType === "image" ? (
                                            <img
                                                src={`${SOCKET_URL}${msg.fileUrl}`}
                                                alt="attachment"
                                                className="rounded-lg max-h-48 object-cover cursor-pointer hover:opacity-90"
                                                onClick={() => window.open(`${SOCKET_URL}${msg.fileUrl}`, "_blank")}
                                            />
                                        ) : (
                                            <a
                                                href={`${SOCKET_URL}${msg.fileUrl}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className={`flex items-center gap-2 underline ${isMe ? "text-[#E9B8A6]" : "text-[#12372A]"}`}
                                            >
                                                <Paperclip size={15} />
                                                Download Attachment
                                            </a>
                                        )}
                                    </div>
                                ) : (
                                    <p className="leading-relaxed">{msg.message}</p>
                                )}

                                <span className={`font-mono text-[10px] mt-1 block ${isMe ? "text-[#CFE0D4]" : "text-[#7A837C]"}`}>
                                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                                </span>
                            </div>
                        </div>
                    );
                })}
                <div ref={messagesEndRef} />
            </div>

            {isUploading && (
                <div className="px-4 py-2 bg-[#EEF3EF] border-t border-[#C6D8CB] flex items-center gap-2 text-xs text-[#12372A] font-medium">
                    <Loader2 size={14} className="animate-spin text-[#12372A] flex-shrink-0" />
                    <span>Uploading file to cloud server, please wait...</span>
                </div>
            )}

            {/* Input Area */}
            <form onSubmit={sendMessage} className="p-3 bg-[#FCFBF8] border-t border-[#E2DCD0] flex gap-2 items-center">
                <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileSelect}
                    className="hidden"
                    accept="image/*,.pdf,.doc,.docx"
                />
                <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                    className="text-[#5A625C] hover:text-[#12372A] p-2 transition disabled:opacity-50 cursor-pointer"
                >
                    <Paperclip size={18} />
                </button>

                <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder={isUploading ? "Uploading..." : "Write a message..."}
                    className="flex-1 bg-[#F6F3EC] border border-[#DDD6C8] rounded-xl px-3.5 py-2 text-sm text-[#171A18] focus:border-[#12372A] outline-none"
                    disabled={isUploading}
                />
                <button
                    type="submit"
                    disabled={!newMessage.trim() || isUploading}
                    className="bg-[#12372A] hover:bg-[#0B241B] text-[#FAF8F4] p-2.5 rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                    <Send size={16} />
                </button>
            </form>
        </div>
    );
}

export default ChatBox;
