// fyp-backend/routes/notificationRoutes.js
import express from 'express'
import db from '../config/db.js'

const router = express.Router()

// Get notifications for a user
router.get('/:user_id', (req, res) => {
  const { user_id } = req.params

  // Get the database ID from the user_id
  const getUserIdQuery = "SELECT id FROM users WHERE user_id = ?"
  db.query(getUserIdQuery, [user_id], (err, userData) => {
    if (err) return res.status(500).json(err)
    if (userData.length === 0) return res.status(404).json({ message: "User not found" })

    const userId = userData[0].id

    // Get all notifications for this user, sorted by creation date (newest first)
    const getNotificationsQuery = "SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC"
    db.query(getNotificationsQuery, [userId], (err, notificationsData) => {
      if (err) return res.status(500).json(err)
      return res.json(notificationsData)
    })
  })
})

// Mark notification as read
router.put('/:notification_id/read', (req, res) => {
  const { notification_id } = req.params

  const markReadQuery = "UPDATE notifications SET `read` = TRUE WHERE id = ?"
  db.query(markReadQuery, [notification_id], (err, result) => {
    if (err) return res.status(500).json(err)
    if (result.affectedRows === 0) return res.status(404).json({ message: "Notification not found" })
    return res.json({ message: "Notification marked as read" })
  })
})

// Mark all notifications as read for a user
router.put('/read-all/:user_id', (req, res) => {
  const { user_id } = req.params

  // Get the database ID from the user_id
  const getUserIdQuery = "SELECT id FROM users WHERE user_id = ?"
  db.query(getUserIdQuery, [user_id], (err, userData) => {
    if (err) return res.status(500).json(err)
    if (userData.length === 0) return res.status(404).json({ message: "User not found" })

    const userId = userData[0].id

    // Mark all notifications as read
    const markAllReadQuery = "UPDATE notifications SET `read` = TRUE WHERE user_id = ?"
    db.query(markAllReadQuery, [userId], (err, result) => {
      if (err) return res.status(500).json(err)
      return res.json({ message: "All notifications marked as read" })
    })
  })
})

// Create a new notification
router.post('/', (req, res) => {
  const { user_id, message, link } = req.body

  const createNotificationQuery = "INSERT INTO notifications (user_id, message, link) VALUES (?, ?, ?)"
  db.query(createNotificationQuery, [user_id, message, link], (err, result) => {
    if (err) return res.status(500).json(err)
    return res.json({ id: result.insertId, message: "Notification created" })
  })
})

// Create notifications for report claim/return process
router.post('/report-claimed', (req, res) => {
  const { reportId, reportType, claimantId, reportUserId, itemName } = req.body

  // First get the database ID for the claimant
  const getClaimantIdQuery = "SELECT id FROM users WHERE user_id = ?"
  db.query(getClaimantIdQuery, [claimantId], (err, claimantData) => {
    if (err) return res.status(500).json(err)
    if (claimantData.length === 0) return res.status(404).json({ message: "Claimant user not found" })

    // Then get the database ID for the report uploader
    const getUploaderIdQuery = "SELECT id FROM users WHERE user_id = ?"
    db.query(getUploaderIdQuery, [reportUserId], (err, uploaderData) => {
      if (err) return res.status(500).json(err)
      if (uploaderData.length === 0) return res.status(404).json({ message: "Report uploader not found" })

      // Get admin users
      const getAdminsQuery = "SELECT id FROM users WHERE user_id LIKE 'admin%'"
      db.query(getAdminsQuery, [], (err, adminData) => {
        if (err) return res.status(500).json(err)

        const claimantDbId = claimantData[0].id
        const reportUserDbId = uploaderData[0].id

        // Create notification for claimant
        const claimantMessage = reportType === 'found'
          ? `You have been identified as the owner of a ${itemName}. The item is now waiting for admin review.`
          : `You have been identified as the finder of a ${itemName}. The report is now waiting for admin review.`

        // Create notification for report uploader
        const uploaderMessage = reportType === 'found'
          ? `You have identified user ${claimantId} as the owner for your ${itemName} report. The item is now waiting for admin review.`
          : `You have identified user ${claimantId} as the finder for your ${itemName} report. The report is now waiting for admin review.`

        // Create notification for admins
        const adminMessage = reportType === 'found'
          ? `A found item (${itemName}) has been applied for "Owner Found" and needs your review. Report ID: ${reportId}`
          : `A lost item (${itemName}) has been applied for "Finder Found" and needs your review. Report ID: ${reportId}`

        // Link to the report detail page
        const link = `/report/${reportId}`

        // Start building queries
        let queries = []
        let parameters = []

        // Add claimant notification
        queries.push("INSERT INTO notifications (user_id, message, link) VALUES (?, ?, ?)")
        parameters.push([claimantDbId, claimantMessage, link])

        // Add uploader notification
        queries.push("INSERT INTO notifications (user_id, message, link) VALUES (?, ?, ?)")
        parameters.push([reportUserDbId, uploaderMessage, link])

        // Add admin notifications
        if (adminData.length > 0) {
          adminData.forEach(admin => {
            queries.push("INSERT INTO notifications (user_id, message, link) VALUES (?, ?, ?)")
            parameters.push([admin.id, adminMessage, link])
          })
        }

        // Execute all queries in a transaction
        db.beginTransaction(err => {
          if (err) return res.status(500).json(err)

          let results = []

          const executeQueries = (index) => {
            if (index >= queries.length) {
              // All queries executed successfully, commit the transaction
              db.commit(err => {
                if (err) {
                  return db.rollback(() => res.status(500).json(err))
                }
                return res.json({
                  message: "Notifications sent successfully",
                  count: results.length
                })
              })
              return
            }

            // Execute the current query
            db.query(queries[index], parameters[index], (err, result) => {
              if (err) {
                return db.rollback(() => res.status(500).json(err))
              }

              results.push(result)
              executeQueries(index + 1)
            })
          }

          // Start executing queries
          executeQueries(0)
        })
      })
    })
  })
})

