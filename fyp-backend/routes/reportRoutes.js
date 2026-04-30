// fyp-backend/routes/reportRoutes.js
import express from "express"
import db from "../config/db.js"
import multer from "multer"
import path from "path"
import { spawn } from "child_process"
import fs from 'fs'
import { fileURLToPath } from 'url'
import { dirname } from 'path'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

// Set up the router
const router = express.Router()

// Set up storage engine for multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/')  // Save images in 'uploads' folder
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname))  // Save with a unique filename
  }
})

// Initialize multer with the storage engine
const upload = multer({ storage: storage })

const createNotification = (userId, message, link = null) => {
  return new Promise((resolve, reject) => {
    // Validate userId
    if (!userId) {
      reject(new Error("User ID is required for notification"))
      return
    }

    const query = "INSERT INTO notifications (user_id, message, link) VALUES (?, ?, ?)"
    db.query(query, [userId, message, link], (err, result) => {
      if (err) {
        console.error("Error creating notification:", err)
        reject(err)
      } else {
        resolve(result.insertId)
      }
    })
  })
}

router.get("/", (req, res) => {
  const {
    search = "",
    reportType = 'all',
    status = 'all',
    category = 'all',
    withImage = false,
    lostStartDate,
    lostEndDate,
    foundStartDate,
    foundEndDate,
    level,
    location
  } = req.query

  // Debugging: Log the filters being received
  console.log("Filters received:", { search, reportType, status, category, withImage, lostStartDate, lostEndDate, foundStartDate, foundEndDate, level, location })

  let query = "SELECT * FROM reports WHERE 1=1"  // Always true for base condition
  let values = []

  // Apply search filters (search by item_name, description, or location)
  if (search) {
    query += " AND (item_name LIKE ? OR description LIKE ? OR location LIKE ?)"
    values.push(`%${search}%`, `%${search}%`, `%${search}%`)
  }

  // Apply report type filter
  if (reportType !== 'all') {
    query += " AND report_type = ?"
    values.push(reportType)
  }

  // Apply status filter
  if (status !== 'all') {
    query += " AND status = ?"
    values.push(status)
  }

  // Apply category filter
  if (category !== 'all') {
    query += " AND category = ?"
    values.push(category)
  }

  // Filter for reports with images
  if (withImage === 'true') {
    query += " AND image_url IS NOT NULL"
  } else if (withImage === 'false') {
    query += " AND image_url IS NULL"
  }

  // Apply level and location filter (handle "Other" case for level)
  if (level && level !== 'Other') {
    query += " AND level = ?"
    values.push(level)

    // Only apply location filter if a valid level is selected
    if (location && location !== '') {
      query += " AND location = ?"
      values.push(location)
    }
  }

  // Apply lost date range filter (only if reportType is not 'found')
  if (reportType !== 'found' && lostStartDate && lostEndDate) {
    query += " AND lost_datetime BETWEEN ? AND ?"
    values.push(lostStartDate, lostEndDate)
  }

  // Apply found date range filter (only if reportType is not 'lost')
  if (reportType !== 'lost' && foundStartDate && foundEndDate) {
    query += " AND found_datetime BETWEEN ? AND ?"
    values.push(foundStartDate, foundEndDate)
  }

  // Apply both lost and found date range if reportType is 'all'
  if (reportType === 'all' && lostStartDate && lostEndDate && foundStartDate && foundEndDate) {
    query += " AND (lost_datetime BETWEEN ? AND ? OR found_datetime BETWEEN ? AND ?)"
    values.push(lostStartDate, lostEndDate, foundStartDate, foundEndDate)
  }

  query += " ORDER BY last_updated DESC"

  // Debugging: Log the final query and values
  console.log("Final query:", query)
  console.log("Values:", values)

  // Execute the query with the dynamically constructed string and values
  db.query(query, values, (err, data) => {
    if (err) return res.json(err)
    return res.json(data)
  })
})

router.get("/latest", (req, res) => {
  const query = "SELECT * FROM reports ORDER BY last_updated DESC LIMIT 3"

  db.query(query, (err, data) => {
    if (err) return res.json(err)
    return res.json(data)  // Send the latest 3 reports
  })
})

