import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";

import {
    Plus,
    CarFront,
    ImagePlus,
    X,
    Eye,
    Trash2,
    Pencil,
    Search,
    Filter,
    RotateCcw
} from "lucide-react";

import axiosClient from "../api/axiosClient";
import { loadVehicles } from "../reducers/vehiclesReducer";

import PageHeader from "../components/PageHeader";
import StatusBadge from "../components/StatusBadge";
import LoadingState from "../components/LoadingState";
import Modal from "../components/Modal";

const blank = {
    vehicleNumber: "",
    vehicleModel: "",
    vehicleType: "",
    color: "",
    seatCapacity: 4,
    manufactureYear: "",
    currentLocation: "MANDALAY",
    status: "AVAILABLE",
    image: null
};

const API_BASE_URL = "http://localhost:8080";
const ROWS_PER_PAGE = 10;

export default function Vehicles() {
    const dispatch = useDispatch();
    const { t } = useTranslation();

    const { vehicles, loading, error } = useSelector((state) => state.gate.vehicles);

    const [show, setShow] = useState(false);
    const [showView, setShowView] = useState(false);

    const [form, setForm] = useState(blank);

    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(null);

    const [editing, setEditing] = useState(null);
    const [viewing, setViewing] = useState(null);

    const [preview, setPreview] = useState(null);

    // Search and filters
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [typeFilter, setTypeFilter] = useState("ALL");

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);

    const refresh = () => dispatch(loadVehicles());

    useEffect(() => {
        refresh();
    }, []);

    // Get full image URL
    const getImageUrl = (imageUrl) => {
        if (!imageUrl) return null;

        if (
            imageUrl.startsWith("http://") ||
            imageUrl.startsWith("https://")
        ) {
            return imageUrl;
        }

        return `${API_BASE_URL}${imageUrl.startsWith("/") ? "" : "/"}${imageUrl}`;
    };

    // Filter vehicles
    const filteredVehicles = useMemo(() => {
        const keyword = search.trim().toLowerCase();

        return vehicles.filter((v) => {
            const matchesSearch =
                !keyword ||
                [
                    v.vehicleNumber,
                    v.vehicleModel,
                    v.color
                ].some((value) =>
                    String(value || "")
                        .toLowerCase()
                        .includes(keyword)
                );

            const matchesStatus =
                statusFilter === "ALL" ||
                v.status === statusFilter;

            const matchesType =
                typeFilter === "ALL" ||
                String(v.vehicleType || "").toLowerCase() ===
                    typeFilter.toLowerCase();

            return (
                matchesSearch &&
                matchesStatus &&
                matchesType
            );
        });
    }, [vehicles, search, statusFilter, typeFilter]);

    // Pagination calculations
    const totalPages = Math.ceil(
        filteredVehicles.length / ROWS_PER_PAGE
    );

    const startIndex = (currentPage - 1) * ROWS_PER_PAGE;

    const paginatedVehicles = filteredVehicles.slice(
        startIndex,
        startIndex + ROWS_PER_PAGE
    );

    const firstRow = filteredVehicles.length === 0
        ? 0
        : startIndex + 1;

    const lastRow = Math.min(
        startIndex + ROWS_PER_PAGE,
        filteredVehicles.length
    );

    // Reset page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [search, statusFilter, typeFilter]);

    // Adjust page when deleting or filtering
    useEffect(() => {
        if (currentPage > Math.max(totalPages, 1)) {
            setCurrentPage(Math.max(totalPages, 1));
        }
    }, [currentPage, totalPages]);

    // Reset filters
    const resetFilters = () => {
        setSearch("");
        setStatusFilter("ALL");
        setTypeFilter("ALL");
        setCurrentPage(1);
    };

    const hasFilters =
        search !== "" ||
        statusFilter !== "ALL" ||
        typeFilter !== "ALL";

    // Open create modal
    const openCreate = () => {
        setEditing(null);
        setForm({ ...blank });
        setPreview(null);
        setShow(true);
    };

    // Open edit modal
    // Only image and status can be changed
    const openEdit = (v) => {
        setEditing(v);

        setForm({
            ...blank,
            status: v.status || "AVAILABLE",
            image: null
        });

        setPreview(getImageUrl(v.imageUrl));
        setShow(true);
    };

    // Open view modal
    const openView = (v) => {
        setViewing(v);
        setShowView(true);
    };

    // Close view modal
    const closeView = () => {
        setViewing(null);
        setShowView(false);
    };

    // Image validation
    const handleImageChange = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {
            alert(t("Only JPG, PNG and WEBP images are allowed."));
            e.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            alert(t("Image size must not exceed 5MB."));
            e.target.value = "";
            return;
        }

        setForm((prev) => ({
            ...prev,
            image: file
        }));

        setPreview(URL.createObjectURL(file));

        e.target.value = "";
    };

    // Create or update vehicle
    const submit = async (e) => {
        e.preventDefault();

        setSaving(true);

        try {
            let vehicleId;

            if (editing) {
                // EDIT MODE:
                // Only update image and status.
                vehicleId = editing.vehicleId;

                // Update status only when it has changed
                if (form.status !== editing.status) {
                    await axiosClient.patch(
                        `/vehicles/${vehicleId}/status`,
                        null,
                        {
                            params: {
                                status: form.status
                            }
                        }
                    );
                }

                // Upload new image only if selected
                if (form.image) {
                    const formData = new FormData();

                    formData.append("image", form.image);

                    await axiosClient.post(
                        `/vehicles/${vehicleId}/image`,
                        formData
                    );
                }

            } else {
                // CREATE MODE:
                // Save all vehicle information.
                if (
                    Number(form.seatCapacity) < 1 ||
                    Number(form.seatCapacity) > 4
                ) {
                    alert(t("Seat capacity must be between 1 and 4."));
                    setSaving(false);
                    return;
                }

                if (!form.vehicleType.trim()) {
                    alert(t("Vehicle Type is required."));
                    setSaving(false);
                    return;
                }

                const payload = {
                    vehicleNumber: form.vehicleNumber.trim(),
                    vehicleModel: form.vehicleModel.trim(),
                    vehicleType: form.vehicleType.trim().toUpperCase(),
                    color: form.color.trim(),
                    seatCapacity: Number(form.seatCapacity),
                    manufactureYear: form.manufactureYear
                        ? Number(form.manufactureYear)
                        : null,
                    currentLocation: form.currentLocation
                };

                const response = await axiosClient.post(
                    "/vehicles/create",
                    payload
                );

                vehicleId = response.data.vehicleId;

                // Upload image if selected
                if (form.image) {
                    const formData = new FormData();

                    formData.append("image", form.image);

                    await axiosClient.post(
                        `/vehicles/${vehicleId}/image`,
                        formData
                    );
                }
            }

            closeModal();
            refresh();

        } catch (e) {
            alert(
                e.response?.data?.message ||
                e.response?.data?.error ||
                t("Unable to save vehicle")
            );
        } finally {
            setSaving(false);
        }
    };

    // Delete vehicle
    const deleteVehicle = async (v) => {
        const confirmed = window.confirm(
            t("Are you sure you want to delete this vehicle?")
        );

        if (!confirmed) return;

        setDeleting(v.vehicleId);

        try {
            await axiosClient.delete(
                `/vehicles/${v.vehicleId}`
            );

            alert(t("Vehicle deleted successfully."));

            refresh();

        } catch (e) {
            alert(
                e.response?.data?.message ||
                e.response?.data?.error ||
                t("Unable to delete vehicle")
            );
        } finally {
            setDeleting(null);
        }
    };
    // Build vehicle types from existing vehicles; new types are entered manually.
    const vehicleTypes = useMemo(() => {
        return [...new Set(
            vehicles
                .map((vehicle) => String(vehicle.vehicleType || "").trim())
                .filter(Boolean)
        )].sort((a, b) => a.localeCompare(b));
    }, [vehicles]);

    // Close create/edit modal
    const closeModal = () => {
        setShow(false);
        setEditing(null);
        setForm({ ...blank });
        setPreview(null);
    };

    return (
        <div>
            <PageHeader
                title={t("Vehicle Management")}
                description={t(
                    "Manage vehicles and seating capacity (maximum 4)"
                )}
                onRefresh={refresh}
                action={
                    <button
                        className="primary-btn"
                        onClick={openCreate}
                    >
                        <Plus size={17} />
                        {t("Add Vehicle")}
                    </button>
                }
            />

            <div className="panel">

                {/* Search and filters */}
                <div className="vehicles-toolbar">

                    <div className="vehicles-search">
                        <Search size={18} />

                        <input
                            type="text"
                            placeholder={t(
                                "Search vehicle number, model or color..."
                            )}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />

                        {search && (
                            <button
                                type="button"
                                className="search-clear-btn"
                                onClick={() => setSearch("")}
                                title={t("Clear search")}
                            >
                                <X size={16} />
                            </button>
                        )}
                    </div>

                    <div className="vehicles-filter-group">

                        <div className="vehicles-filter-item">
                            <Filter size={16} />

                            <select
                                value={statusFilter}
                                onChange={(e) =>
                                    setStatusFilter(e.target.value)
                                }
                            >
                                <option value="ALL">
                                    {t("All Statuses")}
                                </option>

                                <option value="AVAILABLE">
                                    {t("AVAILABLE")}
                                </option>

                                <option value="IN_USE">
                                    {t("IN_USE")}
                                </option>

                                <option value="MAINTENANCE">
                                    {t("MAINTENANCE")}
                                </option>

                                <option value="INACTIVE">
                                    {t("INACTIVE")}
                                </option>
                            </select>
                        </div>

                        <div className="vehicles-filter-item">
                            <CarFront size={16} />

                            <select
                                value={typeFilter}
                                onChange={(e) =>
                                    setTypeFilter(e.target.value)
                                }
                            >
                                <option value="ALL">
                                    {t("All Vehicle Types")}
                                </option>

                                {vehicleTypes.map((type) => (
                                    <option key={type} value={type}>
                                        {t(type)}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {hasFilters && (
                            <button
                                type="button"
                                className="vehicles-reset-btn"
                                onClick={resetFilters}
                            >
                                <RotateCcw size={15} />
                                {t("Reset")}
                            </button>
                        )}
                    </div>
                </div>

                {/* Vehicle table */}
                {loading && vehicles.length === 0 ? (
                    <LoadingState error={error} />
                ) : (
                    <>
                        <div className="table-wrap">
                            <table className="vehicles-table">
                                <thead>
                                    <tr>
                                        <th>{t("Image")}</th>
                                        <th>{t("Vehicle Number")}</th>
                                        <th>{t("Vehicle Model")}</th>
                                        <th>{t("Vehicle Type")}</th>
                                        <th>{t("Current Location")}</th>
                                        <th>{t("Color")}</th>
                                        <th>{t("Seat Capacity")}</th>
                                        <th>{t("Manufacture Year")}</th>
                                        <th>{t("Status")}</th>
                                        <th>{t("Actions")}</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {paginatedVehicles.map((v) => (
                                        <tr key={v.vehicleId}>

                                            <td>
                                                {v.imageUrl ? (
                                                    <img
                                                        src={getImageUrl(v.imageUrl)}
                                                        alt={v.vehicleNumber}
                                                        className="vehicle-avatar"
                                                    />
                                                ) : (
                                                    <div className="vehicle-avatar-placeholder">
                                                        <CarFront size={22} />
                                                    </div>
                                                )}
                                            </td>

                                            <td>
                                                <b>{v.vehicleNumber}</b>
                                            </td>

                                            <td>
                                                {v.vehicleModel || "—"}
                                            </td>

                                            <td>
                                                {v.vehicleType || "—"}
                                            </td>

                                            <td>
                                                {v.currentLocation
                                                    ? t(v.currentLocation)
                                                    : "—"}
                                            </td>

                                            <td>
                                                {v.color || "—"}
                                            </td>

                                            <td>
                                                {v.seatCapacity}
                                            </td>

                                            <td>
                                                {v.manufactureYear || "—"}
                                            </td>

                                            {/* Status badge only */}
                                            <td className="vehicle-status-column">
                                                <div className="vehicle-status-badge">
                                                    <StatusBadge
                                                        status={v.status}
                                                    />
                                                </div>
                                            </td>

                                            {/* Actions */}
                                            <td>
                                                <div className="row-actions vehicle-actions">

                                                    <button
                                                        type="button"
                                                        className="vehicle-icon-btn vehicle-view-action"
                                                        title={t("View")}
                                                        onClick={() => openView(v)}
                                                    >
                                                        <Eye size={17} />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="vehicle-icon-btn vehicle-edit-action"
                                                        title={t("Edit")}
                                                        onClick={() => openEdit(v)}
                                                    >
                                                        <Pencil size={17} />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="vehicle-icon-btn vehicle-delete-action"
                                                        title={t("Delete")}
                                                        disabled={deleting === v.vehicleId}
                                                        onClick={() => deleteVehicle(v)}
                                                    >
                                                        {deleting === v.vehicleId ? (
                                                            <span className="vehicle-action-loading">
                                                                ...
                                                            </span>
                                                        ) : (
                                                            <Trash2 size={17} />
                                                        )}
                                                    </button>

                                                </div>
                                            </td>
                                        </tr>
                                    ))}

                                    {filteredVehicles.length === 0 && (
                                        <tr>
                                            <td
                                                colSpan="10"
                                                className="empty-cell"
                                            >
                                                {vehicles.length === 0
                                                    ? t("No records found")
                                                    : t("No matching vehicles found")}
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        {filteredVehicles.length > 0 && (
                            <div className="pagination-container">

                                <div className="pagination-info">
                                    {t(
                                        "Showing {{from}}–{{to}} of {{total}} vehicles",
                                        {
                                            from: firstRow,
                                            to: lastRow,
                                            total: filteredVehicles.length
                                        }
                                    )}
                                </div>

                                <div className="pagination-controls">

                                    <button
                                        type="button"
                                        className="pagination-btn"
                                        disabled={currentPage === 1}
                                        onClick={() =>
                                            setCurrentPage((prev) =>
                                                Math.max(1, prev - 1)
                                            )
                                        }
                                    >
                                        {t("Previous")}
                                    </button>

                                    <span className="pagination-page">
                                        {t("Page {{page}} of {{totalPages}}", {
                                            page: currentPage,
                                            totalPages
                                        })}
                                    </span>

                                    <button
                                        type="button"
                                        className="pagination-btn"
                                        disabled={currentPage >= totalPages}
                                        onClick={() =>
                                            setCurrentPage((prev) =>
                                                Math.min(totalPages, prev + 1)
                                            )
                                        }
                                    >
                                        {t("Next")}
                                    </button>

                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>

            {/* View vehicle modal */}
            {showView && viewing && (
                <Modal
                    title={t("Vehicle Details")}
                    onClose={closeView}
                >
                    <div className="vehicle-view-content">

                        <div className="vehicle-view-image">
                            {viewing.imageUrl ? (
                                <img
                                    src={getImageUrl(viewing.imageUrl)}
                                    alt={viewing.vehicleNumber}
                                />
                            ) : (
                                <div className="vehicle-avatar-placeholder">
                                    <CarFront size={48} />
                                </div>
                            )}
                        </div>

                        {[
                            ["Vehicle Number", viewing.vehicleNumber],
                            ["Vehicle Model", viewing.vehicleModel],
                            ["Vehicle Type", viewing.vehicleType],
                            ["Current Location", viewing.currentLocation
                                ? t(viewing.currentLocation)
                                : "—"],
                            ["Color", viewing.color],
                            ["Seat Capacity", viewing.seatCapacity],
                            ["Manufacture Year", viewing.manufactureYear]
                        ].map(([label, value]) => (
                            <div
                                className="user-detail-item"
                                key={label}
                            >
                                <span className="user-detail-label">
                                    {t(label)}
                                </span>

                                <span className="user-detail-value">
                                    {value ?? "—"}
                                </span>
                            </div>
                        ))}

                        <div className="user-detail-item">
                            <span className="user-detail-label">
                                {t("Status")}
                            </span>

                            <span className="user-detail-value">
                                <StatusBadge status={viewing.status} />
                            </span>
                        </div>

                        <div className="modal-actions">

                            <button
                                type="button"
                                className="secondary-btn"
                                onClick={closeView}
                            >
                                {t("Close")}
                            </button>

                            <button
                                type="button"
                                className="primary-btn"
                                onClick={() => {
                                    const selectedVehicle = viewing;
                                    closeView();
                                    openEdit(selectedVehicle);
                                }}
                            >
                                <Pencil size={16} />
                                {t("Edit Vehicle")}
                            </button>

                        </div>
                    </div>
                </Modal>
            )}

            {/* Create/Edit vehicle modal */}
            {show && (
                <Modal
                    title={
                        editing
                            ? t("Edit Vehicle")
                            : t("Add Vehicle")
                    }
                    onClose={closeModal}
                >
                    <form
                        className="form-grid one-col"
                        onSubmit={submit}
                    >

                        {/* EDIT MODE: only image and status */}
                        {editing ? (
                            <>
                                {/* Vehicle image */}
                                <div className="vehicle-image-upload">

                                    <label>
                                        {t("Vehicle Image")}
                                    </label>

                                    {preview ? (
                                        <div className="vehicle-image-preview">

                                            <img
                                                src={preview}
                                                alt="Vehicle preview"
                                            />

                                        </div>
                                    ) : (
                                        <label className="vehicle-image-dropzone">

                                            <ImagePlus size={28} />

                                            <span>
                                                {t("Choose Vehicle Image")}
                                            </span>

                                            <small>
                                                JPG, PNG, WEBP · Max 5MB
                                            </small>

                                            <input
                                                type="file"
                                                accept="image/jpeg,image/png,image/webp"
                                                hidden
                                                onChange={handleImageChange}
                                            />

                                        </label>
                                    )}

                                    <label className="secondary-btn small-btn vehicle-change-image">
                                        <ImagePlus size={15} />
                                        {t("Change Image")}

                                        <input
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp"
                                            hidden
                                            onChange={handleImageChange}
                                        />
                                    </label>

                                </div>

                                {/* Status dropdown */}
                                <label className="vehicle-edit-status-field">
                                    {t("Vehicle Status")}

                                    <select
                                        className="vehicle-edit-status-select"
                                        value={form.status}
                                        onChange={(e) =>
                                            setForm((prev) => ({
                                                ...prev,
                                                status: e.target.value
                                            }))
                                        }
                                    >
                                        <option value="AVAILABLE">
                                            {t("AVAILABLE")}
                                        </option>

                                        <option value="IN_USE">
                                            {t("IN_USE")}
                                        </option>

                                        <option value="MAINTENANCE">
                                            {t("MAINTENANCE")}
                                        </option>

                                        <option value="INACTIVE">
                                            {t("INACTIVE")}
                                        </option>
                                    </select>
                                </label>
                            </>
                        ) : (
                            /* CREATE MODE: all vehicle information */
                            <>
                                {[
                                    ["vehicleNumber", "Vehicle Number"],
                                    ["vehicleModel", "Vehicle Model"],
                                    ["color", "Color"],
                                    ["seatCapacity", "Seat Capacity"],
                                    ["manufactureYear", "Manufacture Year"]
                                ].map(([name, label]) => (
                                    <label key={name}>
                                        {t(label)}

                                        <input
                                            name={name}
                                            type={
                                                name === "seatCapacity" ||
                                                name === "manufactureYear"
                                                    ? "number"
                                                    : "text"
                                            }
                                            min={
                                                name === "seatCapacity"
                                                    ? 1
                                                    : name === "manufactureYear"
                                                        ? 1900
                                                        : undefined
                                            }
                                            max={
                                                name === "seatCapacity"
                                                    ? 4
                                                    : name === "manufactureYear"
                                                        ? new Date().getFullYear()
                                                        : undefined
                                            }
                                            value={form[name]}
                                            onChange={(e) =>
                                                setForm((p) => ({
                                                    ...p,
                                                    [name]: e.target.value
                                                }))
                                            }
                                            required={
                                                name === "vehicleNumber" ||
                                                name === "seatCapacity"
                                            }
                                        />
                                    </label>
                                ))}

                                <label>
                                    {t("Vehicle Type")}

                                    <input
                                        type="text"
                                        name="vehicleType"
                                        value={form.vehicleType}
                                        placeholder={t("Enter vehicle type (e.g. PRIVATE_CAR)")}
                                        onChange={(e) =>
                                            setForm((prev) => ({
                                                ...prev,
                                                vehicleType: e.target.value
                                            }))
                                        }
                                        required
                                    />
                                </label>

                                <label>
                                    {t("Current Location")}

                                    <select
                                        value={form.currentLocation}
                                        onChange={(e) =>
                                            setForm((prev) => ({
                                                ...prev,
                                                currentLocation: e.target.value
                                            }))
                                        }
                                        required
                                    >
                                        <option value="MANDALAY">
                                            {t("MANDALAY")}
                                        </option>

                                        <option value="PYIN_OO_LWIN">
                                            {t("PYIN_OO_LWIN")}
                                        </option>
                                    </select>
                                </label>

                                {/* Vehicle image upload */}
                                <div className="vehicle-image-upload">

                                    <label>
                                        {t("Vehicle Image")}
                                    </label>

                                    {preview ? (
                                        <div className="vehicle-image-preview">

                                            <img
                                                src={preview}
                                                alt="Vehicle preview"
                                            />

                                            <button
                                                type="button"
                                                className="remove-image-btn"
                                                onClick={() => {
                                                    setPreview(null);

                                                    setForm((prev) => ({
                                                        ...prev,
                                                        image: null
                                                    }));
                                                }}
                                            >
                                                <X size={16} />
                                            </button>

                                        </div>
                                    ) : (
                                        <label className="vehicle-image-dropzone">

                                            <ImagePlus size={28} />

                                            <span>
                                                {t("Choose Vehicle Image")}
                                            </span>

                                            <small>
                                                JPG, PNG, WEBP · Max 5MB
                                            </small>

                                            <input
                                                type="file"
                                                accept="image/jpeg,image/png,image/webp"
                                                hidden
                                                onChange={handleImageChange}
                                            />

                                        </label>
                                    )}

                                    {preview && (
                                        <label className="secondary-btn small-btn vehicle-change-image">
                                            {t("Change Image")}

                                            <input
                                                type="file"
                                                accept="image/jpeg,image/png,image/webp"
                                                hidden
                                                onChange={handleImageChange}
                                            />
                                        </label>
                                    )}

                                </div>
                            </>
                        )}

                        {/* Modal buttons */}
                        <div className="modal-actions full-span">

                            <button
                                type="button"
                                className="secondary-btn"
                                onClick={closeModal}
                            >
                                {t("Cancel")}
                            </button>

                            <button
                                type="submit"
                                className="primary-btn"
                                disabled={saving}
                            >
                                {saving
                                    ? t("Saving...")
                                    : t("Save")}
                            </button>

                        </div>
                    </form>
                </Modal>
            )}
        </div>
    );
}