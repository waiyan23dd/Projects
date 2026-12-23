import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import {
    Plus,
    Search,
    X,
    RefreshCw,
    Pencil,
    Trash2,
    Eye,
    ChevronLeft,
    ChevronRight
} from "lucide-react";

import axiosClient from "../api/axiosClient";
import PageHeader from "../components/PageHeader";
import StatusBadge from "../components/StatusBadge";
import LoadingState from "../components/LoadingState";
import Modal from "../components/Modal";
import { normalizeList } from "../utils/normalizeList";

// default form values
const EMPTY_FORM = {
    username: "",
    email: "",
    password: "",
    fullName: "",
    phone: "",
    address: "",
    role: "CUSTOMER",
    status: "ACTIVE"
};

// pagination configuration
const PAGE_SIZE = 10;

// get readable error messages from api responses
const getError = (error, fallback) => {
    return (
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.response?.data?.msg ||
        fallback
    );
};

export default function Users() {
    const { t } = useTranslation();

    // users and loading states
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // search and filter states
    const [search, setSearch] = useState("");
    const [roleFilter, setRoleFilter] = useState("ALL");

    // pagination state
    const [currentPage, setCurrentPage] = useState(1);

    // modal and form states
    const [showCreate, setShowCreate] = useState(false);
    const [showEdit, setShowEdit] = useState(false);
    const [showView, setShowView] = useState(false);

    const [editingUser, setEditingUser] = useState(null);
    const [viewingUser, setViewingUser] = useState(null);

    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState("");
    const [form, setForm] = useState({ ...EMPTY_FORM });

    // delete state
    const [deletingId, setDeletingId] = useState(null);

    // profile image error states
    const [imageErrors, setImageErrors] = useState({});

    // load all users from the backend
    const refresh = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            try {
                const response = await axiosClient.get("/users/all");
                setUsers(normalizeList(response.data));
            } catch (apiError) {
                // use role-based endpoints when the all-users endpoint is unavailable
                if (
                    apiError.response?.status !== 404 &&
                    apiError.response?.status !== 405
                ) {
                    throw apiError;
                }

                const [customers, drivers, gateStaff] = await Promise.all([
                    axiosClient.get("/users/role/CUSTOMER"),
                    axiosClient.get("/users/role/DRIVER"),
                    axiosClient.get("/users/role/GATE")
                ]);

                const allUsers = [
                    ...normalizeList(customers.data),
                    ...normalizeList(drivers.data),
                    ...normalizeList(gateStaff.data)
                ];

                // remove duplicate users by user id
                const uniqueUsers = Array.from(
                    new Map(
                        allUsers.map((user) => [user.userId, user])
                    ).values()
                );

                setUsers(uniqueUsers);
            }
        } catch (apiError) {
            setError(
                getError(apiError, t("Failed to load users"))
            );
        } finally {
            setLoading(false);
        }
    }, [t]);

    // load users when the page is opened
    useEffect(() => {
        refresh();
    }, [refresh]);

    // filter users by search keyword and role
    const filteredUsers = useMemo(() => {
        const keyword = search.trim().toLowerCase();

        return users.filter((user) => {
            const matchesRole =
                roleFilter === "ALL" || user.role === roleFilter;

            const searchableValues = [
                user.userId,
                user.fullName,
                user.username,
                user.email,
                user.phone,
                user.address
            ];

            const matchesSearch =
                !keyword ||
                searchableValues.some((value) =>
                    String(value || "")
                        .toLowerCase()
                        .includes(keyword)
                );

            return matchesRole && matchesSearch;
        });
    }, [users, search, roleFilter]);

    // calculate pagination values
    const totalPages = Math.max(
        1,
        Math.ceil(filteredUsers.length / PAGE_SIZE)
    );

    // display only ten users on the current page
    const paginatedUsers = useMemo(() => {
        const startIndex = (currentPage - 1) * PAGE_SIZE;

        return filteredUsers.slice(
            startIndex,
            startIndex + PAGE_SIZE
        );
    }, [filteredUsers, currentPage]);

    // reset pagination when search or role filter changes
    useEffect(() => {
        setCurrentPage(1);
    }, [search, roleFilter]);

    // keep the current page within the available page range
    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [currentPage, totalPages]);

    // update a form field
    const handleChange = (event) => {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    // close all modals
    const closeModal = () => {
        if (submitting) return;

        setShowCreate(false);
        setShowEdit(false);
        setShowView(false);

        setEditingUser(null);
        setViewingUser(null);

        setForm({ ...EMPTY_FORM });
        setFormError("");
    };

    // open the create user modal
    const openCreateModal = () => {
        setShowEdit(false);
        setShowView(false);

        setEditingUser(null);
        setViewingUser(null);

        setForm({ ...EMPTY_FORM });
        setFormError("");

        setShowCreate(true);
    };

    // open the edit modal with the selected user's information
    const openEditModal = (user) => {
        setShowCreate(false);
        setShowView(false);

        setViewingUser(null);
        setEditingUser(user);

        setForm({
            username: user.username || "",
            email: user.email || "",
            password: "",
            fullName: user.fullName || "",
            phone: user.phone || "",
            address: user.address || "",
            role: user.role || "CUSTOMER",
            status: user.status || "ACTIVE"
        });

        setFormError("");
        setShowEdit(true);
    };

    // open the view modal with all user information
    const openViewModal = (user) => {
        setShowCreate(false);
        setShowEdit(false);

        setEditingUser(null);
        setViewingUser(user);

        setShowView(true);
    };

    // validate user information before submitting
    const validateForm = (isEditing = false) => {
        if (!form.fullName.trim()) {
            return t("Full name is required");
        }

        if (!form.username.trim()) {
            return t("Username is required");
        }

        if (!form.email.trim()) {
            return t("Email is required");
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
            return t("Please enter a valid email address");
        }

        if (!isEditing) {
            if (!form.password.trim()) {
                return t("Password is required");
            }

            if (form.password.length < 8) {
                return t("Password must be at least 8 characters");
            }
        }

        return "";
    };

    // create a new user account
    const createUser = async (event) => {
        event.preventDefault();

        const validationError = validateForm(false);

        if (validationError) {
            setFormError(validationError);
            return;
        }

        setSubmitting(true);
        setFormError("");

        try {
            const payload = {
                username: form.username.trim(),
                email: form.email.trim(),
                password: form.password,
                fullName: form.fullName.trim(),
                phone: form.phone.trim(),
                address: form.address.trim(),
                role: form.role,
                status: form.status
            };

            await axiosClient.post("/users/register", payload);

            setShowCreate(false);
            setForm({ ...EMPTY_FORM });

            await refresh();
            setCurrentPage(1);
        } catch (apiError) {
            setFormError(
                getError(apiError, t("Failed to create user"))
            );
        } finally {
            setSubmitting(false);
        }
    };

    // update the selected user's information
    const updateUser = async (event) => {
        event.preventDefault();

        if (!editingUser?.userId) {
            setFormError(t("User information not found"));
            return;
        }

        const validationError = validateForm(true);

        if (validationError) {
            setFormError(validationError);
            return;
        }

        setSubmitting(true);
        setFormError("");

        try {
            const payload = {
                username: form.username.trim(),
                email: form.email.trim(),
                fullName: form.fullName.trim(),
                phone: form.phone.trim(),
                address: form.address.trim(),
                role: form.role,
                status: form.status
            };

            // do not send an empty password during normal profile updates
            await axiosClient.put(
                `/users/${editingUser.userId}`,
                payload
            );

            setShowEdit(false);
            setEditingUser(null);
            setForm({ ...EMPTY_FORM });

            await refresh();
        } catch (apiError) {
            setFormError(
                getError(apiError, t("Failed to update user"))
            );
        } finally {
            setSubmitting(false);
        }
    };

    // delete a user account after confirmation
    const deleteUser = async (user) => {
        if (!user?.userId) return;

        const confirmed = window.confirm(
            t("Are you sure you want to delete this user?")
        );

        if (!confirmed) return;

        setDeletingId(user.userId);
        setError("");

        try {
            await axiosClient.delete(`/users/${user.userId}`);
            await refresh();
        } catch (apiError) {
            setError(
                getError(apiError, t("Failed to delete user"))
            );
        } finally {
            setDeletingId(null);
        }
    };

    // move to the previous page
    const goToPreviousPage = () => {
        setCurrentPage((previous) => Math.max(1, previous - 1));
    };

    // move to the next page
    const goToNextPage = () => {
        setCurrentPage((previous) =>
            Math.min(totalPages, previous + 1)
        );
    };

    // render the profile image or a default avatar
    const renderProfileImage = (user, size = "normal") => {
        const userId = user.userId;
        const hasImage = user.profileImage && !imageErrors[userId];

        if (hasImage) {
            return (
                <img
                    src={user.profileImage}
                    alt={user.fullName || user.username || "user"}
                    className={`user-profile-image ${size === "large" ? "user-profile-image-large" : ""}`}
                    onError={() => {
                        setImageErrors((previous) => ({
                            ...previous,
                            [userId]: true
                        }));
                    }}
                />
            );
        }

        return (
            <div
                className={`user-profile-placeholder ${size === "large" ? "user-profile-image-large" : ""}`}
            >
                {(user.fullName || user.username || "U")
                    .charAt(0)
                    .toUpperCase()}
            </div>
        );
    };

    // render the user form fields
    const renderUserForm = (isEditing = false) => (
        <>
            <div className="form-grid">
                <div className="form-group">
                    <label>{t("Full Name")}</label>
                    <input
                        type="text"
                        name="fullName"
                        value={form.fullName}
                        onChange={handleChange}
                        placeholder={t("Enter full name")}
                        required
                    />
                </div>

                <div className="form-group">
                    <label>{t("Username")}</label>
                    <input
                        type="text"
                        name="username"
                        value={form.username}
                        onChange={handleChange}
                        placeholder={t("Enter username")}
                        required
                        readOnly={isEditing}
                    />
                </div>

                <div className="form-group">
                    <label>{t("Email")}</label>
                    <input
                        type="email"
                        name="email"
                        value={form.email}
                        onChange={handleChange}
                        placeholder={t("Enter email")}
                        required
                    />
                </div>

                {!isEditing && (
                    <div className="form-group">
                        <label>{t("Password")}</label>
                        <input
                            type="password"
                            name="password"
                            value={form.password}
                            onChange={handleChange}
                            placeholder={t("Enter password")}
                            minLength={8}
                            required
                        />
                    </div>
                )}

                <div className="form-group">
                    <label>{t("Phone")}</label>
                    <input
                        type="text"
                        name="phone"
                        value={form.phone}
                        onChange={handleChange}
                        placeholder={t("Enter phone number")}
                    />
                </div>

                <div className="form-group">
                    <label>{t("Address")}</label>
                    <input
                        type="text"
                        name="address"
                        value={form.address}
                        onChange={handleChange}
                        placeholder={t("Enter address")}
                    />
                </div>

                <div className="form-group">
                    <label>{t("Role")}</label>
                    <select
                        name="role"
                        value={form.role}
                        onChange={handleChange}
                    >
                        <option value="CUSTOMER">
                            {t("Customer")}
                        </option>
                        <option value="DRIVER">
                            {t("Driver")}
                        </option>
                        <option value="GATE">
                            {t("Gate Staff")}
                        </option>
                    </select>
                </div>

                <div className="form-group">
                    <label>{t("Status")}</label>
                    <select
                        name="status"
                        value={form.status}
                        onChange={handleChange}
                    >
                        <option value="ACTIVE">
                            {t("Active")}
                        </option>
                        <option value="INACTIVE">
                            {t("Inactive")}
                        </option>
                        <option value="SUSPENDED">
                            {t("Suspended")}
                        </option>
                    </select>
                </div>
            </div>

            {formError && (
                <div className="form-error">
                    {formError}
                </div>
            )}

            <div className="modal-actions">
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
                    disabled={submitting}
                >
                    {submitting
                        ? t("Saving...")
                        : isEditing
                            ? t("Update User")
                            : t("Create User")}
                </button>
            </div>
        </>
    );

    // render a single row in the user details modal
    const renderDetail = (label, value) => (
        <div className="user-detail-item">
            <span className="user-detail-label">{t(label)}</span>
            <span className="user-detail-value">
                {value !== null && value !== undefined && value !== ""
                    ? value
                    : "-"}
            </span>
        </div>
    );

    return (
        <div className="users-page">
            <PageHeader
                title={t("User Management")}
                description={t("Manage customer, driver and gate staff accounts")}
                action={
                    <>
                        <button
                            type="button"
                            className="secondary-btn"
                            onClick={refresh}
                            disabled={loading}
                        >
                            <RefreshCw size={16} />
                            {t("Refresh")}
                        </button>

                        <button
                            type="button"
                            className="primary-btn"
                            onClick={openCreateModal}
                        >
                            <Plus size={17} />
                            {t("Create User")}
                        </button>
                    </>
                }
            />

            {error && (
                <div className="error-message">
                    {error}
                </div>
            )}

            <div className="users-toolbar">
                <div className="search-box">
                    <Search size={17} />

                    <input
                        type="text"
                        placeholder={t("Search users...")}
                        value={search}
                        onChange={(event) =>
                            setSearch(event.target.value)
                        }
                    />

                    {search && (
                        <button
                            type="button"
                            className="clear-search-btn"
                            onClick={() => setSearch("")}
                            aria-label={t("Clear search")}
                        >
                            <X size={15} />
                        </button>
                    )}
                </div>

                <div className="filter-group">
                    <label>{t("Role")}:</label>

                    <select
                        value={roleFilter}
                        onChange={(event) =>
                            setRoleFilter(event.target.value)
                        }
                    >
                        <option value="ALL">{t("All Roles")}</option>
                        <option value="CUSTOMER">{t("Customer")}</option>
                        <option value="DRIVER">{t("Driver")}</option>
                        <option value="GATE">{t("Gate Staff")}</option>
                    </select>
                </div>

                <div className="users-count">
                    {t("Total")}: <strong>{filteredUsers.length}</strong>
                </div>
            </div>

           <div className="panel">
                {loading ? (
                    <LoadingState />
                ) : (
                    <div className="table-container">
                        <table className="data-table users-table">
                            <thead>
                                <tr>
                                    <th>{t("User ID")}</th>
                                    <th>{t("Profile Image")}</th>
                                    <th>{t("Full Name")}</th>
                                    <th>{t("Email")}</th>
                                    <th>{t("Phone")}</th>
                                    <th>{t("Address")}</th>
                                    <th>{t("Role")}</th>
                                    <th>{t("Status")}</th>
                                    <th>{t("Enabled")}</th>
                                    <th>{t("Actions")}</th>
                                </tr>
                            </thead>

                            <tbody>
                                {paginatedUsers.length > 0 ? (
                                    paginatedUsers.map((user) => (
                                        <tr key={user.userId}>
                                            <td>#{user.userId}</td>

                                            <td>
                                                {renderProfileImage(user)}
                                            </td>

                                            <td>
                                                <strong>
                                                    {user.fullName || "-"}
                                                </strong>
                                            </td>

                                            <td>{user.email || "-"}</td>

                                            <td>{user.phone || "-"}</td>

                                            <td>
                                                <span className="user-address">
                                                    {user.address || "-"}
                                                </span>
                                            </td>

                                            <td>
                                                <span className={`role-badge role-${(user.role || "").toLowerCase()}`}>
                                                    {user.role ? t(user.role) : "-"}
                                                </span>
                                            </td>

                                            <td>
                                                <StatusBadge status={user.status} />
                                            </td>

                                            <td>
                                                <span
                                                    className={
                                                        user.enabled
                                                            ? "enabled-badge"
                                                            : "disabled-badge"
                                                    }
                                                >
                                                    {user.enabled
                                                        ? t("Yes")
                                                        : t("No")}
                                                </span>
                                            </td>

                                            <td>
                                                <div className="user-action-buttons">
                                                    <button
                                                        type="button"
                                                        className="user-view-btn"
                                                        onClick={() =>
                                                            openViewModal(user)
                                                        }
                                                        title={t("View User")}
                                                        aria-label={t("View User")}
                                                    >
                                                        <Eye size={16} />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="user-edit-btn"
                                                        onClick={() =>
                                                            openEditModal(user)
                                                        }
                                                        title={t("Edit User")}
                                                        aria-label={t("Edit User")}
                                                    >
                                                        <Pencil size={16} />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="user-delete-btn"
                                                        onClick={() =>
                                                            deleteUser(user)
                                                        }
                                                        disabled={
                                                            deletingId === user.userId
                                                        }
                                                        title={t("Delete User")}
                                                        aria-label={t("Delete User")}
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="10" className="empty-table">
                                            {t("No users found")}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
                <hr />
                {/* pagination controls */}
                {!loading && filteredUsers.length > 0 && (
                    <div className="users-pagination">
                        <div className="pagination-info">
                            {t("Showing")}{" "}
                            <strong>
                                {(currentPage - 1) * PAGE_SIZE + 1}
                            </strong>
                            {" "}{t("to")}{" "}
                            <strong>
                                {Math.min(
                                    currentPage * PAGE_SIZE,
                                    filteredUsers.length
                                )}
                            </strong>
                            {" "}{t("of")}{" "}
                            <strong>{filteredUsers.length}</strong>
                            {" "}{t("users")}
                        </div>

                        <div className="pagination-controls">
                            <button
                                type="button"
                                className="pagination-btn"
                                onClick={goToPreviousPage}
                                disabled={currentPage === 1}
                            >
                                <ChevronLeft size={17} />
                                {t("Previous")}
                            </button>

                            <span className="pagination-page">
                                {currentPage} / {totalPages}
                            </span>

                            <button
                                type="button"
                                className="pagination-btn"
                                onClick={goToNextPage}
                                disabled={currentPage === totalPages}
                            >
                                {t("Next")}
                                <ChevronRight size={17} />
                            </button>
                        </div>
                    </div>
                )}
           </div>

            {/* create user modal */}
            {showCreate && (
                <Modal
                    onClose={closeModal}
                    title={t("Create User")}
                >
                    <form onSubmit={createUser}>
                        {renderUserForm(false)}
                    </form>
                </Modal>
            )}

            {/* edit user modal */}
            {showEdit && (
                <Modal
                    onClose={closeModal}
                    title={t("Edit User")}
                >
                    <form onSubmit={updateUser}>
                        {renderUserForm(true)}
                    </form>
                </Modal>
            )}

            {/* view all user information modal */}
            {showView && viewingUser && (
                <Modal
                    onClose={closeModal}
                    title={t("User Details")}
                >
                    <div className="user-details-container">
                        <div className="user-details-profile">
                            {renderProfileImage(viewingUser, "large")}

                            <div>
                                <h3>
                                    {viewingUser.fullName || "-"}
                                </h3>

                                <span className="role-badge">
                                    {viewingUser.role ? t(viewingUser.role) : "-"}
                                </span>
                            </div>
                        </div>

                        <div className="user-details-grid">
                            {renderDetail(
                                "User ID",
                                viewingUser.userId
                            )}

                            {renderDetail(
                                "Full Name",
                                viewingUser.fullName
                            )}

                            {renderDetail(
                                "Username",
                                viewingUser.username
                            )}

                            {renderDetail(
                                "Email",
                                viewingUser.email
                            )}

                            {renderDetail(
                                "Phone",
                                viewingUser.phone
                            )}

                            {renderDetail(
                                "Address",
                                viewingUser.address
                            )}

                            {renderDetail(
                                "Role",
                                viewingUser.role
                            )}

                            {renderDetail(
                                "Status",
                                viewingUser.status ? t(viewingUser.status) : "-"
                            )}

                            {renderDetail(
                                "Enabled",
                                viewingUser.enabled
                                    ? t("Yes")
                                    : t("No")
                            )}

                            {renderDetail(
                                "Profile Image",
                                viewingUser.profileImage
                                    ? t("Available")
                                    : t("Not available")
                            )}
                        </div>

                        <div className="modal-actions">
                            <button
                                type="button"
                                className="secondary-btn"
                                onClick={closeModal}
                            >
                                {t("Close")}
                            </button>

                            <button
                                type="button"
                                className="primary-btn"
                                onClick={() =>
                                    openEditModal(viewingUser)
                                }
                            >
                                <Pencil size={16} />
                                {t("Edit User")}
                            </button>
                        </div>
                    </div>
                </Modal>
            )}
        </div>
    );
}