import { Routes, Route } from "react-router-dom";



import Register from "./pages/auth/Register";
import Navbar from "./conponents/Navbar";
import Home from "./pages/customer/Home";
import Login from "./pages/auth/Login";
import VerifyOtp from "./pages/auth/VerifyOtp";
import Booking from "./pages/customer/Booking";
import Payment from "./pages/customer/Payment";
import PaymentSuccess from "./pages/customer/PaymentSuccess";
import MyBookings from "./pages/customer/MyBooking";
import AboutUs from "./pages/customer/AboutUs";
import PaymentHistory from "./pages/customer/PaymentHistory";
import Notification from "./pages/customer/Notification";
import ChangePassword from "./pages/customer/ChangePassword";
import Profile from "./pages/customer/Profile";

const App = () => {
    return (
        <>
            <Navbar />

            <Routes>
                {/* Authentication Routes */}
                <Route path="/" element={<Home />} />
                <Route path="/register" element={<Register />} />
                <Route path="/login" element={<Login />} />
                <Route path="/verify-otp" element={<VerifyOtp />} />

                {/* Customer Routes */}
                <Route path="/booking" element={<Booking />} />
                <Route path="/booking-payment" element={<Payment />} />
                <Route path="/payment-success" element={<PaymentSuccess />} />
                <Route path="/my-bookings" element={<MyBookings />} />
                <Route path="/about" element={<AboutUs />} />
                <Route path="/payment-history" element={<PaymentHistory />} />
                <Route path="/notifications" element={<Notification />} />
                <Route path="/change-password" element={<ChangePassword />} />
                <Route path="/profile" element={<Profile />} />
            </Routes>

            
        </>
    );
};

export default App;