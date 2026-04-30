// fyp-client/src/pages/EditReport.js
import React, { useEffect, useState, useRef } from 'react'
import axios from 'axios'
import { useParams, useNavigate } from 'react-router-dom'
import Header from '../components/Header'
import Footer from '../components/Footer'

const EditReport = () => {
  const { id } = useParams()
  const [report, setReport] = useState(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [customLocation, setCustomLocation] = useState('')
  const navigate = useNavigate()

  const statusMap = {
    p: 'Pending',
    f: 'Found',
    m: 'Missing',
    v: 'Approved',
    r: 'Returned'
  }

  const itemNameRef = useRef(null)
  const descriptionRef = useRef(null)
  const categoryRef = useRef(null)
  const reportTypeRef = useRef(null)
  const locationRef = useRef(null)
  const lostDatetimeRef = useRef(null)
  const foundDatetimeRef = useRef(null)

  const getStatusName = (statusCode) => {
    return statusMap[statusCode] || statusCode
  }

  useEffect(() => {
    const fetchReportDetails = async () => {
      try {
        const res = await axios.get(`http://localhost:3001/reports/${id}`)
        setReport(res.data)
      } catch (err) {
        console.log(err)
      }
    }
    fetchReportDetails()
  }, [id])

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
      if (e.target.value === 'Other') {
        // Keep the current location when switching to "Other" level
        setCustomLocation(report.location)
      } else {
        // Reset location when switching to a specific level
        setReport((prev) => ({ ...prev, location: '' }))
        setCustomLocation('')
      }
    }
  }

  const handleCustomLocationChange = (e) => {
    setCustomLocation(e.target.value)
    setReport((prev) => ({ ...prev, location: e.target.value }))
  }

  const handleLocationClick = (location) => {
    setReport((prev) => ({ ...prev, location }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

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

    // If reward is empty, set it to null
    if (!report.reward) {
      report.reward = null
    }

    // Update last updated date
    const updatedReport = {
      ...report,
      last_updated: new Date()
    }

    try {
      await axios.put(`http://localhost:3001/reports/${id}`, updatedReport)
      navigate(`/report/${id}`)  // Go back to the report details page with the updated report
    } catch (err) {
      console.log(err)
      setErrorMessage('Error updating the report. Please try again.')
    }
  }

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
        <h1>Edit Report</h1>
        {report ? (
          <form onSubmit={handleSubmit}>
            <div>
              <label>Item Name:</label>
              <input type="text" name="item_name" value={report.item_name} onChange={handleChange} ref={itemNameRef} />
            </div>
            <div>
              <label>Description:</label>
              <input type="text" name="description" value={report.description} onChange={handleChange} ref={descriptionRef} />
            </div>
            <div>
              <label>Category:</label>
              <select name="category" value={report.category} onChange={handleChange} ref={categoryRef}>
                <option value="ele">Electronics</option>
                <option value="idk">Personal Identification & Keys</option>
                <option value="pac">Personal Accessories</option>
                <option value="bgw">Bags & Wallets</option>
                <option value="dcm">Documents</option>
                <option value="oth">Other</option>
              </select>
            </div>

            <label>Location:</label>
            <select
              name="level"
              value={report.level}
              onChange={handleChange}
            >
              {levels.map((level) => (
                <option key={level.value} value={level.value}>{level.text}</option>
              ))}
            </select>

            {report.level === 'Other' ? (
              <input
                type="text"
                name="location"
                value={customLocation || report.location}
                onChange={handleCustomLocationChange}
                ref={locationRef}
              />
            ) : (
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
            )}

            {report.location === 'Other' && report.level !== 'Other' && (
              <input
                type="text"
                // placeholder="Enter specific location *"
                onChange={handleCustomLocationChange}
                value={report.location}
                ref={locationRef}
              />
            )}

            <div>
              <label>Additional Remarks:</label>
              <textarea name="additional_remarks" value={report.additional_remarks} onChange={handleChange}></textarea>
            </div>
            <div>
              <label>Reward:</label><br />
              <input type="number" name="reward" value={report.reward} onChange={handleChange} />
            </div>
            {/* Display Status (non-editable) */}
            <div>
              <label>Status:</label>
              <input type="text" value={getStatusName(report.status)} disabled />
            </div>
            <button type="submit">Update Report</button>
          </form>
        ) : (
          <p>Loading report...</p>
        )}

        {errorMessage && <p style={{ color: 'red' }}>{errorMessage}</p>}
      </div>
      <Footer />
    </div>
  )
}

export default EditReport
