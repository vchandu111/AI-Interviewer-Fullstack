# 🤖 AI Interviewer - Full Stack Application

A modern, intelligent technical interview platform powered by AI. This application provides a complete interview experience with AI-generated questions, real-time feedback, and comprehensive assessment reports.

## ✨ Features

- **AI-Powered Question Generation**: Dynamic questions based on job role and experience level
- **Real-time Feedback**: Instant AI evaluation of candidate responses
- **Comprehensive Reports**: Detailed assessment with strengths, improvements, and recommendations
- **Modern UI**: Beautiful, responsive design with glassmorphism effects
- **Progress Tracking**: Visual progress indicators throughout the interview
- **Session Management**: Complete interview session handling

## 🏗️ Architecture

### Backend (FastAPI + Python)
- **Framework**: FastAPI with automatic API documentation
- **AI Integration**: OpenAI GPT-4 with LangChain
- **Data Models**: Pydantic for validation and serialization
- **Session Management**: In-memory storage (easily upgradeable to Redis/PostgreSQL)

### Frontend (React + Vite)
- **Framework**: React 19 with modern hooks
- **Styling**: Pure CSS with modern design patterns
- **State Management**: React useState and useEffect
- **API Integration**: Fetch API with error handling

## 🚀 Quick Start

### Prerequisites
- Python 3.8+
- Node.js 16+
- OpenAI API Key

### Backend Setup

1. **Navigate to Backend directory**:
   ```bash
   cd Backend
   ```

2. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

3. **Set up environment variables**:
   Create a `.env` file in the Backend directory:
   ```env
   OPENAI_API_KEY=your_openai_api_key_here
   OPENAI_MODEL=gpt-4
   ```

4. **Start the backend server**:
   ```bash
   uvicorn main:app --reload
   ```
   The API will be available at `http://127.0.0.1:8000`

### Frontend Setup

1. **Navigate to Frontend directory**:
   ```bash
   cd Frontend
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the development server**:
   ```bash
   npm run dev
   ```
   The frontend will be available at `http://localhost:5173` (or next available port)

## 📚 API Documentation

Once the backend is running, visit `http://127.0.0.1:8000/docs` for interactive API documentation.

### Key Endpoints

- `POST /sessions` - Create new interview session
- `GET /sessions/{session_id}` - Get session details
- `POST /sessions/{session_id}/answers` - Submit answer and get feedback
- `GET /sessions/{session_id}/report` - Get final interview report

## 🎯 How to Use

1. **Start Interview**: Enter job role and experience level
2. **Answer Questions**: Respond to 5 AI-generated technical questions
3. **Get Feedback**: Receive instant AI evaluation after each answer
4. **View Report**: Access comprehensive final assessment

## 🛠️ Technology Stack

### Backend
- **FastAPI** - Modern, fast web framework
- **OpenAI GPT-4** - AI question generation and evaluation
- **LangChain** - AI application framework
- **Pydantic** - Data validation
- **Uvicorn** - ASGI server

### Frontend
- **React 19** - UI library
- **Vite** - Build tool and dev server
- **CSS3** - Modern styling with gradients and animations
- **Fetch API** - HTTP client

## 📁 Project Structure

```
AI Interviewer-Full Stack/
├── Backend/
│   ├── main.py              # FastAPI application
│   ├── requirements.txt     # Python dependencies
│   ├── pyproject.toml       # Project configuration
│   └── README.md           # Backend documentation
├── Frontend/
│   ├── src/
│   │   ├── App.jsx         # Main React component
│   │   ├── App.css         # Application styles
│   │   └── main.jsx        # React entry point
│   ├── package.json        # Node.js dependencies
│   └── vite.config.js      # Vite configuration
├── .gitignore              # Git ignore rules
└── README.md               # Project documentation
```

## 🔧 Configuration

### Environment Variables

**Backend (.env)**:
- `OPENAI_API_KEY` - Your OpenAI API key
- `OPENAI_MODEL` - Model to use (default: gpt-4)

### API Configuration

The frontend is configured to connect to `http://127.0.0.1:8000` by default. To change this, update the `API_BASE` constant in `Frontend/src/App.jsx`.

## 🚀 Deployment

### Backend Deployment
- Deploy to platforms like Heroku, Railway, or AWS
- Set environment variables in your deployment platform
- Consider using a database (PostgreSQL/Redis) for production

### Frontend Deployment
- Build the project: `npm run build`
- Deploy the `dist` folder to platforms like Vercel, Netlify, or AWS S3
- Update API_BASE to point to your deployed backend

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Commit changes: `git commit -am 'Add feature'`
4. Push to branch: `git push origin feature-name`
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- OpenAI for providing the GPT-4 API
- FastAPI team for the excellent web framework
- React team for the powerful UI library
- LangChain for AI application tools

## 📞 Support

If you encounter any issues or have questions, please open an issue on GitHub.

---

**Built with ❤️ using React, FastAPI, and OpenAI**