// Get report details by ID
router.get("/:id", (req, res) => {
  const { id } = req.params
  const query = `
    SELECT reports.*, users.user_id FROM reports 
    JOIN users ON reports.uploaded_by = users.id 
    WHERE reports.id = ?
  `

  db.query(query, [id], (err, data) => {
    if (err) return res.status(500).json(err)
    if (data.length === 0) return res.status(404).json({ message: "Report not found" })
    return res.json(data[0])
  })
})

router.post("/", upload.single('image'), async (req, res) => {
  try {
    const { item_name, description, category, report_type, lost_datetime, found_datetime, location, additional_remarks, reward, user_id, level } = req.body

    // Handle image file upload and unique filename
    const image_url = req.file ? req.file.filename : null
    const original_image_name = req.file ? req.file.originalname : null

    // Ensure user_id is not null
    if (!user_id) {
      return res.status(400).json({ message: "User ID is required" })
    }

    // Query the users table to get the user's ID
    const getUserIdQuery = "SELECT id FROM users WHERE user_id = ?"
    db.query(getUserIdQuery, [user_id], async (err, data) => {
      if (err) {
        console.error("Database error:", err)
        return res.status(500).json({ message: "Database error", error: err })
      }

      if (data.length === 0) {
        return res.status(404).json({ message: "User not found" })
      }

      const userId = data[0].id

      // Set status value based on report type
      let status = ''
      if (report_type === 'found') {
        status = 'p'
      } else if (report_type === 'lost') {
        status = 'm'
      } else {
        status = 'p'
      }

      const rewardValue = reward ? reward : null

      // Save both the unique filename and the original filename to the database
      const q = "INSERT INTO `lost_and_found`.`reports` (`item_name`, `description`, `image_url`, `original_image_name`, `category`, `status`, `report_type`, `lost_datetime`, `found_datetime`, `location`, `level`, `reward`, `uploaded_by`, `upload_date`, `additional_remarks`) VALUES (?)"
      const values = [
        item_name,
        description,
        image_url,
        original_image_name,
        category,
        status,
        report_type,
        lost_datetime || null,
        found_datetime || null,
        location,
        level || null,  // Add this line to include level
        rewardValue,
        userId,
        new Date(),
        additional_remarks || null,
      ]

      db.query(q, [values], async (err, data) => {
        if (err) {
          console.error("Database error:", err)
          return res.status(500).json({ message: "Database error", error: err })
        }

        const reportId = data.insertId

        // Process image similarity if an image was uploaded
        if (image_url) {
          try {
            // Use path.resolve to get absolute paths
            const fullImagePath = path.resolve(__dirname, '..', 'uploads', image_url)
            const scriptPath = path.resolve(__dirname, '..', 'python', 'image_similarity.py')

            console.log(`Running similarity check for new report ${reportId}`)
            console.log(`Image path: ${fullImagePath}`)
            console.log(`Script path: ${scriptPath}`)

            // Determine the correct Python executable based on platform
            // const pythonExecutable = process.platform === 'win32'
            //   ? 'python' // Use appropriate path to your Python executable on Windows
            //   : 'python3' // Use 'python3' on Unix-like systems

            const pythonProcess = spawn('C:\\Users\\User\\Desktop\\APU\\Year 3\\Sem 2\\FYP\\fyp-code\\fyp-backend\\python\\venv\\Scripts\\python.exe', [scriptPath, fullImagePath])

            let pythonData = ''
            let pythonError = ''

            pythonProcess.stdout.on('data', (data) => {
              pythonData += data.toString()
            })

            pythonProcess.stderr.on('data', (data) => {
              pythonError += data.toString()
              console.error(`Python Error: ${data.toString()}`)
            })
            console.log("can see mou")

            // In the reportRoutes.js file, locate the image similarity processing section
            // within the POST route handler and modify it as follows:

            // Inside the pythonProcess.on('close') handler, update the notification creation logic:

            pythonProcess.on('close', async (code) => {
              console.log("yeah success")
              if (code === 0) {
                try {
                  console.log("Python process completed successfully")
                  const similarImages = JSON.parse(pythonData)
                  console.log(`Found ${similarImages.length} potentially similar images`)

                  // Filter out similar images with similarity > threshold
                  const similarityThreshold = 0.1
                  const highSimilarityImages = similarImages.filter(img => (1 - img.distance) > similarityThreshold)

                  console.log(`${highSimilarityImages.length} images passed the similarity threshold of ${similarityThreshold}`)

                  if (highSimilarityImages.length > 0) {
                    // Get report details for similar images
                    const reportPromises = highSimilarityImages.map(img => {
                      return new Promise((resolve, reject) => {
                        const query = `
                          SELECT r.id, r.item_name, r.category, r.status, r.report_type, r.uploaded_by, u.user_id 
                          FROM reports r 
                          JOIN users u ON r.uploaded_by = u.id 
                          WHERE r.image_url = ?
                        `
                        db.query(query, [img.path], (err, data) => {
                          if (err) {
                            reject(err)
                          } else {
                            if (data.length > 0) {
                              resolve({
                                ...img,
                                reportId: data[0].id,
                                itemName: data[0].item_name,
                                category: data[0].category,
                                status: data[0].status,
                                reportType: data[0].report_type,
                                uploadedBy: data[0].uploaded_by,
                                uploaderUserId: data[0].user_id,
                                similarity: (1 - img.distance).toFixed(2) // Add formatted similarity score
                              })
                            } else {
                              resolve(img)
                            }
                          }
                        })
                      })
                    })

                    const enrichedResults = await Promise.all(reportPromises)

                    // Filter out the current report and reports with status 'f' (found/claimed)
                    const relevantResults = enrichedResults.filter(result =>
                      result.reportId &&
                      result.reportId !== reportId &&
                      result.status !== 'f'
                    )

                    // Group by uploader for notifications
                    const resultsByUploader = relevantResults.reduce((acc, result) => {
                      if (!acc[result.uploadedBy]) {
                        acc[result.uploadedBy] = []
                      }
                      acc[result.uploadedBy].push(result)
                      return acc
                    }, {})

                    console.log(`Found matches from ${Object.keys(resultsByUploader).length} different uploaders`)

                    // Create notifications for each uploader of similar reports
                    // They should see links to the NEW report
                    for (const uploaderId in resultsByUploader) {
                      if (uploaderId != userId) { // Don't notify the current user about their own reports
                        const similarReports = resultsByUploader[uploaderId]
                        const topMatch = similarReports[0] // Get the most similar report

                        // Prepare a more informative notification message
                        const matchType = report_type === topMatch.reportType ?
                          'similar' :
                          `matching ${report_type}/${topMatch.reportType}`

                        // Create notification for the uploader of the similar report
                        // Link points to the NEW report
                        await createNotification(
                          uploaderId,
                          `Your ${topMatch.reportType} report "${topMatch.itemName}" may match with a new ${report_type} report "${item_name}"`,
                          `/report/${reportId}` // Link to the newly created report
                        )

                        console.log(`Notification sent to uploader ID ${uploaderId} about new report ${reportId}`)
                      }
                    }

                    // Only create notifications for the current user if there are matches
                    if (Object.keys(resultsByUploader).length > 0) {
                      // For the current user uploading a new report,
                      // create SEPARATE notifications for EACH similar report
                      // Each notification links to a DIFFERENT similar report

                      // Limit to top 5 similar reports to avoid notification spam
                      const topMatches = relevantResults.sort((a, b) =>
                        parseFloat(b.similarity) - parseFloat(a.similarity)
                      ).slice(0, 5)

                      for (const match of topMatches) {
                        await createNotification(
                          userId,
                          `Your "${item_name}" report is found similar to a ${match.reportType} report "${match.itemName}"`,
                          `/report/${match.reportId}` // Link to the similar existing report
                        )
                        console.log(`Notification sent to current user ID ${userId} about similar report ${match.reportId}`)
                      }
                    }
                  } else {
                    console.log("No reports passed the similarity threshold")
                  }
                } catch (parseError) {
                  console.error("Error parsing similarity results:", parseError)
                }
              } else {
                console.error(`Python process exited with code ${code}: ${pythonError}`)
              }
            })
          } catch (error) {
            console.error("Error running similarity check:", error)
          }
        }

        return res.json({ message: "Report has been created successfully", reportId: reportId })
      })
    })
  } catch (err) {
    console.error("Error in report creation:", err)
    return res.status(500).json({ message: "Internal Server Error", error: err })
  }
})

