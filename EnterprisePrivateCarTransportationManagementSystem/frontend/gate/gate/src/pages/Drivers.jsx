import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";

import {
    Plus,
    X,
    UserRound,
    Truck,
    Eye,
    Pencil,
    Trash2,
    ImagePlus
} from "lucide-react";

import {
    selectDrivers,
    selectDriversState,
    selectVehicles
} from "../selectors";

import axiosClient from "../api/axiosClient";
import { loadDrivers } from "../reducers/driversReducer";
import { loadVehicles } from "../reducers/vehiclesReducer";
import { normalizeList } from "../utils/normalizeList";

import PageHeader from "../components/PageHeader";
import StatusBadge from "../components/StatusBadge";
import LoadingState from "../components/LoadingState";

// These values must match your backend DriverImageType enum.
const DRIVER_IMAGE_TYPES = {
    PROFILE: "PROFILE",
    LICENSE_FRONT: "LICENSE_FRONT",
    LICENSE_BACK: "LICENSE_BACK"
};

const IMAGE_FIELDS = [
    {
        key: "PROFILE",
        label: "Profile Image"
    },
    {
        key: "LICENSE_FRONT",
        label: "License Front"
    },
    {
        key: "LICENSE_BACK",
        label: "License Back"
    }
];

const initialForm = {
    userId: "",
    vehicleId: "",
    licenseNumber: "",
    licenseExpiryDate: "",
    experienceYears: "",
    emergencyContact: ""
};

const initialImages = {
    PROFILE: null,
    LICENSE_FRONT: null,
    LICENSE_BACK: null
};

const getUserId = (user) =>
    Number(
        user?.userId ??
        user?.id ??
        user?.user_id ??
        0
    );

const getVehicleId = (vehicle) =>
    Number(
        vehicle?.vehicleId ??
        vehicle?.id ??
        vehicle?.vehicle_id ??
        0
    );

// DriverResponse returns userId directly.
const getDriverUserId = (driver) =>
    Number(
        driver?.user?.userId ??
        driver?.user?.id ??
        driver?.user?.user_id ??
        driver?.userId ??
        driver?.user_id ??
        0
    );

// DriverResponse returns vehicleId directly.
const getDriverVehicleId = (driver) =>
    Number(
        driver?.vehicle?.vehicleId ??
        driver?.vehicle?.id ??
        driver?.vehicle?.vehicle_id ??
        driver?.vehicleId ??
        driver?.vehicle_id ??
        0
    );

const getApiError = (error, fallback) =>
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.response?.data?.msg ||
    error?.message ||
    fallback;

const getDriverIdFromResponse = (data) => {
    const record = data?.data ?? data?.result ?? data;

    return Number(
        record?.driverId ??
        record?.id ??
        record?.driver_id ??
        0
    );
};

const hasDriverRecord = (data) => {
    if (!data) return false;

    const record = data.data ?? data.result ?? data;

    if (!record) return false;

    if (Array.isArray(record)) {
        return record.length > 0;
    }

    if (typeof record === "object") {
        return Boolean(
            record.driverId ??
            record.id ??
            record.driver_id
        );
    }

    return false;
};

const unwrapResponse = (data) =>
    data?.data ?? data?.result ?? data;

const getImageUrl = (imagePath) => {
    if (!imagePath) return null;

    if (
        imagePath.startsWith("http://") ||
        imagePath.startsWith("https://") ||
        imagePath.startsWith("data:")
    ) {
        return imagePath;
    }

    const baseURL =
        axiosClient.defaults.baseURL ||
        "http://localhost:8080/api";

    const serverURL = baseURL.replace(/\/api\/?$/, "");

    return `${serverURL}/${imagePath.replace(/^\/+/, "")}`;
};

