
import { useEffect, useState } from "react";
import {
  Bell,
  CheckCheck,
  Trash2,
  AlertTriangle,
  ClipboardCheck,
  Users,
  Building2,
  Settings,
  RefreshCw
} from "lucide-react";

import api from "../../services/api";
import "./Notifications.css";

const getNotificationIcon = (type) => {
  switch (type) {
    case "hazard":
      return AlertTriangle;
    case "inspection":
      return ClipboardCheck;
    case "worker":
      return Users;
    case "site":
      return Building2;
    default:
      return Settings;
  }
};

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/notifications");

      setNotifications(response.data.notifications || []);
      setUnreadCount(response.data.unreadCount || 0);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load notifications."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleMarkRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);

      setNotifications((previous) =>
        previous.map((item) =>
          item._id === id
            ? { ...item, isRead: true }
            : item
        )
      );

      setUnreadCount((previous) => Math.max(0, previous - 1));
    } catch (err) {
      alert(
        err.response?.data?.message ||
        "Unable to mark notification as read."
      );
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch("/notifications/read-all");

      setNotifications((previous) =>
        previous.map((item) => ({
          ...item,
          isRead: true
        }))
      );

      setUnreadCount(0);
    } catch (err) {
      alert(
        err.response?.data?.message ||
        "Unable to mark all notifications as read."
      );
    }
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this notification?"
    );

    if (!confirmed) return;

    try {
      await api.delete(`/notifications/${id}`);

      const deletedNotification = notifications.find(
        (item) => item._id === id
      );

      setNotifications((previous) =>
        previous.filter((item) => item._id !== id)
      );

      if (deletedNotification && !deletedNotification.isRead) {
        setUnreadCount((previous) => Math.max(0, previous - 1));
      }
    } catch (err) {
      alert(
        err.response?.data?.message ||
        "Unable to delete notification."
      );
    }
  };

  return (
    <div className="notifications-page">
      <div className="notifications-header">
        <div>
          <h1>Notifications</h1>
          <p>Stay updated with your site safety activities.</p>
        </div>

        <button
          className="notification-refresh-btn"
          onClick={fetchNotifications}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      <div className="notification-summary">
        <div className="notification-summary-icon">
          <Bell size={25} />
        </div>

        <div>
          <h3>{unreadCount} Unread Notifications</h3>
          <p>
            You have {notifications.length} total notifications.
          </p>
        </div>
      </div>

      <div className="notifications-list-header">
        <h2>All Notifications</h2>

        <button
          className="mark-all-read-btn"
          onClick={handleMarkAllRead}
          disabled={unreadCount === 0}
        >
          <CheckCheck size={17} />
          Mark all as read
        </button>
      </div>

      {loading ? (
        <div className="notification-message">
          Loading notifications...
        </div>
      ) : error ? (
        <div className="notification-error">
          {error}
          <button onClick={fetchNotifications}>
            Try Again
          </button>
        </div>
      ) : notifications.length === 0 ? (
        <div className="notification-empty">
          <Bell size={45} />
          <h3>No Notifications Yet</h3>
          <p>
            Your safety updates and alerts will appear here.
          </p>
        </div>
      ) : (
        <div className="notifications-list">
          {notifications.map((notification) => {
            const Icon = getNotificationIcon(notification.type);

            return (
              <div
                key={notification._id}
                className={`notification-card ${
                  !notification.isRead ? "unread" : ""
                }`}
              >
                <div className="notification-icon">
                  <Icon size={22} />
                </div>

                <div className="notification-content">
                  <div className="notification-title-row">
                    <h3>{notification.title}</h3>

                    {!notification.isRead && (
                      <span className="unread-badge">
                        New
                      </span>
                    )}
                  </div>

                  <p>{notification.message}</p>

                  <span className="notification-date">
                    {new Date(
                      notification.createdAt
                    ).toLocaleString()}
                  </span>
                </div>

                <div className="notification-actions">
                  {!notification.isRead && (
                    <button
                      title="Mark as read"
                      onClick={() =>
                        handleMarkRead(notification._id)
                      }
                    >
                      <CheckCheck size={18} />
                    </button>
                  )}

                  <button
                    className="delete-notification-btn"
                    title="Delete notification"
                    onClick={() =>
                      handleDelete(notification._id)
                    }
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Notifications;
