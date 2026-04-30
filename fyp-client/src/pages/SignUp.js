// fyp-client/src/pages/SignUp.js
import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import axios from 'axios'
import Header from '../components/Header'
import Footer from '../components/Footer'

const SignUpPage = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const handleSignUp = (e) => {
    e.preventDefault()
    setError('')
    console.log(email, ",", password)

    // Basic validation - first check for empty fields
    if (!email || !password) {
      setError('Email and password are required')
      return
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      setError('Please enter a valid email address')
      return
    }

    // Password validation - at least 6 characters
    if (password.length < 6) {
      setError('Password must be at least 6 characters long')
      return
    }

    // Confirm password validation
    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    // Send registration request
    axios
      .post("http://localhost:3001/auth/register", { email, password })
      .then((res) => {
        console.log("Registration response:", res.data)
        alert(`Registration successful! Your visitor ID is: ${res.data.user_id}`)

        // Save user info to localStorage
        localStorage.setItem("user_id", res.data.user_id)

        // Redirect to home page
        navigate("/home")
      })
      .catch((err) => {
        console.error("Registration error:", err)

        // Display appropriate error message
        if (err.response && err.response.data) {
          setError(err.response.data.message || err.response.data)
        } else {
          setError('Registration failed. Please try again.')
        }
      })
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
      <div className='login-signup-container'>
        <h2 className="login-signup-title">Visitor Sign Up</h2>

        {error && (
          <div className="login-signup-error-message" style={{ color: 'red', marginBottom: '15px' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSignUp}>
          <div className="form-group">
            <label>Email:</label>
            <input
              type="text"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="form-control"
              placeholder="Enter your email"
            // required
            />
          </div>

          <div className="form-group">
            <label>Password:</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="form-control"
              placeholder="Enter password (min 6 characters)"
            // required
            />
          </div>

          <div className="form-group">
            <label>Confirm Password:</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="form-control"
              placeholder="Confirm your password"
            // required
            />
          </div>

          <div className="form-group">
            <button
              type="submit" className="btn btn-primary login-signup-button">
              Sign Up
            </button>
          </div>
        </form>

        <div className="signup-link-container">
          Already have an account? <Link to="/login" className="signup-login-link">Log In</Link>
        </div>
      </div>
      <Footer />
    </div>
  )
}

export default SignUpPage