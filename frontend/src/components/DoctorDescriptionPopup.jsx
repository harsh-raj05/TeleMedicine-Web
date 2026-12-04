import { useEffect, useState } from "react";
import { Star, X, Phone, GraduationCap, Briefcase, MessageSquare, Loader2, Stethoscope } from "lucide-react";
import api from "../services/api";

function DoctorDescriptionPopup({ isOpen, onClose, doctor }) {
    const [reviews, setReviews] = useState([]);
    const [avgRating, setAvgRating] = useState(0);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState("contact");

    useEffect(() => {
        if (isOpen && doctor?._id) {
            fetchReviews();
        }
    }, [isOpen, doctor?._id]);

    const fetchReviews = async () => {
        setLoading(true);
        try {
            const res = await api.get(`/reviews/doctor/${doctor._id}`);
            setReviews(res.data.reviews);
            setAvgRating(res.data.avgRating);
        } catch (err) {
            console.error("Error fetching reviews:", err);
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen || !doctor) return null;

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

    const tabs = [
        { id: "contact", label: "Contact", icon: Phone },
        { id: "qualifications", label: "Qualifications", icon: GraduationCap },
        { id: "feedback", label: "Feedback", icon: MessageSquare }
    ];

    const getProfilePictureUrl = () => {
        if (doctor?.profilePicture) {
            return `${import.meta.env.VITE_API_URL || "https://telemedicine-web.onrender.com"}${doctor.profilePicture}`;
        }
        return null;
    };

    return (
        <div className="fixed inset-0 bg-[#12372A]/45 backdrop-blur-xs flex justify-center items-center z-50 p-4">
            <div className="bg-[#FCFBF8] border border-[#DDD6C8] rounded-3xl p-6 max-w-lg w-full shadow-2xl max-h-[85vh] overflow-hidden flex flex-col animate-fade-up">
                {/* Header */}
                <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3.5">
                        <div className="w-14 h-14 rounded-2xl overflow-hidden bg-[#EFEAE0] border border-[#DDD6C8] flex-shrink-0 flex items-center justify-center">
                            {getProfilePictureUrl() ? (
                                <img src={getProfilePictureUrl()} alt="Dr." className="w-full h-full object-cover" />
                            ) : (
                                <Stethoscope size={24} className="text-[#12372A]" />
                            )}
                        </div>
                        <div>
                            <h2 className="font-serif text-xl font-semibold text-[#171A18]">
                                Dr. {doctor.name}
                            </h2>
                            {doctor.specialization && (
                                <span className="text-xs text-[#C46345] font-semibold">
                                    {doctor.specialization
                                        .split("-")
                                        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
                                        .join(" ")}
                                </span>
                            )}
                        </div>
                    </div>
                    <button onClick={onClose} className="p-1.5 hover:bg-[#EFEAE0] rounded-xl transition cursor-pointer">
                        <X size={18} className="text-[#5A625C]" />
                    </button>
                </div>

                {/* Tab Navigation */}
                <div className="flex border-b border-[#E2DCD0] mb-4">
                    {tabs.map((tab) => {
                        const Icon = tab.icon;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold transition-colors border-b-2 -mb-px cursor-pointer ${
                                    activeTab === tab.id
                                        ? "border-[#12372A] text-[#12372A]"
                                        : "border-transparent text-[#6D756F] hover:text-[#171A18]"
                                }`}
                            >
                                <Icon size={15} />
                                {tab.label}
                            </button>
                        );
                    })}
                </div>

                {/* Tab Content */}
                <div className="flex-1 overflow-y-auto pr-1">
                    {activeTab === "contact" && (
                        <div className="p-4 bg-[#F6F3EC] rounded-2xl border border-[#E2DCD0]">
                            <div className="flex items-center gap-3 mb-2">
                                <div className="p-2 bg-[#12372A] text-[#FAF8F4] rounded-xl">
                                    <Phone size={16} />
                                </div>
                                <h3 className="font-serif text-base font-semibold text-[#171A18]">Contact Information</h3>
                            </div>
                            {doctor.contactNumber ? (
                                <div className="ml-11">
                                    <p className="font-mono text-[11px] uppercase tracking-wider text-[#6D756F]">Phone Number</p>
                                    <p className="font-mono text-base font-semibold text-[#171A18] mt-0.5">{doctor.contactNumber}</p>
                                </div>
                            ) : (
                                <p className="ml-11 text-sm text-[#6D756F] italic">Contact information not provided</p>
                            )}
                        </div>
                    )}

                    {activeTab === "qualifications" && (
                        <div className="space-y-3.5">
                            <div className="p-4 bg-[#F6F3EC] rounded-2xl border border-[#E2DCD0]">
                                <div className="flex items-center gap-3 mb-2">
                                    <div className="p-2 bg-[#12372A] text-[#FAF8F4] rounded-xl">
                                        <GraduationCap size={16} />
                                    </div>
                                    <h3 className="font-serif text-base font-semibold text-[#171A18]">Degree & Qualification</h3>
                                </div>
                                {doctor.degreeQualification ? (
                                    <p className="ml-11 text-sm font-semibold text-[#171A18]">{doctor.degreeQualification}</p>
                                ) : (
                                    <p className="ml-11 text-sm text-[#6D756F] italic">Qualification not provided</p>
                                )}
                            </div>

                            <div className="p-4 bg-[#F6F3EC] rounded-2xl border border-[#E2DCD0]">
                                <div className="flex items-center gap-3 mb-2">
                                    <div className="p-2 bg-[#C46345] text-white rounded-xl">
                                        <Briefcase size={16} />
                                    </div>
                                    <h3 className="font-serif text-base font-semibold text-[#171A18]">Working Experience</h3>
                                </div>
                                {doctor.workingExperience ? (
                                    <p className="ml-11 text-sm font-semibold text-[#171A18]">{doctor.workingExperience}</p>
                                ) : (
                                    <p className="ml-11 text-sm text-[#6D756F] italic">Experience not provided</p>
                                )}
                            </div>
                        </div>
                    )}

                    {activeTab === "feedback" && (
                        <div className="space-y-4">
                            <div className="p-4 bg-[#FAF0EC] rounded-2xl border border-[#E9CEC3]">
                                <div className="flex items-center gap-3">
                                    <div className="flex items-center gap-2">
                                        {renderStars(Math.round(avgRating))}
                                        <span className="font-serif text-lg font-semibold text-[#171A18]">{avgRating}</span>
                                    </div>
                                    <span className="font-mono text-xs text-[#6D756F]">
                                        ({reviews.length} {reviews.length === 1 ? "review" : "reviews"})
                                    </span>
                                </div>
                            </div>

                            <div className="space-y-3">
                                {loading ? (
                                    <div className="flex flex-col items-center justify-center gap-2 text-[#5A625C] py-10">
                                        <Loader2 size={22} className="animate-spin text-[#12372A]" />
                                        <span className="text-xs font-medium">Loading reviews from server...</span>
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
                        </div>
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

export default DoctorDescriptionPopup;