export default function Drivers() {
    const dispatch = useDispatch();
    const { t } = useTranslation();

    const drivers = useSelector(selectDrivers) || [];
    const vehicles = useSelector(selectVehicles) || [];

    const { loading, error } = useSelector(selectDriversState);

    const [showModal, setShowModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);

    const [driverUsers, setDriverUsers] = useState([]);
    const [modalDrivers, setModalDrivers] = useState([]);
    const [modalVehicles, setModalVehicles] = useState([]);

    const [registeredUserIds, setRegisteredUserIds] = useState([]);

    const [submitting, setSubmitting] = useState(false);
    const [loadingOptions, setLoadingOptions] = useState(false);
    const [formError, setFormError] = useState("");

    const [form, setForm] = useState(initialForm);

    // Store each image separately by image type.
    const [driverImages, setDriverImages] = useState(initialImages);

    // Store temporary image previews.
    const [imagePreviews, setImagePreviews] = useState(initialImages);

    const [editingDriver, setEditingDriver] = useState(null);
    const [viewingDriver, setViewingDriver] = useState(null);

    // User IDs linked to existing Driver records.
    const linkedUserIds = useMemo(() => {
        return new Set(
            modalDrivers
                .map(getDriverUserId)
                .filter((id) => id > 0)
        );
    }, [modalDrivers]);

    // Vehicle IDs linked to existing Driver records.
    const linkedVehicleIds = useMemo(() => {
        return new Set(
            modalDrivers
                .map(getDriverVehicleId)
                .filter((id) => id > 0)
        );
    }, [modalDrivers]);

    const allRegisteredUserIds = useMemo(() => {
        return new Set([
            ...linkedUserIds,
            ...registeredUserIds
        ]);
    }, [linkedUserIds, registeredUserIds]);

    // Only DRIVER accounts without an existing Driver record.
    const availableUsers = useMemo(() => {
        return driverUsers.filter((user) => {
            const userId = getUserId(user);

            return (
                String(user?.role || "").toUpperCase() === "DRIVER" &&
                userId > 0 &&
                !allRegisteredUserIds.has(userId)
            );
        });
    }, [driverUsers, allRegisteredUserIds]);

    // Only AVAILABLE vehicles without an existing Driver assignment.
    const availableVehicles = useMemo(() => {
        return modalVehicles.filter((vehicle) => {
            const vehicleId = getVehicleId(vehicle);

            return (
                String(vehicle?.status || "").toUpperCase() === "AVAILABLE" &&
                vehicleId > 0 &&
                !linkedVehicleIds.has(vehicleId)
            );
        });
    }, [modalVehicles, linkedVehicleIds]);

    const refresh = async () => {
        await Promise.all([
            dispatch(loadDrivers()).unwrap(),
            dispatch(loadVehicles()).unwrap()
        ]);
    };

    useEffect(() => {
        refresh().catch((e) => {
            console.error("Failed to load drivers and vehicles:", e);
        });
    }, [dispatch]);

    // Check whether DRIVER accounts already have Driver records.
    const checkRegisteredDriverAccounts = async (users) => {
        const results = await Promise.all(
            users.map(async (user) => {
                const userId = getUserId(user);

                if (!userId) return null;

                try {
                    const response = await axiosClient.get(
                        `/drivers/user/${userId}`
                    );

                    return hasDriverRecord(response.data)
                        ? userId
                        : null;

                } catch (e) {
                    if (e?.response?.status === 404) {
                        return null;
                    }

                    throw e;
                }
            })
        );

        return results.filter((id) => id !== null);
    };

    // Load account and vehicle options.
    const loadCreateOptions = async () => {
        const [
            freshDrivers,
            freshVehicles,
            usersResponse
        ] = await Promise.all([
            dispatch(loadDrivers()).unwrap(),
            dispatch(loadVehicles()).unwrap(),
            axiosClient.get("/users/role/DRIVER")
        ]);

        const driverList = normalizeList(freshDrivers);
        const vehicleList = normalizeList(freshVehicles);
        const userList = normalizeList(usersResponse.data);

        setModalDrivers(driverList);
        setModalVehicles(vehicleList);
        setDriverUsers(userList);

        const registeredIds =
            await checkRegisteredDriverAccounts(userList);

        setRegisteredUserIds(registeredIds);
    };

    // Clear selected image files and previews.
    const clearSelectedImages = () => {
        Object.values(imagePreviews).forEach((preview) => {
            if (preview) {
                URL.revokeObjectURL(preview);
            }
        });

        setDriverImages(initialImages);
        setImagePreviews(initialImages);
    };

    // Open Add Driver modal.
    const openCreateModal = async () => {
        setEditingDriver(null);
        setForm(initialForm);
        clearSelectedImages();
        setFormError("");

        setDriverUsers([]);
        setModalDrivers([]);
        setModalVehicles([]);
        setRegisteredUserIds([]);

        setShowModal(true);
        setLoadingOptions(true);

        try {
            await loadCreateOptions();
        } catch (e) {
            console.error("Failed to load driver options:", e);

            setFormError(
                getApiError(e, t("Unable to load driver information"))
            );
        } finally {
            setLoadingOptions(false);
        }
    };

    // Open Edit Driver modal.
    const openEditModal = (driver) => {
        setEditingDriver(driver);

        setForm({
            userId: String(getDriverUserId(driver) || ""),
            vehicleId: String(getDriverVehicleId(driver) || ""),
            licenseNumber: driver.licenseNumber || "",
            licenseExpiryDate: driver.licenseExpiryDate || "",
            experienceYears: driver.experienceYears ?? "",
            emergencyContact: driver.emergencyContact || ""
        });

        clearSelectedImages();
        setFormError("");
        setLoadingOptions(false);
        setShowModal(true);
    };

    // Open View Driver modal and fetch the latest DriverResponse.
    const openViewModal = async (driver) => {
        setViewingDriver(driver);
        setShowViewModal(true);

        try {
            const response = await axiosClient.get(
                `/drivers/${driver.driverId}`
            );

            const record = unwrapResponse(response.data);

            if (record && record.driverId) {
                setViewingDriver(record);
            }

        } catch (error) {
            console.error(
                "Failed to load driver details:",
                error
            );

            // Keep the existing driver information if the request fails.
            setViewingDriver(driver);
        }
    };

    // Close Add/Edit modal.
    const closeModal = () => {
        if (submitting) return;

        setShowModal(false);
        setEditingDriver(null);
        setForm(initialForm);
        clearSelectedImages();
        setFormError("");
    };

    // Handle form inputs.
    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    // Handle one image input.
    const handleImageChange = (e, imageType) => {
        const file = e.target.files?.[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            setFormError(t("Please select a valid image."));
            e.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setFormError(t("Image size must not exceed 5MB."));
            e.target.value = "";
            return;
        }

        setFormError("");

        setImagePreviews((prev) => {
            if (prev[imageType]) {
                URL.revokeObjectURL(prev[imageType]);
            }

            return {
                ...prev,
                [imageType]: URL.createObjectURL(file)
            };
        });

        setDriverImages((prev) => ({
            ...prev,
            [imageType]: file
        }));
    };

    // Get all images for a Driver.
    const getDriverImages = (driver) => {
        return Array.isArray(driver?.driverImages)
            ? driver.driverImages
            : [];
    };

    // Find an image by its image type.
    const getDriverImageByType = (driver, imageType) => {
        return getDriverImages(driver).find(
            (image) =>
                String(image?.imageType || "").toUpperCase() === imageType
        );
    };

    // Get the URL of an image record.
    const getImageRecordUrl = (image) => {
        if (!image) return null;

        return getImageUrl(
            image.imageUrl ||
            image.imagePath ||
            image.filePath ||
            image.url
        );
    };

    // Get Driver profile image.
    const getDriverImage = (driver) => {
        const profileImage = getDriverImageByType(
            driver,
            DRIVER_IMAGE_TYPES.PROFILE
        );

        const image = profileImage || getDriverImages(driver)[0];

        return getImageRecordUrl(image);
    };

    // Upload one image with its image type.
    const uploadDriverImage = async (driverId, image, imageType) => {
        if (!image) return;

        const formData = new FormData();

        formData.append("image", image);
        formData.append("imageType", imageType);

        await axiosClient.post(
            `/drivers/${driverId}/images`,
            formData
        );
    };

    // Upload all selected images.
    const uploadAllDriverImages = async (driverId) => {
        const uploadTasks = IMAGE_FIELDS
            .filter((field) => driverImages[field.key])
            .map((field) =>
                uploadDriverImage(
                    driverId,
                    driverImages[field.key],
                    DRIVER_IMAGE_TYPES[field.key]
                )
            );

        await Promise.all(uploadTasks);
    };

    // Create or update Driver.

    const handleCreate = async (e) => {
        e.preventDefault();
        setFormError("");

        if (!form.licenseNumber.trim()) {
            setFormError(t("Please enter license number."));
            return;
        }

        if (!form.licenseExpiryDate) {
            setFormError(t("Please select license expiry date."));
            return;
        }

        if (!editingDriver && (!form.userId || !form.vehicleId)) {
            setFormError(
                t("Please select a driver account and vehicle.")
            );
            return;
        }

        const selectedUserId = Number(form.userId);
        const selectedVehicleId = Number(form.vehicleId);

        if (!editingDriver) {
            if (allRegisteredUserIds.has(selectedUserId)) {
                setFormError(
                    t("This driver account is already registered.")
                );
                return;
            }

            if (linkedVehicleIds.has(selectedVehicleId)) {
                setFormError(
                    t("This vehicle is already assigned to another driver.")
                );
                return;
            }

            const selectedUser = availableUsers.find(
                (user) => getUserId(user) === selectedUserId
            );

            if (!selectedUser) {
                setFormError(
                    t("Invalid or already registered driver account.")
                );
                return;
            }

            const selectedVehicle = availableVehicles.find(
                (vehicle) => getVehicleId(vehicle) === selectedVehicleId
            );

            if (!selectedVehicle) {
                setFormError(
                    t("Selected vehicle is unavailable or already assigned.")
                );
                return;
            }
        }

        let driverId;

        try {
            setSubmitting(true);

            if (editingDriver) {
                const payload = {
                    licenseNumber: form.licenseNumber.trim(),
                    licenseExpiryDate: form.licenseExpiryDate,
                    experienceYears: Number(form.experienceYears || 0),
                    emergencyContact: form.emergencyContact.trim()
                };

                console.log("UPDATE PAYLOAD:", payload);

                await axiosClient.put(
                    `/drivers/${editingDriver.driverId}`,
                    payload
                );

                driverId = editingDriver.driverId;

            } else {
                const payload = {
                    user: {
                        userId: selectedUserId
                    },
                    vehicle: {
                        vehicleId: selectedVehicleId
                    },
                    licenseNumber: form.licenseNumber.trim(),
                    licenseExpiryDate: form.licenseExpiryDate,
                    experienceYears: Number(form.experienceYears || 0),
                    emergencyContact: form.emergencyContact.trim(),
                    status: "AVAILABLE"
                };

                // Debug logs
                console.log("FORM:", form);
                console.log("SELECTED USER ID:", selectedUserId);
                console.log("SELECTED VEHICLE ID:", selectedVehicleId);
                console.log("FINAL PAYLOAD:", payload);

                const response = await axiosClient.post(
                    "/drivers/create",
                    payload
                );

                driverId = getDriverIdFromResponse(response.data);

                if (!driverId) {
                    throw new Error(
                        "Driver was created, but the response did not contain driverId."
                    );
                }
            }

            // Upload selected profile and license images.
            await uploadAllDriverImages(driverId);

            setShowModal(false);
            setEditingDriver(null);
            setForm(initialForm);
            clearSelectedImages();

            await refresh();

        } catch (e) {
            console.error("Save Driver Error:", e);

            if (driverId) {
                setFormError(
                    t("Driver information was saved, but an image upload or refresh failed: ") +
                    getApiError(e, t("Please check the images and try again."))
                );
            } else {
                setFormError(
                    getApiError(e, t("Unable to save driver"))
                );
            }
        } finally {
            setSubmitting(false);
        }
    };


    // Update Driver status.
    const update = async (driver, status) => {
        try {
            await axiosClient.patch(
                `/drivers/${driver.driverId}/status`,
                null,
                {
                    params: { status }
                }
            );

            await refresh();

        } catch (e) {
            alert(
                getApiError(e, t("Unable to update driver"))
            );
        }
    };

    // Delete Driver.
    const deleteDriver = async (driver) => {
        const confirmed = window.confirm(
            t("Are you sure you want to delete this driver?")
        );

        if (!confirmed) return;

        try {
            await axiosClient.delete(
                `/drivers/${driver.driverId}`
            );

            await refresh();

        } catch (e) {
            console.error("Delete Driver Error:", e);

            alert(
                getApiError(e, t("Unable to delete driver"))
            );
        }
    };

    // Close View modal.
    const closeViewModal = () => {
        setShowViewModal(false);
        setViewingDriver(null);
    };

    return (
        <div>
            <PageHeader
                title="Driver Management"
                description="View and update registered driver availability"
                onRefresh={refresh}
                action={
                    <button
                        type="button"
                        className="primary-btn"
                        onClick={openCreateModal}
                    >
                        <Plus size={17} />
                        {t("Add Driver")}
                    </button>
                }
            />

            <div className="panel">
                {loading && drivers.length === 0 ? (
                    <LoadingState />
                ) : error && drivers.length === 0 ? (
                    <LoadingState error={error} />
                ) : (
                    <div className="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>{t("Driver Image")}</th>
                                    <th>{t("Driver ID")}</th>
                                    <th>{t("Vehicle Number")}</th>
                                    <th>{t("License Number")}</th>
                                    <th>{t("License Expiry")}</th>
                                    <th>{t("Experience Years")}</th>
                                    <th>{t("Emergency Contact")}</th>
                                    <th>{t("Status")}</th>
                                    <th>{t("Actions")}</th>
                                </tr>
                            </thead>

                            <tbody>
                                {drivers.map((d) => (
                                    <tr key={d.driverId}>
                                        <td>
                                            {getDriverImage(d) ? (
                                                <img
                                                    src={getDriverImage(d)}
                                                    alt="Driver"
                                                    className="driver-avatar"
                                                    onError={(e) => {
                                                        e.currentTarget.style.display = "none";
                                                    }}
                                                />
                                            ) : (
                                                <div className="driver-avatar-placeholder">
                                                    <UserRound size={20} />
                                                </div>
                                            )}
                                        </td>

                                        <td>
                                            <b>#{d.driverId}</b>
                                        </td>

                                        <td>
                                            {d.vehicleNumber ||
                                                d.vehicle?.vehicleNumber ||
                                                (
                                                    getDriverVehicleId(d)
                                                        ? `Vehicle #${getDriverVehicleId(d)}`
                                                        : "—"
                                                )}
                                        </td>

                                        <td>{d.licenseNumber || "—"}</td>

                                        <td>{d.licenseExpiryDate || "—"}</td>

                                        <td>
                                            {d.experienceYears ?? 0} {t("Years")}
                                        </td>

                                        <td>{d.emergencyContact || "—"}</td>

                                        <td>
                                            <StatusBadge status={d.status} />
                                        </td>

                                        <td>
                                            <div className="action-buttons">
                                                <button
                                                    type="button"
                                                    className="icon-btn"
                                                    title={t("View")}
                                                    onClick={() => openViewModal(d)}
                                                >
                                                    <Eye size={17} />
                                                </button>

                                                <button
                                                    type="button"
                                                    className="icon-btn"
                                                    title={t("Edit")}
                                                    onClick={() => openEditModal(d)}
                                                >
                                                    <Pencil size={17} />
                                                </button>

                                                <button
                                                    type="button"
                                                    className="icon-btn"
                                                    title={t("Delete")}
                                                    onClick={() => deleteDriver(d)}
                                                >
                                                    <Trash2 size={17} />
                                                </button>

                                                <select
                                                    className="compact-select"
                                                    value={d.status || "AVAILABLE"}
                                                    onChange={(e) =>
                                                        update(d, e.target.value)
                                                    }
                                                >
                                                    <option value="AVAILABLE">
                                                        {t("AVAILABLE")}
                                                    </option>

                                                    <option value="ASSIGNED">
                                                        {t("ASSIGNED")}
                                                    </option>

                                                    <option value="INACTIVE">
                                                        {t("INACTIVE")}
                                                    </option>
                                                </select>
                                            </div>
                                        </td>
                                    </tr>
                                ))}

                                {!drivers.length && (
                                    <tr>
                                        <td colSpan="9" className="empty-cell">
                                            {t("No records found")}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            <p className="form-note">
                {t(
                    "Only unregistered DRIVER accounts and unassigned AVAILABLE vehicles can be selected."
                )}
            </p>

            {/* ADD / EDIT DRIVER MODAL */}
            {showModal && (
                <div className="modal-overlay">
                    <div className="modal-card">
                        <div className="modal-header">
                            <div>
                                <h2>
                                    {editingDriver
                                        ? t("Edit Driver")
                                        : t("Add Driver")}
                                </h2>

                                <p>
                                    {editingDriver
                                        ? t("Update driver information")
                                        : t("Register a driver with an account and vehicle")}
                                </p>
                            </div>

                            <button
                                type="button"
                                className="icon-btn"
                                onClick={closeModal}
                                disabled={submitting}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleCreate}>
                            <div className="modal-body">
                                {formError && (
                                    <div className="form-error">
                                        {formError}
                                    </div>
                                )}

                                {loadingOptions ? (
                                    <p>
                                        {t("Loading available drivers and vehicles...")}
                                    </p>
                                ) : (
                                    <>
                                        {!editingDriver && (
                                            <>
                                                {/* Driver Account */}
                                                <div className="form-group">
                                                    <label>
                                                        <UserRound size={15} />
                                                        {t("Driver Account")}
                                                    </label>

                                                    <select
                                                        name="userId"
                                                        value={form.userId}
                                                        onChange={handleChange}
                                                        required
                                                    >
                                                        <option value="">
                                                            {t("Select driver account")}
                                                        </option>

                                                        {availableUsers.map((user) => {
                                                            const userId = getUserId(user);

                                                            return (
                                                                <option
                                                                    key={userId}
                                                                    value={userId}
                                                                >
                                                                    {user.fullName || user.username}
                                                                    {" — "}
                                                                    {user.phone || user.email}
                                                                </option>
                                                            );
                                                        })}
                                                    </select>

                                                    {!availableUsers.length && (
                                                        <small className="field-hint">
                                                            {t("No unregistered DRIVER accounts available")}
                                                        </small>
                                                    )}
                                                </div>

                                                {/* Vehicle */}
                                                <div className="form-group">
                                                    <label>
                                                        <Truck size={15} />
                                                        {t("Vehicle")}
                                                    </label>

                                                    <select
                                                        name="vehicleId"
                                                        value={form.vehicleId}
                                                        onChange={handleChange}
                                                        required
                                                    >
                                                        <option value="">
                                                            {t("Select available vehicle")}
                                                        </option>

                                                        {availableVehicles.map((vehicle) => {
                                                            const vehicleId = getVehicleId(vehicle);

                                                            return (
                                                                <option
                                                                    key={vehicleId}
                                                                    value={vehicleId}
                                                                >
                                                                    {vehicle.vehicleNumber}
                                                                    {" — "}
                                                                    {vehicle.vehicleModel}
                                                                </option>
                                                            );
                                                        })}
                                                    </select>

                                                    {!availableVehicles.length && (
                                                        <small className="field-hint">
                                                            {t("No unassigned available vehicles")}
                                                        </small>
                                                    )}
                                                </div>
                                            </>
                                        )}

                                        {/* License Number */}
                                        <div className="form-group">
                                            <label>{t("License Number")}</label>

                                            <input
                                                type="text"
                                                name="licenseNumber"
                                                value={form.licenseNumber}
                                                onChange={handleChange}
                                                placeholder={t("Enter license number")}
                                                required
                                            />
                                        </div>

                                        {/* License Expiry */}
                                        <div className="form-group">
                                            <label>{t("License Expiry Date")}</label>

                                            <input
                                                type="date"
                                                name="licenseExpiryDate"
                                                value={form.licenseExpiryDate}
                                                onChange={handleChange}
                                                min={new Date().toISOString().split("T")[0]}
                                                required
                                            />
                                        </div>

                                        {/* Experience and Emergency Contact */}
                                        <div className="form-row">
                                            <div className="form-group">
                                                <label>{t("Experience Years")}</label>

                                                <input
                                                    type="number"
                                                    name="experienceYears"
                                                    min="0"
                                                    value={form.experienceYears}
                                                    onChange={handleChange}
                                                    placeholder="0"
                                                />
                                            </div>

                                            <div className="form-group">
                                                <label>{t("Emergency Contact")}</label>

                                                <input
                                                    type="tel"
                                                    name="emergencyContact"
                                                    value={form.emergencyContact}
                                                    onChange={handleChange}
                                                    placeholder={t("Enter phone number")}
                                                />
                                            </div>
                                        </div>

                                        {/* Driver Images */}
                                        <div className="form-group">
                                            <label>
                                                <ImagePlus size={15} />
                                                {t("Driver Images")}
                                            </label>

                                            {IMAGE_FIELDS.map((field) => {
                                                const existingImage =
                                                    editingDriver
                                                        ? getDriverImageByType(
                                                            editingDriver,
                                                            field.key
                                                        )
                                                        : null;

                                                const existingImageUrl =
                                                    getImageRecordUrl(existingImage);

                                                const preview =
                                                    imagePreviews[field.key] ||
                                                    existingImageUrl;

                                                return (
                                                    <div
                                                        className="form-group"
                                                        key={field.key}
                                                    >
                                                        <label>
                                                            {t(field.label)}
                                                        </label>

                                                        <input
                                                            type="file"
                                                            accept="image/jpeg,image/png,image/webp"
                                                            onChange={(e) =>
                                                                handleImageChange(
                                                                    e,
                                                                    field.key
                                                                )
                                                            }
                                                        />

                                                        {preview && (
                                                            <img
                                                                src={preview}
                                                                alt={field.label}
                                                                style={{
                                                                    width: "110px",
                                                                    height: "110px",
                                                                    objectFit: "cover",
                                                                    borderRadius: "10px",
                                                                    marginTop: "10px"
                                                                }}
                                                            />
                                                        )}

                                                        {!preview && (
                                                            <small className="field-hint">
                                                                {t("No image selected")}
                                                            </small>
                                                        )}
                                                    </div>
                                                );
                                            })}

                                            <small className="field-hint">
                                                {t("Maximum image size: 5MB per image. JPG, PNG or WEBP.")}
                                            </small>
                                        </div>
                                    </>
                                )}
                            </div>

                            <div className="modal-footer">
                                <button
                                    type="button"
                                    className="secondary-btn"
                                    onClick={closeModal}
                                    disabled={submitting}
                                >
                                    {t("Cancel")}
                                </button>

                                <button
                                    type="submit"
                                    className="primary-btn"
                                    disabled={
                                        submitting ||
                                        loadingOptions ||
                                        (
                                            !editingDriver &&
                                            (
                                                !availableUsers.length ||
                                                !availableVehicles.length
                                            )
                                        )
                                    }
                                >
                                    <Plus size={16} />

                                    {submitting
                                        ? t("Saving...")
                                        : editingDriver
                                            ? t("Update Driver")
                                            : t("Create Driver")}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            
           {/* VIEW DRIVER MODAL */}
            {showViewModal && viewingDriver && (
                <div className="modal-overlay driver-view-overlay">
                    <div className="modal-card driver-view-card">

                        {/* Header */}
                        <div className="driver-view-header">
                            <div>
                                <span className="driver-view-eyebrow">
                                    {t("DRIVER MANAGEMENT")}
                                </span>
                                <h2>{t("Driver Details")}</h2>
                                <p>{t("Complete driver profile and information")}</p>
                            </div>

                            <button
                                type="button"
                                className="icon-btn"
                                onClick={closeViewModal}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="modal-body driver-view-body">

                            {/* Profile Section */}
                            <section className="driver-view-profile">
                                <div className="driver-view-avatar">
                                    {getDriverImage(viewingDriver) ? (
                                        <img
                                            src={getDriverImage(viewingDriver)}
                                            alt="Driver profile"
                                        />
                                    ) : (
                                        <UserRound size={42} />
                                    )}
                                </div>

                                <div className="driver-view-profile-info">
                                    <h3>
                                        {viewingDriver.fullName ||
                                            viewingDriver.username ||
                                            "—"}
                                    </h3>

                                    <p>
                                        {viewingDriver.email || "—"}
                                    </p>

                                    <div className="driver-view-profile-meta">
                                        <span>
                                            ID #{viewingDriver.driverId}
                                        </span>

                                        <StatusBadge status={viewingDriver.status} />
                                    </div>
                                </div>
                            </section>

                            {/* Driver Information */}
                            <section className="driver-view-section">
                                <div className="driver-view-section-title">
                                    <div className="driver-view-section-icon">
                                        <UserRound size={17} />
                                    </div>
                                    <h3>{t("Personal Information")}</h3>
                                </div>

                                <div className="driver-view-grid">
                                    <div className="driver-view-item">
                                        <span>{t("Full Name")}</span>
                                        <strong>
                                            {viewingDriver.fullName ||
                                                viewingDriver.username ||
                                                "—"}
                                        </strong>
                                    </div>

                                    <div className="driver-view-item">
                                        <span>{t("Phone")}</span>
                                        <strong>{viewingDriver.phone || "—"}</strong>
                                    </div>

                                    <div className="driver-view-item driver-view-item-full">
                                        <span>{t("Email Address")}</span>
                                        <strong>{viewingDriver.email || "—"}</strong>
                                    </div>
                                </div>
                            </section>

                            {/* Vehicle Information */}
                            <section className="driver-view-section">
                                <div className="driver-view-section-title">
                                    <div className="driver-view-section-icon">
                                        <Truck size={17} />
                                    </div>
                                    <h3>{t("Vehicle Information")}</h3>
                                </div>

                                <div className="driver-view-grid">
                                    <div className="driver-view-item">
                                        <span>{t("Vehicle Number")}</span>
                                        <strong>
                                            {viewingDriver.vehicleNumber ||
                                                viewingDriver.vehicle?.vehicleNumber ||
                                                "—"}
                                        </strong>
                                    </div>

                                    <div className="driver-view-item">
                                        <span>{t("Vehicle Model")}</span>
                                        <strong>
                                            {viewingDriver.vehicleModel ||
                                                viewingDriver.vehicle?.vehicleModel ||
                                                "—"}
                                        </strong>
                                    </div>
                                </div>
                            </section>

                            {/* License Information */}
                            <section className="driver-view-section">
                                <div className="driver-view-section-title">
                                    <div className="driver-view-section-icon">
                                        <ImagePlus size={17} />
                                    </div>
                                    <h3>{t("License & Experience")}</h3>
                                </div>

                                <div className="driver-view-grid">
                                    <div className="driver-view-item">
                                        <span>{t("License Number")}</span>
                                        <strong>
                                            {viewingDriver.licenseNumber || "—"}
                                        </strong>
                                    </div>

                                    <div className="driver-view-item">
                                        <span>{t("License Expiry Date")}</span>
                                        <strong>
                                            {viewingDriver.licenseExpiryDate || "—"}
                                        </strong>
                                    </div>

                                    <div className="driver-view-item">
                                        <span>{t("Experience Years")}</span>
                                        <strong>
                                            {viewingDriver.experienceYears ?? 0} {t("Years")}
                                        </strong>
                                    </div>

                                    <div className="driver-view-item">
                                        <span>{t("Emergency Contact")}</span>
                                        <strong>
                                            {viewingDriver.emergencyContact || "—"}
                                        </strong>
                                    </div>
                                </div>
                            </section>

                            {/* Driver Images */}
                            <section className="driver-view-section">
                                <div className="driver-view-section-title">
                                    <div className="driver-view-section-icon">
                                        <ImagePlus size={17} />
                                    </div>

                                    <div>
                                        <h3>{t("Driver Documents")}</h3>
                                        <p>{t("Profile and driving license images")}</p>
                                    </div>
                                </div>

                                <div className="driver-view-image-grid">
                                    {IMAGE_FIELDS.map((field) => {
                                        const image = getDriverImageByType(
                                            viewingDriver,
                                            field.key
                                        );

                                        const imageUrl = getImageRecordUrl(image);

                                        return (
                                            <div
                                                className="driver-view-image-card"
                                                key={field.key}
                                            >
                                                <div className="driver-view-image-preview">
                                                    {imageUrl ? (
                                                        <img
                                                            src={imageUrl}
                                                            alt={field.label}
                                                        />
                                                    ) : (
                                                        <div className="driver-view-no-image">
                                                            <ImagePlus size={26} />
                                                            <span>{t("No image")}</span>
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="driver-view-image-caption">
                                                    <strong>{t(field.label)}</strong>
                                                    <span>
                                                        {imageUrl
                                                            ? t("Uploaded")
                                                            : t("Not uploaded")}
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </section>
                        </div>

                        {/* Footer */}
                        <div className="modal-footer driver-view-footer">
                            <button
                                type="button"
                                className="secondary-btn"
                                onClick={closeViewModal}
                            >
                                {t("Close")}
                            </button>

                            <button
                                type="button"
                                className="primary-btn"
                                onClick={() => {
                                    const driver = viewingDriver;
                                    closeViewModal();
                                    openEditModal(driver);
                                }}
                            >
                                <Pencil size={16} />
                                {t("Edit Driver")}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}