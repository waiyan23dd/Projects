import React from "react";
import { TrendingUp, TrendingDown } from "lucide-react";

function StatCard({
    title,
    value,
    icon: Icon,
    change,
    trend = "up",
    subtitle = "Compared to last month",
}) {
    const isPositive = trend === "up";

    return (
        <div className="stat-card">
            <div className="stat-card-top">
                <div className="stat-card-info">
                    <p className="stat-card-title">{title}</p>
                    <h2 className="stat-card-value">{value}</h2>
                </div>

                <div className="stat-card-icon">
                    {Icon && <Icon size={23} />}
                </div>
            </div>

            <div className="stat-card-bottom">
                <span className={`stat-change ${isPositive ? "positive" : "negative"}`}>
                    {isPositive ? (
                        <TrendingUp size={15} />
                    ) : (
                        <TrendingDown size={15} />
                    )}

                    {change}
                </span>

                <span className="stat-subtitle">{subtitle}</span>
            </div>
        </div>
    );
}

export default StatCard;