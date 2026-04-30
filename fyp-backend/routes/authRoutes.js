// fyp-backend/routes/authRoutes.js
import express from "express"
import { login, register } from "../controllers/authController.js" // Import the login and register controllers

const router = express.Router()

router.post("/login", login) // Use the login function from authController
router.post("/register", register) // Add registration endpoint

export default router