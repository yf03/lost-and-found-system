// fyp-client/src/App.js
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Reports from './pages/Reports'
import CreateReport from './pages/CreateReport'
import Login from './pages/Login'
import SignUp from './pages/SignUp'
import Home from './pages/Home'
import SearchResultsPage from './pages/SearchResultsPage'
import ReportDetail from './pages/ReportDetail'
import AllUsers from './pages/AllUsers'
import DeleteUser from './pages/DeleteUser'
import AddUser from './pages/AddUser'
import EditUser from './pages/EditUser'
import EditReport from './pages/EditReport'
import Profile from './pages/Profile'
import Chat from './pages/Chat'
import Messages from './pages/Messages'
import VerifyCode from './pages/VerifyCode'
import ClaimCode from './pages/ClaimCode'
import ChatbotLauncher from './components/ChatbotLauncher'

function App () {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/home" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/search" element={<SearchResultsPage />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/profile/:user_id" element={<Profile />} />
          <Route path="/view-all-users" element={<AllUsers />} />
          <Route path="/edit-user/:user_id" element={<EditUser />} />
          <Route path="/delete-user/:user_id" element={<DeleteUser />} />
          <Route path="/add-user" element={<AddUser />} />
          <Route path="/create-report" element={<CreateReport />} />
          <Route path="/report/:id" element={<ReportDetail />} />
          <Route path="/edit-report/:id" element={<EditReport />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/chat/:reportId" element={<Chat />} />
          <Route path="/messages" element={<Messages />} />
          <Route path="/verify-code/:id/:reportType" element={<VerifyCode />} />
          <Route path="/claim-code/:reportId" element={<ClaimCode />} />
        </Routes>
        <ChatbotLauncher />
      </BrowserRouter>
    </div>
  )
}

export default App