router.put("/:id", (req, res) => {
  const { id } = req.params
  const { item_name, description, category, location, additional_remarks, reward, last_updated, level } = req.body

  let finalLevel = level

  const formattedDate = new Date(last_updated).toISOString().slice(0, 19).replace('T', ' ')

  const query = `
  UPDATE reports
  SET item_name = ?, description = ?, category = ?, location = ?, level = ?, additional_remarks = ?, reward = ?, last_updated = ?
  WHERE id = ?
`

  const values = [item_name, description, category, location, finalLevel, additional_remarks, reward, formattedDate, id]

  db.query(query, values, (err, result) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Database error", error: err })
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Report not found" })
    }
    return res.json("Report updated successfully")
  })
})

router.delete("/:id", (req, res) => {
  const { id } = req.params
  console.log(`Attempting to delete report with ID: ${id}`)

  // First, find the report to get the image filename
  const getReportQuery = "SELECT image_url FROM reports WHERE id = ?"
  db.query(getReportQuery, [id], (err, data) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Database error", error: err })
    }

    if (data.length === 0) {
      return res.status(404).json({ message: "Report not found" })
    }

    // Get the image URL from the result
    const imageUrl = data[0].image_url

    // Delete the image file if it exists
    if (imageUrl && imageUrl !== null && imageUrl !== '') {
      // Make sure we're getting the filename only, not a path with slashes
      const imageFilename = imageUrl.includes('/')
        ? imageUrl.split('/').pop()
        : imageUrl

      const imagePath = path.join(__dirname, '..', 'uploads', imageFilename)
      console.log(`Attempting to delete image at path: ${imagePath}`)

      if (fs.existsSync(imagePath)) {
        try {
          fs.unlinkSync(imagePath)  // Delete the image file
          console.log(`Image ${imageFilename} deleted successfully.`)
        } catch (unlinkErr) {
          console.error(`Error deleting image file: ${unlinkErr}`)
          // Continue with report deletion even if image deletion fails
        }
      } else {
        console.log(`Image file not found at path: ${imagePath}`)
      }
    } else {
      console.log("No image associated with this report")
    }

    // Proceed with deleting the report from the database
    const deleteReportQuery = "DELETE FROM reports WHERE id = ?"
    db.query(deleteReportQuery, [id], (err, result) => {
      if (err) {
        console.error("Error deleting report:", err)
        return res.status(500).json({ message: "Error deleting report", error: err })
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: "Report not found" })
      }

      // Rebuild the image similarity index after image deletion to keep it in sync
      try {
        const scriptPath = path.resolve('python/image_similarity.py')
        const dummyPath = path.resolve('uploads/dummy.txt')  // Just need any path to trigger the script

        // Run the Python script to rebuild the index
        const pythonProcess = spawn('python', [scriptPath, dummyPath])

        pythonProcess.stderr.on('data', (data) => {
          console.error(`Python script error: ${data}`)
        })

        pythonProcess.stdout.on('data', (data) => {
          console.log(`Python script output: ${data}`)
        })

        pythonProcess.on('error', (err) => {
          console.error('Failed to start Python process:', err)
        })

        pythonProcess.on('close', (code) => {
          console.log(`Python process exited with code ${code}`)
        })
      } catch (err) {
        console.error('Error rebuilding image index:', err)
        // Don't fail the request if index rebuilding fails
      }

      return res.json({ message: "Report and image deleted successfully" })
    })
  })
})

