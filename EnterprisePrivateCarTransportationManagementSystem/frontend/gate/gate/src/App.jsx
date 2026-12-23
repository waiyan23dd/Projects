import { Navigate, Route, Routes } from "react-router-dom";
import { useSelector } from "react-redux";
import { Toaster } from "react-hot-toast";
import ProtectedRoute from "./components/ProtectedRoute";
import MainLayout from "./layouts/MainLayout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Bookings from "./pages/Bookings";
import Customers from "./pages/Customers";
import Users from "./pages/Users";
import Trips from "./pages/Trips";
import Drivers from "./pages/Drivers";
import Vehicles from "./pages/Vehicles";
import VehicleQueue from "./pages/VehicleQueue";
import Fares from "./pages/Fares";
import Payments from "./pages/Payments";
import Notifications from "./pages/Notifications";
import Reports from "./pages/Reports";

export default function App() {
    const { token, user } = useSelector((state) => state.auth);
    const isAuthenticated = Boolean(token && user && user.role === "GATE");
    return <>
        <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
        <Routes>
            <Route path="/login" element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <Login />} />
            <Route element={<ProtectedRoute />}>
                <Route path="/" element={<MainLayout />}>
                    <Route index element={<Navigate to="/dashboard" replace />} />
                    <Route path="dashboard" element={<Dashboard />} />
                    <Route path="bookings" element={<Bookings />} />
                    <Route path="customers" element={<Customers />} />
                    <Route path="users" element={<Users />} />
                    <Route path="trips" element={<Trips />} />
                    <Route path="drivers" element={<Drivers />} />
                    <Route path="vehicles" element={<Vehicles />} />
                    <Route path="vehicle-queue" element={<VehicleQueue />} />
                    <Route path="fares" element={<Fares />} />
                    <Route path="payments" element={<Payments />} />
                    <Route path="notifications" element={<Notifications />} />
                    <Route path="reports" element={<Reports />} />
                </Route>
            </Route>
            <Route path="*" element={<Navigate to={isAuthenticated ? "/dashboard" : "/login"} replace />} />
        </Routes>
    </>;
}
