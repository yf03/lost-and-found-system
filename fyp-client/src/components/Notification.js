// fyp-client/src/components/Notification.js
import React, { useState, useEffect, useRef } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import BellIcon from '../assets/images/bell-icon.png'

const Notification = () => {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [showNotifications, setShowNotifications] = useState(false)
  const notificationRef = useRef(null)
  const navigate = useNavigate()
  const userId = localStorage.getItem('user_id')

  // Fetch notifications
  const fetchNotifications = async () => {
    if (!userId) return

    try {
      const response = await axios.get(`http://localhost:3001/notifications/${userId}`)
      setNotifications(response.data)

      // Count unread notifications
      const unread = response.data.filter(notification => !notification.read).length
      setUnreadCount(unread)
    } catch (error) {
      console.error('Error fetching notifications:', error)
    }
  }

  // Load notifications on component mount
  useEffect(() => {
    fetchNotifications()

    // Set up interval to check for new notifications
    const interval = setInterval(fetchNotifications, 30000) // Check every 30 seconds

    return () => clearInterval(interval)
  }, [userId])

  // Handle clicks outside the notification box
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setShowNotifications(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Toggle notification panel
  const toggleNotifications = () => {
    setShowNotifications(!showNotifications)
  }

  // Close the notification panel
  const closeNotifications = () => {
    setShowNotifications(false)
  }

  // Mark a notification as read and navigate to link if provided
  const handleNotificationClick = async (notification) => {
    try {
      // Mark as read
      await axios.put(`http://localhost:3001/notifications/${notification.id}/read`)

      // Navigate to link if provided
      if (notification.link) {
        // Close notification panel before navigating
        closeNotifications()

        // Navigate to the link
        navigate(notification.link)
      }

      // Update the notification in the state
      setNotifications(prevNotifications =>
        prevNotifications.map(n =>
          n.id === notification.id ? { ...n, read: true } : n
        )
      )

      // Update unread count
      setUnreadCount(prevCount => Math.max(0, prevCount - 1))
    } catch (error) {
      console.error('Error marking notification as read:', error)
    }
  }

  // Mark all notifications as read
  const markAllAsRead = async () => {
    try {
      await axios.put(`http://localhost:3001/notifications/read-all/${userId}`)

      // Update all notifications in state
      setNotifications(prevNotifications =>
        prevNotifications.map(n => ({ ...n, read: true }))
      )

      // Reset unread count
      setUnreadCount(0)
    } catch (error) {
      console.error('Error marking all notifications as read:', error)
    }
  }

  // Format date
  const formatDate = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleString()
  }

  // Only render if user is logged in
  if (!userId) return null

  return (
    <div className="notification-wrapper">
      <button
        className="icon-button"
        onClick={toggleNotifications}
        title="Notifications"
      >
        <img
          src={BellIcon}
          alt="Notifications"
          className="button-icon notification-icon"
        />
        {unreadCount > 0 && (
          <span className="badge">
            {unreadCount}
          </span>
        )}
      </button>

      {showNotifications && (
        <div
          ref={notificationRef}
          className="notification-dropdown"
        >
          <div className="notification-header">
            <h3>Notifications</h3>
            {notifications.length > 0 && (
              <button
                onClick={markAllAsRead}
                className="mark-all-read-btn"
              >
                Mark all as read
              </button>
            )}
            <button
              onClick={closeNotifications}
              className="close-btn"
            >
              &times;
            </button>
          </div>

          {notifications.length === 0 ? (
            <div className="no-notifications">
              <p>No notifications yet</p>
            </div>
          ) : (
            <div className="notification-list">
              {notifications.map(notification => (
                <div
                  key={notification.id}
                  onClick={() => handleNotificationClick(notification)}
                  className={`notification-item ${notification.read ? '' : 'unread'}`}
                >
                  <div className="notification-message">{notification.message}</div>
                  <div className="notification-time">
                    {formatDate(notification.created_at)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default Notification