// Create notifications for report status change (approve/reject)
router.post('/report-status-change', (req, res) => {
  const { reportId, reportType, reportStatus, claimantId, reportUserId, itemName } = req.body
  const isApproved = reportStatus === 'approved'

  // First get the database ID for the claimant (if exists)
  const getClaimantIdQuery = "SELECT id FROM users WHERE user_id = ?"
  db.query(getClaimantIdQuery, [claimantId], (err, claimantData) => {
    if (err) return res.status(500).json(err)

    // Then get the database ID for the report uploader
    const getUploaderIdQuery = "SELECT id FROM users WHERE user_id = ?"
    db.query(getUploaderIdQuery, [reportUserId], (err, uploaderData) => {
      if (err) return res.status(500).json(err)
      if (uploaderData.length === 0) return res.status(404).json({ message: "Report uploader not found" })

      // Get admin users
      const getAdminsQuery = "SELECT id FROM users WHERE user_id LIKE 'admin%'"
      db.query(getAdminsQuery, [], (err, adminData) => {
        if (err) return res.status(500).json(err)

        const reportUserDbId = uploaderData[0].id
        const claimantDbId = claimantData.length > 0 ? claimantData[0].id : null

        // Create messages based on report type and status
        let uploaderMessage, claimantMessage, adminMessage
        const link = `/report/${reportId}`

        if (isApproved) {
          if (reportType === 'found') {
            // For found item reports that are approved
            uploaderMessage = `Your found item report for ${itemName} has been approved by admin. The item is ready to be claimed by the owner.`
            claimantMessage = claimantDbId ?
              `The found item report for ${itemName} that identified you as owner has been approved by admin. You can go to the admin office (Level 3) to claim your item during operating hours 10am-5pm.` : null
            adminMessage = `You have approved the found item report for ${itemName}. The owner has been notified to collect the item.`
          } else {
            // For lost item reports that are approved
            uploaderMessage = `Your lost item report for ${itemName} has been approved by admin. You can go to the admin office (Level 3) to claim your item during operating hours 10am-5pm.`
            claimantMessage = claimantDbId ?
              `The lost item report for ${itemName} that identified you as finder has been approved by admin. The owner has been notified to collect the item.` : null
            adminMessage = `You have approved the lost item report for ${itemName}. The owner has been notified to collect the item.`
          }
        } else {
          // For rejected reports
          const newStatus = reportType === 'found' ? 'Pending' : 'Missing'
          uploaderMessage = `Your ${reportType} item report for ${itemName} has been rejected by admin. The status has been reverted to ${newStatus}.`

          // Make sure claimantMessage is always defined when claimantDbId exists
          if (claimantDbId) {
            if (reportType === 'found') {
              // For found reports, claimant is the owner
              claimantMessage = isApproved
                ? `The found item report for ${itemName} that identified you as owner has been approved by admin. You can go to the admin office (Level 3) to claim your item during operating hours 10am-5pm.`
                : `The found item report for ${itemName} that identified you as owner has been rejected by admin. The status has been reverted to Pending.`
            } else {
              // For lost reports, claimant is the finder
              claimantMessage = isApproved
                ? `The lost item report for ${itemName} that identified you as finder has been approved by admin. The owner has been notified to collect the item.`
                : `The lost item report for ${itemName} that identified you as finder has been rejected by admin. The status has been reverted to Missing.`
            }
          } else {
            claimantMessage = null
          }

          adminMessage = `You have rejected the ${reportType} item report for ${itemName}. The status has been reverted to ${newStatus}.`
        }

        // Start building queries
        let queries = []
        let parameters = []

        // Add uploader notification
        queries.push("INSERT INTO notifications (user_id, message, link) VALUES (?, ?, ?)")
        parameters.push([reportUserDbId, uploaderMessage, link])

        // Add claimant notification if exists
        if (claimantDbId && claimantMessage) {
          queries.push("INSERT INTO notifications (user_id, message, link) VALUES (?, ?, ?)")
          parameters.push([claimantDbId, claimantMessage, link])
        }

        // Add admin notifications
        if (adminData.length > 0) {
          adminData.forEach(admin => {
            queries.push("INSERT INTO notifications (user_id, message, link) VALUES (?, ?, ?)")
            parameters.push([admin.id, adminMessage, link])
          })
        }

        // Execute all queries in a transaction
        db.beginTransaction(err => {
          if (err) return res.status(500).json(err)

          let results = []

          const executeQueries = (index) => {
            if (index >= queries.length) {
              // All queries executed successfully, commit the transaction
              db.commit(err => {
                if (err) {
                  return db.rollback(() => res.status(500).json(err))
                }
                return res.json({
                  message: "Notifications sent successfully",
                  count: results.length
                })
              })
              return
            }

            // Execute the current query
            db.query(queries[index], parameters[index], (err, result) => {
              if (err) {
                return db.rollback(() => res.status(500).json(err))
              }

              results.push(result)
              executeQueries(index + 1)
            })
          }

          // Start executing queries
          executeQueries(0)
        })
      })
    })
  })
})

