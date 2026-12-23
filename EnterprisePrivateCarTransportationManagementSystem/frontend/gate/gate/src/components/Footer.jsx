import React from "react";

function Footer() {
    const currentYear = new Date().getFullYear();

    return (
        <footer className="gate-footer">
            <p>
                © {currentYear} <strong>GATE Management System.</strong>
                All rights reserved.
            </p>

            <span>
                Gate Operations Management
            </span>
        </footer>
    );
}

export default Footer;