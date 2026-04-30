// fyp-backend/routes/codeRoutes.js
import express from "express"
import db from "../config/db.js"
import crypto from "crypto"

const router = express.Router()

function expireOldCodes () {
  // console.log("Running code expiration check...")

  // First, get any codes that are about to expire
  const getExpiringCodesQuery = `
    SELECT vc.id, vc.report_id, vc.code, vc.send_to, r.item_name 
    FROM verification_codes vc
    JOIN reports r ON vc.report_id = r.id
    WHERE vc.used = 0 
    AND vc.created_at < DATE_SUB(NOW(), INTERVAL 15 MINUTE)
  `

  db.query(getExpiringCodesQuery, [], (err, expiringCodes) => {
    if (err) {
      console.error("Error checking for expiring codes:", err)
    } else {
      if (expiringCodes.length > 0) {
        console.log(`Found ${expiringCodes.length} codes to expire`)

        // For each expiring code, create a notification
        expiringCodes.forEach(code => {
          const message = `Your verification code for an item has expired. Please request a new code if needed.`
          const link = `/report/${code.report_id}`

          // Create notification for the user
          const createNotificationQuery = "INSERT INTO notifications (user_id, message, link) VALUES (?, ?, ?)"
          db.query(createNotificationQuery, [code.send_to, message, link], (notifyErr, notifyResult) => {
            if (notifyErr) {
              console.error("Error creating expiration notification:", notifyErr)
            } else {
              console.log(`Created expiration notification for user ${code.send_to}, code ${code.id}`)
            }
          })
        })
      }

      // Then expire the codes
      const expireCodesQuery = `
        UPDATE verification_codes 
        SET used = 2 
        WHERE used = 0 
        AND created_at < DATE_SUB(NOW(), INTERVAL 15 MINUTE)
      `

      db.query(expireCodesQuery, [], (err, result) => {
        if (err) {
          console.error("Error expiring old verification codes:", err)
        } else {
          console.log(`Expired old codes. Affected rows: ${result.affectedRows}`)
        }
      })
    }
  })
}

router.post("/generate", (req, res) => {
  const { reportId, userId, recipientId } = req.body

  // Remove or properly handle the test code - this is causing the error
  // Instead of querying a hardcoded ID, you could check if any codes exist
  // or simply remove this test block altogether if it's not needed

  /*
  const testCodeId = 18 // This is causing problems if ID 18 doesn't exist
  db.query("SELECT id, code, created_at, used FROM verification_codes WHERE id = ?", [testCodeId], (err, result) => {
    if (err) {
      console.error("Error getting test code:", err)
    } else if (result.length > 0) {
      // Only attempt to access result[0] if it exists
      console.log("Test code:", result[0])
      const codeTime = new Date(result[0].created_at)
      const now = new Date()
      const diffMinutes = (now - codeTime) / (1000 * 60)
      console.log(`Code was created ${diffMinutes.toFixed(2)} minutes ago`)
      console.log(`Should expire: ${diffMinutes > 2}`)
    } else {
      console.log("No test code found with ID:", testCodeId)
    }
  })
  */

  // First, get the user's id from the users table using user_id
  const getUserQuery = "SELECT id FROM users WHERE user_id = ?"
  db.query(getUserQuery, [userId], (err, userResults) => {
    if (err) return res.status(500).json({ error: err.message })
    if (userResults.length === 0) return res.status(404).json({ message: "User not found" })

    const user = userResults[0]
    const id = user.id

    // Verify that the user is an admin
    if (!userId.startsWith('admin')) {
      return res.status(403).json({ message: "Only admin can generate claim codes" })
    }

    // Verify report exists
    const checkReport = "SELECT id, report_type, status, owner_id, uploaded_by FROM reports WHERE id = ?"
    db.query(checkReport, [reportId], (err, report) => {
      if (err) return res.status(500).json({ error: err.message })
      if (report.length === 0) return res.status(404).json({ message: "Report not found" })

      const reportData = report[0]

      // Determine the appropriate recipient based on report type
      let sendToId
      if (reportData.report_type === 'found' && reportData.owner_id) {
        sendToId = reportData.owner_id // Send to owner for found reports
      } else if (reportData.report_type === 'lost') {
        sendToId = reportData.uploaded_by // Send to uploader for lost reports
      } else {
        return res.status(400).json({ message: "Cannot determine recipient for code" })
      }

      // Ensure the recipient ID matches what was provided
      if (sendToId != recipientId) {
        return res.status(400).json({ message: "Recipient ID doesn't match report data" })
      }

      // Generate and insert code
      const code = crypto.randomBytes(4).toString('hex').toUpperCase()
      const insertCode = "INSERT INTO verification_codes (report_id, code, send_to) VALUES (?, ?, ?)"
      db.query(insertCode, [reportId, code, sendToId], (err, result) => {
        if (err) return res.status(500).json({ error: err.message })
        return res.json({
          success: true,
          code: code, // Return the generated code to the client
          message: "Claim code generated and sent to recipient"
        })
      })
    })
  })
})

