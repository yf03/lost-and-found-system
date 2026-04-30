// fyp-backend/routes/userRoutes.js
import express from 'express'
import db from '../config/db.js'
import bcrypt from 'bcrypt'

const router = express.Router()

// Fetch the latest 5 users based on their registration date
// This specific route must come before the parametric route
router.get('/latest', (req, res) => {
  try {
    // Ensure we're using a column that actually exists in the database
    // Check if it's created_at, registration_date, or another field
    const query = "SELECT user_id, name, email, created_at AS registration_date FROM users ORDER BY created_at DESC LIMIT 3"

    db.query(query, (err, data) => {
      if (err) {
        console.error("Database error:", err)
        return res.status(500).json({ error: err.message })
      }
      return res.json(data)
    })
  } catch (error) {
    console.error("Server error:", error)
    return res.status(500).json({ error: error.message })
  }
})

router.get('/', (req, res) => {
  const query = "SELECT user_id, name, email, created_at AS registration_date FROM users ORDER BY created_at DESC"
  db.query(query, (err, data) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ error: err.message })
    }
    return res.json(data)
  })
})

// Fetch user profile by user_id
router.get('/:user_id', (req, res) => {
  const { user_id } = req.params
  const query = "SELECT * FROM users WHERE user_id = ?"

  db.query(query, [user_id], (err, data) => {
    if (err) return res.status(500).json(err)
    if (data.length === 0) return res.status(404).json({ message: "User not found" })
    return res.json(data[0])
  })
})

// Update user information
router.put('/:user_id', (req, res) => {
  const { user_id } = req.params
  const { name, email } = req.body

  const query = "UPDATE users SET name = ?, email = ? WHERE user_id = ?"

  db.query(query, [name, email, user_id], (err, result) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ error: err.message })
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "User not found" })
    }

    return res.json({ message: "User updated successfully" })
  })
})

// Delete user
router.delete('/:user_id', (req, res) => {
  const { user_id } = req.params

  // First get the user's internal database ID from user_id (which is the external ID string like "stu001")
  const getUserIdQuery = "SELECT id FROM users WHERE user_id = ?"

  db.query(getUserIdQuery, [user_id], (userErr, userData) => {
    if (userErr) {
      console.error("Database error:", userErr)
      return res.status(500).json({ error: userErr.message })
    }

    if (userData.length === 0) {
      return res.status(404).json({ message: "User not found" })
    }

    const dbUserId = userData[0].id // This is the internal numeric ID that foreign keys reference

    // Start a transaction to ensure data integrity
    db.beginTransaction(err => {
      if (err) {
        console.error("Transaction error:", err)
        return res.status(500).json({ error: err.message })
      }

      // 1. Delete messages where user is either sender or receiver
      const deleteMessagesQuery = "DELETE FROM messages WHERE sender_id = ? OR receiver_id = ?"
      db.query(deleteMessagesQuery, [dbUserId, dbUserId], (messagesErr) => {
        if (messagesErr) {
          return db.rollback(() => {
            console.error("Error deleting messages:", messagesErr)
            res.status(500).json({ error: messagesErr.message })
          })
        }

        // 2. Delete notifications related to this user
        const deleteNotificationsQuery = "DELETE FROM notifications WHERE user_id = ?"
        db.query(deleteNotificationsQuery, [dbUserId], (notificationsErr) => {
          if (notificationsErr) {
            return db.rollback(() => {
              console.error("Error deleting notifications:", notificationsErr)
              res.status(500).json({ error: notificationsErr.message })
            })
          }

          // 3. Delete verification codes for this user
          const deleteCodesQuery = "DELETE FROM verification_codes WHERE send_to = ?"
          db.query(deleteCodesQuery, [dbUserId], (codesErr) => {
            if (codesErr) {
              return db.rollback(() => {
                console.error("Error deleting verification codes:", codesErr)
                res.status(500).json({ error: codesErr.message })
              })
            }

            // 4. Set owner_id and finder_id to NULL where they match this user's id
            const updateReportOwnersQuery = "UPDATE reports SET owner_id = NULL WHERE owner_id = ?"
            db.query(updateReportOwnersQuery, [dbUserId], (updateOwnersErr) => {
              if (updateOwnersErr) {
                return db.rollback(() => {
                  console.error("Error updating report owners:", updateOwnersErr)
                  res.status(500).json({ error: updateOwnersErr.message })
                })
              }

              const updateReportFindersQuery = "UPDATE reports SET finder_id = NULL WHERE finder_id = ?"
              db.query(updateReportFindersQuery, [dbUserId], (updateFindersErr) => {
                if (updateFindersErr) {
                  return db.rollback(() => {
                    console.error("Error updating report finders:", updateFindersErr)
                    res.status(500).json({ error: updateFindersErr.message })
                  })
                }

                // 5. Delete reports uploaded by this user
                const deleteReportsQuery = "DELETE FROM reports WHERE uploaded_by = ?"
                db.query(deleteReportsQuery, [dbUserId], (reportsErr) => {
                  if (reportsErr) {
                    return db.rollback(() => {
                      console.error("Error deleting reports:", reportsErr)
                      res.status(500).json({ error: reportsErr.message })
                    })
                  }

                  // 6. Finally delete the user
                  const deleteUserQuery = "DELETE FROM users WHERE id = ?"
                  db.query(deleteUserQuery, [dbUserId], (userDeleteErr, result) => {
                    if (userDeleteErr) {
                      return db.rollback(() => {
                        console.error("Error deleting user:", userDeleteErr)
                        res.status(500).json({ error: userDeleteErr.message })
                      })
                    }

                    // Commit the transaction
                    db.commit(commitErr => {
                      if (commitErr) {
                        return db.rollback(() => {
                          console.error("Error committing transaction:", commitErr)
                          res.status(500).json({ error: commitErr.message })
                        })
                      }

                      return res.json({
                        message: "User and all related data deleted successfully",
                        deletedUserId: user_id
                      })
                    })
                  })
                })
              })
            })
          })
        })
      })
    })
  })
})

