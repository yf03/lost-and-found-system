// fyp-client/src/components/Chatbot.js
import { useState, useEffect, useRef } from 'react'
import axios from 'axios'
import { SendIcon, ImageIcon, Loader2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import DateTimePicker from './DateTimePicker'

function Chatbot () {
  const [messages, setMessages] = useState([
    {
      text: "Hi there! I'm your Lost & Found Assistant. I can help you:\n1. Create a new report\n2. Check for similar reports\n3. Track your report status\n\nWhat would you like to do today?",
      sender: 'bot',
      options: [
        { text: 'Create a new report', value: 'create' },
        { text: 'Check similar reports', value: 'similar' },
        { text: 'Track my report status', value: 'track' }
      ]
    }
  ])
  const [input, setInput] = useState('')
  const [currentFlow, setCurrentFlow] = useState(null)
  const [flowStep, setFlowStep] = useState(0)
  const [reportData, setReportData] = useState({})
  const [isLoading, setIsLoading] = useState(false)
  const [selectedImage, setSelectedImage] = useState(null)
  const [userReports, setUserReports] = useState([])
  const [selectedReportForSimilar, setSelectedReportForSimilar] = useState(null)
  const messagesEndRef = useRef(null)
  const fileInputRef = useRef(null)
  const navigate = useNavigate()

  // Check if user is logged in
  const userId = localStorage.getItem('user_id')
  const isLoggedIn = !!userId

  // Scroll to bottom on new messages
  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Fetch user reports when needed
  useEffect(() => {
    if ((currentFlow === 'similar' || currentFlow === 'track') && isLoggedIn && flowStep === 1) {
      fetchUserReports()
    }
  }, [currentFlow, flowStep, isLoggedIn])

  useEffect(() => {
    // Update this condition to properly catch when to display the summary after remarks are added
    if (currentFlow === 'create' &&
      ((flowStep === 10) ||
        // (flowStep === 9.5 && input !== 'yes_remarks' && input !== 'no_remarks') ||
        (flowStep === 9 && input === 'no_remarks'))) {
      displayReportSummary()
    }
  }, [reportData, flowStep, input])

  // useEffect(() => {
  //   if (window.location.pathname.startsWith('/report/') && isOpen) {
  //     setIsOpen(false)
  //   }
  // }, [window.location.pathname])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const fetchUserReports = async () => {
    try {
      setIsLoading(true)
      const response = await axios.get(`http://localhost:3001/reports/user/${userId}`)
      setUserReports(response.data)
      setIsLoading(false)

      if (response.data.length === 0) {
        addMessage("You don't have any reports yet.", 'bot')
        setCurrentFlow(null)
      } else {
        const reportOptions = response.data.map(report => ({
          text: `${report.item_name} (${report.report_type})`,
          value: report.id
        }))

        addMessage(
          currentFlow === 'similar'
            ? "Please select a report to check for similar items:"
            : "Which report's status would you like to check?",
          'bot',
          reportOptions
        )
      }
    } catch (error) {
      console.error("Error fetching reports:", error)
      addMessage("Sorry, I couldn't fetch your reports. Please try again later.", 'bot')
      setIsLoading(false)
    }
  }

  const addMessage = (text, sender, options = null, imageUrl = null) => {
    setMessages(prev => [...prev, { text, sender, options, imageUrl }])
  }

  const handleSend = () => {
    if (!input.trim() && !selectedImage) return

    // Add user message
    if (input.trim()) {
      addMessage(input, 'user')
    } else if (selectedImage) {
      addMessage("📷 ImageIcon uploaded", 'user')
    }

    processUserInput(input)
    setInput('')
    setSelectedImage(null)
  }

  const handleOptionClick = (option) => {
    addMessage(option.text, 'user')
    processUserInput(option.value)
  }

  const handleFileSelect = (e) => {
    const file = e.target.files[0]
    if (file) {
      const imageUrl = URL.createObjectURL(file)
      setSelectedImage(file)
      addMessage("📷 Image selected", 'user', null, imageUrl)

      // Handle both create and edit flow
      if (currentFlow === 'create' && flowStep === 7) {
        setReportData(prev => ({ ...prev, image: file }))
        processUserInput('image_uploaded')
      } else if (currentFlow === 'create' && flowStep === 17) {
        // For edit flow
        setReportData(prev => ({ ...prev, image: file }))
        processUserInput('edit_image_uploaded')
      }
    }
  }

  const triggerFileInput = () => {
    fileInputRef.current.click()
  }

  const resetChatbot = () => {
    setCurrentFlow(null)
    setFlowStep(0)
    setReportData({})
    addMessage("What would you like to do next?", 'bot', [
      { text: 'Create a new report', value: 'create' },
      { text: 'Check similar reports', value: 'similar' },
      { text: 'Track my report status', value: 'track' }
    ])
  }

  const submitReport = async () => {
    try {
      setIsLoading(true)

      // Format the data for submission
      const formData = new FormData()

      // Add user_id
      formData.append('user_id', userId)

      // Ensure level is handled correctly
      if (reportData.location_type === 'other') {
        formData.append('level', 'Other')
      } else if (reportData.level) {
        formData.append('level', reportData.level)
      } else {
        formData.append('level', 'Other')
      }

      // Add all report data
      for (const key in reportData) {
        if (key !== 'level' && key !== 'location_type') { // Skip level as we already handled it
          formData.append(key, reportData[key])
        }
      }

      const response = await axios.post('http://localhost:3001/reports', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })

      setIsLoading(false)

      if (response.data.reportId) {
        addMessage(`Your report has been successfully created!`, 'bot', [
          {
            text: 'View report',
            value: `view_report_${response.data.reportId}`,
            action: () => {
              navigate(`/report/${response.data.reportId}`)
              resetChatbot()
            }
          },
          { text: 'Start over', value: 'reset' }
        ])
      } else {
        addMessage("There was an issue creating your report. Please try again.", 'bot')
      }
    } catch (error) {
      console.error("Error submitting report:", error)
      setIsLoading(false)
      addMessage("Sorry, there was an error creating your report. Please try again later.", 'bot')
    }
  }

  const fetchSimilarReports = async (reportId) => {
    try {
      setIsLoading(true)

      // First get the report details to check if it has an image
      const reportResponse = await axios.get(`http://localhost:3001/reports/${reportId}`)
      const report = reportResponse.data

      if (!report.image_url) {
        setIsLoading(false)
        addMessage("This report doesn't have an image, so I can't search for visual similarities.", 'bot')
        resetChatbot()
        return
      }

      // Now search for similar reports
      const response = await axios.post('http://localhost:3001/reports/find-similar', {
        imagePath: report.image_url,
        currentReportId: reportId
      })

      setIsLoading(false)

      // Filter reports with similarity > 0.1 and not marked as found
      const filteredReports = response.data.filter(item => {
        const similarityScore = 1 - item.distance
        return similarityScore > 0.1 && item.status !== 'f' && item.reportId
      })

      if (filteredReports.length === 0) {
        addMessage("I couldn't find any similar reports at this time.", 'bot')
      } else {
        addMessage(`I found ${filteredReports.length} similar reports! Here they are:`, 'bot')

        // Add each similar report as a separate message with a link
        filteredReports.forEach(item => {
          const similarity = ((1 - item.distance) * 100).toFixed(0)
          addMessage(
            `${item.itemName || 'Item'} - ${similarity}% similar`,
            'bot',
            [{ text: 'View report', value: `view_report_${item.reportId}` }]
          )
        })
      }

      // Reset or offer next actions
      addMessage("What would you like to do next?", 'bot', [
        { text: 'Start over', value: 'reset' },
        { text: 'Check another report', value: 'similar' }
      ])

    } catch (error) {
      console.error("Error fetching similar reports:", error)
      setIsLoading(false)
      addMessage("Sorry, I couldn't search for similar reports at this time. Please try again later.", 'bot')
    }
  }

  const fetchReportStatus = async (reportId) => {
    try {
      setIsLoading(true)
      const response = await axios.get(`http://localhost:3001/reports/${reportId}`)
      const report = response.data
      setIsLoading(false)

      // Map status codes to readable text
      const statusMap = {
        'p': 'Pending',
        'f': 'Found/Claimed',
        'm': 'Missing'
      }

      const statusText = statusMap[report.status] || report.status

      addMessage(`Status for "${report.item_name}": ${statusText}`, 'bot', [
        { text: 'View full details', value: `view_report_${reportId}` },
        { text: 'Check another report', value: 'track' },
        { text: 'Start over', value: 'reset' }
      ])

    } catch (error) {
      console.error("Error fetching report status:", error)
      setIsLoading(false)
      addMessage("Sorry, I couldn't fetch the report status. Please try again later.", 'bot')
    }
  }

  const processUserInput = (input) => {
    if (input === 'yes_remarks') {
      addMessage("Please enter your additional remarks:", 'bot')
      setFlowStep(9.5)
      return
    } else if (input === 'no_remarks') {
      setReportData(prev => ({ ...prev, additional_remarks: '' }))
      setFlowStep(10)
      // displayReportSummary()
      return
    }

    if (input === 'image_uploaded') {
      // After image is uploaded, move to the next step
      setFlowStep(8)
      if (reportData.report_type === 'lost') {
        addMessage("Do you want to offer a reward? (enter amount in RM or 'no')", 'bot')
      } else {
        setFlowStep(9)
        addMessage("Any additional remarks or details you'd like to add?", 'bot', [
          { text: 'Yes', value: 'yes_remarks' },
          { text: 'No', value: 'no_remarks' }
        ])
      }

      return
    }

    // Handle view report action first regardless of flow state
    if (typeof input === 'string' && input.startsWith('view_report_')) {
      const reportId = input.split('view_report_')[1]
      if (reportId) {
        navigate(`/report/${reportId}`)
        resetChatbot()
        return // Exit after handling
      }
    }

    // If not in a flow, check for main menu selection
    if (!currentFlow) {
      switch (input) {
        case 'create':
          if (!isLoggedIn) {
            addMessage("You need to be logged in to create a report. Please log in first.", 'bot', [
              { text: 'Go to login', value: 'goto_login' }
            ])
            return
          }
          setCurrentFlow('create')
          setFlowStep(1)
          addMessage("Let's create a new report. Is this a lost or found item?", 'bot', [
            { text: 'Lost item', value: 'lost' },
            { text: 'Found item', value: 'found' }
          ])
          break

        case 'similar':
          if (!isLoggedIn) {
            addMessage("You need to be logged in to check similar reports. Please log in first.", 'bot', [
              { text: 'Go to login', value: 'goto_login' }
            ])
            return
          }
          setCurrentFlow('similar')
          setFlowStep(1)
          // fetchUserReports will be triggered by useEffect
          addMessage("Let me fetch your reports...", 'bot')
          break

        case 'track':
          if (!isLoggedIn) {
            addMessage("You need to be logged in to track report status. Please log in first.", 'bot', [
              { text: 'Go to login', value: 'goto_login' }
            ])
            return
          }
          setCurrentFlow('track')
          setFlowStep(1)
          // fetchUserReports will be triggered by useEffect
          addMessage("Let me fetch your reports...", 'bot')
          break

        case 'reset':
          resetChatbot()
          break

        case 'goto_login':
          navigate('/login')
          break

        default:
          addMessage("I'm not sure what you're asking. Can you select one of the options below?", 'bot', [
            { text: 'Create a new report', value: 'create' },
            { text: 'Check similar reports', value: 'similar' },
            { text: 'Track my report status', value: 'track' }
          ])
      }
      return
    }

    // Handle flows
    switch (currentFlow) {
      case 'create':
        handleCreateFlow(input)
        break

      case 'similar':
        handleSimilarFlow(input)
        break

      case 'track':
        handleTrackFlow(input)
        break

      default:
        addMessage("Sorry, I didn't understand that. Can you please provide a valid response?", 'bot')
        break
    }
  }

  const displayReportSummary = () => {
    // Format category for display
    const categoryMap = {
      'ele': 'Electronics',
      'idk': 'Personal ID & Keys',
      'pac': 'Personal Accessories',
      'bgw': 'Bags & Wallets',
      'dcm': 'Documents',
      'oth': 'Other'
    }

    const formattedCategory = categoryMap[reportData.category] || reportData.category

    let imageDisplay = 'None'
    if (reportData.image) {
      if (typeof reportData.image === 'object' && reportData.image.name) {
        imageDisplay = reportData.image.name // Use the filename
      } else if (reportData.image_url) {
        // If image_url exists (from a fetched report)
        const urlParts = reportData.image_url.split('/')
        imageDisplay = urlParts[urlParts.length - 1] // Get the filename from URL
      } else {
        imageDisplay = 'Uploaded'
      }
    }

    // Build the summary without unnecessary newlines
    let summary = ` 
      Report Type: ${reportData.report_type === 'lost' ? 'Lost' : 'Found'}<br />
      Item Name: ${reportData.item_name || 'N/A'}<br />
      Description: ${reportData.description || 'N/A'}<br />
      Category: ${formattedCategory || 'N/A'}<br />
      ${reportData.report_type === 'lost' ? `Lost Date: ${reportData.lost_datetime || 'N/A'}` : `Found Date: ${reportData.found_datetime || 'N/A'}`}<br />
      Location: ${reportData.location || 'N/A'}<br />
      ${reportData.report_type === 'lost' ? (reportData.reward ? `Reward: RM ${reportData.reward}` : 'Reward: None') + '<br />' : ''}
      ${reportData.image ? `Image: ${imageDisplay}` : 'Image: None'}<br />
      Additional Remarks: ${reportData.additional_remarks || 'None'}
    `

    // Remove any extra blank lines caused by empty fields
    summary = summary.replace(/<br \/>[\s]*<br \/>/g, '<br />')  // Remove extra line breaks between sections
    summary = summary.replace(/<br \/>$/, '')  // Remove trailing <br /> at the end

    addMessage("Here's a summary of your report:<br />" + summary, 'bot', [
      { text: 'Submit report', value: 'submit' },
      { text: 'Edit report', value: 'edit' },
      { text: 'Cancel', value: 'cancel' }
    ])
  }

  const handleEditSelection = (input) => {
    switch (input) {
      case 'edit_name':
        addMessage("Please enter the new item name:", 'bot')
        setFlowStep(12)
        break

      case 'edit_description':
        addMessage("Please enter the new description:", 'bot')
        setFlowStep(13)
        break

      case 'edit_category':
        addMessage("Select a new category:", 'bot', [
          { text: 'Electronics', value: 'ele' },
          { text: 'Personal ID & Keys', value: 'idk' },
          { text: 'Personal Accessories', value: 'pac' },
          { text: 'Bags & Wallets', value: 'bgw' },
          { text: 'Documents', value: 'dcm' },
          { text: 'Other', value: 'oth' }
        ])
        setFlowStep(14)
        break

      case 'edit_datetime':
        if (reportData.report_type === 'lost') {
          addMessage("When did you lose the item?", 'bot', [
            { text: 'Select date and time', value: 'show_date_picker', isDatePicker: true }
          ])
        } else {
          addMessage("When did you find the item?", 'bot', [
            { text: 'Select date and time', value: 'show_date_picker', isDatePicker: true }
          ])
        }
        setFlowStep(15)
        break

      case 'edit_location':
        setFlowStep(16)
        addMessage("Where was the item lost/found?", 'bot', [
          { text: 'Level 1', value: 'edit_level1' },
          { text: 'Level 2', value: 'edit_level2' },
          { text: 'Level 3', value: 'edit_level3' },
          { text: 'Level 4', value: 'edit_level4' },
          { text: 'Level 5', value: 'edit_level5' },
          { text: 'Level 6', value: 'edit_level6' },
          { text: 'Level 7', value: 'edit_level7' },
          { text: 'Level 8', value: 'edit_level8' },
          { text: 'Level 9', value: 'edit_level9' },
          { text: 'Other', value: 'edit_other_location' }
        ])
        // processUserInput('edit_location')
        break

      case 'edit_image':
        if (reportData.image) {
          // If there's already an image, offer to replace or remove it
          addMessage("Do you want to upload a new image?", 'bot', [
            { text: 'Yes, upload new image', value: 'yes_image' },
            { text: 'No, remove current image', value: 'no_image' }
          ])
        } else {
          // If no image exists, offer to add one or cancel
          addMessage("Do you want to upload an image?", 'bot', [
            { text: 'Yes, upload image', value: 'yes_image' },
            { text: 'No, cancel', value: 'cancel_image' }
          ])
        }
        setFlowStep(17)
        break

      case 'edit_reward':
        addMessage("Would you like to offer a reward? (enter amount in RM or 'no')", 'bot')
        setFlowStep(18)
        break

      case 'edit_remarks':
        addMessage("Please enter your new additional remarks:", 'bot')
        setFlowStep(19)
        break

      default:
        displayReportSummary() // Ensure the summary gets updated when it's not an edit option
        setFlowStep(10)
        break
    }
  }

  // Now the handleCreateFlow function, which can reference the above functions
  const handleCreateFlow = (input) => {
    switch (flowStep) {
      case 1: // Report type selection
        if (input === 'lost' || input === 'found') {
          setReportData(prev => ({ ...prev, report_type: input }))
          setFlowStep(2)
          addMessage("What's the name or title of the item?", 'bot')
        } else {
          addMessage("Please select whether this is a lost or found item.", 'bot', [
            { text: 'Lost item', value: 'lost' },
            { text: 'Found item', value: 'found' }
          ])
        }
        break

      case 2: // Item name
        setReportData(prev => ({ ...prev, item_name: input }))
        setFlowStep(3)
        addMessage("Please describe the item in detail (color, size, distinctive features, etc.)", 'bot')
        break

      case 3: // Description
        setReportData(prev => ({ ...prev, description: input }))
        setFlowStep(4)
        addMessage("Select a category for this item:", 'bot', [
          { text: 'Electronics', value: 'ele' },
          { text: 'Personal ID & Keys', value: 'idk' },
          { text: 'Personal Accessories', value: 'pac' },
          { text: 'Bags & Wallets', value: 'bgw' },
          { text: 'Documents', value: 'dcm' },
          { text: 'Other', value: 'oth' }
        ])
        break

      case 4: // Category
        setReportData(prev => ({ ...prev, category: input }))
        setFlowStep(5)

        // Different questions based on report type
        if (reportData.report_type === 'lost') {
          // Add date picker component instead of asking for text input
          addMessage("When did you lose the item?", 'bot', [
            { text: 'Select date and time', value: 'show_date_picker', isDatePicker: true }
          ])
        } else {
          addMessage("When did you find the item?", 'bot', [
            { text: 'Select date and time', value: 'show_date_picker', isDatePicker: true }
          ])
        }
        break

      case 5: // Date/time
        // Handle date picker input
        try {
          // If input comes from date picker, it will already be in the correct format
          let formattedDate = input

          if (input === 'show_date_picker') {
            // This would be handled by the DateTimePicker component rendered in UI
            return
          }

          if (reportData.report_type === 'lost') {
            setReportData(prev => ({ ...prev, lost_datetime: formattedDate }))
          } else {
            setReportData(prev => ({ ...prev, found_datetime: formattedDate }))
          }

          setFlowStep(6)
          // Location options instead of free text
          addMessage("Where was the item lost/found?", 'bot', [
            { text: 'Level 1', value: 'level1' },
            { text: 'Level 2', value: 'level2' },
            { text: 'Level 3', value: 'level3' },
            { text: 'Level 4', value: 'level4' },
            { text: 'Level 5', value: 'level5' },
            { text: 'Level 6', value: 'level6' },
            { text: 'Level 7', value: 'level7' },
            { text: 'Level 8', value: 'level8' },
            { text: 'Level 9', value: 'level9' },
            { text: 'Other', value: 'other_location' }
          ])
        } catch (e) {
          addMessage("There was an issue with the date selection. Please try again.", 'bot', [
            { text: 'Select date and time', value: 'show_date_picker', isDatePicker: true }
          ])
        }
        break

      case 6: // Location
        if (input === 'level1') {
          addMessage("Please select a specific location:", 'bot', [
            { "text": "B-01-DRILLING LAB", "value": "B-01-DRILLING LAB" },
            { "text": "B-01-GEOLOGY LAB", "value": "B-01-GEOLOGY LAB" },
            { "text": "B-01-RESERVOIR LAB", "value": "B-01-RESERVOIR LAB" },
            { "text": "B-01-THERMO AND FLUIDS LAB", "value": "B-01-THERMO AND FLUIDS LAB" },
            { "text": "Indoor Carpark @ Level 1", "value": "Indoor Carpark @ Level 1" },
            { "text": "Other", "value": "other_location_l1" }
          ])
          setReportData(prev => ({ ...prev, level: 'Level 1' }))
          setFlowStep(6.1)
        } else if (input === 'level2') {
          addMessage("Please select a specific location:", 'bot', [
            { "text": "Indoor Carpark @ Level 2", "value": "Indoor Carpark @ Level 2" },
            { "text": "Other", "value": "other_location_l2" }
          ])
          setReportData(prev => ({ ...prev, level: 'Level 2' }))
          setFlowStep(6.2)
        } else if (input === 'level3') {
          addMessage("Please select a specific location:", 'bot', [
            { "text": "Atrium", "value": "Atrium" },
            { "text": "Centrepoint", "value": "Centrepoint" },
            { "text": "Cafeteria", "value": "Cafeteria" },
            { "text": "Auditorium 3 @ Block A Level 3", "value": "Auditorium 3 @ Block A Level 3" },
            { "text": "B-03-Design-LAB", "value": "B-03-Design-LAB" },
            { "text": "B-03-Robotic LAB", "value": "B-03-Robotic LAB" },
            { "text": "Auditorium 4 @ Level 3", "value": "Auditorium 4 @ Level 3" },
            { "text": "Auditorium 5 @ Level 3", "value": "Auditorium 5 @ Level 3" },
            { "text": "BilaBila Mart", "value": "BilaBila Mart" },
            { "text": "TS Convenience Store", "value": "Auditorium 3 @ Block A Level 3" },
            { "text": "Other", "value": "other_location_l3" }
          ])
          setReportData(prev => ({ ...prev, level: 'Level 3' }))
          setFlowStep(6.3)
        } else if (input === 'level4') {
          addMessage("Please select a specific location:", 'bot', [
            { "text": "Library", "value": "Library" },
            { "text": "A-04-01", "value": "A-04-01" },
            { "text": "A-04-03", "value": "A-04-03" },
            { "text": "A-04-04", "value": "A-04-04" },
            { "text": "A-04-05", "value": "A-04-05" },
            { "text": "B-04-02", "value": "B-04-02" },
            { "text": "B-04-03", "value": "B-04-03" },
            { "text": "B-04-04", "value": "B-04-04" },
            { "text": "B-04-05", "value": "B-04-05" },
            { "text": "B-04-08", "value": "B-04-08" },
            { "text": "B-04-09", "value": "B-04-09" },
            { "text": "Presentation Room 1 (4th floor Library)", "value": "Presentation Room 1 (4th floor Library)" },
            { "text": "Presentation Room 1 @ Cyber range", "value": "Presentation Room 1 @ Cyber range" },
            { "text": "Presentation Room 2 (4th floor Library)", "value": "Presentation Room 2 (4th floor Library)" },
            { "text": "Presentation Room 2 @ Cyber range", "value": "Presentation Room 2 @ Cyber range" },
            { "text": "Presentation Room 3 (4th floor Library)", "value": "Presentation Room 3 (4th floor Library)" },
            { text: 'Presentation Room 3 @ Cyber range', value: 'Presentation Room 3 @ Cyber range' },
            { text: 'Presentation Room 4 (4th floor Library)', value: 'Presentation Room 4 (4th floor Library)' },
            { text: 'S-04-01', value: 'S-04-01' },
            { text: 'S-04-02-LAB', value: 'S-04-02-LAB' },
            { text: 'S-04-MICROWAVE OPTICAL LAB', value: 'S-04-MICROWAVE OPTICAL LAB' },
            { text: 'Tech Lab 4-01', value: 'Tech Lab 4-01' },
            { text: 'Tech Lab 4-02', value: 'Tech Lab 4-02' },
            { text: 'Tech Lab 4-03', value: 'Tech Lab 4-03' },
            { text: 'Tech Lab 4-04', value: 'Tech Lab 4-04' },
            { text: 'Tech Lab 4-05', value: 'Tech Lab 4-05' },
            { text: 'Tech Lab 4-06', value: 'Tech Lab 4-06' },
            { "text": "Other", "value": "other_location_l4" }
          ])
          setReportData(prev => ({ ...prev, level: 'Level 4' }))
          setFlowStep(6.4)
        } else if (input === 'level5') {
          addMessage("Please select a specific location:", 'bot', [
            { "text": "A-05-01", "value": "A-05-01" },
            { "text": "A-05-03", "value": "A-05-03" },
            { "text": "A-05-04", "value": "A-05-04" },
            { "text": "A-05-05", "value": "A-05-05" },
            { "text": "B-05-01", "value": "B-05-01" },
            { "text": "B-05-02", "value": "B-05-02" },
            { "text": "B-05-03", "value": "B-05-03" },
            { "text": "B-05-04", "value": "B-05-04" },
            { "text": "B-05-05", "value": "B-05-05" },
            { "text": "B-05-06", "value": "B-05-06" },
            { "text": "B-05-07", "value": "B-05-07" },
            { "text": "B-05-08", "value": "B-05-08" },
            { "text": "B-05-09", "value": "B-05-09" },
            { "text": "B-05-10", "value": "B-05-10" },
            { text: 'S-05-01 (Studio 1)', value: 'S-05-01 (Studio 1)' },
            { text: 'S-05-02 (Studio 2)', value: 'S-05-02 (Studio 2)' },
            { text: 'Tech Lab 5-01 Financial Trading Centre', value: 'Tech Lab 5-01 Financial Trading Centre' },
            { text: 'Tech Lab 5-02 Cisco Lab', value: 'Tech Lab 5-02 Cisco Lab' },
            { "text": "Other", "value": "other_location_l5" }
          ])
          setReportData(prev => ({ ...prev, level: 'Level 5' }))
          setFlowStep(6.5)
        } else if (input === 'level6') {
          addMessage("Please select a specific location:", 'bot', [
            { "text": "A-06-01", "value": "A-06-01" },
            { "text": "A-06-03", "value": "A-06-03" },
            { "text": "Auditorium 2 @ Level 6", "value": "Auditorium 2 @ Level 6" },
            { "text": "B-06-01", "value": "B-06-01" },
            { "text": "B-06-02", "value": "B-06-02" },
            { "text": "B-06-03", "value": "B-06-03" },
            { "text": "B-06-04", "value": "B-06-04" },
            { "text": "B-06-05", "value": "B-06-05" },
            { "text": "B-06-06", "value": "B-06-06" },
            { "text": "B-06-07", "value": "B-06-07" },
            { "text": "B-06-08", "value": "B-06-08" },
            { "text": "B-06-09", "value": "B-06-09" },
            { "text": "B-06-10", "value": "B-06-10" },
            { "text": "Study Area @ Level 6 Block D", "value": "Study Area @ Level 6 Block D" },
            { "text": "D-06-01", "value": "D-06-01" },
            { "text": "D-06-05", "value": "D-06-05" },
            { "text": "D-06-06", "value": "D-06-06" },
            { "text": "D-06-07", "value": "D-06-07" },
            { "text": "D-06-08", "value": "D-06-08" },
            { "text": "D-06-09", "value": "D-06-09" },
            { "text": "D-06-10", "value": "D-06-10" },
            { "text": "D-06-11", "value": "D-06-11" },
            { "text": "D-06-12", "value": "D-06-12" },
            { "text": "D-06-13", "value": "D-06-13" },
            { "text": "E-06-01", "value": "E-06-01" },
            { "text": "E-06-02", "value": "E-06-02" },
            { "text": "E-06-03", "value": "E-06-03" },
            { "text": "E-06-04", "value": "E-06-04" },
            { text: 'S-06-02 (Design Suite)', value: 'S-06-02 (Design Suite)' },
            { text: 'Tech Lab 6-01', value: 'Tech Lab 6-01' },
            { text: 'Tech Lab 6-02', value: 'Tech Lab 6-02' },
            { text: 'Tech Lab 6-03', value: 'Tech Lab 6-03' },
            { text: 'Tech Lab 6-04', value: 'Tech Lab 6-04' },
            { text: 'Tech Lab 6-05', value: 'Tech Lab 6-05' },
            { text: 'Tech Lab 6-06', value: 'Tech Lab 6-06' },
            { text: 'Tech Lab 6-07', value: 'Tech Lab 6-07' },
            { text: 'Tech Lab 6-08', value: 'Tech Lab 6-08' },
            { text: 'Tech Lab 6-09', value: 'Tech Lab 6-09' },
            { text: 'Tech Lab 6-10 (ID Suite)', value: 'Tech Lab 6-10 (ID Suite)' },
            { text: 'Tech Lab 6-11', value: 'Tech Lab 6-11' },
            { text: 'Tech Lab 6-12 (Pixels Suite)', value: 'Tech Lab 6-12 (Pixels Suite)' },
            { text: 'Tech Lab 6-13', value: 'Tech Lab 6-13' },
            { text: 'Tech Lab 6-14', value: 'Tech Lab 6-14' },
            { text: 'Tech Lab 6-15 (CGI Suite)', value: 'Tech Lab 6-15 (CGI Suite)' },
            { text: 'Tech Lab 6-17 (Animation Suite)', value: 'Tech Lab 6-17 (Animation Suite)' },
            { text: 'Tech Lab 6-18 (VFX Suite)', value: 'Tech Lab 6-18 (VFX Suite)' },
            { text: 'Tech Lab 6-19 (Greenscreen)', value: 'Tech Lab 6-19 (Greenscreen)' },
            { "text": "Other", "value": "other_location_l6" }
          ])
          setReportData(prev => ({ ...prev, level: 'Level 6' }))
          setFlowStep(6.6)
        } else if (input === 'level7') {
          addMessage("Please select a specific location:", 'bot', [
            { "text": "Auditorium 1 @ Level 7", "value": "Auditorium 1 @ Level 7" },
            { "text": "B-07-01", "value": "B-07-01" },
            { "text": "B-07-02", "value": "B-07-02" },
            { "text": "B-07-03", "value": "B-07-03" },
            { "text": "B-07-04", "value": "B-07-04" },
            { "text": "B-07-05", "value": "B-07-05" },
            { "text": "B-07-06", "value": "B-07-06" },
            { "text": "B-07-07", "value": "B-07-07" },
            { "text": "B-07-08", "value": "B-07-08" },
            { "text": "B-07-09", "value": "B-07-09" },
            { "text": "D-07-01", "value": "D-07-01" },
            { "text": "D-07-03", "value": "D-07-03" },
            { "text": "D-07-05", "value": "D-07-05" },
            { "text": "D-07-06", "value": "D-07-06" },
            { "text": "D-07-09", "value": "D-07-09" },
            { "text": "D-07-11", "value": "D-07-11" },
            { "text": "D-07-12", "value": "D-07-12" },
            { "text": "D-07-14", "value": "D-07-14" },
            { "text": "D-07-15", "value": "D-07-15" },
            { "text": "D-07-17", "value": "D-07-17" },
            { "text": "E-07-09", "value": "E-07-09" },
            { "text": "E-07-10", "value": "E-07-10" },
            { text: 'S-07-01 (Studio 3)', value: 'S-07-01 (Studio 3)' },
            { text: 'S-07-02 (Drawing Studio)', value: 'S-07-02 (Drawing Studio)' },
            { text: 'S-07-03', value: 'S-07-03' },
            { "text": "Other", "value": "other_location_l7" }
          ])
          setReportData(prev => ({ ...prev, level: 'Level 7' }))
          setFlowStep(6.7)
        } else if (input === 'level8') {
          addMessage("Please select a specific location:", 'bot', [
            { "text": "B-08-01", "value": "B-08-01" },
            { "text": "B-08-02", "value": "B-08-02" },
            { "text": "B-08-03", "value": "B-08-03" },
            { "text": "B-08-04", "value": "B-08-04" },
            { "text": "B-08-05", "value": "B-08-05" },
            { "text": "B-08-06", "value": "B-08-06" },
            { "text": "B-08-07", "value": "B-08-07" },
            { "text": "B-08-08", "value": "B-08-08" },
            { "text": "B-08-09", "value": "B-08-09" },
            { "text": "D-08-01", "value": "D-08-01" },
            { "text": "D-08-02", "value": "D-08-02" },
            { "text": "D-08-03", "value": "D-08-03" },
            { "text": "D-08-04", "value": "D-08-04" },
            { "text": "D-08-05", "value": "D-08-05" },
            { "text": "D-08-06", "value": "D-08-06" },
            { "text": "D-08-07", "value": "D-08-07" },
            { "text": "D-08-08", "value": "D-08-08" },
            { "text": "D-08-09", "value": "D-08-09" },
            { "text": "D-08-10", "value": "D-08-10" },
            { "text": "D-08-11", "value": "D-08-11" },
            { "text": "D-08-12", "value": "D-08-12" },
            { "text": "D-08-13", "value": "D-08-13" },
            { "text": "D-08-14", "value": "D-08-14" },
            { "text": "E-08-01", "value": "E-08-01" },
            { "text": "E-08-02", "value": "E-08-02" },
            { "text": "E-08-03", "value": "E-08-03" },
            { "text": "E-08-04", "value": "E-08-04" },
            { "text": "E-08-05", "value": "E-08-05" },
            { "text": "E-08-06", "value": "E-08-06" },
            { "text": "E-08-07", "value": "E-08-07" },
            { "text": "E-08-08", "value": "E-08-08" },
            { "text": "E-08-09", "value": "E-08-09" },
            { "text": "E-08-10", "value": "E-08-10" },
            { text: 'S-08-01', value: 'S-08-01' },
            { text: 'S-08-02', value: 'S-08-02' },
            { text: 'S-08-03', value: 'S-08-03' },
            { text: 'S-08-04', value: 'S-08-04' },
            { text: 'S-08-05', value: 'S-08-05' },
            { text: 'S-08-06', value: 'S-08-06' },
            { text: 'S-08-07', value: 'S-08-07' },
            { "text": "Other", "value": "other_location_l8" }
          ])
          setReportData(prev => ({ ...prev, level: 'Level 8' }))
          setFlowStep(6.8)
        } else if (input === 'level9') {
          addMessage("Please select a specific location:", 'bot', [
            { "text": "D-09-01", "value": "D-09-01" },
            { "text": "D-09-02", "value": "D-09-02" },
            { "text": "D-09-03", "value": "D-09-03" },
            { "text": "D-09-04", "value": "D-09-04" },
            { "text": "D-09-05", "value": "D-09-05" },
            { "text": "D-09-07", "value": "D-09-07" },
            { "text": "D-09-08", "value": "D-09-08" },
            { "text": "D-09-09", "value": "D-09-09" },
            { "text": "D-09-10", "value": "D-09-10" },
            { "text": "D-09-11", "value": "D-09-11" },
            { "text": "D-09-12", "value": "D-09-12" },
            { "text": "E-09-01", "value": "E-09-01" },
            { "text": "E-09-02", "value": "E-09-02" },
            { "text": "E-09-03", "value": "E-09-03" },
            { "text": "E-09-04", "value": "E-09-04" },
            { "text": "E-09-05", "value": "E-09-05" },
            { "text": "E-09-06", "value": "E-09-06" },
            { "text": "E-09-07", "value": "E-09-07" },
            { "text": "E-09-08", "value": "E-09-08" },
            { "text": "E-09-09", "value": "E-09-09" },
            { "text": "E-09-10", "value": "E-09-10" },
            { "text": "E-09-11", "value": "E-09-11" },
            { "text": "Other", "value": "other_location_l9" }
          ])
          setReportData(prev => ({ ...prev, level: 'Level 9' }))
          setFlowStep(6.9)
        } else if (input === 'other_location') {
          addMessage("Please specify the location:", 'bot')
          setReportData(prev => ({ ...prev, location_type: 'other' }))
          setFlowStep(6.55)
        } else {
          // In case it's a direct location from a subsequent step
          setReportData(prev => ({ ...prev, location: input }))
          setFlowStep(7)
          addMessage("Do you want to upload an image of the item? This helps with finding matches.", 'bot', [
            { text: 'Yes, upload image', value: 'yes_image' },
            { text: 'No, skip this step', value: 'no_image' }
          ])
        }
        break

      case 6.1: // Level 1 specific location
        if (input === "other_location_l1") {
          addMessage("Please specify the location on Level 1:", 'bot')
          setFlowStep(6.15)
        } else {
          setReportData(prev => ({ ...prev, location: input }))
          setFlowStep(7)
          addMessage("Do you want to upload an image of the item? This helps with finding matches.", 'bot', [
            { text: 'Yes, upload image', value: 'yes_image' },
            { text: 'No, skip this step', value: 'no_image' }
          ])
        }
        break

      case 6.15: // Custom location input for Level 1
        setReportData(prev => ({ ...prev, location: input }))
        setFlowStep(7)
        addMessage("Do you want to upload an image of the item? This helps with finding matches.", 'bot', [
          { text: 'Yes, upload image', value: 'yes_image' },
          { text: 'No, skip this step', value: 'no_image' }
        ])
        break

      case 6.2: // Level 2 specific location
        if (input === "other_location_l2") {
          addMessage("Please specify the location on Level 2:", 'bot')
          setFlowStep(6.25)
        } else {
          setReportData(prev => ({ ...prev, location: input }))
          setFlowStep(7)
          addMessage("Do you want to upload an image of the item? This helps with finding matches.", 'bot', [
            { text: 'Yes, upload image', value: 'yes_image' },
            { text: 'No, skip this step', value: 'no_image' }
          ])
        }
        break

      case 6.25: // Custom location input for Level 2
        setReportData(prev => ({ ...prev, location: input }))
        setFlowStep(7)
        addMessage("Do you want to upload an image of the item? This helps with finding matches.", 'bot', [
          { text: 'Yes, upload image', value: 'yes_image' },
          { text: 'No, skip this step', value: 'no_image' }
        ])
        break

      case 6.3: // Level 3 specific location
        if (input === "other_location_l3") {
          addMessage("Please specify the location on Level 3:", 'bot')
          setFlowStep(6.35)
        } else {
          setReportData(prev => ({ ...prev, location: input }))
          setFlowStep(7)
          addMessage("Do you want to upload an image of the item? This helps with finding matches.", 'bot', [
            { text: 'Yes, upload image', value: 'yes_image' },
            { text: 'No, skip this step', value: 'no_image' }
          ])
        }
        break

      case 6.35: // Custom location input for Level 3
        setReportData(prev => ({ ...prev, location: input }))
        setFlowStep(7)
        addMessage("Do you want to upload an image of the item? This helps with finding matches.", 'bot', [
          { text: 'Yes, upload image', value: 'yes_image' },
          { text: 'No, skip this step', value: 'no_image' }
        ])
        break

      case 6.4: // Level 4 specific location
        if (input === "other_location_l4") {
          addMessage("Please specify the location on Level 4:", 'bot')
          setFlowStep(6.45)
        } else {
          setReportData(prev => ({ ...prev, location: input }))
          setFlowStep(7)
          addMessage("Do you want to upload an image of the item? This helps with finding matches.", 'bot', [
            { text: 'Yes, upload image', value: 'yes_image' },
            { text: 'No, skip this step', value: 'no_image' }
          ])
        }
        break

      case 6.45: // Custom location input for Level 4
        setReportData(prev => ({ ...prev, location: input }))
        setFlowStep(7)
        addMessage("Do you want to upload an image of the item? This helps with finding matches.", 'bot', [
          { text: 'Yes, upload image', value: 'yes_image' },
          { text: 'No, skip this step', value: 'no_image' }
        ])
        break

      case 6.5: // Level 5 specific location
        if (input === "other_location_l5") {
          addMessage("Please specify the location on Level 5:", 'bot')
          setFlowStep(6.55)
        } else {
          setReportData(prev => ({ ...prev, location: input }))
          setFlowStep(7)
          addMessage("Do you want to upload an image of the item? This helps with finding matches.", 'bot', [
            { text: 'Yes, upload image', value: 'yes_image' },
            { text: 'No, skip this step', value: 'no_image' }
          ])
        }
        break

      case 6.55: // Custom location input for Level 5
        setReportData(prev => ({ ...prev, location: input }))
        setFlowStep(7)
        addMessage("Do you want to upload an image of the item? This helps with finding matches.", 'bot', [
          { text: 'Yes, upload image', value: 'yes_image' },
          { text: 'No, skip this step', value: 'no_image' }
        ])
        break

      case 6.6: // Level 6 specific location
        if (input === "other_location_l6") {
          addMessage("Please specify the location on Level 6:", 'bot')
          setFlowStep(6.65)
        } else {
          setReportData(prev => ({ ...prev, location: input }))
          setFlowStep(7)
          addMessage("Do you want to upload an image of the item? This helps with finding matches.", 'bot', [
            { text: 'Yes, upload image', value: 'yes_image' },
            { text: 'No, skip this step', value: 'no_image' }
          ])
        }
        break

      case 6.65: // Custom location input for Level 6
        setReportData(prev => ({ ...prev, location: input }))
        setFlowStep(7)
        addMessage("Do you want to upload an image of the item? This helps with finding matches.", 'bot', [
          { text: 'Yes, upload image', value: 'yes_image' },
          { text: 'No, skip this step', value: 'no_image' }
        ])
        break

      case 6.7: // Level 7 specific location
        if (input === "other_location_l7") {
          addMessage("Please specify the location on Level 7:", 'bot')
          setFlowStep(6.75)
        } else {
          setReportData(prev => ({ ...prev, location: input }))
          setFlowStep(7)
          addMessage("Do you want to upload an image of the item? This helps with finding matches.", 'bot', [
            { text: 'Yes, upload image', value: 'yes_image' },
            { text: 'No, skip this step', value: 'no_image' }
          ])
        }
        break

      case 6.75: // Custom location input for Level 7
        setReportData(prev => ({ ...prev, location: input }))
        setFlowStep(7)
        addMessage("Do you want to upload an image of the item? This helps with finding matches.", 'bot', [
          { text: 'Yes, upload image', value: 'yes_image' },
          { text: 'No, skip this step', value: 'no_image' }
        ])
        break

      case 6.8: // Level 8 specific location
        if (input === "other_location_l8") {
          addMessage("Please specify the location on Level 8:", 'bot')
          setFlowStep(6.85)
        } else {
          setReportData(prev => ({ ...prev, location: input }))
          setFlowStep(7)
          addMessage("Do you want to upload an image of the item? This helps with finding matches.", 'bot', [
            { text: 'Yes, upload image', value: 'yes_image' },
            { text: 'No, skip this step', value: 'no_image' }
          ])
        }
        break

      case 6.85: // Custom location input for Level 8
        setReportData(prev => ({ ...prev, location: input }))
        setFlowStep(7)
        addMessage("Do you want to upload an image of the item? This helps with finding matches.", 'bot', [
          { text: 'Yes, upload image', value: 'yes_image' },
          { text: 'No, skip this step', value: 'no_image' }
        ])
        break

      case 6.9: // Level 9 specific location
        if (input === "other_location_l9") {
          addMessage("Please specify the location on Level 9:", 'bot')
          setFlowStep(6.95)
        } else {
          setReportData(prev => ({ ...prev, location: input }))
          setFlowStep(7)
          addMessage("Do you want to upload an image of the item? This helps with finding matches.", 'bot', [
            { text: 'Yes, upload image', value: 'yes_image' },
            { text: 'No, skip this step', value: 'no_image' }
          ])
        }
        break

      case 6.95: // Custom location input for Level 9
        setReportData(prev => ({ ...prev, location: input }))
        setFlowStep(7)
        addMessage("Do you want to upload an image of the item? This helps with finding matches.", 'bot', [
          { text: 'Yes, upload image', value: 'yes_image' },
          { text: 'No, skip this step', value: 'no_image' }
        ])
        break

      case 7: // Image upload decision
        if (input === 'yes_image') {
          addMessage("Please upload the image.", 'bot')
          // Trigger file input
          setTimeout(() => {
            triggerFileInput()
          }, 500)
        } else if (input === 'no_image') {
          setFlowStep(8)
          // For lost items, ask about reward
          if (reportData.report_type === 'lost') {
            addMessage("Would you like to offer a reward? (enter amount in RM or 'no')", 'bot')
          } else {
            setFlowStep(9)
            addMessage("Any additional remarks or details you'd like to add?", 'bot', [
              { text: 'Yes', value: 'yes_remarks' },
              { text: 'No', value: 'no_remarks' }
            ])
          }
        }
        break

      case 8: // After reward question
        if (input.toLowerCase() !== 'no') {
          // Try to parse as a number
          const reward = parseFloat(input)
          if (!isNaN(reward) && reward >= 0) {
            setReportData(prev => ({ ...prev, reward: reward }))
          } else {
            addMessage("I'll mark this as no reward offered.", 'bot')
          }
        }

        setFlowStep(9)
        addMessage("Any additional remarks or details you'd like to add?", 'bot', [
          { text: 'Yes', value: 'yes_remarks' },
          { text: 'No', value: 'no_remarks' }
        ])
        break

      case 9: // Handle remarks input after selecting "Yes"
        // This part handling the logic after user has entered 'yes_remarks' or 'no_remarks'
        if (input === 'yes_remarks') {
          addMessage("Please enter your additional remarks:", 'bot')
          setFlowStep(9.5)
          return
        } else if (input === 'no_remarks') {
          setReportData(prev => ({ ...prev, additional_remarks: '' }))
          setFlowStep(10)
          // displayReportSummary()
          return
        }
        break

      case 9.5:
        setReportData(prev => ({ ...prev, additional_remarks: input }))
        // addMessage("Received additional remarks.", 'bot')
        setFlowStep(10)
        // Call displayReportSummary directly here to ensure it runs
        // displayReportSummary()
        break

      case 10: // Confirmation

        if (input === 'submit') {
          addMessage("Submitting your report...", 'bot')
          submitReport()
        } else if (input === 'cancel') {
          addMessage("Report creation cancelled.", 'bot')
          resetChatbot()
        } else if (input === 'edit') {
          // Show edit options
          addMessage("What would you like to edit?", 'bot', [
            { text: 'Item Name', value: 'edit_name' },
            { text: 'Description', value: 'edit_description' },
            { text: 'Category', value: 'edit_category' },
            { text: 'Date/Time', value: 'edit_datetime' },
            { text: 'Location', value: 'edit_location' },
            { text: 'Image', value: 'edit_image' },
            ...(reportData.report_type === 'lost' ? [{ text: 'Reward', value: 'edit_reward' }] : []),
            { text: 'Additional Remarks', value: 'edit_remarks' }
          ])
          setFlowStep(11)
        }
        break

      case 11: // Edit selection
        handleEditSelection(input)
        break

      case 12: // Edit item name
        setReportData(prev => ({ ...prev, item_name: input }))
        // displayReportSummary() // Ensure the summary is updated immediately after the edit
        setFlowStep(10)
        break

      case 13: // Edit description
        setReportData(prev => ({ ...prev, description: input }))
        // displayReportSummary()
        setFlowStep(10)
        break

      case 14: // Edit category
        setReportData(prev => ({ ...prev, category: input }))
        // displayReportSummary()
        setFlowStep(10)
        break

      case 15: // Edit date/time
        try {
          let formattedDate = input

          if (input === 'show_date_picker') {
            // This would be handled by the DateTimePicker component rendered in UI
            return
          }

          // Ensure we're using the input date directly without timezone conversion
          if (reportData.report_type === 'lost') {
            setReportData(prev => ({ ...prev, lost_datetime: formattedDate }))
          } else {
            setReportData(prev => ({ ...prev, found_datetime: formattedDate }))
          }

          // Fix issue #3: Instead of calling displayReportSummary directly,
          // wait for state update to complete using setTimeout
          setTimeout(() => {
            // displayReportSummary()
            setFlowStep(10)
          }, 0)
        } catch (e) {
          addMessage("There was an issue with the date selection. Please try again.", 'bot', [
            { text: 'Select date and time', value: 'show_date_picker', isDatePicker: true }
          ])
        }
        break

      case 16: // Edit location
        if (input === 'edit_level1') {
          addMessage("Please select a specific location:", 'bot', [
            { "text": "B-01-DRILLING LAB", "value": "B-01-DRILLING LAB" },
            { "text": "B-01-GEOLOGY LAB", "value": "B-01-GEOLOGY LAB" },
            { "text": "B-01-RESERVOIR LAB", "value": "B-01-RESERVOIR LAB" },
            { "text": "B-01-THERMO AND FLUIDS LAB", "value": "B-01-THERMO AND FLUIDS LAB" },
            { "text": "Other", "value": "other_location_l1" }
          ])
          setReportData(prev => ({ ...prev, level: 'Level 1' }))
          setFlowStep(16.1)
        } else if (input === 'edit_level2') {
          addMessage("Please select a specific location:", 'bot', [
            { "text": "Indoor Carpark @ Level 2", "value": "Indoor Carpark @ Level 2" },
            { "text": "Other", "value": "other_location_l2" }
          ])
          setReportData(prev => ({ ...prev, level: 'Level 2' }))
          setFlowStep(16.2)
        } else if (input === 'edit_level3') {
          addMessage("Please select a specific location:", 'bot', [
            { "text": "Atrium", "value": "Atrium" },
            { "text": "Centrepoint", "value": "Centrepoint" },
            { "text": "Cafeteria", "value": "Cafeteria" },
            { "text": "Auditorium 3 @ Block A Level 3", "value": "Auditorium 3 @ Block A Level 3" },
            { "text": "B-03-Design-LAB", "value": "B-03-Design-LAB" },
            { "text": "B-03-Robotic LAB", "value": "B-03-Robotic LAB" },
            { "text": "Auditorium 4 @ Level 3", "value": "Auditorium 4 @ Level 3" },
            { "text": "Auditorium 5 @ Level 3", "value": "Auditorium 5 @ Level 3" },
            { "text": "BilaBila Mart", "value": "BilaBila Mart" },
            { "text": "TS Convenience Store", "value": "Auditorium 3 @ Block A Level 3" },
            { "text": "Other", "value": "other_location_l3" }
          ])
          setReportData(prev => ({ ...prev, level: 'Level 3' }))
          setFlowStep(16.3)
        } else if (input === 'edit_level4') {
          addMessage("Please select a specific location:", 'bot', [
            { "text": "Library", "value": "Library" },
            { "text": "A-04-01", "value": "A-04-01" },
            { "text": "A-04-03", "value": "A-04-03" },
            { "text": "A-04-04", "value": "A-04-04" },
            { "text": "A-04-05", "value": "A-04-05" },
            { "text": "B-04-02", "value": "B-04-02" },
            { "text": "B-04-03", "value": "B-04-03" },
            { "text": "B-04-04", "value": "B-04-04" },
            { "text": "B-04-05", "value": "B-04-05" },
            { "text": "B-04-08", "value": "B-04-08" },
            { "text": "B-04-09", "value": "B-04-09" },
            { "text": "Presentation Room 1 (4th floor Library)", "value": "Presentation Room 1 (4th floor Library)" },
            { "text": "Presentation Room 1 @ Cyber range", "value": "Presentation Room 1 @ Cyber range" },
            { "text": "Presentation Room 2 (4th floor Library)", "value": "Presentation Room 2 (4th floor Library)" },
            { "text": "Presentation Room 2 @ Cyber range", "value": "Presentation Room 2 @ Cyber range" },
            { "text": "Presentation Room 3 (4th floor Library)", "value": "Presentation Room 3 (4th floor Library)" },
            { text: 'Presentation Room 3 @ Cyber range', value: 'Presentation Room 3 @ Cyber range' },
            { text: 'Presentation Room 4 (4th floor Library)', value: 'Presentation Room 4 (4th floor Library)' },
            { text: 'S-04-01', value: 'S-04-01' },
            { text: 'S-04-02-LAB', value: 'S-04-02-LAB' },
            { text: 'S-04-MICROWAVE OPTICAL LAB', value: 'S-04-MICROWAVE OPTICAL LAB' },
            { text: 'Tech Lab 4-01', value: 'Tech Lab 4-01' },
            { text: 'Tech Lab 4-02', value: 'Tech Lab 4-02' },
            { text: 'Tech Lab 4-03', value: 'Tech Lab 4-03' },
            { text: 'Tech Lab 4-04', value: 'Tech Lab 4-04' },
            { text: 'Tech Lab 4-05', value: 'Tech Lab 4-05' },
            { text: 'Tech Lab 4-06', value: 'Tech Lab 4-06' },
            { "text": "Other", "value": "other_location_l4" }
          ])
          setReportData(prev => ({ ...prev, level: 'Level 4' }))
          setFlowStep(16.4)
        } else if (input === 'edit_level5') {
          addMessage("Please select a specific location:", 'bot', [
            { "text": "A-05-01", "value": "A-05-01" },
            { "text": "A-05-03", "value": "A-05-03" },
            { "text": "A-05-04", "value": "A-05-04" },
            { "text": "A-05-05", "value": "A-05-05" },
            { "text": "B-05-01", "value": "B-05-01" },
            { "text": "B-05-02", "value": "B-05-02" },
            { "text": "B-05-03", "value": "B-05-03" },
            { "text": "B-05-04", "value": "B-05-04" },
            { "text": "B-05-05", "value": "B-05-05" },
            { "text": "B-05-06", "value": "B-05-06" },
            { "text": "B-05-07", "value": "B-05-07" },
            { "text": "B-05-08", "value": "B-05-08" },
            { "text": "B-05-09", "value": "B-05-09" },
            { "text": "B-05-10", "value": "B-05-10" },
            { text: 'S-05-01 (Studio 1)', value: 'S-05-01 (Studio 1)' },
            { text: 'S-05-02 (Studio 2)', value: 'S-05-02 (Studio 2)' },
            { text: 'Tech Lab 5-01 Financial Trading Centre', value: 'Tech Lab 5-01 Financial Trading Centre' },
            { text: 'Tech Lab 5-02 Cisco Lab', value: 'Tech Lab 5-02 Cisco Lab' },
            { "text": "Other", "value": "other_location_l5" }
          ])
          setReportData(prev => ({ ...prev, level: 'Level 5' }))
          setFlowStep(16.5)
        } else if (input === 'edit_level6') {
          addMessage("Please select a specific location:", 'bot', [
            { "text": "A-06-01", "value": "A-06-01" },
            { "text": "A-06-03", "value": "A-06-03" },
            { "text": "Auditorium 2 @ Level 6", "value": "Auditorium 2 @ Level 6" },
            { "text": "B-06-01", "value": "B-06-01" },
            { "text": "B-06-02", "value": "B-06-02" },
            { "text": "B-06-03", "value": "B-06-03" },
            { "text": "B-06-04", "value": "B-06-04" },
            { "text": "B-06-05", "value": "B-06-05" },
            { "text": "B-06-06", "value": "B-06-06" },
            { "text": "B-06-07", "value": "B-06-07" },
            { "text": "B-06-08", "value": "B-06-08" },
            { "text": "B-06-09", "value": "B-06-09" },
            { "text": "B-06-10", "value": "B-06-10" },
            { "text": "Study Area @ Level 6 Block D", "value": "Study Area @ Level 6 Block D" },
            { "text": "D-06-01", "value": "D-06-01" },
            { "text": "D-06-05", "value": "D-06-05" },
            { "text": "D-06-06", "value": "D-06-06" },
            { "text": "D-06-07", "value": "D-06-07" },
            { "text": "D-06-08", "value": "D-06-08" },
            { "text": "D-06-09", "value": "D-06-09" },
            { "text": "D-06-10", "value": "D-06-10" },
            { "text": "D-06-11", "value": "D-06-11" },
            { "text": "D-06-12", "value": "D-06-12" },
            { "text": "D-06-13", "value": "D-06-13" },
            { "text": "E-06-01", "value": "E-06-01" },
            { "text": "E-06-02", "value": "E-06-02" },
            { "text": "E-06-03", "value": "E-06-03" },
            { "text": "E-06-04", "value": "E-06-04" },
            { text: 'S-06-02 (Design Suite)', value: 'S-06-02 (Design Suite)' },
            { text: 'Tech Lab 6-01', value: 'Tech Lab 6-01' },
            { text: 'Tech Lab 6-02', value: 'Tech Lab 6-02' },
            { text: 'Tech Lab 6-03', value: 'Tech Lab 6-03' },
            { text: 'Tech Lab 6-04', value: 'Tech Lab 6-04' },
            { text: 'Tech Lab 6-05', value: 'Tech Lab 6-05' },
            { text: 'Tech Lab 6-06', value: 'Tech Lab 6-06' },
            { text: 'Tech Lab 6-07', value: 'Tech Lab 6-07' },
            { text: 'Tech Lab 6-08', value: 'Tech Lab 6-08' },
            { text: 'Tech Lab 6-09', value: 'Tech Lab 6-09' },
            { text: 'Tech Lab 6-10 (ID Suite)', value: 'Tech Lab 6-10 (ID Suite)' },
            { text: 'Tech Lab 6-11', value: 'Tech Lab 6-11' },
            { text: 'Tech Lab 6-12 (Pixels Suite)', value: 'Tech Lab 6-12 (Pixels Suite)' },
            { text: 'Tech Lab 6-13', value: 'Tech Lab 6-13' },
            { text: 'Tech Lab 6-14', value: 'Tech Lab 6-14' },
            { text: 'Tech Lab 6-15 (CGI Suite)', value: 'Tech Lab 6-15 (CGI Suite)' },
            { text: 'Tech Lab 6-17 (Animation Suite)', value: 'Tech Lab 6-17 (Animation Suite)' },
            { text: 'Tech Lab 6-18 (VFX Suite)', value: 'Tech Lab 6-18 (VFX Suite)' },
            { text: 'Tech Lab 6-19 (Greenscreen)', value: 'Tech Lab 6-19 (Greenscreen)' },
            { "text": "Other", "value": "other_location_l6" }
          ])
          setReportData(prev => ({ ...prev, level: 'Level 6' }))
          setFlowStep(16.6)
        } else if (input === 'edit_level7') {
          addMessage("Please select a specific location:", 'bot', [
            { "text": "Auditorium 1 @ Level 7", "value": "Auditorium 1 @ Level 7" },
            { "text": "B-07-01", "value": "B-07-01" },
            { "text": "B-07-02", "value": "B-07-02" },
            { "text": "B-07-03", "value": "B-07-03" },
            { "text": "B-07-04", "value": "B-07-04" },
            { "text": "B-07-05", "value": "B-07-05" },
            { "text": "B-07-06", "value": "B-07-06" },
            { "text": "B-07-07", "value": "B-07-07" },
            { "text": "B-07-08", "value": "B-07-08" },
            { "text": "B-07-09", "value": "B-07-09" },
            { "text": "D-07-01", "value": "D-07-01" },
            { "text": "D-07-03", "value": "D-07-03" },
            { "text": "D-07-05", "value": "D-07-05" },
            { "text": "D-07-06", "value": "D-07-06" },
            { "text": "D-07-09", "value": "D-07-09" },
            { "text": "D-07-11", "value": "D-07-11" },
            { "text": "D-07-12", "value": "D-07-12" },
            { "text": "D-07-14", "value": "D-07-14" },
            { "text": "D-07-15", "value": "D-07-15" },
            { "text": "D-07-17", "value": "D-07-17" },
            { "text": "E-07-09", "value": "E-07-09" },
            { "text": "E-07-10", "value": "E-07-10" },
            { text: 'S-07-01 (Studio 3)', value: 'S-07-01 (Studio 3)' },
            { text: 'S-07-02 (Drawing Studio)', value: 'S-07-02 (Drawing Studio)' },
            { text: 'S-07-03', value: 'S-07-03' },
            { "text": "Other", "value": "other_location_l7" }
          ])
          setReportData(prev => ({ ...prev, level: 'Level 7' }))
          setFlowStep(16.7)
        } else if (input === 'edit_level8') {
          addMessage("Please select a specific location:", 'bot', [
            { "text": "B-08-01", "value": "B-08-01" },
            { "text": "B-08-02", "value": "B-08-02" },
            { "text": "B-08-03", "value": "B-08-03" },
            { "text": "B-08-04", "value": "B-08-04" },
            { "text": "B-08-05", "value": "B-08-05" },
            { "text": "B-08-06", "value": "B-08-06" },
            { "text": "B-08-07", "value": "B-08-07" },
            { "text": "B-08-08", "value": "B-08-08" },
            { "text": "B-08-09", "value": "B-08-09" },
            { "text": "D-08-01", "value": "D-08-01" },
            { "text": "D-08-02", "value": "D-08-02" },
            { "text": "D-08-03", "value": "D-08-03" },
            { "text": "D-08-04", "value": "D-08-04" },
            { "text": "D-08-05", "value": "D-08-05" },
            { "text": "D-08-06", "value": "D-08-06" },
            { "text": "D-08-07", "value": "D-08-07" },
            { "text": "D-08-08", "value": "D-08-08" },
            { "text": "D-08-09", "value": "D-08-09" },
            { "text": "D-08-10", "value": "D-08-10" },
            { "text": "D-08-11", "value": "D-08-11" },
            { "text": "D-08-12", "value": "D-08-12" },
            { "text": "D-08-13", "value": "D-08-13" },
            { "text": "D-08-14", "value": "D-08-14" },
            { "text": "E-08-01", "value": "E-08-01" },
            { "text": "E-08-02", "value": "E-08-02" },
            { "text": "E-08-03", "value": "E-08-03" },
            { "text": "E-08-04", "value": "E-08-04" },
            { "text": "E-08-05", "value": "E-08-05" },
            { "text": "E-08-06", "value": "E-08-06" },
            { "text": "E-08-07", "value": "E-08-07" },
            { "text": "E-08-08", "value": "E-08-08" },
            { "text": "E-08-09", "value": "E-08-09" },
            { "text": "E-08-10", "value": "E-08-10" },
            { text: 'S-08-01', value: 'S-08-01' },
            { text: 'S-08-02', value: 'S-08-02' },
            { text: 'S-08-03', value: 'S-08-03' },
            { text: 'S-08-04', value: 'S-08-04' },
            { text: 'S-08-05', value: 'S-08-05' },
            { text: 'S-08-06', value: 'S-08-06' },
            { text: 'S-08-07', value: 'S-08-07' },
            { "text": "Other", "value": "other_location_l8" }
          ])
          setReportData(prev => ({ ...prev, level: 'Level 8' }))
          setFlowStep(16.8)
        } else if (input === 'edit_level9') {
          addMessage("Please select a specific location:", 'bot', [
            { "text": "D-09-01", "value": "D-09-01" },
            { "text": "D-09-02", "value": "D-09-02" },
            { "text": "D-09-03", "value": "D-09-03" },
            { "text": "D-09-04", "value": "D-09-04" },
            { "text": "D-09-05", "value": "D-09-05" },
            { "text": "D-09-07", "value": "D-09-07" },
            { "text": "D-09-08", "value": "D-09-08" },
            { "text": "D-09-09", "value": "D-09-09" },
            { "text": "D-09-10", "value": "D-09-10" },
            { "text": "D-09-11", "value": "D-09-11" },
            { "text": "D-09-12", "value": "D-09-12" },
            { "text": "E-09-01", "value": "E-09-01" },
            { "text": "E-09-02", "value": "E-09-02" },
            { "text": "E-09-03", "value": "E-09-03" },
            { "text": "E-09-04", "value": "E-09-04" },
            { "text": "E-09-05", "value": "E-09-05" },
            { "text": "E-09-06", "value": "E-09-06" },
            { "text": "E-09-07", "value": "E-09-07" },
            { "text": "E-09-08", "value": "E-09-08" },
            { "text": "E-09-09", "value": "E-09-09" },
            { "text": "E-09-10", "value": "E-09-10" },
            { "text": "E-09-11", "value": "E-09-11" },
            { "text": "Other", "value": "other_location_l9" }
          ])
          setReportData(prev => ({ ...prev, level: 'Level 9' }))
          setFlowStep(16.9)
        } else if (input === 'edit_other_location') {
          addMessage("Please specify the location:", 'bot')
          setReportData(prev => ({ ...prev, location_type: 'other', level: 'Other' }))
          setFlowStep(16.55)
        }
        break

      case 16.1: // Edit - Level 1 specific location
        if (input === "other_location_l1") {
          addMessage("Please specify the location on Level 1:", 'bot')
          setFlowStep(16.15)
        } else {
          setReportData(prev => ({ ...prev, location: input, level: 'Level 1' }))
          setFlowStep(10)
        }
        break

      case 16.15: // Custom location input during edit for Level 1
        setReportData(prev => ({ ...prev, location: input }))
        setFlowStep(10)
        break

      case 16.2: // Edit - Level 2 specific location
        if (input === "other_location_l2") {
          addMessage("Please specify the location on Level 2:", 'bot')
          setFlowStep(16.25)
        } else {
          setReportData(prev => ({ ...prev, location: input, level: 'Level 1' }))
          setFlowStep(10)
        }
        break

      case 16.25: // Custom location input during edit for Level 2
        setReportData(prev => ({ ...prev, location: input }))
        setFlowStep(10)
        break

      case 16.3: // Edit - Level 3 specific location
        if (input === "other_location_l3") {
          addMessage("Please specify the location on Level 3:", 'bot')
          setFlowStep(16.35)
        } else {
          setReportData(prev => ({ ...prev, location: input, level: 'Level 1' }))
          setFlowStep(10)
        }
        break

      case 16.35: // Custom location input during edit for Level 3
        setReportData(prev => ({ ...prev, location: input }))
        setFlowStep(10)
        break

      case 16.4: // Edit - Level 4 specific location
        if (input === "other_location_l4") {
          addMessage("Please specify the location on Level 4:", 'bot')
          setFlowStep(16.45)
        } else {
          setReportData(prev => ({ ...prev, location: input, level: 'Level 1' }))
          setFlowStep(10)
        }
        break

      case 16.45: // Custom location input during edit for Level 4
        setReportData(prev => ({ ...prev, location: input }))
        setFlowStep(10)
        break

      case 16.5: // Edit - Level 5 specific location
        if (input === "other_location_l5") {
          addMessage("Please specify the location on Level 5:", 'bot')
          setFlowStep(16.55)
        } else {
          setReportData(prev => ({ ...prev, location: input, level: 'Level 1' }))
          setFlowStep(10)
        }
        break

      case 16.55: // Custom location input during edit for Level 5
        setReportData(prev => ({ ...prev, location: input }))
        setFlowStep(10)
        break

      case 16.6: // Edit - Level 6 specific location
        if (input === "other_location_l6") {
          addMessage("Please specify the location on Level 6:", 'bot')
          setFlowStep(16.65)
        } else {
          setReportData(prev => ({ ...prev, location: input, level: 'Level 1' }))
          setFlowStep(10)
        }
        break

      case 16.65: // Custom location input during edit for Level 6
        setReportData(prev => ({ ...prev, location: input }))
        setFlowStep(10)
        break

      case 16.7: // Edit - Level 7 specific location
        if (input === "other_location_l7") {
          addMessage("Please specify the location on Level 7:", 'bot')
          setFlowStep(16.75)
        } else {
          setReportData(prev => ({ ...prev, location: input, level: 'Level 1' }))
          setFlowStep(10)
        }
        break

      case 16.75: // Custom location input during edit for Level 7
        setReportData(prev => ({ ...prev, location: input }))
        setFlowStep(10)
        break

      case 16.8: // Edit - Level 8 specific location
        if (input === "other_location_l8") {
          addMessage("Please specify the location on Level 8:", 'bot')
          setFlowStep(16.85)
        } else {
          setReportData(prev => ({ ...prev, location: input, level: 'Level 1' }))
          setFlowStep(10)
        }
        break

      case 16.85: // Custom location input during edit for Level 8
        setReportData(prev => ({ ...prev, location: input }))
        setFlowStep(10)
        break

      case 16.9: // Edit - Level 9 specific location
        if (input === "other_location_l9") {
          addMessage("Please specify the location on Level 9:", 'bot')
          setFlowStep(16.95)
        } else {
          setReportData(prev => ({ ...prev, location: input, level: 'Level 1' }))
          setFlowStep(10)
        }
        break

      case 16.95: // Custom location input during edit for Level 9
        setReportData(prev => ({ ...prev, location: input }))
        setFlowStep(10)
        break

      case 17: // Edit image
        if (input === 'yes_image') {
          addMessage("Please upload the image.", 'bot')
          setTimeout(() => {
            triggerFileInput()
          }, 500)
        } else if (input === 'no_image') {
          setReportData(prev => ({ ...prev, image: null }))
          setFlowStep(10)
          // displayReportSummary()
        } else if (input === 'cancel_image') {
          // Just go back to the summary without changing anything
          setFlowStep(10)
          // displayReportSummary()
        } else if (input === 'edit_image_uploaded') {
          setFlowStep(10)
          // displayReportSummary()
        }
        break

      case 18: // Edit reward
        if (input.toLowerCase() !== 'no') {
          const reward = parseFloat(input)
          if (!isNaN(reward) && reward >= 0) {
            setReportData(prev => ({ ...prev, reward: reward }))
          } else {
            addMessage("I'll mark this as no reward offered.", 'bot')
            setReportData(prev => ({ ...prev, reward: 0 }))
          }
        } else {
          setReportData(prev => ({ ...prev, reward: 0 }))
        }

        // displayReportSummary()
        setFlowStep(10)
        break

      case 19: // Edit remarks
        setReportData(prev => ({ ...prev, additional_remarks: input }))
        // displayReportSummary()
        setFlowStep(10)
        break

      default:
        addMessage("Sorry, I didn't understand that. Can you please provide a valid response?", 'bot')
        break
    }
  }

  const handleSimilarFlow = (input) => {
    switch (flowStep) {
      case 1: // Select report
        if (input === 'reset') {
          resetChatbot()
          return
        }

        const reportId = parseInt(input)
        if (isNaN(reportId)) {
          addMessage("Please select a valid report from the list.", 'bot')
          return
        }

        setSelectedReportForSimilar(reportId)
        setFlowStep(2)
        addMessage("Searching for similar reports...", 'bot')
        fetchSimilarReports(reportId)
        break

      case 2:
        // This step is handled by fetchSimilarReports which will reset the flow
        if (input === 'reset') {
          resetChatbot()
        } else if (input === 'similar') {
          setCurrentFlow('similar')
          setFlowStep(1)
          setIsLoading(true)
          fetchUserReports()
        }
        break

      default:
        addMessage("Sorry, I didn't understand that. Can you please provide a valid response?", 'bot')
        break
    }
  }

  const handleTrackFlow = (input) => {
    switch (flowStep) {
      case 1: // Select report
        if (input === 'reset') {
          resetChatbot()
          return
        }

        const reportId = parseInt(input)
        if (isNaN(reportId)) {
          addMessage("Please select a valid report from the list.", 'bot')
          return
        }

        setFlowStep(2)
        addMessage("Checking status...", 'bot')
        fetchReportStatus(reportId)
        break

      case 2:
        // Next steps after showing status
        if (input === 'reset') {
          resetChatbot()
        } else if (input === 'track') {
          setCurrentFlow('track')
          setFlowStep(1)
          setIsLoading(true)
          fetchUserReports()
        } else if (typeof input === 'string' && input.startsWith('view_report_')) {
          const reportId = input.split('view_report_')[1]
          navigate(`/report/${reportId}`)
        }
        break

      default:
        addMessage("Sorry, I didn't understand that. Can you please provide a valid response?", 'bot')
        break
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSend()
    }
  }

  return (
    <div className="chatbot-container">
      <div className="messages-container">
        {messages.map((msg, index) => (
          <div key={index} className={`message ${msg.sender}`}>
            {msg.sender === 'user' && msg.text === "📷 Image selected" && msg.imageUrl ? (
              <div className="uploaded-image-container">
                <img
                  src={msg.imageUrl}
                  alt="Uploaded item"
                  className="uploaded-image"
                />
              </div>
            ) : (
              <div
                className="message-text"
                dangerouslySetInnerHTML={{ __html: msg.text }}
              />
            )}

            {msg.options && (
              <div className="message-options">
                {msg.options.map((option, optIndex) => (
                  option.isDatePicker ? (
                    // Render date picker component if isDatePicker is true
                    <div key={optIndex} className="date-picker-container">
                      <DateTimePicker
                        onSelectDateTime={(dateTime) => {
                          // Ensure dateTime is stored as-is without timezone conversion
                          if (option.action) {
                            option.action(dateTime)
                          } else {
                            handleOptionClick({ ...option, value: dateTime })
                          }
                        }}
                      />
                    </div>
                  ) : (
                    <button
                      key={optIndex}
                      onClick={() => {
                        if (option.action) {
                          option.action()
                        } else {
                          handleOptionClick(option)
                        }
                      }}
                      className="option-button"
                    >
                      {option.text}
                    </button>
                  )
                ))}
              </div>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="loading-indicator">
            <Loader2 size={20} className="spinner" />
            <span>Processing...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className="input-container">
        <input
          type="file"
          ref={fileInputRef}
          style={{ display: 'none' }}
          onChange={handleFileSelect}
          accept="image/*"
        />

        <button
          className="upload-button"
          onClick={triggerFileInput}
          disabled={isLoading}
        >
          <ImageIcon size={20} color='#a8c5d5' />
        </button>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type your message..."
          disabled={isLoading}
          onKeyPress={handleKeyPress}
          className="chat-input"
        />

        <button
          onClick={handleSend}
          disabled={(!input.trim() && !selectedImage) || isLoading}
          className="send-button"
        >
          <SendIcon size={20} color='#a8c5d5' />
        </button>
      </div>

      <style jsx="true">{`
        .chatbot-container {
          display: flex;
          flex-direction: column;
          height: 100%;
          max-height: calc(100% - 50px);
        }
        
        .messages-container {
          flex: 1;
          overflow-y: auto;
          padding: 15px;
          display: flex;
          flex-direction: column;
        }
        
        .message {
          max-width: 80%;
          margin-bottom: 10px;
          padding: 10px;
          border-radius: 10px;
          word-break: break-word;
        }
        
        .message.user {
          align-self: flex-end;
          background-color: #a8c5d5;
          color: white;
        }
        
        .message.bot {
          align-self: flex-start;
          background-color: #f0f0f0;
          color: #333;
        }
        
        .message-options {
          display: flex;
          flex-wrap: wrap;
          gap: 5px;
          margin-top: 10px;
        }
        
        .option-button {
          background-color: #e6e6e6;
          border: none;
          padding: 5px 10px;
          border-radius: 15px;
          cursor: pointer;
          font-size: 0.9rem;
          transition: all 0.2s;
        }
        
        .option-button:hover {
          background-color: #d4d4d4;
        }
        
        .loading-indicator {
          display: flex;
          align-items: center;
          gap: 5px;
          align-self: center;
          margin: 10px 0;
          color: #666;
        }
        
        .spinner {
          animation: spin 1s linear infinite;
        }
        
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        
        .input-container {
          display: flex;
          padding: 10px;
          border-top: 1px solid #ddd;
          background-color: white;
        }
        
        .chat-input {
          flex: 1;
          padding: 10px;
          border: 1px solid #ddd;
          border-radius: 20px;
          margin: 0 10px;
        }
        
        .upload-button, .send-button {
          background: none;
          border: none;
          color: #007bff;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 5px;
        }
        
        .upload-button:disabled, .send-button:disabled {
          color: #ccc;
          cursor: not-allowed;
        }

        .uploaded-image-container {
        width: 100%;
        max-width: 250px;
        margin: 5px 0;
      }
      
      .uploaded-image {
        width: 100%;
        border-radius: 8px;
        object-fit: cover;
      }
      
      .date-picker-container {
        width: 100%;
        margin: 5px 0;
      }
    `}</style>
    </div>
  )
}

export default Chatbot