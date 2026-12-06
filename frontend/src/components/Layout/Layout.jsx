
import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";

import {
  LayoutDashboard,
  Building2,
  Users,
  AlertTriangle,
  ClipboardCheck,
  FileBarChart,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Bell,
  History,
  GraduationCap
} from "lucide-react";

import api from "../../services/api";
import "./Layout.css";

const Layout = () => {
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const user = JSON.parse(
    sessionStorage.getItem("user") || "null"
  );

  // Fetch unread notification count
  const fetchUnreadCount = async () => {
    try {
      const response = await api.get("/notifications");

      setUnreadCount(response.data.unreadCount || 0);
    } catch (error) {
      console.error(
        "Notification count error:",
        error.response?.data?.message || error.message
      );
    }
  };

  // Notification polling
  useEffect(() => {
    fetchUnreadCount();

    const interval = setInterval(() => {
      fetchUnreadCount();
    }, 15000);

    return () => clearInterval(interval);
  }, []);

  // Close mobile menu with Escape key
  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, []);

  // Prevent background scrolling when mobile menu is open
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";

    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  // Sidebar navigation
  const navigation = [
    {
      name: "Dashboard",
      path: "/dashboard",
      icon: LayoutDashboard
    },
    {
      name: "Sites",
      path: "/sites",
      icon: Building2
    },
    {
      name: "Workers",
      path: "/workers",
      icon: Users
    },
    {
      name: "Safety Training",
      path: "/trainings",
      icon: GraduationCap
    },
    {
      name: "Hazards",
      path: "/hazards",
      icon: AlertTriangle
    },
    {
      name: "Inspections",
      path: "/inspections",
      icon: ClipboardCheck
    },
    {
      name: "Reports",
      path: "/reports",
      icon: FileBarChart
    },
    {
      name: "Notifications",
      path: "/notifications",
      icon: Bell,
      badge: unreadCount
    }
  ];

  // Admin navigation
  if (user?.role === "admin") {
    navigation.push(
      {
        name: "Admin Panel",
        path: "/admin",
        icon: ShieldCheck
      },
      {
        name: "Activity Log",
        path: "/activity-logs",
        icon: History
      }
    );
  }

  // Logout
  const handleLogout = () => {
    const confirmed = window.confirm(
      "Are you sure you want to sign out?"
    );

    if (!confirmed) return;

    sessionStorage.clear();

    localStorage.removeItem("token");
    localStorage.removeItem("user");

    navigate("/login", { replace: true });
  };

  return (
    <div className="app-layout">

      {/* Mobile Menu Button */}
      <button
        type="button"
        className="mobile-menu-button"
        onClick={() => setMenuOpen((previous) => !previous)}
        aria-label={menuOpen ? "Close sidebar" : "Open sidebar"}
        aria-expanded={menuOpen}
        aria-controls="app-sidebar"
      >
        {menuOpen ? <X size={23} /> : <Menu size={23} />}
      </button>

      {/* Sidebar Overlay */}
      {menuOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        id="app-sidebar"
        className={`app-sidebar ${
          menuOpen ? "sidebar-open" : ""
        }`}
      >

        {/* Brand */}
        <div className="sidebar-brand">
          <div className="sidebar-brand-icon">
            <ShieldCheck size={29} />
          </div>

          <div className="sidebar-brand-text">
            <h2>SiteSafe AI</h2>
            <span>Safety Management</span>
          </div>
        </div>

        <p className="sidebar-label">
          MAIN MENU
        </p>

        {/* Navigation */}
        <nav className="sidebar-navigation">

          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `sidebar-link ${isActive ? "active" : ""}`
                }
                onClick={() => setMenuOpen(false)}
              >
                <Icon size={19} className="sidebar-link-icon" />

                <span className="sidebar-link-text">
                  {item.name}
                </span>

                {item.badge > 0 && (
                  <span className="notification-count">
                    {item.badge > 99 ? "99+" : item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}

        </nav>

        {/* Sidebar Bottom */}
        <div className="sidebar-bottom">

          {/* User Profile */}
          <div className="sidebar-user">

            <div className="user-avatar">
              {user?.name?.charAt(0)?.toUpperCase() || "U"}
            </div>

            <div className="user-details">
              <strong>
                {user?.name || "User"}
              </strong>

              <span>
                {user?.role || "Member"}
              </span>
            </div>

          </div>

          {/* Logout */}
          <button
            type="button"
            className="sidebar-logout"
            onClick={handleLogout}
          >
            <LogOut size={19} />
            <span>Sign Out</span>
          </button>

        </div>

      </aside>

      {/* Main Content */}
      <main className="app-main">
        <Outlet />
      </main>

    </div>
  );
};

export default Layout;
