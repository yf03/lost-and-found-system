// fyp-client/src/services/chatbotService.js
import axios from 'axios'

const API_URL = 'http://localhost:3001/api/chatbot'

export const fetchUserReports = async (userId) => {
  try {
    const response = await axios.get(`${API_URL}/user-reports/${userId}`)
    return response.data
  } catch (error) {
    console.error('Error fetching user reports:', error)
    throw error
  }
}

export const getReportStatus = async (reportId) => {
  try {
    const response = await axios.get(`${API_URL}/report-status/${reportId}`)
    return response.data
  } catch (error) {
    console.error('Error fetching report status:', error)
    throw error
  }
}

export const createReport = async (reportData) => {
  try {
    const response = await axios.post(`${API_URL}/create-report`, reportData)
    return response.data
  } catch (error) {
    console.error('Error creating report:', error)
    throw error
  }
}

export const getSimilarReports = async (reportId) => {
  try {
    const response = await axios.get(`${API_URL}/similar-reports/${reportId}`)
    return response.data
  } catch (error) {
    console.error('Error finding similar reports:', error)
    throw error
  }
}