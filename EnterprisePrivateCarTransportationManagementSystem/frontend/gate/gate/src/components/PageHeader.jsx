import { RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";

export default function PageHeader({ title, description, onRefresh, action }) {
    const { t } = useTranslation();
    return <div className="page-heading">
        <div><h1>{t(title)}</h1>{description && <p>{t(description)}</p>}</div>
        <div className="heading-actions">{onRefresh && <button className="secondary-btn" onClick={onRefresh}><RefreshCw size={16} />{t("Refresh")}</button>}{action}</div>
    </div>;
}
