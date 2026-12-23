import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { selectGateData } from "../selectors";
import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react";
import axiosClient from "../api/axiosClient";
import { loadFares } from "../reducers/faresReducer";
import PageHeader from "../components/PageHeader";
import StatusBadge from "../components/StatusBadge";
import Modal from "../components/Modal";

const blank = {
    direction: "MANDALAY_TO_PYIN_OO_LWIN",
    wholeCarFare: "",
    pricePerPassenger: "",
    effectiveFrom: new Date().toISOString().slice(0, 10),
    effectiveTo: "",
    active: true
};

const money = n => `${Number(n || 0).toLocaleString()} MMK`;

export default function Fares() {
    const dispatch = useDispatch();
    const { t } = useTranslation();
    const { fares } = useSelector(selectGateData);

    const [show, setShow] = useState(false);
    const [form, setForm] = useState(blank);
    const [direction, setDirection] = useState("ALL");

    const refresh = () => dispatch(loadFares());

    useEffect(() => {
        refresh();
    }, []);

    const rows = fares.filter(
        f => direction === "ALL" || f.direction === direction
    );

    const create = async e => {
        e.preventDefault();

        try {
            await axiosClient.post("/fares/create", {
                ...form,
                wholeCarFare: Number(form.wholeCarFare),
                pricePerPassenger: Number(form.pricePerPassenger),
                effectiveTo: form.effectiveTo || null
            });

            setShow(false);
            setForm(blank);
            refresh();
        } catch (e) {
            alert(
                e.response?.data?.message ||
                e.response?.data?.error ||
                "Unable to create fare"
            );
        }
    };

    const toggle = async f => {
        try {
            await axiosClient.patch(
                `/fares/${f.fareId}/${f.active ? "deactivate" : "activate"}`
            );

            refresh();
        } catch (e) {
            alert(
                e.response?.data?.message ||
                "Unable to update fare"
            );
        }
    };

    return (
        <div>
            <PageHeader
                title="Fare Management"
                description="Configure whole-car and per-passenger fares for both directions"
                onRefresh={refresh}
                action={
                    <button
                        className="primary-btn"
                        onClick={() => setShow(true)}
                    >
                        <Plus size={17} />
                        {t("Create Fare")}
                    </button>
                }
            />

            <div className="toolbar standalone">
                <select
                    value={direction}
                    onChange={e => setDirection(e.target.value)}
                >
                    <option value="ALL">{t("All")}</option>

                    <option value="MANDALAY_TO_PYIN_OO_LWIN">
                        {t("Mandalay to Pyin Oo Lwin")}
                    </option>

                    <option value="PYIN_OO_LWIN_TO_MANDALAY">
                        {t("Pyin Oo Lwin to Mandalay")}
                    </option>
                </select>
            </div>

            <div className="panel">
                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>{t("Direction")}</th>
                                <th>{t("Whole Car Fare")}</th>
                                <th>{t("Price Per Passenger")}</th>
                                <th>{t("Effective From")}</th>
                                <th>{t("Effective To")}</th>
                                <th>{t("Status")}</th>
                                <th>{t("Actions")}</th>
                            </tr>
                        </thead>

                        <tbody>
                            {rows.map(f => (
                                <tr key={f.fareId}>
                                    <td>{t(f.direction)}</td>
                                    <td>{money(f.wholeCarFare)}</td>
                                    <td>{money(f.pricePerPassenger)}</td>
                                    <td>{f.effectiveFrom}</td>
                                    <td>{f.effectiveTo || "—"}</td>

                                    <td>
                                        <StatusBadge
                                            status={f.active ? "ACTIVE" : "INACTIVE"}
                                        />
                                    </td>

                                    <td>
                                        <button
                                            className="secondary-btn small-btn"
                                            onClick={() => toggle(f)}
                                        >
                                            {t(f.active ? "Deactivate" : "Activate")}
                                        </button>
                                    </td>
                                </tr>
                            ))}

                            {!rows.length && (
                                <tr>
                                    <td
                                        colSpan="7"
                                        className="empty-cell"
                                    >
                                        {t("No records found")}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {show && (
                <Modal
                    title="Create Fare"
                    onClose={() => setShow(false)}
                >
                    <form
                        className="form-grid one-col"
                        onSubmit={create}
                    >
                        <label>
                            {t("Direction")}
                            <select
                                value={form.direction}
                                onChange={e =>
                                    setForm(p => ({
                                        ...p,
                                        direction: e.target.value
                                    }))
                                }
                            >
                                <option value="MANDALAY_TO_PYIN_OO_LWIN">
                                    {t("Mandalay to Pyin Oo Lwin")}
                                </option>

                                <option value="PYIN_OO_LWIN_TO_MANDALAY">
                                    {t("Pyin Oo Lwin to Mandalay")}
                                </option>
                            </select>
                        </label>

                        <label>
                            {t("Whole Car Fare")}
                            <input
                                type="number"
                                min="1"
                                value={form.wholeCarFare}
                                onChange={e =>
                                    setForm(p => ({
                                        ...p,
                                        wholeCarFare: e.target.value
                                    }))
                                }
                                required
                            />
                        </label>

                        <label>
                            {t("Price Per Passenger")}
                            <input
                                type="number"
                                min="1"
                                value={form.pricePerPassenger}
                                onChange={e =>
                                    setForm(p => ({
                                        ...p,
                                        pricePerPassenger: e.target.value
                                    }))
                                }
                                required
                            />
                        </label>

                        <label>
                            {t("Effective From")}
                            <input
                                type="date"
                                value={form.effectiveFrom}
                                onChange={e =>
                                    setForm(p => ({
                                        ...p,
                                        effectiveFrom: e.target.value
                                    }))
                                }
                                required
                            />
                        </label>

                        <label>
                            {t("Effective To")}
                            <input
                                type="date"
                                value={form.effectiveTo}
                                onChange={e =>
                                    setForm(p => ({
                                        ...p,
                                        effectiveTo: e.target.value
                                    }))
                                }
                            />
                        </label>

                        <div className="modal-actions">
                            <button
                                type="button"
                                className="secondary-btn"
                                onClick={() => setShow(false)}
                            >
                                {t("Cancel")}
                            </button>

                            <button className="primary-btn">
                                {t("Save")}
                            </button>
                        </div>
                    </form>
                </Modal>
            )}
        </div>
    );
}