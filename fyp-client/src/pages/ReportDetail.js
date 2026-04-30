// fyp-client/src/pages/ReportDetail.js
import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { useParams, useNavigate } from 'react-router-dom'
import Header from '../components/Header'
import Footer from '../components/Footer'

const ReportDetail = () => {
  const { id } = useParams()
  const [report, setReport] = useState(null)
  const [currentUserId, setCurrentUserId] = useState(localStorage.getItem('user_id'))
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false)
  const [similarReports, setSimilarReports] = useState([])
  const [showSimilarReports, setShowSimilarReports] = useState(false)
  const [loadingSimilarReports, setLoadingSimilarReports] = useState(false)
  const [noSimilarReports, setNoSimilarReports] = useState(false)
  const [showOwnerFinderModal, setShowOwnerFinderModal] = useState(false)
  const [claimantId, setClaimantId] = useState('')
  const [zoomLevel, setZoomLevel] = useState(1)
  const [modalOpen, setModalOpen] = useState(false)
  const [modalImage, setModalImage] = useState('')
  const [confirmAcknowledgements, setConfirmAcknowledgements] = useState({
    statusChange: false,
    recordUserInfo: false,
    adminReview: false
  })
  const [validationError, setValidationError] = useState('')
  const [generatedCode, setGeneratedCode] = useState("")
  const [showApproveModal, setShowApproveModal] = useState(false)
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [showClaimCodeModal, setShowClaimCodeModal] = useState(false)
  const [codeGeneratedMessage, setCodeGeneratedMessage] = useState('')
  const navigate = useNavigate()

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
    // Reset states when the report ID changes
    setReport(null)
    setSimilarReports([])
    setShowSimilarReports(false)
    setNoSimilarReports(false)
    setGeneratedCode("")

    const fetchReportDetails = async () => {
      try {
        // Update the endpoint to include user information
        const res = await axios.get(`http://localhost:3001/reports/${id}/with-users`)
        setReport(res.data)
      } catch (err) {
        console.log(err)
      }
    }
    fetchReportDetails()
  }, [id])  // Re-run when 'id' changes

  // Format date to "M/D/YYYY HH:mm"
  const formatDate = (dateString) => {
    if (!dateString) return null
    const date = new Date(dateString)
    return `${date.getMonth() + 1}/${date.getDate()}/${date.getFullYear()} ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`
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

  // Function to handle image click
  const handleImageClick = (imageUrl) => {
    setModalImage(imageUrl)
    setModalOpen(true)
    setZoomLevel(1) // Reset zoom level when opening modal
  }

  // Function to close modal
  const closeModal = () => {
    setModalOpen(false)
    setModalImage('')
    setZoomLevel(1)
  }

  // Function to handle zoom in/out
  const handleZoom = (direction) => {
    if (direction === 'in' && zoomLevel < 3) {
      setZoomLevel(prev => prev + 0.25)
    } else if (direction === 'out' && zoomLevel > 0.5) {
      setZoomLevel(prev => prev - 0.25)
    } else if (direction === 'reset') {
      setZoomLevel(1)
    }
  }

  const handleFindSimilar = async () => {
    // console.log("finding similar...")
    if (!report.image_url) {
      console.log("No image available to search for similar reports")
      return
    }

    // Set loading state to true
    setLoadingSimilarReports(true)
    setNoSimilarReports(false)

    try {
      const res = await axios.post('http://localhost:3001/reports/find-similar', {
        imagePath: report.image_url,
        currentReportId: report.id  // Pass the current report ID
      })

      // Filter reports to only show those with similarity > 0.1 and status not 'f' (found)
      const filteredReports = res.data.filter(item => {
        const similarityScore = 1 - item.distance
        return similarityScore > 0.1 && item.status !== 'f'
      })

      if (res.data.length === 0) {
        setNoSimilarReports(true)  // Set no similar reports found
      } else {
        setSimilarReports(filteredReports)
        setShowSimilarReports(true)  // Show the similar reports section
      }
    } catch (err) {
      console.error("Error:", err)
      // console.log("failed...")
    } finally {
      setLoadingSimilarReports(false)  // Reset loading state
    }
  }

  const handleEdit = () => {
    navigate(`/edit-report/${id}`)
  }

  const handleDeleteClick = () => {
    setShowDeleteConfirmation(true) // Show the confirmation prompt
  }

  const handleConfirmDelete = async () => {
    try {
      await axios.delete(`http://localhost:3001/reports/${id}`)
      navigate('/reports')  // Redirect to reports page
    } catch (err) {
      console.log('Error deleting report:', err)
    }
  }

  const handleCancelDelete = () => {
    setShowDeleteConfirmation(false) // Close the confirmation prompt without deleting
  }

  // Handle contact owner/finder button click
  const handleContactClick = () => {
    if (!currentUserId) {
      alert("You need to log in to contact the uploader")
      navigate('/login')
      return
    }

    // Don't allow contacting your own reports
    if (report.uploader_user_id === currentUserId) {
      alert("This is your own report")
      return
    }

    navigate(`/chat/${id}`)
  }

  const handleOwnerFinderConfirm = async () => {
    // Reset validation error first
    setValidationError('')

    // Check if user entered a valid ID
    if (!claimantId.trim()) {
      setValidationError('Please enter a valid user ID')
      return
    }

    // Check if user is entering their own ID
    if (claimantId === currentUserId) {
      setValidationError('You cannot enter your own user ID')
      return
    }

    // Check if all required acknowledgements are confirmed
    const isFoundReport = report.report_type === 'found'
    const allAcknowledged = confirmAcknowledgements.statusChange &&
      confirmAcknowledgements.recordUserInfo &&
      (!isFoundReport || confirmAcknowledgements.adminReview)

    if (!allAcknowledged) {
      setValidationError('Please confirm all acknowledgements')
      return
    }

    try {
      // First, verify if the user ID exists and get the internal ID
      const verifyRes = await axios.get(`http://localhost:3001/users/verify/${claimantId}`)

      if (!verifyRes.data.exists) {
        setValidationError('User ID not found in the system. Please check and try again.')
        return
      }

      // Update the report with the claimant internal ID (not uploader_user_id)
      const updateRes = await axios.put(`http://localhost:3001/reports/${id}/claimant`, {
        claimantId: verifyRes.data.id, // Use the internal ID
        reportType: report.report_type,
        updatedBy: currentUserId
      })

      // Send notifications to both users and admin
      try {
        await axios.post('http://localhost:3001/notifications/report-claimed', {
          reportId: id,
          reportType: report.report_type,
          claimantId: claimantId,
          reportUserId: report.uploader_user_id,
          itemName: report.item_name
        })
      } catch (notifErr) {
        console.error('Error sending notifications:', notifErr)
      }

      // Close the modal and reset states
      setShowOwnerFinderModal(false)
      setClaimantId('')
      setConfirmAcknowledgements({
        statusChange: false,
        recordUserInfo: false,
        adminReview: false
      })
      setValidationError('')

      // Refresh report data with user information
      const res = await axios.get(`http://localhost:3001/reports/${id}/with-users`)
      setReport(res.data)

    } catch (err) {
      console.error('Error updating report:', err)
      setValidationError('An error occurred while processing your request. Please try again.')
    }
  }

  const handleApproveReport = async () => {
    try {
      // Change status to 'v' (Returned)
      await axios.put(`http://localhost:3001/reports/${id}/status`, {
        status: 'v',
        updatedBy: currentUserId
      })

      // Send notifications for approval
      await axios.post('http://localhost:3001/notifications/report-status-change', {
        reportId: id,
        reportType: report.report_type,
        reportStatus: 'approved',
        claimantId: report.claimant_id,
        reportUserId: report.uploader_user_id,
        itemName: report.item_name
      })

      // Close modal and refresh report data
      setShowApproveModal(false)

      // Refresh report data
      const res = await axios.get(`http://localhost:3001/reports/${id}`)
      setReport(res.data)

    } catch (err) {
      console.error('Error approving report:', err)
      alert('Failed to approve report. Please try again.')
    }
  }

  const handleRejectReport = async () => {
    try {
      // Set status based on report type
      const newStatus = report.report_type === 'found' ? 'p' : 'm'

      await axios.put(`http://localhost:3001/reports/${id}/status`, {
        status: newStatus,
        updatedBy: currentUserId
      })

      // Send notifications for rejection
      await axios.post('http://localhost:3001/notifications/report-status-change', {
        reportId: id,
        reportType: report.report_type,
        reportStatus: 'rejected',
        claimantId: report.claimant_id,
        reportUserId: report.uploader_user_id,
        itemName: report.item_name
      })

      // Close modal and refresh report data
      setShowRejectModal(false)

      // Refresh report data
      const res = await axios.get(`http://localhost:3001/reports/${id}`)
      setReport(res.data)

    } catch (err) {
      console.error('Error rejecting report:', err)
      alert('Failed to reject report. Please try again.')
    }
  }

  const handleGenerateCode = () => {
    setShowClaimCodeModal(true)
  }

  const handleConfirmGenerateCode = async () => {
    if (!currentUserId || !currentUserId.startsWith('admin')) {
      alert("Only admin can generate claim codes")
      return
    }

    try {
      // Determine recipient ID based on report type
      let recipientId
      if (report.report_type === 'found' && report.owner_id) {
        recipientId = report.owner_id // For found reports, send to owner
      } else if (report.report_type === 'lost') {
        recipientId = report.uploaded_by // For lost reports, send to uploader
      } else {
        alert("Cannot determine recipient for code")
        return
      }

      // Generate the claim code
      const res = await axios.post('http://localhost:3001/codes/generate', {
        reportId: report.id,
        userId: currentUserId,
        recipientId: recipientId
      })

      // Send notification with the generated code
      await axios.post('http://localhost:3001/notifications/claim-code', {
        reportId: report.id,
        recipientId: recipientId,
        code: res.data.code, // Assuming the API returns the generated code
        itemName: report.item_name,
        reportType: report.report_type
      })

      // Show success message
      setCodeGeneratedMessage("Claim code has been generated and sent to the recipient")
      setShowClaimCodeModal(false)
    } catch (err) {
      console.error("Error generating code:", err)
      alert("Failed to generate code. " + (err.response?.data?.message || "Please try again."))
      setShowClaimCodeModal(false)
    }
  }

  const handleClaim = () => {
    if (!currentUserId) {
      alert("You need to log in to claim an item")
      navigate('/login')
      return
    }

    // Don't allow claiming your own reports
    // if (report.uploader_user_id === currentUserId) {
    //   alert("You cannot claim your own report")
    //   return
    // }

    navigate(`/verify-code/${id}/${report.report_type}`)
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
      <div className="report-detail-container">
        {report ? (
          <>
            <h1 className="report-detail-title">{report.report_type === 'found' ? 'Found - ' : 'Lost - '}{report.item_name}</h1>
            {/* Image - viewable by all users */}
            {report.image_url && (
              <img
                src={`http://localhost:3001/uploads/${report.image_url}`}
                alt="Report"
                className="report-detail-image"
                onClick={() => handleImageClick(`http://localhost:3001/uploads/${report.image_url}`)}
                style={{ cursor: 'pointer' }}
              />
            )}

            {report.uploader_user_id && (
              <div className="info-section">
                <h3 className="info-section-title">Uploader Information</h3>
                <p className="info-item">
                  <span className="info-label">Uploader ID:</span>
                  <span className="info-value">{report.uploader_user_id}</span>
                </p>
              </div>
            )}

            {/* Show basic report information to all users */}
            {report.description && (
              <p className="info-item">
                <span className="info-label">Description:</span>
                <span className="info-value">{report.description}</span>
              </p>
            )}

            {report.category && (
              <p className="info-item">
                <span className="info-label">Category:</span>
                <span className="info-value">{getCategoryName(report.category)}</span>
              </p>
            )}

            <p className="info-item">
              <span className="info-label">Status:</span>
              <span className={`status-badge status-${getStatusName(report.status).toLowerCase().replace(' ', '-')}`}>
                {getStatusName(report.status)}
              </span>
            </p>

            {report.location && (
              <p className="info-item">
                <span className="info-label">
                  {report.report_type === 'found' ? 'Found At:' : 'Lost At:'}
                </span>
                <span className="info-value">{report.location}</span>
              </p>
            )}

            {/* Reward - only show if exists */}
            {report.reward && (
              <p className="info-item">
                <span className="info-label">Reward:</span>
                <span className="info-value">RM {report.reward}</span>
              </p>
            )}

            {/* Remarks - only show if exists */}
            {report.additional_remarks && (
              <p className="info-item">
                <span className="info-label">Additional Remarks:</span>
                <span className="info-value">{report.additional_remarks}</span>
              </p>
            )}

            {/* Date based on report type */}
            {report.report_type === 'lost' && report.lost_datetime && (
              <p className="info-item">
                <span className="info-label">Lost Date:</span>
                <span className="info-value">{formatDate(report.lost_datetime)}</span>
              </p>
            )}

            {report.report_type === 'found' && report.found_datetime && (
              <p className="info-item">
                <span className="info-label">Found Date:</span>
                <span className="info-value">{formatDate(report.found_datetime)}</span>
              </p>
            )}

            {/* Show upload date to all users */}
            <p className="info-item">
              <span className="info-label">Reported On:</span>
              <span className="info-value">{formatDate(report.upload_date)}</span>
            </p>

            {/* Show Owner/Finder based on report type */}
            {report.report_type === 'found' && report.owner_user_id && (
              <p className="info-item">
                <span className="info-label">Owned By:</span>
                <span className="info-value">
                  {report.owner_user_id}
                  {report.status === 'f' && <span> (Reviewing)</span>}
                  {report.status === 'v' && <span> (Reviewed)</span>}
                </span>
              </p>
            )}

            {report.report_type === 'lost' && report.finder_user_id && (
              <p className="info-item">
                <span className="info-label">Found By:</span>
                <span className="info-value">
                  {report.finder_user_id}
                  {report.status === 'f' && <span> (Reviewing)</span>}
                  {report.status === 'v' && <span> (Reviewed)</span>}
                </span>
              </p>
            )}

            {/* Add notice when report is returned - visible to all users */}
            {report.status === 'r' && (
              <p className="returned-notice">This item has been returned to the owner and is no longer available.</p>
            )}

            {/* Show contact button only if user is logged in and not their own report */}
            {currentUserId && currentUserId !== report.uploader_user_id && (
              <button className="btn report-button btn-primary" onClick={handleContactClick}>
                {report.report_type === 'found' ? 'Contact Finder' : 'Contact Owner'}
              </button>
            )}

            {/* Claim Button - only show to owner or report uploader when status is 'v' */}
            {currentUserId &&
              ((report.report_type === 'found' && report.owner_user_id && currentUserId === report.owner_user_id && report.status === 'v') ||
                (report.report_type === 'lost' && currentUserId === report.uploader_user_id && report.status === 'v')) && (
                <button className="btn report-button success-button" onClick={handleClaim}>
                  Item Claimed
                </button>
              )}

            {/* Show Edit Button only if the current user is the uploader */}
            {currentUserId && (report.uploader_user_id === currentUserId || currentUserId.startsWith('admin')) && (
              <>
                <button className="btn report-button btn-primary" onClick={handleEdit}>Edit Report</button>
                <button className="btn report-button btn-critical" onClick={handleDeleteClick}>Delete Report</button>

                {report.status === 'v' && currentUserId && currentUserId.startsWith('admin') && (
                  <button className="btn report-button info-button" onClick={handleGenerateCode}>Generate Claim Code</button>
                )}

                {/* Add Confirmation Modal for code generation */}
                {showClaimCodeModal && (
                  <div className="modal-overlay">
                    <div className="modal-container">
                      <h3 className="modal-title">Generate Claim Code</h3>
                      <div className="modal-content-detail">
                        <p>Please confirm that:</p>
                        <ul>
                          <li>The owner has come to the office</li>
                          <li>Their identity has been verified</li>
                          <li>They are ready to claim the item</li>
                        </ul>
                        <p>The claim code will be sent directly to the {report.report_type === 'found' ? 'owner' : 'report uploader'}.</p>
                      </div>
                      <div className="modal-buttons">
                        <button className="btn report-button btn-primary" onClick={handleConfirmGenerateCode}>Confirm</button>
                        <button className="btn btn-secondary cancel-button" onClick={() => setShowClaimCodeModal(false)}>Cancel</button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Add notification for admin when code has been generated */}
                {codeGeneratedMessage && currentUserId && currentUserId.startsWith('admin') && (
                  <div className="admin-review-notice">
                    <p>{codeGeneratedMessage}</p>
                  </div>
                )}

                {/* Add Owner/Finder Found Button - only show if the current user is the uploader and report is not found */}
                {report.uploader_user_id === currentUserId && report.status !== 'f' && report.status !== 'v' && report.status !== 'r' && (
                  <button className="btn report-button success-button" onClick={() => setShowOwnerFinderModal(true)}>
                    {report.report_type === 'found' ? 'Owner Found' : 'Finder Found'}
                  </button>
                )}

                {/* Add Approved button only visible to admin for found reports */}
                {report.status === 'f' && currentUserId.startsWith('admin') && (
                  <>
                    <button className="btn report-button success-button" onClick={() => setShowApproveModal(true)}>Approve</button>
                    <button className="btn report-button btn-critical" onClick={() => setShowRejectModal(true)}>Reject</button>
                  </>
                )}

                {/* Owner/Finder Found Modal */}
                {showOwnerFinderModal && (
                  <div className="modal-overlay">
                    <div className="modal-container">
                      <h3 className="modal-title">{report.report_type === 'found' ? 'Owner Found' : 'Finder Found'}</h3>
                      <div className="modal-content-detail">
                        <p>Please enter the user ID of the {report.report_type === 'found' ? 'owner' : 'finder'}:</p>

                        <input
                          type="text"
                          value={claimantId}
                          onChange={(e) => setClaimantId(e.target.value)}
                          className="form-control"
                        />

                        {validationError && <p className="validation-error">{validationError}</p>}

                        <h4>Please acknowledge the following:</h4>

                        <div className="checkbox-container">
                          <input
                            type="checkbox"
                            id="statusChange"
                            checked={confirmAcknowledgements.statusChange}
                            onChange={() => setConfirmAcknowledgements({
                              ...confirmAcknowledgements,
                              statusChange: !confirmAcknowledgements.statusChange
                            })}
                            className="checkbox-input"
                          />
                          <label htmlFor="statusChange" className="checkbox-label">
                            I understand that the status will be changed to found.
                          </label>
                        </div>

                        <div className="checkbox-container">
                          <input
                            type="checkbox"
                            id="recordUserInfo"
                            checked={confirmAcknowledgements.recordUserInfo}
                            onChange={() => setConfirmAcknowledgements({
                              ...confirmAcknowledgements,
                              recordUserInfo: !confirmAcknowledgements.recordUserInfo
                            })}
                            className="checkbox-input"
                          />
                          <label htmlFor="recordUserInfo" className="checkbox-label">
                            I understand that the {report.report_type === 'found' ? 'owner' : 'finder'} ID will be recorded and cannot be changed.
                          </label>
                        </div>

                        {report.report_type === 'found' && (
                          <div className="checkbox-container">
                            <input
                              type="checkbox"
                              id="adminReview"
                              checked={confirmAcknowledgements.adminReview}
                              onChange={() => setConfirmAcknowledgements({
                                ...confirmAcknowledgements,
                                adminReview: !confirmAcknowledgements.adminReview
                              })}
                              className="checkbox-input"
                            />
                            <label htmlFor="adminReview" className="checkbox-label">
                              I understand that I need to submit the item to the admin office on campus level 3 for review.
                            </label>
                          </div>
                        )}
                      </div>

                      <div className="modal-buttons">
                        <button
                          className="btn report-button btn-primary"
                          onClick={handleOwnerFinderConfirm}
                        >
                          Confirm
                        </button>
                        <button
                          className="btn btn-secondary cancel-button"
                          onClick={() => {
                            setShowOwnerFinderModal(false)
                            setClaimantId('')
                            setConfirmAcknowledgements({
                              statusChange: false,
                              recordUserInfo: false,
                              adminReview: false
                            })
                            setValidationError('')
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Approve Modal */}
                {showApproveModal && (
                  <div className="modal-overlay">
                    <div className="modal-container">
                      <h3 className="modal-title">Approve Item</h3>
                      <div className="modal-content-detail">
                        <p>By confirming this review:</p>
                        <ul>
                          <li>The status will change to 'Approved'</li>
                          <li>Notifications will be sent to both the {report.report_type === 'found' ? 'owner' : 'finder'} and the report uploader</li>
                          <li>The {report.report_type === 'found' ? 'owner' : 'report uploader'} will be informed they can claim the item at the admin office</li>
                        </ul>
                        <p>Are you sure you want to approve this report?</p>
                      </div>

                      <div className="modal-buttons">
                        <button className="btn report-button success-button" onClick={handleApproveReport}>Confirm</button>
                        <button className="btn btn-secondary cancel-button" onClick={() => setShowApproveModal(false)}>Cancel</button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Reject Modal */}
                {showRejectModal && (
                  <div className="modal-overlay">
                    <div className="modal-container">
                      <h3 className="modal-title">Reject Item</h3>
                      <div className="modal-content-detail">
                        <p>By rejecting this report:</p>
                        <ul>
                          <li>The status will revert to '{report.report_type === 'found' ? 'Pending' : 'Missing'}'</li>
                          <li>The report will need to be resubmitted for approval</li>
                        </ul>
                        <p>Are you sure you want to reject this report?</p>
                      </div>

                      <div className="modal-buttons">
                        <button className="btn report-button btn-critical" onClick={handleRejectReport}>Confirm</button>
                        <button className="btn btn-secondary cancel-button" onClick={() => setShowRejectModal(false)}>Cancel</button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Add notice when report is under review by admin - visible to all users */}
            {report.status === 'f' && (
              <p className="admin-review-notice">This item is currently under review by the admin.</p>
            )}

            {/* Add notice when report is reviewed by admin - visible to all users */}
            {report.status === 'v' && (
              <p className="admin-review-notice">This item has been reviewed and approved by admin. The owner can now claim this item from the admin office.</p>
            )}

            {/* Show Find Similar button to everyone */}
            {/* {report.image_url && ( */}
            <button className="btn report-button info-button" onClick={handleFindSimilar}>Find Similar Reports</button>
            {/* )} */}

            {/* Display loading indicator when searching for similar reports */}
            {loadingSimilarReports && (
              <p className="loading-indicator">Searching for similar reports...</p>
            )}

            {/* Display message when no similar reports are found */}
            {noSimilarReports && (
              <p className="loading-indicator">No matching or similar reports found.</p>
            )}

            {/* Display similar reports - only show when showSimilarReports is true */}
            {showSimilarReports && similarReports.length > 0 && (
              <div className="similar-reports-container">
                <h3 className="similar-reports-title">Similar Reports:</h3>
                <div className="similar-reports-grid">
                  {similarReports.map((similarReport, index) => (
                    <div
                      key={index}
                      className="similar-report-card"
                      onClick={() => {
                        if (similarReport.reportId) {
                          navigate(`/report/${similarReport.reportId}`)
                        }
                      }}
                      style={{ cursor: similarReport.reportId ? 'pointer' : 'default' }}
                    >
                      <p className="similar-report-detail-title">{similarReport.itemName || `Similar Item ${index + 1}`}</p>
                      <img
                        src={`http://localhost:3001/uploads/${similarReport.path}`}
                        alt={`Similar report ${index + 1}`}
                        className="similar-report-detail-image"
                      />
                      {similarReport.category && (
                        <p className="info-item">
                          <span className="info-label">Category:</span>
                          <span className="info-value">{getCategoryName(similarReport.category)}</span>
                        </p>
                      )}
                      {similarReport.status && (
                        <p className="info-item">
                          <span className="info-label">Status:</span>
                          <span className={`status-badge status-${getStatusName(similarReport.status).toLowerCase().replace(' ', '-')}`}>
                            {getStatusName(similarReport.status)}
                          </span>
                        </p>
                      )}
                      {similarReport.reportId && (
                        <p className="similar-report-link">Click to view details</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Delete confirmation dialog */}
            {showDeleteConfirmation && (
              <div className="delete-confirmation">
                <p>Are you sure you want to delete this report?</p>
                <button className="btn report-button btn-critical" onClick={handleConfirmDelete}>Yes, Delete</button>
                <button className="btn report-button cancel-delete-button" onClick={handleCancelDelete}>Cancel</button>
              </div>
            )}
          </>
        ) : (
          <p className="info-item">This report is deleted.</p>
        )}
      </div>

      {/* Image Modal */}
      {modalOpen && (
        <div className="image-modal-overlay" onClick={closeModal}>
          <div className="image-modal-container" onClick={(e) => e.stopPropagation()}>
            <img
              src={modalImage}
              alt="Full size"
              className="image-modal"
              style={{ transform: `scale(${zoomLevel})`, transition: 'transform 0.2s ease' }}
            />
            <button className="image-modal-close-btn" onClick={closeModal}>×</button>

            <div className="image-controls">
              <button className="control-button" onClick={() => handleZoom('out')} title="Zoom out">−</button>
              <button className="control-button" onClick={() => handleZoom('reset')} title="Reset zoom">⟲</button>
              <button className="control-button" onClick={() => handleZoom('in')} title="Zoom in">+</button>
            </div>
          </div>
        </div>
      )}
      <Footer />
    </div>
  )
}

export default ReportDetail