// fyp-client/src/pages/EditUser.js
import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { useParams, useNavigate } from 'react-router-dom'
import Header from '../components/Header'
import Footer from '../components/Footer'

const EditUser = () => {
  const [user, setUser] = useState({
    name: '',
    email: '',
    user_id: ''
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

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

  const handleChange = (e) => {
    setUser({
      ...user,
      [e.target.name]: e.target.value
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      await axios.put(`http://localhost:3001/users/${user_id}`, user)
      setSuccess('User information updated successfully')
      setTimeout(() => {
        navigate('/view-all-users')
      }, 2000)
    } catch (err) {
      console.error("Error updating user:", err)
      setError('Failed to update user information')
    }
  }

  if (loading) return <p>Loading user information...</p>

  return (
    <div className="container">
      <Header />

      <div className="edit-user-container">
        <h2>Edit User Information</h2>

        {error && <div className="error-message">{error}</div>}
        {success && <div className="success-message">{success}</div>}

        <form onSubmit={handleSubmit} className="edit-user-form">
          <div className="form-group">
            <label htmlFor="name">Name</label>
            <input
              type="text"
              id="name"
              name="name"
              value={user.name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              name="email"
              value={user.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="user_id">User ID</label>
            <input
              type="text"
              id="user_id"
              name="user_id"
              value={user.user_id}
              onChange={handleChange}
              required
              disabled
            />
            <p className="field-note">User ID cannot be changed</p>
          </div>

          <div className="form-buttons">
            <button type="submit" className="btn btn-primary">Update User</button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => navigate('/view-all-users')}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>

      <Footer />
    </div>
  )
}

export default EditUser