import db from "./db.js" // Import database connection
import bcrypt from "bcrypt"

// Function to rehash passwords for existing users
export const rehashPasswords = async () => {
  try {
    // Query all users that don't have hashed passwords
    const sql = "SELECT * FROM users WHERE password NOT LIKE '$2a$%'" // Assuming hashed passwords start with '$2a$' for bcrypt
    db.query(sql, async (err, users) => {
      if (err) {
        console.error("Error fetching users:", err)
        return
      }

      if (users.length === 0) {
        console.log("No users with plaintext passwords found.")
        return
      }

      // Loop through each user and hash their password
      for (const user of users) {
        try {
          const hashedPassword = await bcrypt.hash(user.password, 10) // Hash the password

          // Update the password with the hashed version
          const updateSql = "UPDATE users SET password = ? WHERE user_id = ?"
          db.query(updateSql, [hashedPassword, user.user_id], (err, result) => {
            if (err) {
              console.error(`Error updating password for user ${user.user_id}:`, err)
            } else {
              console.log(`Password updated for user ${user.user_id}`)
            }
          })
        } catch (error) {
          console.error("Error hashing password for user", user.user_id, error)
        }
      }
    })
  } catch (error) {
    console.error("Error during password rehashing process:", error)
  }
}

// Run the rehashPasswords function to update all passwords
rehashPasswords()
