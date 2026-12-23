import { useTranslation } from "react-i18next";
export default function StatusBadge({ status }) {
    const { t } = useTranslation();
    return <span className={`status-badge status-${String(status || "unknown").toLowerCase()}`}>{t(status || "—")}</span>;
}
