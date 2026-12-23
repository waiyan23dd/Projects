import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
export default function Modal({ title, onClose, children, wide = false }) {
    const { t } = useTranslation();
    return <div className="modal-backdrop-custom" onMouseDown={e => e.target === e.currentTarget && onClose()}>
        <div className={`modal-panel ${wide ? "modal-wide" : ""}`}>
            <div className="modal-heading"><h3>{t(title)}</h3><button className="icon-btn" onClick={onClose} aria-label={t("Close")}><X size={19} /></button></div>
            {children}
        </div>
    </div>;
}
