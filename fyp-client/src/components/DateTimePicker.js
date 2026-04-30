// DateTimePicker.js
import { useState } from 'react'

function DateTimePicker ({ onSelectDateTime }) {
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')

  const handleSubmit = () => {
    if (date && time) {
      const dateTimeString = `${date}T${time}:00`
      const dateObj = new Date(dateTimeString)

      // Add 8 hours to the dateObj
      dateObj.setHours(dateObj.getHours() + 8)

      // Format the date to "YYYY-MM-DD HH:MM:SS" format
      const formattedDate = dateObj.toISOString().slice(0, 19).replace('T', ' ')

      // Pass the modified date-time to the parent component
      onSelectDateTime(formattedDate)
    }
  }

  return (
    <div className="date-time-picker">
      <input
        type="date"
        value={date}
        onChange={(e) => setDate(e.target.value)}
        className="date-input"
      />
      <input
        type="time"
        value={time}
        onChange={(e) => setTime(e.target.value)}
        className="time-input"
      />
      <button
        onClick={handleSubmit}
        disabled={!date || !time}
        className="confirm-button"
      >
        Confirm
      </button>

      <style jsx="true">{`
        .date-time-picker {
          display: flex;
          flex-direction: column;
          gap: 10px;
          margin: 10px 0;
        }
        
        .date-input, .time-input {
          padding: 8px;
          border: 1px solid #ddd;
          border-radius: 4px;
        }
        
        .confirm-button {
          background-color: #a8c5d5;
          color: white;
          border: none;
          padding: 8px;
          border-radius: 4px;
          cursor: pointer;
        }
        
        .confirm-button:disabled {
          background-color: #cccccc;
          cursor: not-allowed;
        }
      `}</style>
    </div>
  )
}

export default DateTimePicker