// fyp-backend/config/db.js
import mysql from "mysql"

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "faye1110",
  database: "lost_and_found"
})

db.connect((err) => {
  if (err) {
    console.error('Database connection error:', err)
    return
  }
  console.log('Connected to MySQL database')
})

export default db
