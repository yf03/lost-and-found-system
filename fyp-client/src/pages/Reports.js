import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { Link } from 'react-router-dom'
import { useNavigate } from 'react-router-dom'
import Header from '../components/Header'
import Footer from '../components/Footer'

const Reports = () => {
  const [reports, setReports] = useState([])
  const [filters, setFilters] = useState({
    reportType: 'all', // 'lost', 'found', 'all'
    status: 'all',     // 'p', 'f', 'm', 'all'
    category: 'all',   // 'ele', 'idk', 'pac', 'bgw', 'dcm', 'oth'
    withImage: 'all',  // 'all', 'true', 'false'
    lostStartDate: '',
    lostEndDate: '',
    foundStartDate: '',
    foundEndDate: '',
    level: '',
    location: ''
  })
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false)
  const navigate = useNavigate()

  const categoryMap = {
    ele: 'Electronics',
    idk: 'Personal Identification & Keys',
    pac: 'Personal Accessories',
    bgw: 'Bags & Wallets',
    dcm: 'Documents',
    oth: 'Other'
  }

  const statusMap = {
    p: 'Pending',
    f: 'Found',
    m: 'Missing',
    v: 'Approved',
    r: 'Returned'
  }

  const getCategoryName = (categoryCode) => categoryMap[categoryCode] || categoryCode
  const getStatusName = (statusCode) => statusMap[statusCode] || statusCode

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

  const handleFilterChange = (e) => {
    const { name, value } = e.target
    setFilters((prevFilters) => ({
      ...prevFilters,
      [name]: value
    }))
  }

  const toggleFilterModal = () => {
    setIsFilterModalOpen(!isFilterModalOpen)
  }

  const clearFilters = () => {
    setFilters({
      reportType: 'all',
      status: 'all',
      category: 'all',
      withImage: 'all',
      lostStartDate: '',
      lostEndDate: '',
      foundStartDate: '',
      foundEndDate: '',
      level: '',
      location: ''
    })
  }
  const handleLocationClick = (locationValue) => {
    setFilters(prevFilters => ({
      ...prevFilters,
      location: locationValue
    }))
  }

  // Inside your useEffect for fetching reports
  useEffect(() => {
    const fetchReports = async () => {
      try {
        console.log("Sending filters to API:", filters)
        const response = await axios.get('http://localhost:3001/reports', {
          params: filters
        })

        console.log("API response:", response.data)

        if (Array.isArray(response.data)) {
          setReports(response.data)
        } else {
          console.error('API did not return an array:', response.data)
          setReports([])
        }
      } catch (error) {
        console.error('Error fetching reports:', error)
        setReports([])
      }
    }

    fetchReports()
  }, [filters])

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
      <div className="reports-container">
        <h1 className="reports-title">All Reports</h1>
        <div className="filters-actions">
          <button className="filter-btn" onClick={toggleFilterModal}>Filter Reports</button>
          <button className="clear-filters-btn" onClick={clearFilters}>Clear Filters</button>
        </div>

        {/* Filter Modal */}
        {isFilterModalOpen && (
          <div className="filter-modal">
            <div className="modal-content">
              <div className='modal-title-bar'>
                <h2>Filter Reports</h2>
                <button className="close-filter-btn" onClick={toggleFilterModal}>×</button>
              </div>

              <div className="filter-form-content">
                <label>Report Type:</label>
                <select name="reportType" onChange={handleFilterChange} value={filters.reportType}>
                  <option value="all">All</option>
                  <option value="lost">Lost</option>
                  <option value="found">Found</option>
                </select>

                <label>Status:</label>
                <select name="status" onChange={handleFilterChange} value={filters.status}>
                  <option value="all">All</option>
                  <option value="p">Pending</option>
                  <option value="f">Found</option>
                  <option value="m">Missing</option>
                  <option value="v">Approved</option>
                  <option value="r">Returned</option>
                </select>

                <label>Category:</label>
                <select name="category" onChange={handleFilterChange} value={filters.category}>
                  <option value="all">All</option>
                  <option value="ele">Electronics</option>
                  <option value="idk">Personal Identification & Keys</option>
                  <option value="pac">Personal Accessories</option>
                  <option value="bgw">Bags & Wallets</option>
                  <option value="dcm">Documents</option>
                  <option value="oth">Other</option>
                </select>

                <label>With Image:</label>
                <select name="withImage" onChange={handleFilterChange} value={filters.withImage}>
                  <option value="all">All</option>
                  <option value={true}>Yes</option>
                  <option value={false}>No</option>
                </select>

                <label>Level:</label>
                <select name="level" value={filters.level} onChange={handleFilterChange}>
                  {levels.map((level) => (
                    <option key={level.value} value={level.value}>{level.text}</option>
                  ))}
                </select>

                {filters.level && filters.level !== 'Other' && (
                  <>
                    <label>Location:</label>
                    <div className="location-chips">
                      {(locations[filters.level] || []).map((loc) => (
                        <button
                          key={loc.value}
                          type="button"
                          className={`chip ${filters.location === loc.value ? 'selected' : ''}`}
                          onClick={() => handleLocationClick(loc.value)}
                        >
                          {loc.text}
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {/* Date Range Filter for Lost */}
                {filters.reportType !== 'found' && (
                  <>
                    <label>Lost Date Range:</label>
                    <input
                      type="date"
                      name="lostStartDate"
                      onChange={handleFilterChange}
                      value={filters.lostStartDate}
                    />
                    <input
                      type="date"
                      name="lostEndDate"
                      onChange={handleFilterChange}
                      value={filters.lostEndDate}
                    />
                  </>
                )}

                {/* Date Range Filter for Found */}
                {filters.reportType !== 'lost' && (
                  <>
                    <label>Found Date Range:</label>
                    <input
                      type="date"
                      name="foundStartDate"
                      onChange={handleFilterChange}
                      value={filters.foundStartDate}
                    />
                    <input
                      type="date"
                      name="foundEndDate"
                      onChange={handleFilterChange}
                      value={filters.foundEndDate}
                    />
                  </>
                )}
              </div>

              <div className='apply-btn-bar'>
                <button className="apply-filter-btn" onClick={toggleFilterModal}>Show results</button>
              </div>
            </div>
          </div>
        )}

        {/* Display reports */}
        <div className='reports-list'>
          {Array.isArray(reports) && reports.length === 0 ? (
            <p>No reports found for the selected filters.</p>
          ) : (
            reports.map((report) => (
              <Link to={`/report/${report.id}`} className="report-link" key={report.id}>
                <div className="all-report-card">
                  {report.image_url ? (
                    <img
                      src={`http://localhost:3001/uploads/${report.image_url}`}
                      alt={report.item_name}
                      className="report-image"
                    />
                  ) : (
                    <div className="no-image-message">
                      <p>No image available</p>
                    </div>
                  )}
                  <h2 className="report-title">{report.item_name}</h2>
                  <p className="report-description">{report.description}</p>
                  <p><strong>Category:</strong> {getCategoryName(report.category)}</p>
                  <p>
                    <strong>Status:</strong>
                    <span className={`status-badge status-${getStatusName(report.status).toLowerCase().replace(' ', '-')}`}>
                      {getStatusName(report.status)}
                    </span>
                  </p>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
      <Footer />
    </div>
  )
}

export default Reports
