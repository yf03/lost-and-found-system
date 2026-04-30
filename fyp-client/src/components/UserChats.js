// fyp-client/src/components/UserChats.js
import React, { useEffect, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import axios from 'axios'

const UserChats = ({ userId }) => {
  const [chats, setChats] = useState([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()
  const location = useLocation()

  const fetchChats = async () => {
    try {
      setLoading(true)
      console.log("Fetching chats for user:", userId)
      const res = await axios.get(`http://localhost:3001/chats/user/${userId}`)
      setChats(res.data)
      setLoading(false)
    } catch (err) {
      console.error('Error fetching chats:', err)
      setLoading(false)
    }
  }

  // Initial fetch
  useEffect(() => {
    if (userId) {
      fetchChats()
    } else {
      setLoading(false)
    }
  }, [userId])

  // Refresh chats when component comes into focus
  useEffect(() => {
    // This will run when the component mounts or location changes
    if (userId) {
      fetchChats()
    }
  }, [location.pathname])

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    const now = new Date()

    // If message is from today, show only time
    if (date.toDateString() === now.toDateString()) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }

    // If message is from this year, show month and day
    if (date.getFullYear() === now.getFullYear()) {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' })
    }

    // Otherwise show full date
    return date.toLocaleDateString()
  }

  const handleChatClick = (reportId) => {
    navigate(`/chat/${reportId}`)
  }

  if (loading) {
    return <p className="loading-message">Loading your conversations...</p>
  }

  if (chats.length === 0) {
    return <p className="empty-message">You don't have any conversations yet.</p>
  }

  // Update the return statement in UserChats.js to match the WhatsApp style

  return (
    <div className="chats-section">
      <div className="chats-list">
        {chats.map((chat) => (
          <div
            key={`${chat.report_id}-${chat.other_user_id}`}
            className={`chat-item ${chat.unread_count > 0 ? 'unread' : ''}`}
            onClick={() => handleChatClick(chat.report_id)}
          >
            {/* User profile image - use a default if none exists */}
            <img
              src={chat.image_url ? `http://localhost:3001/uploads/${chat.image_url}` : "/default-avatar.png"}
              alt="Profile"
              className="chat-item-image"
            />

            <div className="chat-content">
              <div className="user-chat-header">
                <h4 className="chat-item-title">
                  {chat.other_user_name}
                </h4>
                {chat.last_message_at && (
                  <span className="timestamp">
                    {formatDate(chat.last_message_at)}
                  </span>
                )}
              </div>

              {/* Message preview - take the first part of the last message */}
              <div className="contact-info">
                <span className="preview-text">
                  {chat.report_type === 'found' ? 'Found: ' : 'Lost: '}
                  {chat.item_name}
                </span>
              </div>
            </div>

            {/* We don't need the message count in this style - blue dot indicates unread */}
          </div>
        ))}
      </div>
    </div>
  )
}

export default UserChats