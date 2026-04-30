// fyp-client/src/pages/Messages.js
import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import UserChats from '../components/UserChats'
import Header from '../components/Header'
import Footer from '../components/Footer'

const Messages = () => {
  const [currentUserId, setCurrentUserId] = useState(localStorage.getItem('user_id'))
  const navigate = useNavigate()

  useEffect(() => {
    console.log("Current user ID:", currentUserId)
    // Redirect to login if not logged in

    if (!currentUserId) {
      navigate('/login') // Redirect to login if not logged in
      return
    }
  }, [currentUserId, navigate])

  const handleBackHome = () => {
    navigate('/')
  }

  return (
    <div className="container">
      <Header
        isLoggedIn={localStorage.getItem('user_id')}
        handleCreateReport={() => navigate('/create-report')}
        handleMessagesClick={() => navigate('/messages')}
        handleProfileClick={() => navigate('/profile')}
        handleLogout={() => {
          localStorage.removeItem('user_id')
          navigate('/')
        }}
        handleLoginClick={() => navigate('/login')}
      />
      <div className="messages-page-container">
        <div className="messages-header-container">
          <h2 className="messages-page-title">Your Messages</h2>
          <button className="btn btn-primary back-button" onClick={handleBackHome}>Back to Home</button>
        </div>

        {currentUserId ? (
          <UserChats userId={currentUserId} />
        ) : (
          <p className="empty-message">Please log in to view your messages.</p>
        )}
      </div>
      <Footer />
    </div>
  )
}

export default Messages