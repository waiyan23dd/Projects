import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { selectGateData } from "../selectors";
import { useTranslation } from "react-i18next";
import { Search } from "lucide-react";
import axiosClient from "../api/axiosClient";
import { loadCustomers } from "../reducers/customersReducer";
import PageHeader from "../components/PageHeader";
import StatusBadge from "../components/StatusBadge";
import LoadingState from "../components/LoadingState";

export default function Customers() {
    const dispatch = useDispatch();
    const { t } = useTranslation();
    const { customers, loading, error } = useSelector(selectGateData);
    const [search, setSearch] = useState("");

    const refresh = () => dispatch(loadCustomers());

    useEffect(() => {
        refresh();
    }, []);

    const filtered = customers.filter(c =>
        [c.fullName, c.username, c.email, c.phone, c.address].some(v =>
            String(v || "").toLowerCase().includes(search.toLowerCase())
        )
    );

    const changeStatus = async (c, status) => {
        try {
            await axiosClient.patch(`/users/${c.userId}/status`, null, {
                params: { status }
            });
            refresh();
        } catch (e) {
            alert(e.response?.data?.message || "Unable to update customer status");
        }
    };

    return (
        <div>
            <PageHeader
                title="Customer Management"
                description="Manage customer information and booking history"
                onRefresh={refresh}
            />

            <div className="panel">
                <div className="toolbar">
                    <div className="search-box">
                        <Search size={17} />
                        <input
                            placeholder={t("Search")}
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                        />
                    </div>

                    <span className="count-label">
                        {customers.length} {t("Customers")}
                    </span>
                </div>

                {loading && customers.length === 0 ? (
                    <LoadingState error={error} />
                ) : (
                    <div className="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>{t("Name")}</th>
                                    <th>{t("Email")}</th>
                                    <th>{t("Phone")}</th>
                                    <th>{t("Address")}</th>
                                    <th>{t("Status")}</th>
                                    <th>{t("Actions")}</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filtered.map(c => (
                                    <tr key={c.userId}>
                                        <td>
                                            <b>{c.fullName || c.username}</b>
                                            <small className="subtext">
                                                ID #{c.userId}
                                            </small>
                                        </td>

                                        <td>{c.email}</td>
                                        <td>{c.phone || "—"}</td>
                                        <td>{c.address || "—"}</td>

                                        <td>
                                            <StatusBadge status={c.status} />
                                        </td>

                                        <td>
                                            <select
                                                className="compact-select"
                                                value={c.status || "ACTIVE"}
                                                onChange={e =>
                                                    changeStatus(c, e.target.value)
                                                }
                                            >
                                                <option value="ACTIVE">ACTIVE</option>
                                                <option value="INACTIVE">INACTIVE</option>
                                            </select>
                                        </td>
                                    </tr>
                                ))}

                                {!filtered.length && (
                                    <tr>
                                        <td colSpan="6" className="empty-cell">
                                            {t("No records found")}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}