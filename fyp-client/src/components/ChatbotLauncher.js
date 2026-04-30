// fyp-client/src/components/ChatbotLauncher.js
import { useState } from 'react'
import Chatbot from './Chatbot'
import { MessageCircle, XCircle } from 'lucide-react'

function ChatbotLauncher () {
  const [isOpen, setIsOpen] = useState(false)

  const toggleChatbot = () => {
    setIsOpen(!isOpen)
  }

  return (
    <div className="chatbot-launcher">
      {/* Chatbot window */}
      {isOpen && (
        <div className="chatbot-window">
          <div className="chatbot-header">
            <h3>Lost & Found Assistant</h3>
            <button onClick={toggleChatbot} className="close-button">
              <XCircle size={18} />
            </button>
          </div>
          <Chatbot />
        </div>
      )}

      {/* Launcher button */}
      <button
        onClick={toggleChatbot}
        className="launcher-button"
      >
        <MessageCircle size={24} />
      </button>

      <style jsx="true">{`
        .chatbot-launcher {
          position: fixed;
          bottom: 20px;
          right: 20px;
          z-index: 1000;
        }
        
        .launcher-button {
          width: 60px;
          height: 60px;
          border-radius: 50%;
          background-color: #a8c5d5;
          color: white;
          border: none;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
          transition: all 0.3s ease;
        }
        
        .launcher-button:hover {
          transform: scale(1.05);
          background-color: #8fb5c9;
        }
        
        .chatbot-window {
          position: fixed;
          bottom: 100px;
          right: 20px;
          width: 350px;
          height: 500px;
          background-color: white;
          border-radius: 10px;
          box-shadow: 0 0 10px rgba(0, 0, 0, 0.2);
          display: flex;
          flex-direction: column;
          overflow: hidden;
          transition: all 0.3s ease;
        }
        
        .chatbot-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 10px 15px;
          background-color: #a8c5d5;
          color: white;
        }
        
        .chatbot-header h3 {
          margin: 0;
        }
        
        .close-button {
          background: none;
          border: none;
          color: white;
          cursor: pointer;
        }
      `}</style>
    </div>
  )
}

export default ChatbotLauncher