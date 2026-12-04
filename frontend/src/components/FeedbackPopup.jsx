import { useEffect, useState } from "react";
import { Star, X, Loader2 } from "lucide-react";
import api from "../services/api";

function FeedbackPopup({ isOpen, onClose, doctorId, doctorName }) {
    const [reviews, setReviews] = useState([]);
    const [avgRating, setAvgRating] = useState(0);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (isOpen && doctorId) {
            fetchReviews();
        }
    }, [isOpen, doctorId]);

    const fetchReviews = async () => {
        setLoading(true);
        try {
            const res = await api.get(`/reviews/doctor/${doctorId}`);
            setReviews(res.data.reviews);
            setAvgRating(res.data.avgRating);
        } catch (err) {
            console.error("Error fetching reviews:", err);
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    const renderStars = (rating) => (
        <div className="flex gap-0.5">
            {[1, 2, 3, 4, 5].map((star) => (
                <Star
                    key={star}
                    size={14}
                    className={star <= rating ? "fill-[#C46345] text-[#C46345]" : "text-[#D4CCC0]"}
                />
            ))}
        </div>
    );

    return (
        <div className="fixed inset-0 bg-[#12372A]/45 backdrop-blur-xs flex justify-center items-center z-50 p-4">
            <div className="bg-[#FCFBF8] border border-[#DDD6C8] rounded-3xl p-6 max-w-lg w-full shadow-2xl max-h-[80vh] overflow-hidden flex flex-col animate-fade-up">
                <div className="flex justify-between items-start mb-4 pb-3 border-b border-[#EFEAE0]">
                    <div>
                        <h2 className="font-serif text-xl font-semibold text-[#171A18]">
                            Reviews for Dr. {doctorName}
                        </h2>
                        <div className="flex items-center gap-2 mt-1">
                            {renderStars(Math.round(avgRating))}
                            <span className="font-mono text-xs text-[#5A625C]">
                                {avgRating} ({reviews.length} reviews)
                            </span>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-1.5 hover:bg-[#EFEAE0] rounded-xl transition cursor-pointer">
                        <X size={18} className="text-[#5A625C]" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center gap-2 text-[#5A625C] py-10">
                            <Loader2 size={22} className="animate-spin text-[#12372A]" />
                            <span className="text-xs font-medium">Loading doctor reviews from server...</span>
                        </div>
                    ) : reviews.length === 0 ? (
                        <p className="text-center text-sm text-[#6D756F] py-8">No reviews yet</p>
                    ) : (
                        reviews.map((review) => (
                            <div key={review._id} className="p-4 bg-[#F6F3EC] rounded-2xl border border-[#E2DCD0]">
                                <div className="flex items-center justify-between mb-1.5">
                                    {renderStars(review.rating)}
                                    <span className="font-mono text-[11px] text-[#6D756F]">
                                        {new Date(review.createdAt).toLocaleDateString()}
                                    </span>
                                </div>
                                {review.feedback && (
                                    <p className="text-[#171A18] text-sm leading-relaxed">{review.feedback}</p>
                                )}
                            </div>
                        ))
                    )}
                </div>

                <button
                    onClick={onClose}
                    className="mt-4 w-full bg-[#EFEAE0] hover:bg-[#E4DDD0] text-[#171A18] border border-[#DDD6C8] py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer"
                >
                    Close
                </button>
            </div>
        </div>
    );
}

export default FeedbackPopup;
