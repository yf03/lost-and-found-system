import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { Link, useNavigate } from 'react-router-dom'
import Header from '../components/Header'
import Footer from '../components/Footer'
import UpdateIcon from '../assets/images/edit2-icon.png'
import DeleteIcon from '../assets/images/trash-icon.png'

const AllUsers = () => {
  const [users, setUsers] = useState([])
  const [message, setMessage] = useState('')
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [userToDelete, setUserToDelete] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    const fetchAllUsers = async () => {
      try {
        const res = await axios.get('http://localhost:3001/users')
        setUsers(res.data)
      } catch (err) {
        console.error(err)
        setMessage('An error occurred while fetching users.')
      }
    }
    fetchAllUsers()
  }, [])

  const openDeleteModal = (e, userId) => {
    e.preventDefault() // Prevent navigation from the Link
    e.stopPropagation() // Prevent event bubbling
    setUserToDelete(userId)
    setShowDeleteModal(true)
  }

  const closeDeleteModal = () => {
    setShowDeleteModal(false)
    setUserToDelete(null)
  }

  const confirmDelete = async () => {
    try {
      await axios.delete(`http://localhost:3001/users/${userToDelete}`)
      // Remove user from state
      setUsers(users.filter(user => user.user_id !== userToDelete))
      setMessage('User deleted successfully.')
      closeDeleteModal()
    } catch (err) {
      console.error(err)
      setMessage('An error occurred while deleting the user.')
      closeDeleteModal()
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
      <main className="main-content">
        <h2>All Users</h2>
        <div className="page-actions">
          <Link to="/add-user" className="btn btn-primary">
            <i className="fas fa-plus"></i> Add New User
          </Link>
        </div>
        {message && <p className="all-users-message">{message}</p>}
        <div className="users-list">
          {users.length > 0 ? (
            users.map((user) => (
              <div className="all-users-card" key={user.user_id}>
                <Link to={`/profile/${user.user_id}`} className='all-users-link'>
                  <div className="user-info">
                    <h4>{user.name}</h4>
                    <p>{user.email}</p>
                  </div>
                  <div className="icons">
                    <Link to={`/edit-user/${user.user_id}`}>
                      <img
                        src={UpdateIcon}
                        alt="Edit"
                        className="edit-user-icon"
                      />
                    </Link>
                    <img
                      src={DeleteIcon}
                      alt="Delete"
                      className="delete-icon"
                      onClick={(e) => openDeleteModal(e, user.user_id)}
                    />
                  </div>
                </Link>
              </div>
            ))
          ) : (
            <p>No users available.</p>
          )}
        </div>

        {/* Delete Confirmation Modal */}
        {showDeleteModal && (
          <div className="modal-overlay">
            <div className="delete-modal">
              <h3>Confirm Delete</h3>
              <p>Are you sure you want to delete this user? This action cannot be undone.</p>
              <div className="modal-actions">
                <button className="btn btn-secondary" onClick={closeDeleteModal}>Cancel</button>
                <button className="btn btn-critical" onClick={confirmDelete}>Delete</button>
              </div>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  )
}

export default AllUsers