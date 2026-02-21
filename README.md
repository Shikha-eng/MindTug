# MindTug - AI-Assisted Gamified Learning System

A real-time, AI-powered educational platform where students compete in a tug-of-war battle by answering questions. Teachers create battles with custom syllabus content, and AI generates and evaluates questions in real-time.

## 🚀 Features

- **Real-time Multiplayer**: Socket.io powered synchronous gameplay
- **AI-Powered Questions**: OpenAI GPT-4 or Google Gemini generates educational questions
- **AI Answer Evaluation**: Intelligent grading with constructive feedback
- **Tug-of-War Mechanics**: Visual rope position based on performance
- **Teacher Dashboard**: Create battles with custom syllabus
- **Student Dashboard**: Join games and compete
- **Stats Tracking**: MongoDB stores user history and statistics
- **Responsive Design**: Beautiful UI with Tailwind CSS and Framer Motion

## 📋 Prerequisites

- Node.js (v18 or higher)
- MongoDB (local or Atlas)
- OpenAI API Key OR Google Gemini API Key

## 🛠️ Installation

### 1. Clone the repository

```bash
cd AI-Assisted-Gamified-Learning-System-
```

### 2. Install Frontend Dependencies

```bash
npm install
```

### 3. Install Backend Dependencies

```bash
cd server
npm install
cd ..
```

### 4. Setup Environment Variables

#### Backend (.env in server folder)
```bash
cd server
cp .env.example .env
```

Edit `server/.env` and add your API keys:
```env
PORT=3001
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb://localhost:27017/mindtug

# Choose one:
OPENAI_API_KEY=your_openai_api_key_here
# OR
GEMINI_API_KEY=your_gemini_api_key_here

AI_PROVIDER=openai  # or 'gemini'
```

#### Frontend (.env in root folder)
```bash
# Already created, just verify:
VITE_API_URL=http://localhost:3001
```

### 5. Start MongoDB

Make sure MongoDB is running:
```bash
# If using local MongoDB
mongod

# Or use MongoDB Atlas (cloud)
# Update MONGODB_URI in server/.env with your connection string
```

## 🎮 Running the Application

### Option 1: Run Both (Recommended)

```bash
npm run dev:all
```

This starts both frontend (port 5173) and backend (port 3001) simultaneously.

### Option 2: Run Separately

**Terminal 1 - Frontend:**
```bash
npm run dev
```

**Terminal 2 - Backend:**
```bash
npm run dev:server
```

## 🎯 Usage

### For Teachers:

1. Open http://localhost:5173
2. Select "Teacher" role
3. Enter username
4. Paste syllabus content
5. Click "Generate Battle"
6. Share room code with students

### For Students:

1. Open http://localhost:5173 (new browser window)
2. Select "Student" role
3. Choose avatar
4. Enter room code
5. Wait for teacher to start
6. Answer questions to win!

## 🏗️ Project Structure

```
AI-Assisted-Gamified-Learning-System-/
├── server/                    # Backend API
│   ├── config/
│   │   └── database.js        # MongoDB connection
│   ├── models/
│   │   ├── User.js            # User model
│   │   ├── Game.js            # Game model
│   │   └── GameHistory.js     # History model
│   ├── routes/
│   │   ├── gameRoutes.js      # Game API routes
│   │   └── userRoutes.js      # User API routes
│   ├── services/
│   │   └── aiService.js       # OpenAI/Gemini integration
│   ├── socket/
│   │   └── socketHandler.js   # WebSocket logic
│   ├── .env                   # Backend environment vars
│   ├── .env.example
│   ├── package.json
│   └── server.js              # Express server entry
│
├── src/                       # Frontend React app
│   ├── context/
│   │   ├── UserContext.jsx    # User state management
│   │   └── GameContext.jsx    # Game state + Socket.io
│   ├── lib/
│   │   └── api.js             # Axios API client
│   ├── pages/
│   │   ├── LoginPage.jsx
│   │   ├── TeacherDashboard.jsx
│   │   ├── StudentDashboard.jsx
│   │   └── GameBattle.jsx     # Main game interface
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
│
├── .env                       # Frontend environment vars
├── package.json
├── vite.config.js
├── tailwind.config.js
└── README.md
```

