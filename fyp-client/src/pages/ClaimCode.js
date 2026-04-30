import React, { useEffect, useState, useCallback } from 'react'
import axios from 'axios'
import { useParams, useNavigate, Link } from 'react-router-dom'
import Header from '../components/Header'
import Footer from '../components/Footer'

const ClaimCode = () => {
  const { reportId } = useParams()
  const [report, setReport] = useState(null)
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [isExpired, setIsExpired] = useState(false)
  const [timeRemaining, setTimeRemaining] = useState(null)
  const [currentUserId, setCurrentUserId] = useState(localStorage.getItem('user_id'))
  const navigate = useNavigate()

  // Create a memoized function to fetch report details
  const fetchReportDetails = useCallback(async () => {
    try {
      setLoading(true)

      // Fetch report details
      const reportRes = await axios.get(`http://localhost:3001/reports/${reportId}/with-users`)
      setReport(reportRes.data)

      // Check if the user should have access to this claim code
      const isAuthorizedUser = reportRes.data.report_type === 'found'
        ? reportRes.data.owner_user_id === currentUserId
        : reportRes.data.uploader_user_id === currentUserId

      if (!isAuthorizedUser) {
        setError('You are not authorized to view this claim code')
        setLoading(false)
        return
      }

      // Fetch the code from the server using a secure endpoint
      try {
        const codeRes = await axios.get(`http://localhost:3001/codes/get-code/${reportId}/${currentUserId}`)

        if (codeRes.data && codeRes.data.code) {
          setCode(codeRes.data.code) // Set the code in state

          // Set expiration information
          if (codeRes.data.expires_in) {
            // Store total seconds remaining
            setTimeRemaining(codeRes.data.expires_in.total_seconds)
            // Check if time remaining is very low (less than 1 second)
            setIsExpired(codeRes.data.expires_in.total_seconds <= 0)
          }
        } else {
          setIsExpired(true)
          setError('No active claim code found or code has expired')
        }
      } catch (codeErr) {
        console.error("Error fetching claim code:", codeErr)
        setIsExpired(true)
        if (codeErr.response && codeErr.response.status === 404) {
          setError('No active claim code found or code has expired')
        } else {
          setError('Failed to load claim code')
        }
      }

      setLoading(false)
    } catch (err) {
      console.error("Error fetching report data:", err)
      setError('Failed to load report details')
      setLoading(false)
    }
  }, [reportId, currentUserId])

  useEffect(() => {
    console.log("Report ID:", reportId)

    // Check if user is logged in
    if (!currentUserId) {
      navigate('/login')
      return
    }

    fetchReportDetails()
  }, [reportId, currentUserId, navigate, fetchReportDetails])

  // Set up countdown timer
  useEffect(() => {
    // Skip if no time remaining or already expired
    if (timeRemaining === null || timeRemaining <= 0) {
      return
    }

    // Set up interval to count down
    const timerInterval = setInterval(() => {
      setTimeRemaining(prevTime => {
        // If time is up, clear interval and set expired
        if (prevTime <= 1) {
          clearInterval(timerInterval)
          setIsExpired(true)
          return 0
        }
        return prevTime - 1
      })
    }, 1000)

    // Clean up interval on unmount
    return () => clearInterval(timerInterval)
  }, [timeRemaining])

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return null
    const date = new Date(dateString)
    return `${date.getMonth() + 1}/${date.getDate()}/${date.getFullYear()} ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`
  }

  // Get category name
  const getCategoryName = (categoryCode) => {
    const categoryMap = {
      ele: 'Electronics',
      idk: 'Personal Identification & Keys',
      pac: 'Personal Accessories',
      bgw: 'Bags & Wallets',
      dcm: 'Documents',
      oth: 'Other'
    }
    return categoryMap[categoryCode] || categoryCode
  }

  // Format time remaining for display
  const formatTimeRemaining = () => {
    if (timeRemaining === null) return 'Loading...'
    if (timeRemaining <= 0) return '0:00'

    const minutes = Math.floor(timeRemaining / 60)
    const seconds = timeRemaining % 60
    return `${minutes}:${seconds.toString().padStart(2, '0')}`
  }

  if (loading) {
    return <p className="loading-verify-message">Loading...</p>
  }

  if (error && !report) {
    return (
      <div className="verify-error-container">
        <h2>Error</h2>
        <p>{error}</p>
        <button className="verify-back-button" onClick={() => navigate('/reports')}>
          Back to Reports
        </button>
      </div>
    )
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
      <div className="claim-code-container">
        <h1>Your Claim Code</h1>

        <div className="claim-code-display-section">
          {isExpired ? (
            <div className="claim-code-expired">
              <div className="expired-icon">
                <i className="fas fa-exclamation-triangle"></i>
              </div>
              <h3>Code Expired</h3>
              <p>Your verification code has expired or is no longer valid.</p>
              <p>Please visit the admin office for generating a new code.</p>
            </div>
          ) : (
            <>
              <div className="claim-code-display">
                {code}
                <div className="code-expiration">
                  Expires in: {formatTimeRemaining()}
                </div>
              </div>
            </>
          )}

          <div className="verify-instructions-section">
            <h3>Important Instructions</h3>
            <ul className="verify-instructions-list">
              <li>This claim code was generated when you visited the admin office in person.</li>
              <li>The code is valid for 15 minutes only.</li>
              <li>Please <strong>do not share</strong> this code with anyone else.</li>
              <li>After entering this code, the report status will be changed to 'Returned' and cannot be modified.</li>
              {isExpired && (
                <li className="expired-instruction">
                  <strong>Your code has expired. Please ask for admin to generate a new code.</strong>
                </li>
              )}
            </ul>
          </div>

          <div className="verify-button-container">
            {isExpired ? (
              <button className="btn btn-secondary verify-button-disabled" disabled>
                Verification Unavailable
              </button>
            ) : (
              <Link
                to={`/verify-code/${reportId}/${report?.report_type}`}
                className="btn btn-primary verify-button"
              >
                Go to Verification Page
              </Link>
            )}
          </div>
        </div>

        {report && (
          <div className="item-to-verify-section">
            <h3>Item Details</h3>
            <table className="item-to-verify-table">
              <tbody>
                {report.image_url && (
                  <tr>
                    <td colSpan="2">
                      <div className='verify-img-container'>
                        <img
                          src={`http://localhost:3001/uploads/${report.image_url}`}
                          alt="Report" className="item-to-verify-image"
                        />
                      </div>
                    </td>
                  </tr>
                )}
                <tr>
                  <td>Item Name:</td>
                  <td>{report.item_name}</td>
                </tr>
                {report.category && (
                  <tr>
                    <td>Category:</td>
                    <td>{getCategoryName(report.category)}</td>
                  </tr>
                )}
                {report.description && (
                  <tr>
                    <td>Description:</td>
                    <td>{report.description}</td>
                  </tr>
                )}
                <tr>
                  <td>Report Type:</td>
                  <td>
                    {report.report_type === 'found' ? 'Found Item' : 'Lost Item'}
                  </td>
                </tr>
                <tr>
                  <td>Report Date:</td>
                  <td>{formatDate(report.upload_date)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        <button
          onClick={() => navigate(`/report/${reportId}`)}
          className="btn btn-secondary verify-back-button"
        >
          View Full Report
        </button>
      </div>
      <Footer />
    </div>
  )
}

export default ClaimCode