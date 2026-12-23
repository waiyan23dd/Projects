import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import axiosClient from "../../api/axioClient";
import { useNavigate } from "react-router-dom";
import "./../../assets/css/profile.css";

function Profile() {
    const { t } = useTranslation();
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        username: "",
        fullName: "",
        email: "",
        phone: "",
        address: ""
    });

    const [profileImage, setProfileImage] = useState(null);
    const [previewImage, setPreviewImage] = useState(null);
    const [selectedImage, setSelectedImage] = useState(null);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const imageBaseUrl = "http://localhost:8080";

    // =====================================
    // IMAGE URL
    // =====================================

    const getImageUrl = (image) => {
        if (!image) return null;

        if (
            image.startsWith("http://") ||
            image.startsWith("https://") ||
            image.startsWith("blob:")
        ) {
            return image;
        }

        return `${imageBaseUrl}${image.startsWith("/") ? "" : "/"}${image}`;
    };

    // =====================================
    // LOAD PROFILE
    // =====================================

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const response = await axiosClient.get("/users/me");

                const user = response.data;

                setFormData({
                    username: user.username || "",
                    fullName: user.fullName || "",
                    email: user.email || "",
                    phone: user.phone || "",
                    address: user.address || ""
                });

                setProfileImage(user.profileImage || null);

            } catch (error) {
                console.error("Failed to load profile:", error);

                alert(
                    error.response?.data?.message ||
                    t("Failed to load profile.")
                );

            } finally {
                setLoading(false);
            }
        };

        fetchProfile();
    }, [t]);

    // =====================================
    // HANDLE INPUT
    // =====================================

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    // =====================================
    // HANDLE IMAGE SELECTION
    // =====================================

    const handleImageChange = (event) => {
        const file = event.target.files?.[0];

        if (!file) return;

        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
            alert(t("Please select JPG, PNG or WEBP image."));
            event.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            alert(t("Image size must not exceed 5 MB."));
            event.target.value = "";
            return;
        }

        if (previewImage) {
            URL.revokeObjectURL(previewImage);
        }

        setSelectedImage(file);
        setPreviewImage(URL.createObjectURL(file));
    };

    // =====================================
    // SAVE PROFILE INFORMATION
    // =====================================

    const handleSaveProfile = async (event) => {
        event.preventDefault();

        if (saving) return;

        try {
            setSaving(true);

            const payload = {
                username: formData.username.trim(),
                fullName: formData.fullName.trim(),
                phone: formData.phone.trim(),
                address: formData.address.trim()
            };

            await axiosClient.put("/users/me", payload);

            const storage = localStorage.getItem("accessToken")
                ? localStorage
                : sessionStorage;

            storage.setItem("username", payload.username);

            setFormData((previous) => ({
                ...previous,
                ...payload
            }));

            alert(t("Profile updated successfully!"));

        } catch (error) {
            console.error("Profile update failed:", error);

            alert(
                error.response?.data?.message ||
                error.response?.data?.error ||
                t("Failed to update profile.")
            );

        } finally {
            setSaving(false);
        }
    };

    // =====================================
    // UPLOAD PROFILE IMAGE
    // =====================================

    const handleUploadImage = async () => {
        if (!selectedImage || saving) return;

        const userId =
            localStorage.getItem("userId") ||
            sessionStorage.getItem("userId");

        if (!userId) {
            alert(t("User information not found. Please login again."));
            return;
        }

        const uploadData = new FormData();
        uploadData.append("file", selectedImage);

        try {
            setSaving(true);

            const response = await axiosClient.post(
                `/users/${userId}/profile-image`,
                uploadData
            );

            const imagePath = response.data.profileImage;

            setProfileImage(imagePath);

            const storage = localStorage.getItem("accessToken")
                ? localStorage
                : sessionStorage;

            storage.setItem("profileImage", imagePath);

            setSelectedImage(null);

            if (previewImage) {
                URL.revokeObjectURL(previewImage);
            }

            setPreviewImage(null);

            alert(t("Profile image updated successfully!"));

        } catch (error) {
            console.error("Profile image upload failed:", error);

            alert(
                error.response?.data?.message ||
                t("Failed to upload profile image.")
            );

        } finally {
            setSaving(false);
        }
    };

    // =====================================
    // CLEAN UP PREVIEW IMAGE
    // =====================================

    useEffect(() => {
        return () => {
            if (previewImage) {
                URL.revokeObjectURL(previewImage);
            }
        };
    }, [previewImage]);

    // =====================================
    // LOADING
    // =====================================

    if (loading) {
        return (
            <div className="profile-loading">
                <div className="spinner-border" role="status"></div>
                <p>{t("Loading profile...")}</p>
            </div>
        );
    }

    // =====================================
    // PROFILE PAGE
    // =====================================

    return (
        <div className="profile-page">

            {/* PAGE HEADER */}

            <div className="profile-page-header">
                <div>
                    <span className="profile-header-label">
                        <i className="bi bi-person-circle"></i>
                        {t("ACCOUNT SETTINGS")}
                    </span>

                    <h2>{t("My Profile")}</h2>

                    <p>
                        {t("Manage your personal information and profile photo.")}
                    </p>
                </div>
            </div>

            {/* PROFILE CARD */}

            <div className="profile-card">

                {/* LEFT PROFILE PANEL */}

                <div className="profile-image-section">

                    <div className="profile-avatar-wrapper">

                        <div className="profile-image-preview">

                            {previewImage || profileImage ? (
                                <img
                                    src={
                                        previewImage ||
                                        getImageUrl(profileImage)
                                    }
                                    alt="Profile"
                                />
                            ) : (
                                <i className="bi bi-person-fill"></i>
                            )}

                        </div>

                        <label
                            htmlFor="profileImage"
                            className="profile-camera-btn"
                            title={t("Change Photo")}
                        >
                            <i className="bi bi-camera-fill"></i>
                        </label>

                    </div>

                    <input
                        type="file"
                        id="profileImage"
                        accept="image/png,image/jpeg,image/webp"
                        hidden
                        onChange={handleImageChange}
                    />

                    <div className="profile-user-summary">
                        <h4>
                            {formData.fullName || formData.username}
                        </h4>

                        <p>
                            @{formData.username}
                        </p>

                        <span className="profile-account-badge">
                            <i className="bi bi-patch-check-fill"></i>
                            {t("Customer Account")}
                        </span>
                    </div>

                    {selectedImage && (
                        <div className="profile-image-actions">

                            <button
                                type="button"
                                className="profile-save-image-btn"
                                onClick={handleUploadImage}
                                disabled={saving}
                            >
                                <i className="bi bi-cloud-upload"></i>

                                {saving
                                    ? t("Uploading...")
                                    : t("Save Photo")}
                            </button>

                            <button
                                type="button"
                                className="profile-remove-image-btn"
                                onClick={() => {
                                    if (previewImage) {
                                        URL.revokeObjectURL(previewImage);
                                    }

                                    setPreviewImage(null);
                                    setSelectedImage(null);

                                    const input = document.getElementById("profileImage");

                                    if (input) input.value = "";
                                }}
                                disabled={saving}
                            >
                                {t("Remove Selection")}
                            </button>

                        </div>
                    )}

                    {!selectedImage && (
                        <label
                            htmlFor="profileImage"
                            className="profile-upload-btn"
                        >
                            <i className="bi bi-camera-fill"></i>
                            {t("Change Photo")}
                        </label>
                    )}

                    <small className="profile-image-hint">
                        {t("JPG, PNG or WEBP. Maximum 5 MB.")}
                    </small>

                    <div className="profile-image-divider"></div>

                    <div className="profile-side-information">
                        <div>
                            <i className="bi bi-shield-check"></i>
                            <span>{t("Your account information is protected.")}</span>
                        </div>

                        <div>
                            <i className="bi bi-envelope-check"></i>
                            <span>{t("Your email address cannot be changed.")}</span>
                        </div>
                    </div>

                </div>

                {/* RIGHT PROFILE FORM */}

                <form
                    className="profile-form"
                    onSubmit={handleSaveProfile}
                >

                    <div className="profile-form-title">
                        <div>
                            <span>{t("PERSONAL DETAILS")}</span>
                            <h5>{t("Personal Information")}</h5>
                            <p>
                                {t("Update your account details below.")}
                            </p>
                        </div>

                        <div className="profile-form-icon">
                            <i className="bi bi-pencil-square"></i>
                        </div>
                    </div>

                    {/* USERNAME */}

                    <div className="profile-form-group">
                        <label htmlFor="username">
                            {t("Username")}
                            <span className="required-mark">*</span>
                        </label>

                        <div className="profile-input-wrapper">
                            <i className="bi bi-person"></i>

                            <input
                                id="username"
                                type="text"
                                name="username"
                                value={formData.username}
                                onChange={handleChange}
                                maxLength={50}
                                placeholder={t("Enter your username")}
                                required
                            />
                        </div>
                    </div>

                    {/* FULL NAME */}

                    <div className="profile-form-group">
                        <label htmlFor="fullName">
                            {t("Full Name")}
                            <span className="required-mark">*</span>
                        </label>

                        <div className="profile-input-wrapper">
                            <i className="bi bi-person-vcard"></i>

                            <input
                                id="fullName"
                                type="text"
                                name="fullName"
                                value={formData.fullName}
                                onChange={handleChange}
                                maxLength={100}
                                placeholder={t("Enter your full name")}
                                required
                            />
                        </div>
                    </div>

                    {/* EMAIL */}

                    <div className="profile-form-group">
                        <label htmlFor="email">
                            {t("Email Address")}
                        </label>

                        <div className="profile-input-wrapper profile-input-readonly">
                            <i className="bi bi-envelope"></i>

                            <input
                                id="email"
                                type="email"
                                name="email"
                                value={formData.email}
                                readOnly
                                className="profile-readonly-input"
                            />

                            <i className="bi bi-lock-fill profile-lock-icon"></i>
                        </div>

                        <small className="profile-field-hint">
                            {t("Email address cannot be changed.")}
                        </small>
                    </div>

                    {/* PHONE */}

                    <div className="profile-form-group">
                        <label htmlFor="phone">
                            {t("Phone Number")}
                        </label>

                        <div className="profile-input-wrapper">
                            <i className="bi bi-telephone"></i>

                            <input
                                id="phone"
                                type="tel"
                                name="phone"
                                value={formData.phone}
                                onChange={handleChange}
                                maxLength={20}
                                placeholder={t("Enter your phone number")}
                            />
                        </div>
                    </div>

                    {/* ADDRESS */}

                    <div className="profile-form-group">
                        <label htmlFor="address">
                            {t("Address")}
                        </label>

                        <div className="profile-input-wrapper profile-textarea-wrapper">
                            <i className="bi bi-geo-alt"></i>

                            <textarea
                                id="address"
                                name="address"
                                value={formData.address}
                                onChange={handleChange}
                                rows="3"
                                maxLength={255}
                                placeholder={t("Enter your address")}
                            />
                        </div>
                    </div>

                    {/* FORM ACTIONS */}

                    <div className="profile-form-actions">

                        <button
                            type="button"
                            className="profile-cancel-btn"
                            onClick={() => navigate(-1)}
                            disabled={saving}
                        >
                            {t("Cancel")}
                        </button>

                        <button
                            type="submit"
                            className="profile-update-btn"
                            disabled={saving}
                        >
                            {saving ? (
                                <>
                                    <span className="spinner-border spinner-border-sm"></span>
                                    {t("Saving...")}
                                </>
                            ) : (
                                <>
                                    <i className="bi bi-check-circle-fill"></i>
                                    {t("Save Changes")}
                                </>
                            )}
                        </button>

                    </div>

                </form>

            </div>

        </div>
    );
}

export default Profile;