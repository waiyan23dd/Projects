import { useTranslation } from "react-i18next";
export default function LoadingState({ error }) {
    const { t } = useTranslation();
    if (error) return <div className="notice-error">{t(error)}</div>;
    return <div className="loading-state"><span className="spinner-border spinner-border-sm" /> {t("Loading...")}</div>;
}