// Verify a claim code
router.post("/verify", (req, res) => {
  const { reportId, code } = req.body
  const userId = req.body.userId

  // First expire any old codes
  const expireCodesQuery = `
    UPDATE verification_codes 
    SET used = 2 
    WHERE used = 0 
    AND created_at < DATE_SUB(NOW(), INTERVAL 15 MINUTE)
  `

  db.query(expireCodesQuery, [], (expireErr) => {
    if (expireErr) console.error("Error checking for expired codes:", expireErr)

    // First, get the user's database ID from the users table using user_id
    const getUserQuery = "SELECT id FROM users WHERE user_id = ?"

    // Execute the getUserQuery
    db.query(getUserQuery, [userId], (err, userResults) => {
      if (err) return res.status(500).json({ error: err.message })
      if (userResults.length === 0) return res.status(404).json({ message: "User not found" })

      const dbUserId = userResults[0].id

      // Next check if the report exists
      const checkReport = "SELECT id, report_type, status, uploaded_by, owner_id FROM reports WHERE id = ?"
      db.query(checkReport, [reportId], (err, report) => {
        if (err) return res.status(500).json({ error: err.message })
        if (report.length === 0) return res.status(404).json({ message: "Report not found" })

        const reportData = report[0]

        // Log for debugging
        console.log("Report data:", reportData)
        console.log("User ID:", userId, "DB User ID:", dbUserId)
        console.log("Code:", code)

        // Check if the report is already marked as found/returned
        if (reportData.status === 'f') {
          return res.status(400).json({ message: "This item has already been claimed/returned" })
        }

        // Verify the code exists and matches this report
        const verifyCode = "SELECT id, send_to FROM verification_codes WHERE report_id = ? AND code = ? AND used = 0"
        db.query(verifyCode, [reportId, code], (err, codeResult) => {
          if (err) return res.status(500).json({ error: err.message })

          if (codeResult.length === 0) {
            console.log("No matching code found")
            return res.status(400).json({ message: "Invalid code" })
          }

          const codeId = codeResult[0].id
          const sendToId = codeResult[0].send_to

          console.log("Code found, send_to:", sendToId, "User DB ID:", dbUserId)

          // Verify the code was intended for this user
          if (sendToId !== dbUserId) {
            return res.status(403).json({ message: "This code was not issued to you" })
          }

          // Update the code to mark it as used
          const updateCode = "UPDATE verification_codes SET used = 1 WHERE id = ?"
          db.query(updateCode, [codeId], (err) => {
            if (err) return res.status(500).json({ error: err.message })

            // Update the report status to 'found'
            const updateReport = "UPDATE reports SET status = 'r' WHERE id = ?"
            db.query(updateReport, [reportId], (err) => {
              if (err) return res.status(500).json({ error: err.message })

              return res.json({
                success: true,
                message: "Item returned successfully"
              })
            })
          })
        })
      })
    })
  })
})

router.get("/get-code/:reportId/:userId", (req, res) => {
  const { reportId, userId } = req.params

  // First, get the user's id from the users table using user_id
  const getUserQuery = "SELECT id FROM users WHERE user_id = ?"
  db.query(getUserQuery, [userId], (err, userResults) => {
    if (err) return res.status(500).json({ error: err.message })
    if (userResults.length === 0) return res.status(404).json({ message: "User not found" })

    const user = userResults[0]
    const dbUserId = user.id

    // First check for and expire any old codes
    const expireCodesQuery = `
      UPDATE verification_codes 
      SET used = 2 
      WHERE report_id = ? 
      AND send_to = ? 
      AND used = 0 
      AND created_at < DATE_SUB(NOW(), INTERVAL 15 MINUTE)
    `
    db.query(expireCodesQuery, [reportId, dbUserId], (expireErr) => {
      if (expireErr) console.error("Error checking for expired codes:", expireErr)

      // Get the code that matches the report and recipient and is still active
      const getCodeQuery = "SELECT code, created_at FROM verification_codes WHERE report_id = ? AND send_to = ? AND used = 0 ORDER BY created_at DESC LIMIT 1"
      db.query(getCodeQuery, [reportId, dbUserId], (err, codeResult) => {
        if (err) return res.status(500).json({ error: err.message })
        if (codeResult.length === 0) return res.status(404).json({ message: "No active code found" })

        const code = codeResult[0].code
        const createdAt = new Date(codeResult[0].created_at)
        const now = new Date()
        const timeLeftMs = Math.max(0, 15 * 60 * 1000 - (now - createdAt))
        const minutesLeft = Math.floor(timeLeftMs / 60000)
        const secondsLeft = Math.floor((timeLeftMs % 60000) / 1000)

        return res.json({
          code,
          expires_in: {
            minutes: minutesLeft,
            seconds: secondsLeft,
            total_seconds: Math.floor(timeLeftMs / 1000)
          }
        })
      })
    })
  })
})

console.log("Setting up code expiration interval (10 seconds)...")
setInterval(expireOldCodes, 6000)
expireOldCodes()

export default router