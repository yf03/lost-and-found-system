// fyp-backend/routes/chatbotRoutes.js
import express from "express"
import db from "../config/db.js"
import axios from "axios"

const router = express.Router()

// Get chat history for a user
router.get("/history/:userId", (req, res) => {
  const { userId } = req.params

  // Find user's actual ID from userId
  const getUserQuery = "SELECT id FROM users WHERE user_id = ?"
  db.query(getUserQuery, [userId], (err, userData) => {
    if (err) return res.status(500).json(err)
    if (userData.length === 0) return res.status(404).json({ message: "User not found" })

    const actualUserId = userData[0].id

    // Get user's chat history with the chatbot
    const getChatQuery = "SELECT * FROM chatbot_messages WHERE user_id = ? ORDER BY created_at ASC"
    db.query(getChatQuery, [actualUserId], (err, chatData) => {
      if (err) return res.status(500).json(err)
      return res.json(chatData)
    })
  })
})

// Send message to chatbot
router.post("/message", async (req, res) => {
  try {
    const { userId, message } = req.body

    if (!userId || !message) {
      return res.status(400).json({ message: "User ID and message content are required" })
    }

    // Find user's actual ID from userId
    const getUserQuery = "SELECT id FROM users WHERE user_id = ?"
    db.query(getUserQuery, [userId], async (err, userData) => {
      if (err) return res.status(500).json(err)
      if (userData.length === 0) return res.status(404).json({ message: "User not found" })

      const actualUserId = userData[0].id

      // Store user message
      const storeUserMessageQuery = "INSERT INTO chatbot_messages (user_id, message, is_from_user, created_at) VALUES (?, ?, ?, NOW())"
      db.query(storeUserMessageQuery, [actualUserId, message, true], async (err) => {
        if (err) return res.status(500).json({ message: "Error storing user message", error: err })

        // Process message with chatbot logic
        const botResponse = await processChatbotMessage(message, actualUserId)

        // Store bot response
        const storeBotMessageQuery = "INSERT INTO chatbot_messages (user_id, message, is_from_user, created_at) VALUES (?, ?, ?, NOW())"
        db.query(storeBotMessageQuery, [actualUserId, botResponse, false], (err) => {
          if (err) return res.status(500).json({ message: "Error storing bot message", error: err })

          return res.json({ message: botResponse })
        })
      })
    })
  } catch (error) {
    console.error("Error in chatbot message processing:", error)
    return res.status(500).json({ message: "Internal server error", error: error.message })
  }
})

// Route to create a report from chatbot conversation
router.post("/create-report", async (req, res) => {
  try {
    const {
      userId,
      item_name,
      description,
      category,
      report_type,
      lost_datetime,
      found_datetime,
      location,
      level,
      additional_remarks,
      reward
    } = req.body

    // Validate required fields
    if (!userId || !item_name || !description || !category || !report_type || !location) {
      return res.status(400).json({ message: "Missing required fields for report creation" })
    }

    // Ensure level is properly set
    const finalLevel = level || 'Other'

    // Find user's actual ID from userId
    const getUserQuery = "SELECT id FROM users WHERE user_id = ?"
    db.query(getUserQuery, [userId], (err, userData) => {
      if (err) return res.status(500).json(err)
      if (userData.length === 0) return res.status(404).json({ message: "User not found" })

      const actualUserId = userData[0].id

      // Set status value based on report type
      let status = ''
      if (report_type === 'found') {
        status = 'p'  // 'pending claim'
      } else if (report_type === 'lost') {
        status = 'm'  // 'missing'
      }

      const rewardValue = reward ? reward : null

      // Create new report
      const createReportQuery = "INSERT INTO `reports` (`item_name`, `description`, `image_url`, `original_image_name`, `category`, `status`, `report_type`, `lost_datetime`, `found_datetime`, `location`, `reward`, `uploaded_by`, `upload_date`) VALUES (?)"
      const values = [
        item_name,
        description,
        null, // image_url will be updated separately if an image is uploaded
        null, // original_image_name will be updated separately if an image is uploaded
        category,
        status,
        report_type,
        lost_datetime || null,
        found_datetime || null,
        location,
        rewardValue,
        actualUserId,
        new Date(),
      ]

      db.query(createReportQuery, [values], (err, result) => {
        if (err) {
          console.error("Database error:", err)
          return res.status(500).json({ message: "Database error", error: err })
        }

        // Return success with the report ID
        return res.json({
          message: "Report created successfully",
          reportId: result.insertId
        })
      })
    })
  } catch (error) {
    console.error("Error creating report:", error)
    return res.status(500).json({ message: "Internal server error", error: error.message })
  }
})

// Get user reports
router.get("/user-reports/:userId", (req, res) => {
  const { userId } = req.params

  // Find user's actual ID from userId
  const getUserQuery = "SELECT id FROM users WHERE user_id = ?"
  db.query(getUserQuery, [userId], (err, userData) => {
    if (err) return res.status(500).json(err)
    if (userData.length === 0) return res.status(404).json({ message: "User not found" })

    const actualUserId = userData[0].id

    // Get user's reports
    const getReportsQuery = "SELECT * FROM reports WHERE uploaded_by = ? ORDER BY upload_date DESC"
    db.query(getReportsQuery, [actualUserId], (err, reportsData) => {
      if (err) return res.status(500).json(err)
      return res.json(reportsData)
    })
  })
})

