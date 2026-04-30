// fyp-client/src/pages/Home.js
import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import Header from '../components/Header'
import Footer from '../components/Footer'
import "../main.css"
import WelcomeImg from '../assets/images/welcome-illustration.png'

const HomePage = () => {
  const [latestReports, setLatestReports] = useState([])
  const [latestUsers, setLatestUsers] = useState([])
  const [message, setMessage] = useState('')
  const navigate = useNavigate()

  const currentUserId = localStorage.getItem('user_id')

  // Check if the user is an admin
  const isAdmin = currentUserId && currentUserId.startsWith('admin')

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

  useEffect(() => {
    // Fetch the latest 3 reports
    const fetchLatestReports = async () => {
      try {
        const res = await axios.get('http://localhost:3001/reports/latest')
        setLatestReports(res.data)
      } catch (err) {
        console.error(err)
        setMessage('An error occurred while fetching latest reports.')
      }
    }
    fetchLatestReports()

    if (isAdmin) {
      // Fetch the latest 5 users if the user is an admin
      const fetchLatestUsers = async () => {
        try {
          const res = await axios.get('http://localhost:3001/users/latest')
          setLatestUsers(res.data)
        } catch (err) {
          console.error(err)
          setMessage('An error occurred while fetching latest users.')
        }
      }
      fetchLatestUsers()
    }
  }, [isAdmin])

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

      <main className="main-content">
        <div className='hero-section'>
          <span className='hero-image'>
            <img src={WelcomeImg} alt="welcomeImg" />
          </span>
          <div className='hero-content'>
            <div>
              <p className='hero-title'>Welcome to FoundIt</p>
              <p className='hero-subtitle'>Lost something? Found something?<br />Report it here</p>
            </div>
            <div>
              <button className='btn btn-primary' onClick={() => navigate('/create-report')}>
                Submit A Report
              </button>
            </div>
          </div>
        </div>

        {/* Latest Reports Section */}
        <div className="latest-reports-section">
          <h3 className='latest-section-title'>Recent Submitted Reports</h3>

          {/* Button aligned to the right */}
          <div className="view-reports-button-container">
            <button className="view-all-reports-btn" onClick={() => navigate('/reports')}>
              View All Reports
            </button>
          </div>
          <div className="latest-reports">
            {latestReports.length > 0 ? (
              latestReports.map((report) => (
                <div
                  className="report-card"
                  key={report.id}
                  onClick={() => navigate(`/report/${report.id}`)} // Make the entire block clickable
                >
                  <div className="card-body">
                    {report.image_url ? (
                      <div className="card-image">
                        <img
                          src={`http://localhost:3001/uploads/${report.image_url}`}
                          alt="Report"
                        />
                      </div>
                    ) : (
                      <div className="no-image-message">
                        <p>No image available</p>
                      </div> // Message when no image is available
                    )}
                    <div className="card-content">
                      <h4 className="card-title">{report.item_name}</h4>
                      <p><strong>Category:</strong> {getCategoryName(report.category)}</p>
                      <p>
                        <strong>Status:</strong>
                        <span className={`status-badge status-${report.status === 'p' ? 'pending' : report.status === 'f' ? 'found' : report.status === 'm' ? 'missing' : report.status === 'v' ? 'approved' : 'returned'}`} >
                          {getStatusName(report.status)}
                        </span>
                      </p>
                      <p><strong>Report Type:</strong> {report.report_type === 'lost' ? 'Lost' : 'Found'}</p> {/* Added Report Type */}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p>No latest reports available.</p>
            )}
          </div>
        </div>

        {/* Latest Users Section (only visible to admins) */}
        {isAdmin && (
          <div className="latest-users-section">
            <h3 className="latest-section-title">Latest Joined Users</h3>
            <div className="view-reports-button-container">
              <button
                className="view-all-reports-btn"
                onClick={() => navigate('/view-all-users')}
              >
                View All Users
              </button>
            </div>
            <div className="latest-users">
              {latestUsers.length > 0 ? (
                latestUsers.map((user) => (
                  <div className="user-card" key={user.user_id} onClick={() => navigate(`/profile/${user.user_id}`)}>
                    <div className="user-card-body">
                      <h4 className="user-name">{user.name}</h4>
                      <p><strong>Email:</strong> {user.email}</p>
                      <p><strong>Joined on:</strong> {new Date(user.registration_date).toLocaleDateString()}</p>
                    </div>
                  </div>
                ))
              ) : (
                <p>No new users available.</p>
              )}
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  )
}

export default HomePage
