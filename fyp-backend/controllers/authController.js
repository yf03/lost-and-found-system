import db from "../config/db.js" // Import database connection
import bcrypt from "bcrypt"

// Login logic
export const login = async (req, res) => {
  console.log("Login request received", req.body) // Log the incoming data

  try {
    // Check if it's email login (visitor) or user_id login (regular user)
    if (req.body.email) {
      // Visitor login with email and password
      const sql = "SELECT * FROM users WHERE email = ?"

      db.query(sql, [req.body.email], async (err, data) => {
        if (err) {
          console.error("Database error:", err)
          return res.status(500).json("Error occurred during login")
        }

        if (data.length > 0) {
          // Compare hashed password
          console.log("Password received: ", req.body.password)
          console.log("Database password: ", data[0].password)
          const match = await bcrypt.compare(req.body.password, data[0].password)

          if (match) {
            return res.json({
              message: "Login Successfully",
              user_id: data[0].user_id,
              name: data[0].name
            })
          } else {
            return res.status(401).json("Invalid password")
          }
        } else {
          return res.status(404).json("Invalid username")
        }
      })
    } else if (req.body.user_id) {
      // Regular login with user_id and password (user_id login)
      const sql = "SELECT * FROM users WHERE user_id = ?"

      db.query(sql, [req.body.user_id], async (err, data) => {
        if (err) {
          return res.status(500).json("Error")
        }
        if (data.length > 0) {
          // Compare hashed password
          console.log("Password received: ", req.body.password)
          console.log("Database password: ", data[0].password)
          const match = await bcrypt.compare(req.body.password, data[0].password)

          if (match) {
            return res.json({
              message: "Login Successfully",
              user_id: data[0].user_id,
              name: data[0].name
            })
          } else {
            return res.status(401).json("Invalid password")
          }
        } else {
          return res.status(404).json("Invalid username")
        }
      })
    } else {
      return res.status(400).json("Invalid login request")
    }
  } catch (error) {
    console.error("Login error:", error)
    return res.status(500).json("Error during login process")
  }
}

// Register new visitor
export const register = async (req, res) => {
  console.log("Registration request received", req.body)

  try {
    const { email, password } = req.body

    if (!email || !password) {
      return res.status(400).json("Email and password are required")
    }

    // Check if email already exists
    db.query("SELECT * FROM users WHERE email = ?", [email], async (err, result) => {
      if (err) {
        console.error("Database error:", err)
        return res.status(500).json("Error checking existing user")
      }

      if (result.length > 0) {
        return res.status(409).json("Email already registered")
      }

      // Generate unique visitor ID
      // First, get the count of visitors to determine the next number
      db.query("SELECT COUNT(*) as count FROM users WHERE user_id LIKE 'visitor%'", async (err, countResult) => {
        if (err) {
          console.error("Error counting visitors:", err)
          return res.status(500).json("Error generating visitor ID")
        }

        const visitorCount = countResult[0].count + 1
        const visitorId = `visitor${visitorCount.toString().padStart(3, '0')}`
        const visitorName = `Visitor${visitorCount.toString().padStart(3, '0')}`

        // Hash password
        const saltRounds = 10
        const hashedPassword = await bcrypt.hash(password, saltRounds)

        // Insert new visitor
        const insertSql = "INSERT INTO users (name, email, password, user_id) VALUES (?, ?, ?, ?)"
        db.query(insertSql, [visitorName, email, hashedPassword, visitorId], (err, result) => {
          if (err) {
            console.error("Error registering visitor:", err)
            return res.status(500).json("Registration failed")
          }

          return res.status(201).json({
            message: "Registered successfully",
            user_id: visitorId,
            name: visitorName
          })
        })
      })
    })
  } catch (error) {
    console.error("Registration error:", error)
    return res.status(500).json("Error during registration process")
  }
}