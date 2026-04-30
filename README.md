# Intelligent Lost & Found System

A fullstack web application developed as a Final Year Project at Asia Pacific University of Technology & Innovation (APU). The system helps university campus users report and recover lost items, with role-based access for students, staff, admins, and visitors.

## Tech Stack

**Frontend:** React.js, HTML, CSS, JavaScript  
**Backend:** Node.js, Express.js  
**AI/ML:** Python, OpenCV (SIFT, ORB, CNN)  
**Database:** MySQL  

## Features

- Role-based access control for 4 user types (student, staff, admin, visitor)
- Lost and found item reporting and claim verification workflows
- Real-time notifications
- Image-based item matching using computer vision (up to 80% accuracy)
- 41 RESTful API endpoints

## Project Structure

lost-and-found-system/
├── fyp-backend/       # Node.js + Express.js backend
├── fyp-client/        # React.js frontend
└── fyp-database.sql   # MySQL database schema

## Getting Started

### Prerequisites
- Node.js
- Python 3.x
- MySQL

### Database Setup
1. Create a MySQL database
2. Import the schema: `mysql -u root -p your_database_name < fyp-database.sql`

### Backend
```bash
cd fyp-backend
npm install
npm start
```

### Frontend
```bash
cd fyp-client
npm install
npm start
```
