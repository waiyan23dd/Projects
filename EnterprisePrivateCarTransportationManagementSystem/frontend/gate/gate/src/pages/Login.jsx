import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ShieldCheck, LockKeyhole, Mail } from "lucide-react";
import { loginGate, clearAuthError } from "../reducers/authReducer";

export default function Login() {
    const { t } = useTranslation();
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { loading, error, token, user } = useSelector((s) => s.auth);

    const [form, setForm] = useState({
        email: "",
        password: ""
    });

    useEffect(() => {
        if (token && user?.role === "GATE") {
            navigate("/dashboard", { replace: true });
        }
    }, [token, user, navigate]);

    const submit = async (e) => {
        e.preventDefault();

        dispatch(clearAuthError());

        const result = await dispatch(loginGate(form));

        if (loginGate.fulfilled.match(result)) {
            navigate("/dashboard", { replace: true });
        }
    };

    return (
        <div className="login-screen">
            <form className="login-card" onSubmit={submit}>
                <div className="login-mark">
                    <ShieldCheck size={30} />
                </div>

                <div className="eyebrow">
                    PRIVATERIDE OPERATIONS
                </div>

                <h1>{t("PrivateRide Gate")}</h1>

                <p>{t("Sign in to manage transport operations")}</p>

                <label>{t("Email")}</label>

                <div className="input-with-icon">
                    <Mail size={17} />

                    <input
                        type="email"
                        value={form.email}
                        onChange={(e) =>
                            setForm({ ...form, email: e.target.value })
                        }
                        required
                        autoComplete="username"
                    />
                </div>

                <label>{t("Password")}</label>

                <div className="input-with-icon">
                    <LockKeyhole size={17} />

                    <input
                        type="password"
                        value={form.password}
                        onChange={(e) =>
                            setForm({ ...form, password: e.target.value })
                        }
                        required
                        autoComplete="current-password"
                    />
                </div>

                {error && (
                    <div className="inline-error">
                        {t(error)}
                    </div>
                )}

                <button
                    className="primary-btn w-100"
                    disabled={loading}
                >
                    {loading ? t("Signing in...") : t("Sign In")}
                </button>
            </form>
        </div>
    );
}