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
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50">
            <div className="bg-white rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl">

                <h2 className="text-2xl font-bold text-center text-gray-800 mb-2">
                    Rate Doctor
                </h2>
                <p className="text-center text-gray-500 mb-6">
                    {appointment.doctor.name}
                </p>

                {/* Star Rating */}
                <div className="flex justify-center gap-2 mb-6">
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
                            className="transition-transform hover:scale-110"
                        >
                            <Star
                                size={36}
                                className={`${star <= (hoverRating || rating)
                                        ? "fill-yellow-400 text-yellow-400"
                                        : "text-gray-300"
                                    } transition-colors`}
                            />
                        </button>
                    ))}
                </div>

                <p className="text-center text-sm text-gray-500 mb-4">
                    {rating > 0 ? `You selected ${rating} star${rating > 1 ? "s" : ""}` : "Click to rate"}
                </p>

                {/* Feedback */}
                <textarea
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Share your experience (optional)..."
                    className="w-full border p-3 rounded-lg h-28 focus:ring-2 focus:ring-blue-500 outline-none resize-none mb-4"
                />

                {errorMsg && (
                    <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
                        <AlertCircle size={15} className="text-red-500 flex-shrink-0" />
                        <span>{errorMsg}</span>
                    </div>
                )}

                {/* Wait notice */}
                <WaitNotice
                    loading={loading}
                    title="Submitting your review..."
                    initialMessage={`Saving your feedback for Dr. ${appointment.doctor.name}...`}
                    slowMessage="Connecting to cloud server... Recording feedback may take a few moments. Please wait."
                />

                {/* Buttons */}
                <div className="flex gap-3">
                    <button
                        onClick={onClose}
                        disabled={loading}
                        className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 py-3 rounded-lg font-medium transition disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSubmit}
                        disabled={loading}
                        className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white py-3 rounded-lg font-medium transition disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                        {loading ? (
                            <>
                                <Loader2 size={16} className="animate-spin" />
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
