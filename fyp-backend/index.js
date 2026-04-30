// fyp-backend/index.js
import express from "express"
import cors from "cors"
import authRoutes from "./routes/authRoutes.js"
import reportRoutes from "./routes/reportRoutes.js"
import userRoutes from "./routes/userRoutes.js"
import chatRoutes from "./routes/chatRoutes.js"
import codeRoutes from "./routes/codeRoutes.js"
import notificationRoutes from './routes/notificationRoutes.js'
import chatbotRoutes from './routes/chatbotRoutes.js'
import path from 'path'
import axios from 'axios'
import fs from 'fs'

const app = express()

const __dirname = path.resolve()

app.use(cors({
  origin: 'http://localhost:3000',
  methods: ['GET', 'POST', 'DELETE', 'PUT'],  // Added PUT
  allowedHeaders: ['Content-Type', 'Authorization'],
  optionsSuccessStatus: 204,
}))

app.use(express.json())
app.use("/auth", authRoutes)
app.use("/users", userRoutes)
app.use("/reports", reportRoutes)
app.use("/chats", chatRoutes)
app.use("/codes", codeRoutes)
app.use('/notifications', notificationRoutes)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')))
app.use('/api/chatbot', chatbotRoutes)

app.get("/", (req, res) => {
  res.send("Hello, this is the backend!")
})

app.use((err, req, res, next) => {
  console.error(err.stack)
  res.status(500).send('Something went wrong!')
})

// In your main App.js or before UserChats component
axios.interceptors.request.use(request => {
  console.log('Starting Request', request)
  return request
})

axios.interceptors.response.use(response => {
  console.log('Response:', response)
  return response
}, error => {
  console.log('Response Error:', error.response)
  return Promise.reject(error)
})

app.listen(3001, () => {
  console.log("Server running on http://localhost:3001")
})