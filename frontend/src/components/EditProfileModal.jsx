import { useState, useRef, useEffect } from "react";
import { X, Upload, Camera, Save, Loader2, AlertCircle } from "lucide-react";
import api from "../services/api";
import WaitNotice from "./WaitNotice";
import { useToast } from "../context/ToastContext";

function EditProfileModal({ isOpen, onClose, user, onProfileUpdate }) {
    const [form, setForm] = useState({
        contactNumber: "",
        degreeQualification: "",
        workingExperience: ""
    });
    const [profilePicture, setProfilePicture] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [loading, setLoading] = useState(false);
    const [uploadingPicture, setUploadingPicture] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const fileInputRef = useRef(null);
    const { showToast } = useToast();

    useEffect(() => {
        if (user) {
            setForm({
                contactNumber: user.contactNumber || "",
                degreeQualification: user.degreeQualification || "",
                workingExperience: user.workingExperience || ""
            });
            if (user.profilePicture) {
                setPreviewUrl(`${import.meta.env.VITE_API_URL || "https://telemedicine-web.onrender.com"}${user.profilePicture}`);
            }
        }
    }, [user]);

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleFileSelect = (e) => {
        const file = e.target.files[0];
        if (file) {
            setProfilePicture(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setPreviewUrl(reader.result);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleUploadPicture = async () => {
        if (!profilePicture) return true;

        setUploadingPicture(true);
        try {
            const formData = new FormData();
            formData.append("profilePicture", profilePicture);

            const res = await api.post("/profile/upload-picture", formData, {
                headers: { "Content-Type": "multipart/form-data" }
            });

            const updatedUser = res.data.user;
            localStorage.setItem("user", JSON.stringify(updatedUser));
            onProfileUpdate(updatedUser);
            setProfilePicture(null);
            showToast("Profile picture uploaded!", "success", "Photo Updated");
            return true;
        } catch (err) {
            console.error("Error uploading picture:", err);
            const msg = err.response?.data?.message || "Error uploading profile picture";
            setErrorMsg(msg);
            showToast(msg, "error", "Upload Failed");
            return false;
        } finally {
            setUploadingPicture(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setErrorMsg("");

        try {
            if (profilePicture) {
                const uploaded = await handleUploadPicture();
                if (!uploaded) return;
            }

            const res = await api.put("/profile/update", form);
            const updatedUser = res.data.user;

            localStorage.setItem("user", JSON.stringify(updatedUser));
            onProfileUpdate(updatedUser);

            showToast("Profile details saved successfully!", "success", "Profile Updated");
            onClose();
        } catch (err) {
            console.error("Error updating profile:", err);
            const msg = err.response?.data?.message || "Error updating profile";
            setErrorMsg(msg);
            showToast(msg, "error", "Update Failed");
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-[#12372A]/45 backdrop-blur-xs flex justify-center items-center z-50 p-4">
            <div className="bg-[#FCFBF8] border border-[#DDD6C8] rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl max-h-[90vh] overflow-y-auto animate-fade-up">
                <div className="flex justify-between items-center mb-6 pb-3 border-b border-[#EFEAE0]">
                    <div>
                        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C46345] font-semibold">
                            Clinician Profile
                        </span>
                        <h2 className="font-serif text-2xl font-semibold text-[#171A18]">
                            Edit Credentials
                        </h2>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-1.5 hover:bg-[#EFEAE0] rounded-xl transition cursor-pointer"
                    >
                        <X size={18} className="text-[#5A625C]" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {errorMsg && (
                        <div className="p-3 rounded-xl bg-[#FDF2F0] border border-[#EBC6BE] text-[#9E3320] text-xs font-medium flex items-center gap-2">
                            <AlertCircle size={15} className="text-[#C44536] flex-shrink-0" />
                            <span>{errorMsg}</span>
                        </div>
                    )}

                    {/* Profile Picture Upload */}
                    <div className="flex flex-col items-center py-2">
                        <div className="relative">
                            <div className="w-24 h-24 rounded-2xl overflow-hidden bg-[#EFEAE0] border-2 border-[#DDD6C8]">
                                {previewUrl ? (
                                    <img src={previewUrl} alt="Profile" className="w-full h-full object-cover" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-[#7A837C]">
                                        <Camera size={28} />
                                    </div>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="absolute -bottom-2 -right-2 p-2 bg-[#12372A] text-[#FAF8F4] rounded-xl hover:bg-[#0B241B] transition shadow-md cursor-pointer"
                            >
                                <Upload size={14} />
                            </button>
                        </div>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleFileSelect}
                            className="hidden"
                        />
                        <p className="text-xs text-[#6D756F] mt-3">Upload headshot or clinic portrait</p>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A625C] mb-1.5">
                            Contact Number
                        </label>
                        <input
                            name="contactNumber"
                            type="tel"
                            value={form.contactNumber}
                            onChange={handleChange}
                            placeholder="Enter contact number"
                            className="w-full border border-[#DDD6C8] bg-[#F6F3EC]/60 focus:bg-white p-3 rounded-xl text-sm focus:border-[#12372A] outline-none"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A625C] mb-1.5">
                            Degree Qualification
                        </label>
                        <input
                            name="degreeQualification"
                            type="text"
                            value={form.degreeQualification}
                            onChange={handleChange}
                            placeholder="e.g., MBBS, MD, MS"
                            className="w-full border border-[#DDD6C8] bg-[#F6F3EC]/60 focus:bg-white p-3 rounded-xl text-sm focus:border-[#12372A] outline-none"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A625C] mb-1.5">
                            Working Experience
                        </label>
                        <input
                            name="workingExperience"
                            type="text"
                            value={form.workingExperience}
                            onChange={handleChange}
                            placeholder="e.g., 10 years"
                            className="w-full border border-[#DDD6C8] bg-[#F6F3EC]/60 focus:bg-white p-3 rounded-xl text-sm focus:border-[#12372A] outline-none"
                        />
                    </div>

                    <WaitNotice
                        loading={loading || uploadingPicture}
                        title={uploadingPicture ? "Uploading profile photo..." : "Saving profile changes..."}
                        initialMessage="Updating your profile data on the server..."
                        slowMessage="Connecting to cloud server... Saving media or profile records may take a few moments. Please wait."
                    />

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-[#12372A] hover:bg-[#0B241B] text-[#FAF8F4] py-3.5 rounded-xl text-xs font-semibold shadow-sm transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                    >
                        {loading ? (
                            <>
                                <Loader2 size={16} className="animate-spin" />
                                Saving Changes...
                            </>
                        ) : (
                            <>
                                <Save size={16} />
                                Save Changes
                            </>
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
}

export default EditProfileModal;
