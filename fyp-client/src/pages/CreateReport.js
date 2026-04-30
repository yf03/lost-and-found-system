// CreateReport.js
import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import '../main.css'
import Header from '../components/Header'
import Footer from '../components/Footer'

function CreateReport () {
  const [report, setReport] = useState({
    item_name: '',
    description: '',
    category: '',
    report_type: '',
    lost_datetime: '',
    found_datetime: '',
    location: '',
    additional_remarks: '',
    reward: '',
    image: null,
    level: '',
  })

  const [errorMessage, setErrorMessage] = useState('')
  const navigate = useNavigate()
  const [currentUserId, setCurrentUserId] = useState(localStorage.getItem('user_id'))
  const [customLocation, setCustomLocation] = useState('')
  // const [customLevel, setCustomLevel] = useState('')

  // Refs for each compulsory field
  const itemNameRef = useRef(null)
  const descriptionRef = useRef(null)
  const categoryRef = useRef(null)
  const reportTypeRef = useRef(null)
  const locationRef = useRef(null)
  const lostDatetimeRef = useRef(null)
  const foundDatetimeRef = useRef(null)

  const levels = [
    { value: '', text: 'Select Level' },
    { value: 'Level 1', text: 'Level 1' },
    { value: 'Level 2', text: 'Level 2' },
    { value: 'Level 3', text: 'Level 3' },
    { value: 'Level 4', text: 'Level 4' },
    { value: 'Level 5', text: 'Level 5' },
    { value: 'Level 6', text: 'Level 6' },
    { value: 'Level 7', text: 'Level 7' },
    { value: 'Level 8', text: 'Level 8' },
    { value: 'Level 9', text: 'Level 9' },
    { value: 'Other', text: 'Other' },
  ]

  const locations = {
    'Level 1': [
      { "text": "B-01-DRILLING LAB", "value": "B-01-DRILLING LAB" },
      { "text": "B-01-GEOLOGY LAB", "value": "B-01-GEOLOGY LAB" },
      { "text": "B-01-RESERVOIR LAB", "value": "B-01-RESERVOIR LAB" },
      { "text": "B-01-THERMO AND FLUIDS LAB", "value": "B-01-THERMO AND FLUIDS LAB" },
      { "text": "Indoor Carpark @ Level 1", "value": "Indoor Carpark @ Level 1" }
    ],
    'Level 2': [
      { "text": "Indoor Carpark @ Level 2", "value": "Indoor Carpark @ Level 2" }
    ],
    'Level 3': [
      { "text": "Atrium", "value": "Atrium" },
      { "text": "Centrepoint", "value": "Centrepoint" },
      { "text": "Cafeteria", "value": "Cafeteria" },
      { "text": "Auditorium 3 @ Block A Level 3", "value": "Auditorium 3 @ Block A Level 3" },
      { "text": "B-03-Design-LAB", "value": "B-03-Design-LAB" },
      { "text": "B-03-Robotic LAB", "value": "B-03-Robotic LAB" },
      { "text": "Auditorium 4 @ Level 3", "value": "Auditorium 4 @ Level 3" },
      { "text": "Auditorium 5 @ Level 3", "value": "Auditorium 5 @ Level 3" },
      { "text": "BilaBila Mart", "value": "BilaBila Mart" },
      { "text": "TS Convenience Store", "value": "Auditorium 3 @ Block A Level 3" }
    ],
    'Level 4': [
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
      { text: 'Tech Lab 4-06', value: 'Tech Lab 4-06' }
    ],
    'Level 5': [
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
      { text: 'Tech Lab 5-02 Cisco Lab', value: 'Tech Lab 5-02 Cisco Lab' }
    ],
    'Level 6': [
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
      { text: 'Tech Lab 6-19 (Greenscreen)', value: 'Tech Lab 6-19 (Greenscreen)' }
    ],
    'Level 7': [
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
      { text: 'S-07-03', value: 'S-07-03' }
    ],
    'Level 8': [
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
      { text: 'S-08-07', value: 'S-08-07' }
    ],
    'Level 9': [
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
    ],
  }

  Object.keys(locations).forEach(level => {
    locations[level].push({ "text": "Other", "value": "Other" })
  })

  const handleChange = (e) => {
    setReport((prev) => ({ ...prev, [e.target.name]: e.target.value }))
    if (e.target.name === 'level') {
      setReport((prev) => ({ ...prev, location: '' })) // Clear location when level changes
      // Reset custom location when level changes
      setCustomLocation('')
    }
  }

  const handleCustomLocationChange = (e) => {
    setCustomLocation(e.target.value)
    setReport((prev) => ({
      ...prev,
      location: 'Other',
      // If level is empty/null and user is entering a custom location,
      // we should set the level to 'Other'
      level: prev.level || 'Other'
    }))
  }

  const handleFileChange = (e) => {
    const file = e.target.files[0]
    const fileType = file ? file.type : ''

    // Check if the file is an image
    if (!fileType.startsWith('image/')) {
      alert('Please upload an image file only!')
      e.target.value = null // Clear the file input
      setReport((prev) => ({ ...prev, image: null })) // Clear the image from state as well
      return
    }

    setReport((prev) => ({ ...prev, image: file }))
  }

  const handleLocationClick = (location) => {
    setReport((prev) => ({ ...prev, location }))
  }

  const handleClick = async (e) => {
    e.preventDefault()

    // Ensure level is set to 'Other' if user entered a custom location
    if (customLocation && (!report.level || report.level === '')) {
      setReport((prev) => ({ ...prev, level: 'Other' }))
    }

    // Check for compulsory fields
    if (!report.item_name || !report.description || !report.category || !report.report_type || !report.location) {
      setErrorMessage('Please fill in all compulsory fields (marked with *)')

      // Focus on the first invalid field
      if (!report.item_name) {
        itemNameRef.current && itemNameRef.current.focus()
      } else if (!report.description) {
        descriptionRef.current && descriptionRef.current.focus()
      } else if (!report.category) {
        categoryRef.current && categoryRef.current.focus()
      } else if (!report.report_type) {
        reportTypeRef.current && reportTypeRef.current.focus()
      } else if (!report.location) {
        locationRef.current && locationRef.current.focus()
      } else if (!report.lost_datetime && report.report_type === 'lost') {
        lostDatetimeRef.current && lostDatetimeRef.current.focus() // Focus on lost datetime if it's empty
      } else if (!report.found_datetime && report.report_type === 'found') {
        foundDatetimeRef.current && foundDatetimeRef.current.focus() // Focus on found datetime if it's empty
      }
      return
    }

    setErrorMessage('')

    const formData = new FormData()
    const user_id = localStorage.getItem('user_id')

    // Ensure using the updated report with the correct level
    const finalReport = { ...report }
    if (customLocation && (!finalReport.level || finalReport.level === '')) {
      finalReport.level = 'Other'
    }

    if (user_id) {
      formData.append('user_id', user_id)
    } else {
      alert('User not logged in')
      return
    }

    for (const key in finalReport) {
      formData.append(key, finalReport[key])
    }

    try {
      await axios.post('http://localhost:3001/reports', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })
      navigate('/reports')
    } catch (err) {
      console.log(err)
    }
  }

  useEffect(() => {
    console.log("Current user ID:", currentUserId)
    // Redirect to login if not logged in

    if (!currentUserId) {
      navigate('/login') // Redirect to login if not logged in
      return
    }
  }, [currentUserId, navigate])

  return (
    <div className="container">
      <Header
        isLoggedIn={localStorage.getItem('user_id')}
        handleCreateReport={() => navigate('/create-report')}
        handleMessagesClick={() => navigate('/messages')}
        handleProfileClick={() => navigate('/profile')}
        handleLogout={() => {
          localStorage.removeItem('user_id')
          navigate('/')
        }}
        handleLoginClick={() => navigate('/login')}
      />
      <div className="create-report-container">
        <h1>New Report</h1>

        <div className="form-group">
          <label htmlFor="item_name">Item Name *</label>
          <input
            type="text"
            id="item_name"
            placeholder="Enter item name"
            onChange={handleChange}
            name="item_name"
            value={report.item_name}
            ref={itemNameRef}
          />
        </div>

        <div className="form-group">
          <label htmlFor="category">Category *</label>
          <select
            id="category"
            name="category"
            value={report.category}
            onChange={handleChange}
            ref={categoryRef}
          >
            <option value="">Select Category</option>
            <option value="ele">Electronics</option>
            <option value="idk">Personal Identification & Keys</option>
            <option value="pac">Personal Accessories</option>
            <option value="bgw">Bags & Wallets</option>
            <option value="dcm">Documents</option>
            <option value="oth">Other</option>
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="description">Description *</label>
          <input
            type="text"
            id="description"
            placeholder="Enter description"
            onChange={handleChange}
            name="description"
            value={report.description}
            ref={descriptionRef}
          />
        </div>

        <div className="form-group">
          <label>Report Type *</label>
          <div className="radio-container">
            <label>
              <input
                type="radio"
                name="report_type"
                value="lost"
                onChange={handleChange}
                checked={report.report_type === 'lost'}
                ref={reportTypeRef}
              />
              <span className="custom-radio"></span>
              Lost
            </label>
            <label>
              <input
                type="radio"
                name="report_type"
                value="found"
                onChange={handleChange}
                checked={report.report_type === 'found'}
                ref={reportTypeRef}
              />
              <span className="custom-radio"></span>
              Found
            </label>
          </div>
        </div>

        {report.report_type === 'lost' && (
          <div className="form-group">
            <label htmlFor="lost_datetime">Date and Time Lost *</label>
            <input
              type="datetime-local"
              id="lost_datetime"
              name="lost_datetime"
              onChange={handleChange}
              value={report.lost_datetime}
              ref={lostDatetimeRef}
            />
          </div>
        )}

        {report.report_type === 'found' && (
          <div className="form-group">
            <label htmlFor="found_datetime">Date and Time Found *</label>
            <input
              type="datetime-local"
              id="found_datetime"
              name="found_datetime"
              onChange={handleChange}
              value={report.found_datetime}
              ref={foundDatetimeRef}
            />
          </div>
        )}

        <div className="form-group">
          <label htmlFor="level">Level *</label>
          <select
            id="level"
            name="level"
            value={report.level}
            onChange={handleChange}
          >
            {levels.map((level) => (
              <option key={level.value} value={level.value}>{level.text}</option>
            ))}
          </select>
        </div>

        {report.level === 'Other' ? (
          <div className="form-group">
            <label htmlFor="custom_location">Custom Location *</label>
            <input
              type="text"
              id="custom_location"
              placeholder="Enter specific location"
              onChange={handleCustomLocationChange}
              value={customLocation}
            />
          </div>
        ) : (
          <div className="form-group">
            <label>Location *</label>
            <div className="location-chips">
              {(locations[report.level] || []).map((loc) => (
                <button
                  key={loc.value}
                  type="button"
                  className={`chip ${report.location === loc.value ? 'selected' : ''}`}
                  onClick={() => handleLocationClick(loc.value)}
                  ref={locationRef}
                >
                  {loc.text}
                </button>
              ))}
            </div>
          </div>
        )}

        {report.location === 'Other' && report.level !== 'Other' && (
          <div className="form-group">
            <label htmlFor="custom_location_specific">Custom Location *</label>
            <input
              type="text"
              id="custom_location_specific"
              placeholder="Enter specific location"
              onChange={handleCustomLocationChange}
              value={customLocation}
              ref={locationRef}
            />
          </div>
        )}

        <div className="form-group">
          <label htmlFor="additional_remarks">Additional Remarks</label>
          <textarea
            id="additional_remarks"
            placeholder="Any additional details you'd like to share"
            onChange={handleChange}
            name="additional_remarks"
            value={report.additional_remarks}
          />
        </div>

        {report.report_type === 'lost' && (
          <div className="form-group">
            <label htmlFor="reward">Reward (Optional)</label>
            <div className="reward-section">
              <span>RM</span>
              <input
                type="number"
                id="reward"
                placeholder="Amount"
                onChange={handleChange}
                name="reward"
                value={report.reward}
                min="0"
              />
            </div>
          </div>
        )}

        <div className="form-group">
          <label htmlFor="image">Upload Image (Optional)</label>
          <input
            type="file"
            id="image"
            name="image"
            onChange={handleFileChange}
            accept="image/*"
          />
        </div>

        {errorMessage && <p className="error-message">{errorMessage}</p>}
        <button onClick={handleClick}>Create Report</button>
      </div>
      <Footer />
    </div>
  )
}

export default CreateReport
