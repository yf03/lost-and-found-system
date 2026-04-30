// fyp-client/src/pages/Profile.js
import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { Link, useParams } from 'react-router-dom'
import { useNavigate } from 'react-router-dom'
import Header from '../components/Header'
import Footer from '../components/Footer'

const Profile = () => {
  const [user, setUser] = useState(null)
  const [reports, setReports] = useState([])
  const navigate = useNavigate()

  // Get userId from URL params or fallback to the logged-in user's ID
  const { user_id } = useParams() // Get user_id from URL if available
  const currentUserId = localStorage.getItem('user_id')
  const profileUserId = user_id || currentUserId

  // Check if the logged-in user is an admin
  const isAdmin = currentUserId && currentUserId.startsWith('admin')

  const statusMap = {
    p: 'Pending',
    f: 'Found',
    m: 'Missing',
    v: 'Approved',
    r: 'Returned'
  }

  const getStatusName = (statusCode) => {
    return statusMap[statusCode] || statusCode
  }

  const categoryMap = {
    ele: 'Electronics',
    idk: 'Personal Identification & Keys',
    pac: 'Personal Accessories',
    bgw: 'Bags & Wallets',
    dcm: 'Documents',
    oth: 'Other'
  }

  const getCategoryName = (categoryCode) => {
    return categoryMap[categoryCode] || categoryCode
  }

  // Function to determine user role based on user_id prefix
  const getUserRole = (user_id) => {
    if (user_id.startsWith('stu')) return 'Student'
    if (user_id.startsWith('stf')) return 'Staff'
    if (user_id.startsWith('lec')) return 'Lecturer'
    if (user_id.startsWith('visitor')) return 'Visitor'
    if (user_id.startsWith('admin')) return 'Admin'
    return 'Unknown'
  }

  useEffect(() => {
    if (!currentUserId) {
      navigate('/login') // Redirect to login if not logged in
      return
    }

    // Fetch user information
    axios
      .get(`http://localhost:3001/users/${profileUserId}`)
      .then((res) => setUser(res.data))
      .catch((err) => console.error(err))

    // Fetch user reports
    axios
      .get(`http://localhost:3001/reports/user/${profileUserId}`)
      .then((res) => setReports(res.data))
      .catch((err) => console.error(err))
  }, [profileUserId, navigate])

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    return `${date.toLocaleDateString()} ${date.toLocaleTimeString()}`
  }

  if (!user) return <p>Loading profile...</p>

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

      <div className="profile-page">
        <div className="profile-info-block">
          <h2>{user.name}</h2>
          <p><strong>User ID:</strong> {user.user_id}</p>
          <p><strong>Role:</strong> {getUserRole(user.user_id)}</p>
          <p><strong>Email:</strong> {user.email}</p>
        </div>

        <div className="profile-reports-section">
          <h3>Submitted Reports</h3>
          {reports.length === 0 ? (
            <p>No reports submitted.</p>
          ) : (
            <div className="profile-reports-list">
              {reports.map((report) => (
                <Link key={report.id} to={`/report/${report.id}`} className="report-card-link">
                  <div className="profile-report-card">
                    <h4>{report.item_name}</h4>
                    <p><strong>Category:</strong> {getCategoryName(report.category)}</p>
                    <p>
                      <strong>Status:</strong>
                      <span className={`status-badge status-${getStatusName(report.status).toLowerCase().replace(' ', '-')}`}>
                        {getStatusName(report.status)}
                      </span>
                    </p>
                    <p><strong>Last Updated:</strong> {formatDate(report.last_updated)}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Admin can navigate to the "View All Users" page */}
        {isAdmin && (
          <div className="admin-action">
            <button onClick={() => navigate('/view-all-users')} className="btn btn-outline">
              Back to All Users
            </button>
          </div>
        )}
      </div>

      <Footer />
    </div>
  )
}

export default Profile
