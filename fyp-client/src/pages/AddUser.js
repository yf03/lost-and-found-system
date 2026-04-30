// fyp-client/src/pages/AddUser.js
import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import Header from '../components/Header'
import Footer from '../components/Footer'

const AddUser = () => {
  const [user, setUser] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: '' // Instead of directly setting user_id, we'll set a role
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const navigate = useNavigate()

  // Check if current user is admin
  const currentUserId = localStorage.getItem('user_id')
  const isAdmin = currentUserId && currentUserId.startsWith('admin')

  useEffect(() => {
    // Redirect if not admin
    if (!isAdmin) {
      navigate('/login')
    }
  }, [navigate, isAdmin])

  const handleChange = (e) => {
    setUser({
      ...user,
      [e.target.name]: e.target.value
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    // Reset error and success states
    setError('')
    setSuccess('')

    try {
      setLoading(true)
      // Validate form
      if (!user.name || !user.email || !user.role || !user.password) {
        setError('All fields are required')
        return
      }

      // Validate passwords match
      if (user.password !== user.confirmPassword) {
        setError('Passwords do not match')
        return
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(user.email)) {
        setError('Please enter a valid email address')
        return
      }

      // First, get the next available user ID for the selected role
      console.log('Fetching next user ID for role:', user.role)
      const roleResponse = await axios.get(`http://localhost:3001/users/next-id/${user.role}`)
      const nextUserId = roleResponse.data.nextId
      console.log('Next user ID:', nextUserId)

      // Create user object without confirmPassword field
      const { confirmPassword, role, ...userData } = user

      // Add the auto-generated user_id
      userData.user_id = nextUserId

      console.log('Sending user data:', userData)

      // Send the request to create the user
      const response = await axios.post('http://localhost:3001/users', userData)
      console.log('User created:', response.data)

      setSuccess(`User created successfully with ID: ${response.data.user_id}`)

      // Clear form
      setUser({
        name: '',
        email: '',
        password: '',
        confirmPassword: '',
        role: ''
      })

      // Redirect after delay
      setTimeout(() => {
        navigate('/view-all-users')
      }, 2000)
    } catch (err) {
      console.error("Error creating user:", err)

      // Handle specific errors
      if (err.response) {
        console.error("Server responded with error:", err.response.data)
        setError(err.response.data.error || 'Server error. Please try again.')
      } else if (err.request) {
        console.error("No response from server:", err.request)
        setError('No response from server. Please check your connection.')
      } else {
        console.error("Error setting up request:", err.message)
        setError(`Error: ${err.message}`)
      }
    } finally {
      setLoading(false)
    }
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

      <div className="add-user-container">
        <h2>Add New User</h2>

        {error && <div className="error-message">{error}</div>}
        {success && <div className="success-message">{success}</div>}

        <form onSubmit={handleSubmit} className="add-user-form">
          <div className="form-group">
            <label htmlFor="name">Full Name</label>
            <input
              type="text"
              id="name"
              name="name"
              value={user.name}
              onChange={handleChange}
              placeholder="Enter full name"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              type="email"
              id="email"
              name="email"
              value={user.email}
              onChange={handleChange}
              placeholder="Enter email address"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="role">User Role</label>
            <select
              id="role"
              name="role"
              value={user.role}
              onChange={handleChange}
              required
            >
              <option value="">Select a role</option>
              <option value="stu">Student</option>
              <option value="stf">Staff</option>
              <option value="lec">Lecturer</option>
              <option value="visitor">Visitor</option>
              <option value="admin">Admin</option>
            </select>
            <p className="field-note">
              User ID will be automatically generated based on the selected role
            </p>
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              name="password"
              value={user.password}
              onChange={handleChange}
              placeholder="Enter password"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="confirmPassword">Confirm Password</label>
            <input
              type="password"
              id="confirmPassword"
              name="confirmPassword"
              value={user.confirmPassword}
              onChange={handleChange}
              placeholder="Confirm password"
              required
            />
          </div>

          <div className="form-buttons">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? 'Creating...' : 'Create User'}
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => navigate('/view-all-users')}
              disabled={loading}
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

export default AddUser