// Create notification for claim code generation
router.post('/claim-code', (req, res) => {
  const { reportId, recipientId, code, itemName, reportType } = req.body

  // No need to query for ID again - recipientId is already the database ID
  const recipientDbId = recipientId

  // Create notification message
  const message = reportType === 'found'
    ? `A claim code has been generated for your item: ${itemName}. Click to view the code.`
    : `A claim code has been generated for returning item: ${itemName}. Click to view the code.`

  // Use a safer link format without exposing the code
  const link = `/claim-code/${reportId}`

  // Insert notification
  const createNotificationQuery = "INSERT INTO notifications (user_id, message, link) VALUES (?, ?, ?)"
  db.query(createNotificationQuery, [recipientDbId, message, link], (err, result) => {
    if (err) return res.status(500).json(err)
    return res.json({ id: result.insertId, message: "Claim code notification created" })
  })
})

// Create notifications for item claimed
router.post('/item-claimed', (req, res) => {
  const { reportId, reportType, claimantId, reportUserId, itemName, finderId } = req.body

  // First get the database ID for the claimant
  const getClaimantIdQuery = "SELECT id FROM users WHERE user_id = ?"
  db.query(getClaimantIdQuery, [claimantId], (err, claimantData) => {
    if (err) return res.status(500).json(err)
    if (claimantData.length === 0) return res.status(404).json({ message: "Claimant user not found" })

    // Then get the database ID for the report uploader or finder
    const userIdToFetch = reportType === 'found' ? reportUserId : finderId

    const getUploaderOrFinderIdQuery = "SELECT id FROM users WHERE user_id = ?"
    db.query(getUploaderOrFinderIdQuery, [userIdToFetch], (err, uploaderOrFinderData) => {
      if (err) return res.status(500).json(err)
      if (uploaderOrFinderData.length === 0) return res.status(404).json({ message: "User not found" })

      // Get admin users
      const getAdminsQuery = "SELECT id FROM users WHERE user_id LIKE 'admin%'"
      db.query(getAdminsQuery, [], (err, adminData) => {
        if (err) return res.status(500).json(err)

        const claimantDbId = claimantData[0].id
        const uploaderOrFinderDbId = uploaderOrFinderData[0].id

        // Create notification for the uploader or finder
        const uploaderOrFinderMessage = reportType === 'found'
          ? `Your found item ${itemName} has been claimed by ${claimantId}. The report is now complete.`
          : `The lost item ${itemName} you returned has been claimed by ${claimantId}. The report is now complete.`

        // Create notification for admins
        const adminMessage = reportType === 'found'
          ? `User ${claimantId} has claimed the found item (${itemName}) uploaded by ${reportUserId}. Report ID: ${reportId}`
          : `User ${claimantId} has claimed their lost item (${itemName}) which was returned by ${finderId}. Report ID: ${reportId}`

        // Link to the report detail page
        const link = `/report/${reportId}`

        // Start building queries
        let queries = []
        let parameters = []

        // Add uploader or finder notification
        queries.push("INSERT INTO notifications (user_id, message, link) VALUES (?, ?, ?)")
        parameters.push([uploaderOrFinderDbId, uploaderOrFinderMessage, link])

        // Add admin notifications
        if (adminData.length > 0) {
          adminData.forEach(admin => {
            queries.push("INSERT INTO notifications (user_id, message, link) VALUES (?, ?, ?)")
            parameters.push([admin.id, adminMessage, link])
          })
        }

        // Execute all queries in a transaction
        db.beginTransaction(err => {
          if (err) return res.status(500).json(err)

          let results = []

          const executeQueries = (index) => {
            if (index >= queries.length) {
              // All queries executed successfully, commit the transaction
              db.commit(err => {
                if (err) {
                  return db.rollback(() => res.status(500).json(err))
                }
                return res.json({
                  message: "Claim notifications sent successfully",
                  count: results.length
                })
              })
              return
            }

            // Execute the current query
            db.query(queries[index], parameters[index], (err, result) => {
              if (err) {
                return db.rollback(() => res.status(500).json(err))
              }

              results.push(result)
              executeQueries(index + 1)
            })
          }

          // Start executing queries
          executeQueries(0)
        })
      })
    })
  })
})

export default router