router.get("/user/:user_id", (req, res) => {
  const { user_id } = req.params

  // 获取用户的实际ID
  const getUserQuery = "SELECT id FROM users WHERE user_id = ?"
  db.query(getUserQuery, [user_id], (err, userData) => {
    if (err) return res.status(500).json(err)
    if (userData.length === 0) return res.status(404).json({ message: "User not found" })
    const userId = userData[0].id
    // 获取用户的所有报告
    const getReportsQuery = "SELECT * FROM reports WHERE uploaded_by = ?"
    db.query(getReportsQuery, [userId], (err, reportsData) => {
      if (err) return res.status(500).json(err)
      return res.json(reportsData)
    })
  })
})

router.post("/find-similar", (req, res) => {
  console.log("route starts here...")
  const { imagePath, currentReportId } = req.body
  console.log("imagePath:", imagePath)

  if (!imagePath) {
    return res.status(400).json({ message: "No image path provided" })
  }

  const fullImagePath = path.resolve('uploads/' + imagePath)
  const scriptPath = path.resolve('python/image_similarity.py')

  console.log(`Script path: ${scriptPath}`)
  console.log(`Image path: ${fullImagePath}`)

  if (!fs.existsSync(fullImagePath)) {
    console.error(`File does not exist: ${fullImagePath}`)
    return res.status(404).json({ message: "Image file not found" })
  }

  const pythonProcess = spawn('C:\\Users\\User\\Desktop\\APU\\Year 3\\Sem 2\\FYP\\fyp-code\\fyp-backend\\python\\venv\\Scripts\\python.exe', [scriptPath, fullImagePath])

  let pythonData = ''
  let pythonError = ''

  pythonProcess.stdout.on('data', (data) => {
    pythonData += data.toString()
  })

  pythonProcess.stderr.on('data', (data) => {
    pythonError += data.toString()
    console.error(`Python Error: ${data.toString()}`)
  })
  // console.log("here? see me?")

  pythonProcess.on('close', async (code) => {
    // console.log("can see this?")
    if (code !== 0) {
      console.error(`Python process exited with code ${code}`)
      console.error(`Error: ${pythonError}`)
      return res.status(500).json({ error: pythonError })
    }

    try {
      const similarImages = JSON.parse(pythonData)

      // For each similar image, find the corresponding report in the database
      const reportPromises = similarImages.map(img => {
        return new Promise((resolve, reject) => {
          const query = "SELECT id, item_name, category, status FROM reports WHERE image_url = ?"
          db.query(query, [img.path], (err, data) => {
            if (err) {
              reject(err)
            } else {
              if (data.length > 0) {
                resolve({
                  ...img,
                  reportId: data[0].id,
                  itemName: data[0].item_name,
                  category: data[0].category,
                  status: data[0].status
                })
              } else {
                resolve(img) // Keep original if no report found
              }
            }
          })
        })
      })

      // Wait for all queries to complete
      let enrichedResults = await Promise.all(reportPromises)

      // Filter out the current report
      if (currentReportId) {
        enrichedResults = enrichedResults.filter(report =>
          !report.reportId || report.reportId.toString() !== currentReportId.toString()
        )
      }

      res.json(enrichedResults)

    } catch (parseError) {
      console.error("Error parsing JSON:", parseError)
      res.status(500).json({ message: "Error parsing response from Python script" })
    }
  })
})

