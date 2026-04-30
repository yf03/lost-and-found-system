// fyp-backend/routes/chatRoutes.js
import express from 'express'
import db from '../config/db.js'

const router = express.Router()

// Get conversation between two users for a specific report
// router.get('/:reportId/:userId', (req, res) => {
router.get('/report/:reportId/user/:userId', (req, res) => {
  const { reportId, userId } = req.params
  console.log(`Got request with reportId: ${reportId}, userId: ${userId}`)

  if (reportId === 'user') {
    console.log("WARNING: 'user' was passed as reportId - likely a route confusion")
  }

  // First get the report to identify the uploader
  // const reportQuery = "SELECT uploaded_by FROM reports WHERE id = ?"
  const reportQuery = "SELECT r.uploaded_by FROM reports r JOIN users u ON r.uploaded_by = u.id WHERE u.user_id = ?"
  // const reportQuery = "SELECT uploaded_by FROM reports WHERE id = ?"
  console.log("User Id:", userId)

  db.query(reportQuery, [userId], (err, reportData) => {
    if (err) {
      console.log("111")
      return res.status(500).json(err)
    }
    if (reportData.length === 0) {
      console.log("report data: ", reportData)
      return res.status(404).json({ message: "Report not found" })
    } else (
      console.log("report data length is not 0")
    )

    const uploaderId = reportData[0].uploaded_by

    // Get the user_id (external ID) of the uploader
    const uploaderQuery = "SELECT user_id FROM users WHERE id = ?"
    console.log("Uploader Query: SELECT user_id FROM users WHERE id =", uploaderId)

    db.query(uploaderQuery, [uploaderId], (err, uploaderData) => {
      if (err) return res.status(500).json(err)
      if (uploaderData.length === 0) return res.status(404).json({ message: "Uploader not found" })

      const uploaderUserId = uploaderData[0].user_id

      const messagesQuery = `
        SELECT m.*,
              s.user_id as sender_id, 
              r.user_id as receiver_id,
              s.name as sender_name,
              r.name as receiver_name
        FROM messages m
        JOIN users s ON m.sender_id = s.id
        JOIN users r ON m.receiver_id = r.id
        WHERE m.report_id = ? 
        AND (s.user_id = ? OR r.user_id = ?)
        ORDER BY m.sent_at ASC
      `

      // db.query(messagesQuery, [reportId, userId, uploaderUserId, uploaderUserId, userId], (err, messagesData) => {
      db.query(messagesQuery, [reportId, userId, userId], (err, messagesData) => {
        // console.log()
        if (err) return res.status(500).json(err)

        // Get user IDs to mark messages as read
        const userQuery = "SELECT id FROM users WHERE user_id = ?"
        const uploaderIdQuery = "SELECT id FROM users WHERE id = ?"

        db.query(userQuery, [userId], (err, userData) => {
          if (err) return res.status(500).json(err)
          if (userData.length === 0) return res.status(404).json({ message: "User not found" })

          const currentUserId = userData[0].id

          // We already have the uploader's internal ID
          const actualUploaderId = uploaderId

          // Mark messages as read - messages sent to current user
          const updateQuery = `
            UPDATE messages 
            SET is_read = 1 
            WHERE report_id = ? AND sender_id = ? AND receiver_id = ? AND is_read = 0
        `

          db.query(updateQuery, [reportId, actualUploaderId, currentUserId], (err) => {
            if (err) console.error("Error marking messages as read:", err)

            return res.json(messagesData)
          })
        })
      })
    })
  })
})

// Send a new message
router.post('/', (req, res) => {
  const { reportId, senderId, message } = req.body

  if (!reportId || !senderId || !message) {
    return res.status(400).json({ message: "Missing required fields" })
  }

  // Get the sender's actual ID from user_id
  const senderQuery = "SELECT id FROM users WHERE user_id = ?"

  db.query(senderQuery, [senderId], (err, senderData) => {
    if (err) return res.status(500).json(err)
    if (senderData.length === 0) return res.status(404).json({ message: "Sender not found" })

    const actualSenderId = senderData[0].id

    // Get the report uploader
    const reportQuery = "SELECT uploaded_by FROM reports WHERE id = ?"

    db.query(reportQuery, [reportId], (err, reportData) => {
      if (err) return res.status(500).json(err)
      if (reportData.length === 0) return res.status(404).json({ message: "Report not found" })

      const uploaderId = reportData[0].uploaded_by

      // Get the user_id of the uploader
      const uploaderUserIdQuery = "SELECT user_id FROM users WHERE id = ?"

      db.query(uploaderUserIdQuery, [uploaderId], (err, uploaderUserData) => {
        if (err) return res.status(500).json(err)
        if (uploaderUserData.length === 0) return res.status(404).json({ message: "Uploader user not found" })

        const uploaderUserId = uploaderUserData[0].user_id

        // Don't allow sending messages to yourself
        if (senderId === uploaderUserId) {
          // If the sender is the uploader, we need to find the recipient
          // Get the uploader's actual ID - we already have it as uploaderId
          const actualUploaderId = uploaderId

          // Get the other user in this conversation
          const recipientQuery = `
            SELECT DISTINCT
      CASE 
                WHEN sender_id = ? THEN receiver_id
                WHEN receiver_id = ? THEN sender_id
      END as other_user_id
            FROM messages
            WHERE report_id = ?
        AND(sender_id = ? OR receiver_id = ?)
              AND(sender_id != receiver_id)-- Exclude self - messages
            LIMIT 1
        `

          db.query(recipientQuery, [actualUploaderId, actualUploaderId, reportId, actualUploaderId, actualUploaderId], (err, recipientData) => {
            if (err) return res.status(500).json(err)

            if (recipientData.length === 0) {
              return res.status(400).json({ message: "No recipient found. Cannot start conversation with yourself." })
            }

            const receiverId = recipientData[0].other_user_id

            // Insert the message
            insertMessage(actualSenderId, receiverId, reportId, message, senderId, res)
          })
        } else {
          // If sender is not the uploader, send to uploader
          insertMessage(actualSenderId, uploaderId, reportId, message, senderId, res)
          console.log("Message Sent: ", message)
        }
      })
    })
  })
})

