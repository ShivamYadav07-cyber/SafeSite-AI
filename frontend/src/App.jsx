
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./components/Auth/Login";
import Register from "./components/Auth/Register";
import { Analytics } from "@vercel/analytics/react"
import Dashboard from "./components/Dashboard/Dashboard";
import Sites from "./components/Sites/Sites";
import Workers from "./components/Workers/Workers";
import Hazards from "./components/Hazards/Hazards";
import Inspections from "./components/Inspections/Inspections";
import Reports from "./components/Reports/Reports";
import AdminPanel from "./components/Admin/AdminPanel";
import Layout from "./components/Layout/Layout";
import Notifications from "./components/Notifications/Notifications";
import ActivityLog from "./components/ActivityLog/ActivityLog";
import SafetyTraining from "./components/SafetyTraining/SafetyTraining";
import VerifyCertificate from "./components/SafetyTraining/VerifyCertificate";

// =====================================
// PROTECTED ROUTE
// =====================================

const ProtectedRoute = ({ children }) => {
  const token = sessionStorage.getItem("token");

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

// =====================================
// ADMIN ROUTE
// =====================================

const AdminRoute = ({ children }) => {
  const token = sessionStorage.getItem("token");

  const user = JSON.parse(
    sessionStorage.getItem("user") || "null"
  );

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (user?.role !== "admin") {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

// =====================================
// MAIN APP
// =====================================

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Public Certificate Verification */}
        <Route
          path="/verify-certificate"
          element={<VerifyCertificate />}
        />

        {/* Login */}
        <Route
          path="/login"
          element={<Login />}
        />

        {/* Registration */}
        <Route
          path="/register"
          element={<Register />}
        />

        {/* Main Application Layout */}
        <Route
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/sites" element={<Sites />} />
          <Route path="/workers" element={<Workers />} />
          <Route path="/trainings" element={<SafetyTraining />} />
          <Route path="/hazards" element={<Hazards />} />
          <Route path="/inspections" element={<Inspections />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/notifications" element={<Notifications />} />

          {/* Activity Log - Admin Only */}
          <Route
            path="/activity-logs"
            element={
              <AdminRoute>
                <ActivityLog />
              </AdminRoute>
            }
          />
        </Route>

        {/* Admin Panel */}
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminPanel />
            </AdminRoute>
          }
        />

        {/* Default Routes */}
        <Route
          path="/"
          element={<Navigate to="/dashboard" replace />}
        />

        <Route
          path="*"
          element={<Navigate to="/dashboard" replace />}
        />
      <Analytics/>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
