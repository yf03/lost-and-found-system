// fyp-client/src/components/Header.js
import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import Notification from './Notification'
import EditIcon from '../assets/images/edit-icon.png'
import MessageIcon from '../assets/images/mail-icon.png'
import ProfileIcon from '../assets/images/user-icon.png'
import LogoutIcon from '../assets/images/logout-icon.png'
import LoginIcon from '../assets/images/login-icon.png'
import SearchIcon from '../assets/images/search-icon.png'

const Header = ({ isLoggedIn, handleCreateReport, handleMessagesClick, handleProfileClick, handleLogout, handleLoginClick }) => {
  const navigate = useNavigate()
  const [query, setQuery] = React.useState('')
  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0)
  const userId = localStorage.getItem('user_id')

  const handleSearchChange = (e) => {
    setQuery(e.target.value)
  }

  const handleSearchClick = () => {
    if (query.trim()) {
      navigate(`/search?query=${query}`)  // Redirect to search results page
    }
  }

  // Fetch unread messages count
  useEffect(() => {
    const fetchUnreadMessagesCount = async () => {
      if (!userId) return

      try {
        // Get all chats for the user
        const response = await axios.get(`http://localhost:3001/chats/user/${userId}`)

        // Calculate total unread messages across all chats
        const totalUnread = response.data.reduce((sum, chat) => sum + chat.unread_count, 0)
        setUnreadMessagesCount(totalUnread)
      } catch (error) {
        console.error('Error fetching unread messages count:', error)
      }
    }

    // Fetch initially
    fetchUnreadMessagesCount()

    // Set up interval to check for new messages
    const interval = setInterval(fetchUnreadMessagesCount, 30000) // Check every 30 seconds

    return () => clearInterval(interval)
  }, [userId])

  return (
    <header className="header">
      <span className="logo-container">
        <a href="/" className="logo">FoundIt</a>
      </span>

      <div className="search-bar-container">
        <div className="search-bar">
          <input
            type="text"
            value={query}
            onChange={handleSearchChange}
            placeholder="Search reports by name or keywords"
          />
        </div>
        <button className="icon-button search-button" onClick={handleSearchClick}>
          <img src={SearchIcon} alt="Search" className="search-icon" />
        </button>
      </div>

      <div className="icon-buttons-container">
        {isLoggedIn && (
          <div className="notification-button-wrapper">
            <Notification />
          </div>
        )}
        <button className="icon-button" onClick={handleCreateReport} title="Create Report">
          <img src={EditIcon} alt="Create Report" className="button-icon edit-icon" />
        </button>
        <div style={{ position: 'relative' }}>
          <button className="icon-button" onClick={handleMessagesClick} title="Messages">
            <img src={MessageIcon} alt="Messages" className="button-icon message-icon" />
            {isLoggedIn && unreadMessagesCount > 0 && (
              <span className="badge">
                {unreadMessagesCount}
              </span>
            )}
          </button>
        </div>
        <button className="icon-button" onClick={handleProfileClick} title="View Profile">
          <img src={ProfileIcon} alt="Profile" className="button-icon profile-icon" />
        </button>

        {isLoggedIn ? (
          <button className="icon-button" onClick={handleLogout} title="Logout">
            <img src={LogoutIcon} alt="Logout" className="button-icon logout-icon" />
          </button>
        ) : (
          <button className="icon-button" onClick={handleLoginClick} title="Login">
            <img src={LoginIcon} alt="Login" className="button-icon login-icon" />
          </button>
        )}
      </div>
    </header>
  )
}

export default Header