## 🤖 AI Configuration

### Using OpenAI GPT-4

1. Get API key: https://platform.openai.com/api-keys
2. Set in `server/.env`:
   ```env
   OPENAI_API_KEY=sk-...
   AI_PROVIDER=openai
   ```

### Using Google Gemini

1. Get API key: https://makersuite.google.com/app/apikey
2. Set in `server/.env`:
   ```env
   GEMINI_API_KEY=...
   AI_PROVIDER=gemini
   ```

## 🔧 Configuration

### Customizing Question Generation

Edit `server/services/aiService.js` → `generateQuestions()` method to adjust:
- Question count
- Difficulty distribution
- Question format
- Topics covered

### Customizing Answer Evaluation

Edit `server/services/aiService.js` → `evaluateAnswer()` method to adjust:
- Scoring criteria
- Feedback style
- Score weights

## 🐛 Troubleshooting

### MongoDB Connection Error
```
Error: connect ECONNREFUSED 127.0.0.1:27017
```
**Solution:** Start MongoDB service or update `MONGODB_URI` to use MongoDB Atlas

### Socket.io Connection Error
```
WebSocket connection failed
```
**Solution:** Ensure backend is running on port 3001 and `VITE_API_URL` is correct

### AI API Errors
```
Error: Invalid API key
```
**Solution:** Verify your OpenAI/Gemini API key in `server/.env`

### Port Already in Use
```
Error: Port 3001 is already in use
```
**Solution:** Change `PORT` in `server/.env` or kill existing process

## 📚 API Documentation

### REST Endpoints

#### Games
- `POST /api/game/create` - Create new game
- `GET /api/game/:roomCode` - Get game details
- `POST /api/game/join` - Join game
- `GET /api/game/history/:userId` - Get game history

#### Users  
- `POST /api/users/login` - Login/create user
- `GET /api/users/:userId` - Get user details
- `GET /api/users/:userId/stats` - Get user statistics
- `GET /api/users/leaderboard/top` - Get leaderboard

### WebSocket Events

#### Client → Server
- `join-room` - Join game room
- `start-game` - Start the battle
- `submit-answer` - Submit answer
- `next-question` - Move to next question

#### Server → Client
- `player-joined` - Player joined room
- `game-started` - Battle started
- `answer-evaluated` - Answer graded
- `next-question` - New question
- `game-ended` - Battle completed

## 🚀 Deployment

### Frontend (Vercel/Netlify)

1. Build:
   ```bash
   npm run build
   ```

2. Deploy `dist/` folder

3. Set environment variable:
   ```
   VITE_API_URL=https://your-backend-url.com
   ```

### Backend (Heroku/Railway)

1. Set environment variables in dashboard
2. Deploy server folder
3. Ensure `PORT` is dynamic:
   ```js
   const PORT = process.env.PORT || 3001;
   ```

### Database (MongoDB Atlas)

1. Create cluster at https://cloud.mongodb.com
2. Get connection string
3. Update `MONGODB_URI` in backend env

## 🤝 Contributing

Contributions welcome! Please:
1. Fork the repository
2. Create feature branch
3. Commit changes
4. Push to branch
5. Open pull request

## 📄 License

MIT License - feel free to use for educational purposes

## 🙏 Acknowledgments

- OpenAI GPT-4 for question generation
- Google Gemini for AI capabilities
- Socket.io for real-time functionality
- Framer Motion for animations

## 📞 Support

For issues or questions:
- Open GitHub issue
- Check troubleshooting section
- Review DEVELOPER_GUIDE.md

---

**Built with ❤️ for education**
