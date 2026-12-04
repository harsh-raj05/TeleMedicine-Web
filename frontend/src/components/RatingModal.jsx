import { useState } from "react";
import { Star, Loader2, AlertCircle } from "lucide-react";
import api from "../services/api";
import WaitNotice from "./WaitNotice";
import { useToast } from "../context/ToastContext";

function RatingModal({ isOpen, onClose, appointment, onSuccess }) {
    const [rating, setRating] = useState(0);
    const [hoverRating, setHoverRating] = useState(0);
    const [feedback, setFeedback] = useState("");
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const { showToast } = useToast();

    if (!isOpen) return null;

    const handleSubmit = async () => {
        if (rating === 0) {
            setErrorMsg("Please select a star rating before submitting.");
            return;
        }

        setLoading(true);
        setErrorMsg("");
        try {
            await api.post("/reviews", {
                appointmentId: appointment._id,
                rating,
                feedback
            });
            showToast(
                `Thank you! Your review for Dr. ${appointment.doctor.name} has been submitted.`,
                "success",
                "Review Submitted"
            );
            onSuccess();
            onClose();
        } catch (err) {
            const msg = err.response?.data?.message || "Error submitting review";
            setErrorMsg(msg);
            showToast(msg, "error", "Review Failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-[#12372A]/45 backdrop-blur-xs flex justify-center items-center z-50 p-4">
            <div className="bg-[#FCFBF8] border border-[#DDD6C8] rounded-3xl p-7 max-w-md w-full shadow-2xl animate-fade-up">
                <div className="text-center mb-5">
                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C46345] font-semibold">
                        Consultation Feedback
                    </span>
                    <h2 className="font-serif text-2xl font-semibold text-[#171A18] mt-1">
                        Rate Dr. {appointment.doctor.name}
                    </h2>
                </div>

                {/* Star Rating */}
                <div className="flex justify-center gap-2 mb-3">
                    {[1, 2, 3, 4, 5].map((star) => (
                        <button
                            key={star}
                            type="button"
                            onClick={() => {
                                setRating(star);
                                if (errorMsg) setErrorMsg("");
                            }}
                            onMouseEnter={() => setHoverRating(star)}
                            onMouseLeave={() => setHoverRating(0)}
                            className="transition-transform hover:scale-110 cursor-pointer"
                        >
                            <Star
                                size={34}
                                className={`${
                                    star <= (hoverRating || rating)
                                        ? "fill-[#C46345] text-[#C46345]"
                                        : "text-[#D4CCC0]"
                                } transition-colors`}
                            />
                        </button>
                    ))}
                </div>

                <p className="text-center font-mono text-xs text-[#6D756F] mb-5">
                    {rating > 0 ? `${rating} out of 5 stars` : "Select a star rating"}
                </p>

                <textarea
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Share your consultation experience (optional)..."
                    className="w-full border border-[#DDD6C8] bg-[#F6F3EC]/60 focus:bg-white p-3.5 rounded-xl h-28 focus:border-[#12372A] outline-none resize-none mb-4 text-sm text-[#171A18]"
                />

                {errorMsg && (
                    <div className="mb-4 p-3 rounded-xl bg-[#FDF2F0] border border-[#EBC6BE] text-[#9E3320] text-xs font-medium flex items-center gap-2">
                        <AlertCircle size={15} className="text-[#C44536] flex-shrink-0" />
                        <span>{errorMsg}</span>
                    </div>
                )}

                <WaitNotice
                    loading={loading}
                    title="Submitting your review..."
                    initialMessage={`Saving your feedback for Dr. ${appointment.doctor.name}...`}
                    slowMessage="Connecting to cloud server... Recording feedback may take a few moments. Please wait."
                />

                <div className="flex gap-3 mt-2">
                    <button
                        onClick={onClose}
                        disabled={loading}
                        className="flex-1 bg-[#EFEAE0] hover:bg-[#E4DDD0] text-[#171A18] border border-[#DDD6C8] py-3 rounded-xl text-xs font-semibold transition disabled:opacity-50 cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSubmit}
                        disabled={loading}
                        className="flex-1 bg-[#12372A] hover:bg-[#0B241B] disabled:bg-[#5E7A6F] text-[#FAF8F4] py-3 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-2 cursor-pointer"
                    >
                        {loading ? (
                            <>
                                <Loader2 size={15} className="animate-spin" />
                                <span>Submitting...</span>
                            </>
                        ) : (
                            <span>Submit Review</span>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default RatingModal;