// Check for similar reports
router.get("/similar-reports/:reportId", async (req, res) => {
  const { reportId } = req.params

  try {
    // Get report details
    const getReportQuery = "SELECT image_url FROM reports WHERE id = ?"
    db.query(getReportQuery, [reportId], async (err, reportData) => {
      if (err) return res.status(500).json(err)
      if (reportData.length === 0) return res.status(404).json({ message: "Report not found" })

      const report = reportData[0]

      // If the report has an image, search for similar reports
      if (report.image_url) {
        try {
          const response = await axios.post('http://localhost:3001/reports/find-similar', {
            imagePath: report.image_url,
            currentReportId: reportId
          })

          return res.json(response.data)
        } catch (error) {
          console.error("Error finding similar reports:", error)
          return res.status(500).json({ message: "Error finding similar reports", error: error.message })
        }
      } else {
        return res.status(400).json({ message: "Report has no image to compare" })
      }
    })
  } catch (error) {
    console.error("Error checking similar reports:", error)
    return res.status(500).json({ message: "Internal server error", error: error.message })
  }
})

// Function to process user message and generate chatbot response
async function processChatbotMessage (message, userId) {
  // Implement intent detection
  const lowerMessage = message.toLowerCase()

  // Help with creating a report
  if (lowerMessage.includes("lost") && !lowerMessage.includes("status")) {
    return "I can help you report a lost item. Please tell me the name of the item you lost, and I'll guide you through the process."
  }

  if (lowerMessage.includes("found") && !lowerMessage.includes("status")) {
    return "I can help you report a found item. Please tell me the name of the item you found, and I'll guide you through the process."
  }

  // Check report status
  if ((lowerMessage.includes("status") || lowerMessage.includes("check")) &&
    (lowerMessage.includes("report") || lowerMessage.includes("item"))) {
    return "I can help you check your reports. To see a list of your reports, please say 'show my reports'"
  }

  // Show reports command
  if (lowerMessage.includes("show my reports") || lowerMessage.includes("view my reports") ||
    (lowerMessage.includes("my") && lowerMessage.includes("reports"))) {
    return "Fetching your reports. One moment please..."
  }

  // Find similar reports
  if (lowerMessage.includes("similar") || lowerMessage.includes("matching") || lowerMessage.includes("like")) {
    const reportIdMatch = message.match(/#(\d+)/)
    if (reportIdMatch) {
      return `I'll look for reports similar to #${reportIdMatch[1]}. This may take a moment...`
    } else {
      return "I can help you find similar reports. Please specify the report ID like this: 'find similar to report #123'"
    }
  }

  // Respond to greetings
  if (lowerMessage.includes("hello") || lowerMessage.includes("hi") ||
    lowerMessage.includes("hey") || lowerMessage === "greetings") {
    return "Hello! How can I assist you today? I can help with reporting lost or found items, checking your reports, or finding similar items."
  }

  // Respond to thanks
  if (lowerMessage.includes("thank") || lowerMessage.includes("thanks") || lowerMessage.includes("appreciate")) {
    return "You're welcome! Is there anything else I can help you with?"
  }

  // Help with navigation
  if (lowerMessage.includes("navigate") || lowerMessage.includes("go to") ||
    lowerMessage.includes("where") || lowerMessage.includes("how do i find")) {
    if (lowerMessage.includes("profile")) {
      return "You can access your profile by clicking on 'View Profile' on the main page or navigating to /profile in the URL."
    } else if (lowerMessage.includes("report") || lowerMessage.includes("lost") || lowerMessage.includes("found")) {
      return "To create a new report, click on 'Create A Report' on the main page. To view all reports, click on 'View All Reports'."
    } else if (lowerMessage.includes("message") || lowerMessage.includes("chat")) {
      return "You can access your messages by clicking on 'View Messages' on the main page."
    } else {
      return "The main navigation options are available on the home page. What specifically are you looking for?"
    }
  }

  // General guidance
  if (lowerMessage.includes("help") || lowerMessage.includes("guide") || lowerMessage.includes("instruction")) {
    return "I can help you with the following:\n\n- Creating a lost/found report (just say 'I lost my item' or 'I found an item')\n- Checking your report status (say 'show my reports')\n- Finding similar reports (say 'find similar to report #ID')\n- Navigation help (ask 'how do I find...')\n\nWhat would you like help with?"
  }

  // About the system
  if (lowerMessage.includes("about") || lowerMessage.includes("what is") || lowerMessage.includes("system")) {
    return "This is a Lost and Found Management System designed to help users report lost items or items they've found. The system uses AI to match similar items and facilitates communication between users to retrieve their belongings."
  }

  // Check for direct report ID references
  const reportIdRegex = /#(\d+)/
  const idMatch = lowerMessage.match(reportIdRegex)
  if (idMatch) {
    return `If you'd like to view information about report #${idMatch[1]}, you can click on the report number or say "show details for report #${idMatch[1]}".`
  }

  // Default response
  return "I'm here to help with your lost and found needs. You can ask me to:\n\n- Create a lost/found report\n- Show your reports\n- Find similar items\n- Get help navigating the system\n\nHow can I assist you today?"
}

export default router