// Get next available user ID for a specific role
router.get('/next-id/:role', (req, res) => {
  const { role } = req.params

  // Validate role
  const validRoles = ['stu', 'stf', 'lec', 'visitor', 'admin']
  if (!validRoles.includes(role)) {
    return res.status(400).json({ error: 'Invalid role specified' })
  }

  // Query to find the highest numbered ID for the given role
  const query = `
    SELECT user_id 
    FROM users 
    WHERE user_id LIKE ?
    ORDER BY user_id DESC 
    LIMIT 1
  `

  db.query(query, [`${role}%`], (err, result) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ error: err.message })
    }

    let nextId

    if (result.length === 0) {
      // No existing users with this role, start with 001
      nextId = `${role}001`
    } else {
      // Extract the numeric part and increment
      const latestId = result[0].user_id
      const numericPart = latestId.substring(role.length)
      const nextNumber = parseInt(numericPart, 10) + 1
      // Format with leading zeros (e.g., 001, 012, 123)
      nextId = `${role}${nextNumber.toString().padStart(numericPart.length, '0')}`
    }

    return res.json({ nextId })
  })
})

// Create new user
router.post('/', async (req, res) => {
  try {
    const { name, email, password, user_id } = req.body

    // Basic validation
    if (!name || !email || !password || !user_id) {
      return res.status(400).json({ error: 'All fields are required' })
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Invalid email format' })
    }

    // User ID validation
    const validPrefixes = ['stu', 'stf', 'lec', 'visitor', 'admin']
    const prefix = user_id.match(/^[a-z]+/)?.[0]
    if (!prefix || !validPrefixes.includes(prefix)) {
      return res.status(400).json({ error: 'User ID must start with a valid prefix (stu, stf, lec, visitor, admin)' })
    }

    // Import bcrypt using ES module syntax if you're using ES modules
    // If you're using CommonJS, you'll need to adjust this part
    const bcrypt = await import('bcrypt')
    const saltRounds = 10

    // Hash password
    const hash = await bcrypt.hash(password, saltRounds)

    // Insert user into database
    const query = "INSERT INTO users (name, email, password, user_id) VALUES (?, ?, ?, ?)"

    db.query(query, [name, email, hash, user_id], (dbErr, result) => {
      if (dbErr) {
        console.error("Database error:", dbErr)

        // Handle duplicate email
        if (dbErr.code === 'ER_DUP_ENTRY') {
          return res.status(400).json({ error: 'Email address already in use' })
        }

        return res.status(500).json({ error: dbErr.message })
      }

      return res.status(201).json({
        message: 'User created successfully',
        id: result.insertId,
        user_id: user_id
      })
    })
  } catch (error) {
    console.error("Server error:", error)
    return res.status(500).json({ error: error.message || 'Something went wrong!' })
  }
})

// For user verification
router.get("/users/verify/:userId", (req, res) => {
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

router.get("/:id", (req, res) => {
  const id = req.params.id

  const query = "SELECT user_id FROM users WHERE id = ?"
  db.query(query, [id], (err, results) => {
    if (err) return res.status(500).json({ error: err.message })
    if (results.length === 0) return res.status(404).json({ message: "User not found" })

    res.json({
      user_id: results[0].user_id
    })
  })
})

router.get("/verify/:userId", (req, res) => {
  const userId = req.params.userId

  const query = "SELECT id FROM users WHERE user_id = ?"
  db.query(query, [userId], (err, results) => {
    if (err) return res.status(500).json({ error: err.message })

    if (results.length === 0) {
      return res.json({ exists: false })
    }

    res.json({
      exists: true,
      id: results[0].id
    })
  })
})

export default router