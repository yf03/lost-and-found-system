// fyp-client/src/pages/Login.js
import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import axios from 'axios'
import Header from '../components/Header'
import Footer from '../components/Footer'

const LoginPage = () => {
  const [loginType, setLoginType] = useState('user_id') // 'user_id' or 'email'
  const [user_id, setUser_id] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  // Switch between login types
  const toggleLoginType = () => {
    setLoginType(loginType === 'user_id' ? 'email' : 'user_id')
    setError('') // Clear any errors when switching
  }

  // handle login for both regular users and visitors
  const handleLogin = (e) => {
    e.preventDefault()
    setError('')

    // Client-side validation for empty fields
    if (loginType === 'user_id' && !user_id) {
      setError('User ID is required')
      return
    }

    if (loginType === 'email' && !email) {
      setError('Email is required')
      return
    }

    if (!password) {
      setError('Password is required')
      return
    }

    let loginData = {}

    if (loginType === 'user_id') {
      // Regular user login
      loginData = { user_id, password }
    } else {
      // Visitor login
      loginData = { email, password }
    }

    axios
      .post("http://localhost:3001/auth/login", loginData)
      .then((res) => {
        console.log("Login response:", res.data)

        if (typeof res.data === 'object' && res.data.message === "Login Successfully") {
          // For visitor login with email (returns object with user info)
          localStorage.setItem("user_id", res.data.user_id)
          navigate("/home")
        } else if (res.data === "Login Successfully") {
          // For regular login with user_id (returns string)
          localStorage.setItem("user_id", user_id)
          navigate("/home")
        }
      })
      .catch((err) => {
        console.error("Login error:", err)

        // Display appropriate error message
        if (err.response && err.response.data) {
          setError(err.response.data)
        } else {
          setError('Login failed. Please check your credentials and try again.')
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
      <div className="login-signup-container">
        <h2 className="login-signup-title">Login</h2>

        {error && (
          <div className="login-signup-error-message" style={{ color: 'red', marginBottom: '15px', fontWeight: 'bold' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleLogin}>
          {loginType === 'user_id' ? (
            <div className="form-group">
              <label>User ID:</label>
              <input
                type="text"
                value={user_id}
                onChange={(e) => setUser_id(e.target.value)}
                className="form-control"
                placeholder="Enter your User ID"

              />
            </div>
          ) : (
            <div className="form-group">
              <label>Email:</label>
              <input
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="form-control"
                placeholder="Enter your email"

              />
            </div>
          )}

          <div className="form-group">
            <label>Password:</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="form-control"
              placeholder="Enter your password"

            />
          </div>

          <div className="form-group">
            <button
              type="submit"
              className="btn btn-primary login-signup-button"
            // disabled={
            //   (loginType === 'user_id' && !user_id) ||
            //   (loginType === 'email' && !email) ||
            //   !password
            // }
            >
              Login
            </button>
          </div>

          <div className="switch-container">
            <button
              type="button"
              onClick={toggleLoginType}
              className="btn btn-outline switch-button"
            >
              {loginType === 'user_id' ? 'Switch to Email Login' : 'Switch to Username Login'}
            </button>
          </div>
        </form>

        <div className="signup-link-container">
          Don't have an account? <Link to="/signup" className="signup-login-link">Sign Up as Visitor</Link>
        </div>
      </div>
      <Footer />
    </div>
  )
}

export default LoginPage