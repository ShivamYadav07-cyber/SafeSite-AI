
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  Users,
  UserCheck,
  UserX,
  RefreshCw,
  LogOut,
  LayoutDashboard,
  AlertCircle
} from "lucide-react";

import api from "../../services/api";
import "./AdminPanel.css";

function AdminPanel() {
  const navigate = useNavigate();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/users");

      if (response.data.success) {
        setUsers(response.data.users || []);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to fetch users. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const updateRole = async (userId, role) => {
    try {
      setMessage("");

      const response = await api.patch(`/users/${userId}/role`, {
        role
      });

      setUsers((previousUsers) =>
        previousUsers.map((user) =>
          user._id === userId ? response.data.user : user
        )
      );

      setMessage("User role updated successfully.");
    } catch (err) {
      setMessage(
        err.response?.data?.message || "Failed to update role."
      );
    }
  };

  const toggleStatus = async (user) => {
    const newStatus = user.isActive === false;

    const confirmed = window.confirm(
      `Are you sure you want to ${
        newStatus ? "activate" : "deactivate"
      } ${user.name || user.email}?`
    );

    if (!confirmed) return;

    try {
      setMessage("");

      const response = await api.patch(
        `/users/${user._id}/status`,
        { isActive: newStatus }
      );

      setUsers((previousUsers) =>
        previousUsers.map((item) =>
          item._id === user._id ? response.data.user : item
        )
      );

      setMessage(response.data.message);
    } catch (err) {
      setMessage(
        err.response?.data?.message || "Failed to update account status."
      );
    }
  };

  const totalUsers = users.length;
  const activeUsers = users.filter(
    (user) => user.isActive !== false
  ).length;
  const inactiveUsers = users.filter(
    (user) => user.isActive === false
  ).length;
  const adminUsers = users.filter(
    (user) => user.role === "admin"
  ).length;

  const handleLogout = () => {
    sessionStorage.clear();
    localStorage.removeItem("token");
    navigate("/login");
  };

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="admin-brand-icon">
            <ShieldCheck size={25} />
          </div>
          <div>
            <h2>SiteSafe AI</h2>
            <span>Admin Console</span>
          </div>
        </div>

        <div className="admin-sidebar-menu">
          <p className="admin-menu-label">MANAGEMENT</p>

          <button className="admin-menu-item active">
            <LayoutDashboard size={19} />
            Dashboard
          </button>

          <button
            className="admin-menu-item"
            onClick={() => navigate("/dashboard")}
          >
            <Users size={19} />
            Main Application
          </button>
        </div>

        <button className="admin-logout" onClick={handleLogout}>
          <LogOut size={19} />
          Logout
        </button>
      </aside>

      <main className="admin-main">
        <header className="admin-header">
          <div>
            <span className="admin-eyebrow">ADMINISTRATION</span>
            <h1>Admin Dashboard</h1>
            <p>Manage users and monitor your platform.</p>
          </div>

          <button
            className="admin-refresh-btn"
            onClick={fetchUsers}
            disabled={loading}
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </header>

        {error && (
          <div className="admin-alert error">
            <AlertCircle size={19} />
            {error}
          </div>
        )}

        {message && (
          <div className="admin-alert success">
            {message}
          </div>
        )}

        <section className="admin-stats">
          <div className="admin-stat-card">
            <div className="admin-stat-icon purple">
              <Users size={23} />
            </div>
            <div>
              <span>Total Users</span>
              <h2>{totalUsers}</h2>
            </div>
          </div>

          <div className="admin-stat-card">
            <div className="admin-stat-icon green">
              <UserCheck size={23} />
            </div>
            <div>
              <span>Active Users</span>
              <h2>{activeUsers}</h2>
            </div>
          </div>

          <div className="admin-stat-card">
            <div className="admin-stat-icon orange">
              <UserX size={23} />
            </div>
            <div>
              <span>Inactive Users</span>
              <h2>{inactiveUsers}</h2>
            </div>
          </div>

          <div className="admin-stat-card">
            <div className="admin-stat-icon blue">
              <ShieldCheck size={23} />
            </div>
            <div>
              <span>Administrators</span>
              <h2>{adminUsers}</h2>
            </div>
          </div>
        </section>

        <section className="admin-users-section">
          <div className="admin-section-header">
            <div>
              <h2>User Management</h2>
              <p>View and manage registered platform users.</p>
            </div>
            <span className="admin-user-count">
              {totalUsers} Users
            </span>
          </div>

          {loading ? (
            <div className="admin-loading">
              <RefreshCw className="admin-spinner" size={25} />
              <p>Loading users...</p>
            </div>
          ) : users.length === 0 ? (
            <div className="admin-empty">
              No users found.
            </div>
          ) : (
            <div className="admin-table-wrapper">
              <table className="admin-users-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Joined</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {users.map((user) => (
                    <tr key={user._id}>
                      <td>
                        <div className="admin-user-name">
                          <div className="admin-avatar">
                            {(user.name || user.email || "U")
                              .charAt(0)
                              .toUpperCase()}
                          </div>
                          <strong>{user.name || "Unnamed User"}</strong>
                        </div>
                      </td>

                      <td>{user.email}</td>

                      <td>
                        <select
                          className="admin-role-select"
                          value={user.role}
                          onChange={(e) =>
                            updateRole(user._id, e.target.value)
                          }
                        >
                          <option value="admin">Admin</option>
                          <option value="safety_manager">
                            Safety Manager
                          </option>
                        </select>
                      </td>

                      <td>
                        <span
                          className={`admin-status ${
                            user.isActive === false
                              ? "inactive"
                              : "active"
                          }`}
                        >
                          {user.isActive === false
                            ? "Inactive"
                            : "Active"}
                        </span>
                      </td>

                      <td>
                        {user.createdAt
                          ? new Date(user.createdAt).toLocaleDateString()
                          : "—"}
                      </td>

                      <td>
                        <button
                          className={`admin-status-btn ${
                            user.isActive === false
                              ? "activate"
                              : "deactivate"
                          }`}
                          onClick={() => toggleStatus(user)}
                        >
                          {user.isActive === false
                            ? "Activate"
                            : "Deactivate"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <footer className="admin-footer">
          SiteSafe AI Admin Console · User Management
        </footer>
      </main>
    </div>
  );
}

export default AdminPanel;
