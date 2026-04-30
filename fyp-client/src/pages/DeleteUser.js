// fyp-client/src/pages/DeleteUser.js
import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { useParams, useNavigate } from 'react-router-dom'
import Header from '../components/Header'
import Footer from '../components/Footer'

const DeleteUser = () => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  const { user_id } = useParams()
  const navigate = useNavigate()

  // Check if current user is admin
  const currentUserId = localStorage.getItem('user_id')
  const isAdmin = currentUserId && currentUserId.startsWith('admin')

  useEffect(() => {
    // Redirect if not admin
    if (!isAdmin) {
      navigate('/login')
      return
    }

    // Fetch the user data
    axios.get(`http://localhost:3001/users/${user_id}`)
      .then(res => {
        setUser(res.data)
        setLoading(false)
      })
      .catch(err => {
        console.error("Error fetching user:", err)
        setError('Failed to load user information')
        setLoading(false)
      })
  }, [user_id, navigate, isAdmin])

  const handleDeleteUser = async () => {
    try {
      await axios.delete(`http://localhost:3001/users/${user_id}`)
      setConfirmDelete(false)
      navigate('/view-all-users', { state: { message: 'User deleted successfully' } })
    } catch (err) {
      console.error("Error deleting user:", err)
      setError('Failed to delete user')
    }
  }

  if (loading) return <p>Loading user information...</p>
  if (!user) return <p>User not found</p>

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

      <div className="delete-user-container">
        <h2>Delete User</h2>

        {error && <div className="error-message">{error}</div>}

        <div className="user-info-card">
          <h3>{user.name}</h3>
          <p><strong>User ID:</strong> {user.user_id}</p>
          <p><strong>Email:</strong> {user.email}</p>
          <p><strong>Created At:</strong> {new Date(user.created_at).toLocaleString()}</p>
        </div>

        {!confirmDelete ? (
          <div className="confirmation-box">
            <p className="warning-text">Are you sure you want to delete this user? This action cannot be undone.</p>
            <div className="form-buttons">
              <button
                className="btn btn-danger"
                onClick={() => setConfirmDelete(true)}
              >
                Delete User
              </button>
              <button
                className="btn btn-outline"
                onClick={() => navigate('/view-all-users')}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="final-confirmation">
            <p className="critical-warning">Final confirmation: Deleting user "{user.name}" with ID {user.user_id}</p>
            <div className="form-buttons">
              <button
                className="btn btn-critical"
                onClick={handleDeleteUser}
              >
                Confirm Delete
              </button>
              <button
                className="btn btn-outline"
                onClick={() => setConfirmDelete(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      <Footer />
    </div>
  )
}

export default DeleteUser