// Helper function to insert a message
function insertMessage (senderId, receiverId, reportId, message, originalSenderId, res) {
  const insertQuery = "INSERT INTO messages (sender_id, receiver_id, report_id, message) VALUES (?, ?, ?, ?)"

  db.query(insertQuery, [senderId, receiverId, reportId, message], (err, result) => {
    if (err) return res.status(500).json(err)

    // Get the newly inserted message with sender info
    const getMessageQuery = `
      SELECT m.*,
        s.user_id as sender_id,
        r.user_id as receiver_id,
        s.name as sender_name,
        r.name as receiver_name
      FROM messages m
      JOIN users s ON m.sender_id = s.id
      JOIN users r ON m.receiver_id = r.id
      WHERE m.id = ?
        `

    db.query(getMessageQuery, [result.insertId], (err, messageData) => {
      if (err) return res.status(500).json(err)

      return res.status(201).json(messageData[0])
    })
  })
}

// Get all chats for a user - FIXED version
router.get('/user/:userId', (req, res) => {
  const userId = req.params.userId

  console.log(`Fetching chats for user_id: ${userId} `)

  // Get the user's actual ID from user_id
  const userQuery = "SELECT id FROM users WHERE user_id = ?"

  db.query(userQuery, [userId], (err, userData) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ error: "Database error", details: err })
    }

    if (userData.length === 0) {
      console.log(`User not found with user_id: ${userId} `)
      return res.status(404).json({ message: "User not found" })
    }

    const actualUserId = userData[0].id
    console.log(`Found user with ID: ${actualUserId} for user_id: ${userId} `)

    // Modified query to handle message lookup correctly
    const chatsQuery = `
      SELECT
      r.id as report_id,
        r.item_name,
        r.report_type,
        r.image_url,
        u.name as other_user_name,
        u.id as other_user_id,
        u.user_id as other_user_unique_id,
        (
          SELECT COUNT(*) 
          FROM messages m2
          WHERE m2.report_id = r.id
      AND(
        (m2.sender_id = ? AND m2.receiver_id = u.id)
      OR(m2.sender_id = u.id AND m2.receiver_id = ?)
          )
        ) as message_count,
    (
      SELECT MAX(m3.sent_at) 
          FROM messages m3
          WHERE m3.report_id = r.id
  AND(
    (m3.sender_id = ? AND m3.receiver_id = u.id)
  OR(m3.sender_id = u.id AND m3.receiver_id = ?)
          )
        ) as last_message_at,
  (
    SELECT COUNT(*) 
          FROM messages m4
          WHERE m4.report_id = r.id 
          AND m4.sender_id = u.id 
          AND m4.receiver_id = ?
  AND m4.is_read = 0
        ) as unread_count
      FROM messages m
      JOIN reports r ON m.report_id = r.id
      JOIN users u ON(
    CASE
          WHEN m.sender_id = ? THEN m.receiver_id = u.id
          WHEN m.receiver_id = ? THEN m.sender_id = u.id
        END
  )
WHERE(m.sender_id = ? OR m.receiver_id = ?)
      GROUP BY r.id, u.id
      ORDER BY last_message_at DESC
    `

    db.query(chatsQuery, [
      actualUserId, actualUserId,
      actualUserId, actualUserId,
      actualUserId,
      actualUserId, actualUserId,
      actualUserId, actualUserId
    ], (err, chatsData) => {
      if (err) {
        console.error("Error executing chats query:", err)
        return res.status(500).json({ error: "Database error", details: err })
      }

      console.log(`Retrieved ${chatsData.length} chats for user ${userId}`)
      return res.json(chatsData)
    })
  })
})

// Mark messages as read
router.put('/markAsRead', (req, res) => {
  const { reportId, userId } = req.body

  if (!reportId || !userId) {
    return res.status(400).json({ message: "Missing required fields" })
  }

  // Get user's internal ID
  const userQuery = "SELECT id FROM users WHERE user_id = ?"

  db.query(userQuery, [userId], (err, userData) => {
    if (err) return res.status(500).json(err)
    if (userData.length === 0) return res.status(404).json({ message: "User not found" })

    const receiverId = userData[0].id

    // Mark all messages to this user for this report as read
    const updateQuery = `
      UPDATE messages 
      SET is_read = 1 
      WHERE report_id = ? AND receiver_id = ? AND is_read = 0
    `

    db.query(updateQuery, [reportId, receiverId], (err, result) => {
      if (err) return res.status(500).json(err)

      return res.json({
        success: true,
        updated: result.affectedRows
      })
    })
  })
})

export default router