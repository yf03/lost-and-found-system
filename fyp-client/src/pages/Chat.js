// fyp-client/src/pages/Chat.js
import React, { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import axios from 'axios'
import Header from '../components/Header'
import Footer from '../components/Footer'

const Chat = () => {
  const { reportId } = useParams()
  const navigate = useNavigate()
  const [report, setReport] = useState(null)
  const [messages, setMessages] = useState([])
  const [newMessage, setNewMessage] = useState('')
  const [currentUserId, setCurrentUserId] = useState(localStorage.getItem('user_id'))
  const [otherUser, setOtherUser] = useState(null)
  const messagesEndRef = useRef(null)
  const [loading, setLoading] = useState(true)

  // Scroll to bottom of messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  // Fetch report data and messages
  useEffect(() => {
    if (!currentUserId) {
      alert('You need to be logged in to use chat')
      navigate('/login')
      return
    }

    const fetchReportAndMessages = async () => {
      try {
        setLoading(true)
        // Fetch report data
        const reportRes = await axios.get(`http://localhost:3001/reports/${reportId}`)
        setReport(reportRes.data)

        // Check if trying to chat with your own report
        if (reportRes.data.user_id === currentUserId) {
          // If this is user's own report, we need to find who they're chatting with
          try {
            const messagesRes = await axios.get(`http://localhost:3001/chats/report/${reportId}/user/${currentUserId}`)
            if (messagesRes.data.length > 0) {
              const firstMessage = messagesRes.data[0]
              const otherUserName = firstMessage.sender_id === currentUserId ?
                firstMessage.receiver_name : firstMessage.sender_name
              setOtherUser(otherUserName)
              setMessages(messagesRes.data)
            } else {
              alert("No active conversation found for this report.")
              navigate(`/report/${reportId}`)
              return
            }
          } catch (err) {
            console.error('Error fetching messages:', err)
            alert("Could not load conversation.")
            navigate(`/report/${reportId}`)
            return
          }
        } else {
          // If this is someone else's report, just get the messages
          try {
            const messagesRes = await axios.get(`http://localhost:3001/chats/report/${reportId}/user/${currentUserId}`)
            setMessages(messagesRes.data)

            // Set other user (report owner's name)
            if (reportRes.data.user_name) {
              setOtherUser(reportRes.data.user_name)
            }
          } catch (err) {
            console.error('Error fetching messages:', err)
            // Instead of immediately redirecting, we can show an empty chat
            // This allows the user to start a conversation
            setMessages([])
          }
        }

        setLoading(false)
      } catch (err) {
        console.error('Error fetching data:', err)
        setLoading(false)
        alert("Error loading report data")
        navigate('/reports')
      }
    }

    fetchReportAndMessages()
  }, [reportId, currentUserId, navigate])

  // Scroll to bottom whenever messages update
  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Mark messages as read when the component mounts
  useEffect(() => {
    if (!currentUserId || !reportId || !messages.length) return

    // Find messages that are unread and not sent by current user
    const unreadMessages = messages.filter(
      msg => msg.sender_id !== currentUserId && msg.is_read === 0
    )

    // If there are unread messages, mark them as read
    if (unreadMessages.length > 0) {
      const markAsRead = async () => {
        try {
          await axios.put(`http://localhost:3001/chats/markAsRead`, {
            reportId,
            userId: currentUserId
          })
          // Update local message state to reflect read status
          setMessages(messages.map(msg => ({
            ...msg,
            is_read: msg.sender_id !== currentUserId ? 1 : msg.is_read
          })))
        } catch (err) {
          console.error('Error marking messages as read:', err)
        }
      }

      markAsRead()
    }
  }, [currentUserId, reportId, messages])

  // Handle sending a new message
  const handleSendMessage = async (e) => {
    e.preventDefault()

    if (!newMessage.trim()) return

    try {
      const res = await axios.post('http://localhost:3001/chats', {
        reportId,
        senderId: currentUserId,
        message: newMessage
      })

      // Add the new message to the chat
      setMessages(prev => [...prev, res.data])
      setNewMessage('')
    } catch (err) {
      console.error('Error sending message:', err)
      alert('Failed to send message: ' + (err.response?.data?.message || 'Unknown error'))
    }
  }

  // Poll for new messages every 5 seconds
  useEffect(() => {
    if (!currentUserId || !reportId) return

    const interval = setInterval(async () => {
      try {
        const res = await axios.get(`http://localhost:3001/chats/report/${reportId}/user/${currentUserId}`)
        // Compare array lengths instead of full stringify to avoid excessive re-renders
        if (res.data.length !== messages.length) {
          setMessages(res.data)
        } else if (res.data.length > 0 && messages.length > 0) {
          // Check if the latest message is different
          const latestNew = res.data[res.data.length - 1]
          const latestCurrent = messages[messages.length - 1]
          if (latestNew.id !== latestCurrent.id) {
            setMessages(res.data)
          }
        }
      } catch (err) {
        console.error('Error polling messages:', err)
      }
    }, 5000)

    return () => clearInterval(interval)
  }, [reportId, currentUserId, messages])

  // Format date for messages
  const formatMessageDate = (dateString) => {
    const date = new Date(dateString)
    return `${date.toLocaleDateString()} ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
  }

  return (
    <div className='container'>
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
      <div className="chat-container">
        {loading ? (
          <p className="loading-text">Loading chat...</p>
        ) : (
          <>
            {report && (
              <div className="chat-header">
                <h2>
                  {report.user_id === currentUserId
                    ? `Chat about: ${report.item_name} with ${otherUser || 'User'}`
                    : `${report.report_type === 'found' ? 'Contact Finder' : 'Contact Owner'}: ${report.item_name}`
                  }
                </h2>
                <div className="chat-navigation">
                  <button className="chat-button" onClick={() => navigate(`/report/${reportId}`)}>View Report</button>
                  <button className="chat-button" onClick={() => navigate('/messages')}>All Messages</button>
                </div>
              </div>
            )}

            <div className="chat-messages-container">
              {messages.length === 0 ? (
                <p className="empty-messages">
                  No messages yet. Start the conversation!
                </p>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`message ${msg.sender_id === currentUserId ? 'message-sent' : 'message-received'}`}
                  >
                    <p className="message-text">{msg.message}</p>
                    <span className="message-time">
                      {formatMessageDate(msg.sent_at)}
                    </span>
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>

            <form
              onSubmit={handleSendMessage}
              className="chat-form"
            >
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type your message..."
                className="chat-input"
              />
              <button
                type="submit"
                className="send-button"
              >
                ➤
              </button>
            </form>
          </>
        )}
      </div>
      <Footer />
    </div>
  )
}

export default Chat