router.put("/:id/status", async (req, res) => {
  const { id } = req.params
  const { status, updatedBy } = req.body

  // Validate status is one of the allowed values
  if (!['p', 'f', 'm', 'v'].includes(status)) {
    return res.status(400).json({ message: "Invalid status value" })
  }

  // Start a transaction to ensure data consistency
  db.beginTransaction(async (err) => {
    if (err) {
      console.error("Transaction error:", err)
      return res.status(500).json({ message: "Database error", error: err })
    }

    try {
      // First, get the current report details to know the report type and claimant info
      const getReportQuery = `
        SELECT r.*, r.report_type, r.owner_id, r.finder_id, 
               u1.user_id as uploader_user_id, u1.id as uploader_db_id,
               CASE WHEN r.report_type = 'found' THEN u2.user_id ELSE NULL END as owner_user_id,
               CASE WHEN r.report_type = 'found' THEN u2.id ELSE NULL END as owner_db_id,
               CASE WHEN r.report_type = 'lost' THEN u3.user_id ELSE NULL END as finder_user_id,
               CASE WHEN r.report_type = 'lost' THEN u3.id ELSE NULL END as finder_db_id,
               r.item_name
        FROM reports r
        JOIN users u1 ON r.uploaded_by = u1.id
        LEFT JOIN users u2 ON r.owner_id = u2.id
        LEFT JOIN users u3 ON r.finder_id = u3.id
        WHERE r.id = ?
      `

      db.query(getReportQuery, [id], (err, reportData) => {
        if (err) {
          return db.rollback(() => {
            res.status(500).json({ message: "Error fetching report details", error: err })
          })
        }

        if (reportData.length === 0) {
          return db.rollback(() => {
            res.status(404).json({ message: "Report not found" })
          })
        }

        const report = reportData[0]
        const isRejecting = (status === 'p' || status === 'm')
        const isApproving = (status === 'v')
        const link = `/report/${id}`

        // Get admin users for notifications
        const getAdminsQuery = "SELECT id FROM users WHERE user_id LIKE 'admin%'"
        db.query(getAdminsQuery, [], (err, adminData) => {
          if (err) {
            return db.rollback(() => {
              res.status(500).json({ message: "Error fetching admin users", error: err })
            })
          }

          // Array to store all notification queries
          let notificationQueries = []
          let notificationParams = []

          // 1. Create notifications for uploader
          let uploaderMessage
          if (isApproving) {
            uploaderMessage = report.report_type === 'found'
              ? `Your found item report for ${report.item_name} has been approved by admin. The item is ready to be claimed by the owner.`
              : `Your lost item report for ${report.item_name} has been approved by admin. You can go to the admin office (Level 3) to claim your item during operating hours 10am-5pm.`
          } else if (isRejecting) {
            const newStatus = report.report_type === 'found' ? 'Pending' : 'Missing'
            uploaderMessage = `Your ${report.report_type} item report for ${report.item_name} has been rejected by admin. The status has been reverted to ${newStatus}.`
          }

          if (uploaderMessage) {
            notificationQueries.push("INSERT INTO notifications (user_id, message, link) VALUES (?, ?, ?)")
            notificationParams.push([report.uploader_db_id, uploaderMessage, link])
          }

          // 2. Create notifications for claimant (owner or finder)
          const claimantDbId = report.report_type === 'found' ? report.owner_db_id : report.finder_db_id
          if (claimantDbId) {
            let claimantMessage
            if (isApproving) {
              claimantMessage = report.report_type === 'found'
                ? `The found item report for ${report.item_name} that identified you as owner has been approved by admin. You can go to the admin office (Level 3) to claim your item during operating hours 10am-5pm.`
                : `The lost item report for ${report.item_name} that identified you as finder has been approved by admin. The owner has been notified to collect the item.`
            } else if (isRejecting) {
              claimantMessage = report.report_type === 'found'
                ? `The found item report for ${report.item_name} that identified you as owner has been rejected by admin. The status has been reverted to Pending.`
                : `The lost item report for ${report.item_name} that identified you as finder has been rejected by admin. The status has been reverted to Missing.`
            }

            if (claimantMessage) {
              notificationQueries.push("INSERT INTO notifications (user_id, message, link) VALUES (?, ?, ?)")
              notificationParams.push([claimantDbId, claimantMessage, link])
            }
          }

          // 3. Create notifications for admins
          let adminMessage
          if (isApproving) {
            adminMessage = `You have approved the ${report.report_type} item report for ${report.item_name}. The ${report.report_type === 'found' ? 'owner' : 'uploader'} has been notified to collect the item.`
          } else if (isRejecting) {
            const newStatus = report.report_type === 'found' ? 'Pending' : 'Missing'
            adminMessage = `You have rejected the ${report.report_type} item report for ${report.item_name}. The status has been reverted to ${newStatus}.`
          }

          if (adminMessage && adminData.length > 0) {
            adminData.forEach(admin => {
              notificationQueries.push("INSERT INTO notifications (user_id, message, link) VALUES (?, ?, ?)")
              notificationParams.push([admin.id, adminMessage, link])
            })
          }

          // Send all notifications
          const sendNotifications = (index, callback) => {
            if (index >= notificationQueries.length) {
              callback()
              return
            }

            db.query(notificationQueries[index], notificationParams[index], (err) => {
              if (err) {
                console.error("Error sending notification:", err)
                // Continue even if notification fails
              }
              sendNotifications(index + 1, callback)
            })
          }

          // Start sending notifications
          sendNotifications(0, () => {
            // Update report status after sending notifications
            let updateQuery
            let updateParams

            if (isRejecting) {
              if (report.report_type === 'found') {
                updateQuery = "UPDATE reports SET status = ?, owner_id = NULL WHERE id = ?"
              } else {
                updateQuery = "UPDATE reports SET status = ?, finder_id = NULL WHERE id = ?"
              }
            } else {
              updateQuery = "UPDATE reports SET status = ? WHERE id = ?"
            }
            updateParams = [status, id]

            db.query(updateQuery, updateParams, (err, result) => {
              if (err) {
                return db.rollback(() => {
                  res.status(500).json({ message: "Error updating status", error: err })
                })
              }

              if (result.affectedRows === 0) {
                return db.rollback(() => {
                  res.status(404).json({ message: "Report not found" })
                })
              }

              // Commit the transaction
              db.commit((err) => {
                if (err) {
                  return db.rollback(() => {
                    res.status(500).json({ message: "Commit error", error: err })
                  })
                }
                res.json({ message: "Status updated successfully" })
              })
            })
          })
        })
      })
    } catch (error) {
      db.rollback(() => {
        res.status(500).json({ message: "Error updating status", error: error })
      })
    }
  })
})

