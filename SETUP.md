# Installation & Setup Guide

## Quick Start

1. **Install dependencies:**
   ```bash
   # Root (frontend)
   npm install
   
   # Server (backend)
   cd server
   npm install
   cd ..
   ```

2. **Setup environment variables:**
   ```bash
   # Backend
   cd server
   cp .env.example .env
   # Edit server/.env with your API keys
   
   # Frontend
   cd ..
   # .env already exists with VITE_API_URL
   ```

3. **Start MongoDB:**
   ```bash
   mongod
   # Or use MongoDB Atlas cloud
   ```

4. **Run the application:**
   ```bash
   npm run dev:all
   ```

5. **Open browser:**
   - Frontend: http://localhost:5173
   - Backend: http://localhost:3001

## Detailed Setup

See README.md for comprehensive installation instructions and troubleshooting.
