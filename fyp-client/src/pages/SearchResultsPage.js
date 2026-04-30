// fyp-client/src/pages/SearchResultsPage.js
import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { useLocation, useNavigate } from 'react-router-dom'
import Header from '../components/Header'
import Footer from '../components/Footer'

const SearchResultsPage = () => {
  const [searchResults, setSearchResults] = useState([])
  const [message, setMessage] = useState('')
  const navigate = useNavigate()

  // Get query parameter from URL
  const location = useLocation()
  const query = new URLSearchParams(location.search).get('query')

  const categoryMap = {
    ele: 'Electronics',
    idk: 'Personal Identification & Keys',
    pac: 'Personal Accessories',
    bgw: 'Bags & Wallets',
    dcm: 'Documents',
    oth: 'Other'
  }

  const getCategoryName = (categoryCode) => {
    return categoryMap[categoryCode] || categoryCode
  }

  useEffect(() => {
    if (query) {
      const fetchSearchResults = async () => {
        try {
          const res = await axios.get(`http://localhost:3001/reports?search=${query}`)

          if (res.data.length === 0) {
            setMessage('No reports found matching your search.')
          } else {
            setSearchResults(res.data)
            setMessage('')
          }
        } catch (err) {
          console.error(err)
          setMessage('An error occurred while fetching reports.')
        }
      }
      fetchSearchResults()
    }
  }, [query])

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
      <div className="search-results-container">
        <h3 className="search-results-title">Search Results for "{query}"</h3>

        {message && <div className="search-notification warning">{message}</div>}
        <div className="search-results">
          {searchResults.length > 0 ? (
            searchResults.map((report) => (
              <div
                className="search-result-card clickable-card"
                key={report.id}
                onClick={() => navigate(`/report/${report.id}`)}
              >
                <div className="search-result-card-body">
                  {report.image_url && (
                    <div className="search-result-card-image">
                      <img
                        src={`http://localhost:3001/uploads/${report.image_url}`}
                        alt="Report"
                        className="result-image"
                      />
                    </div>
                  )}
                  <div className="search-result-card-content">
                    <h4 className="search-result-card-title">{report.item_name}</h4>
                    <p className="report-detail"><strong>Category:</strong> {getCategoryName(report.category)}</p>
                    <p className="report-detail">
                      <strong>Status:</strong>
                      <span className={`badge status-${report.status === 'p' ? 'pending' : report.status === 'f' ? 'found' : 'missing'}`}>
                        {report.status === 'p' ? 'Pending' : report.status === 'f' ? 'Found' : 'Missing'}
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <p className="no-results-message">No matching reports found.</p>
          )}
        </div>
      </div>
      <Footer />
    </div>
  )
}

export default SearchResultsPage