router.put("/:id/claimant", async (req, res) => {
  console.log('Request body:', req.body)
  const { id } = req.params
  const { claimantId, reportType, updatedBy } = req.body

  // Start a transaction
  db.beginTransaction(async (err) => {
    if (err) {
      console.error("Transaction error:", err)
      return res.status(500).json({ message: "Database error", error: err })
    }

    try {
      // Directly set claimantUserId from claimantId (no need to query the database)
      const claimantUserId = claimantId
      console.log('claimantUserId: ', claimantUserId)

      // 2. Update the report with the claimant's id and change status to 'f' (found)
      let updateQuery
      let updateParams

      if (reportType === 'found') {
        updateQuery = "UPDATE reports SET status = 'f', owner_id = ? WHERE id = ?"
      } else {
        updateQuery = "UPDATE reports SET status = 'f', finder_id = ? WHERE id = ?"
      }

      updateParams = [claimantUserId, id]

      db.query(updateQuery, updateParams, (err, result) => {
        if (err) {
          return db.rollback(() => {
            res.status(500).json({ message: "Error updating report", error: err })
          })
        }

        if (result.affectedRows === 0) {
          return db.rollback(() => {
            res.status(404).json({ message: "Report not found" })
          })
        }

        // 3. Get report details for notification system
        const getReportQuery = `
          SELECT r.*, u1.user_id as uploader_user_id, u1.id as uploader_id
          FROM reports r
          JOIN users u1 ON r.uploaded_by = u1.id
          WHERE r.id = ?`

        db.query(getReportQuery, [id], (err, reportData) => {
          if (err) {
            return db.rollback(() => {
              res.status(500).json({ message: "Error fetching report details", error: err })
            })
          }

          if (reportData.length === 0) {
            return db.rollback(() => {
              res.status(404).json({ message: "Report details not found" })
            })
          }

          const report = reportData[0]

          // Call the notification endpoint to handle all notifications
          // This replaces our previous notification creation code

          // Commit the transaction first
          db.commit((err) => {
            if (err) {
              return db.rollback(() => {
                res.status(500).json({ message: "Commit error", error: err })
              })
            }

            // After successful commit, trigger notifications via the notifications API
            fetch('http://localhost:8800/api/notifications/report-claimed', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                reportId: id,
                reportType: reportType,
                claimantId: claimantId, // Pass the claimantId as is
                reportUserId: report.uploader_user_id,
                itemName: report.item_name
              })
            }).catch(err => {
              console.error("Error creating notifications:", err)
              // We don't want to fail the entire transaction if just notifications fail
            })

            res.json({ message: "Report updated successfully" })
          })
        })
      })
    } catch (error) {
      db.rollback(() => {
        res.status(500).json({ message: "Error updating report", error: error })
      })
    }

  })
})

router.get("/verify-user/:userId", (req, res) => {
  const { userId } = req.params

  const query = "SELECT id FROM users WHERE user_id = ?"

  db.query(query, [userId], (err, data) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Database error", error: err })
    }

    return res.json({ exists: data.length > 0, userId: userId })
  })
})

router.get("/:id/with-users", (req, res) => {
  const id = req.params.id

  const query = `
    SELECT r.*, 
           u1.user_id AS uploader_user_id,
           u2.user_id AS owner_user_id,
           u3.user_id AS finder_user_id
    FROM reports r
    LEFT JOIN users u1 ON r.uploaded_by = u1.id
    LEFT JOIN users u2 ON r.owner_id = u2.id
    LEFT JOIN users u3 ON r.finder_id = u3.id
    WHERE r.id = ?
  `

  db.query(query, [id], (err, results) => {
    if (err) return res.status(500).json({ error: err.message })
    if (results.length === 0) return res.status(404).json({ message: "Report not found" })

    const report = results[0]
    res.json(report)
  })
})

export default router