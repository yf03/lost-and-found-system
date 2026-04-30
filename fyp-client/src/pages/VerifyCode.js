// fyp-client/src/pages/VerifyCode.js
import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { useParams, useNavigate } from 'react-router-dom'
import Header from '../components/Header'
import Footer from '../components/Footer'

const VerifyCode = () => {
  const { id, reportType } = useParams()
  const [report, setReport] = useState(null)
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [currentUserId, setCurrentUserId] = useState(localStorage.getItem('user_id'))
  const navigate = useNavigate()

  useEffect(() => {
    // Check if user is logged in
    if (!currentUserId) {
      navigate('/login')
      return
    }

    // Fetch report details - change to with-users endpoint
    const fetchReportDetails = async () => {
      try {
        // Use the with-users endpoint to get proper user information
        const res = await axios.get(`http://localhost:3001/reports/${id}/with-users`)
        setReport(res.data)

        // Update the ownership check to use the correct fields
        const isUploader = res.data.uploader_user_id === currentUserId

        // Check if the user is eligible to use this page based on the report type
        let shouldRedirect = false

        if (reportType === 'found') {
          // For found items, the owner should be claiming, not the uploader
          if (isUploader || (res.data.owner_user_id && res.data.owner_user_id !== currentUserId)) {
            shouldRedirect = true
          }
        } else if (reportType === 'lost') {
          // For lost items, the uploader should be claiming, not someone else
          if (!isUploader) {
            shouldRedirect = true
          }
        }

        // If report type doesn't match or not eligible, redirect
        if (res.data.report_type !== reportType || shouldRedirect) {
          navigate(`/report/${id}`)
          return
        }

        // If report is already marked as found/returned, redirect
        if (res.data.status === 'f') {
          navigate(`/report/${id}`)
        }
      } catch (err) {
        console.error("Error fetching report:", err)
        navigate('/reports')
      }
    }

    fetchReportDetails()
  }, [id, reportType, currentUserId, navigate])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (!code.trim()) {
      setError('Please enter a verification code')
      return
    }

    try {
      console.log('Verifying code:', {
        reportId: id,
        code: code.trim().toUpperCase(),
        userId: currentUserId
      })

      const response = await axios.post('http://localhost:3001/codes/verify', {
        reportId: id,
        code: code.trim().toUpperCase(),
        userId: currentUserId
      })

      setSuccess(response.data.message)

      // Update the local report state to reflect the backend change
      setReport(prev => ({
        ...prev,
        status: 'r'
      }))

      // Send notifications with all required parameters
      await axios.post('http://localhost:3001/notifications/item-claimed', {
        reportId: id, // Use the id from params, not reportId
        reportType: report.report_type,
        claimantId: currentUserId, // The user claiming the item
        reportUserId: report.uploader_user_id,
        itemName: report.item_name,
        finderId: report.finder_user_id || report.uploader_user_id // Use finder_user_id if available or fall back to uploader
      })

      // After 2 seconds, redirect to the report page
      setTimeout(() => {
        navigate(`/report/${id}`)
      }, 2000)

    } catch (err) {
      console.error('Error verifying code:', err)
      setError(err.response?.data?.message || 'Failed to verify code. Please try again.')
    }
  }

  if (!report) {
    return <p className="loading-text">Loading...</p>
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
      <div className="verify-code-container">
        <h1 className="verify-code-header">{reportType === 'found' ? 'Claim Item' : 'Return Item'}</h1>

        <div className="verify-item-details">
          <h3>{report.item_name}</h3>

          {report.image_url && (
            <img
              src={`http://localhost:3001/uploads/${report.image_url}`}
              alt="Report"
              className="verify-item-image"
            />
          )}
        </div>

        {reportType === 'found' && report.status === 'v' && (
          <div className="verify-info-panel">
            <h4>Important Information</h4>
            <p>To claim this item, please visit the admin office on campus level 3.</p>
            <p>The verification code can only be generated by an admin when you collect the item in person.</p>
            <p>Please bring your student/staff ID or Identity Card (for visitors) for verification purposes.</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="verification-form">
          <div className="form-group">
            <label htmlFor="code">
              {reportType === 'found' ? 'Claim' : 'Return'} Code:
            </label>
            <input
              type="text"
              id="code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Enter code here"
            />
          </div>

          {error && (
            <div className="verify-error-message">
              {error}
            </div>
          )}

          {success && (
            <div className="verify-success-message">
              {success}
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-verify"
          >
            Verify
          </button>

          <button
            type="button"
            onClick={() => navigate(`/report/${id}`)}
            className="btn btn-secondary btn-verify"
          >
            Cancel
          </button>
        </form>
      </div>
      <Footer />
    </div>
  )
}

export default VerifyCode