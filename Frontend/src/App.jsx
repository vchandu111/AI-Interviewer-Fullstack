import { useState, useEffect } from "react";
import "./App.css";

// API Base URL
const API_BASE = "http://127.0.0.1:8000";

function App() {
  const [currentView, setCurrentView] = useState("session-form"); // session-form, interview, report
  const [sessionId, setSessionId] = useState(null);
  const [sessionData, setSessionData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // API Helper function
  const apiCall = async (endpoint, options = {}) => {
    try {
      const response = await fetch(`${API_BASE}${endpoint}`, {
        headers: {
          "Content-Type": "application/json",
          ...options.headers,
        },
        ...options,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  // Create new interview session
  const createSession = async (jobRole, experience) => {
    setLoading(true);
    setError(null);

    try {
      const response = await apiCall("/sessions", {
        method: "POST",
        body: JSON.stringify({
          job_role: jobRole,
          experience: experience,
        }),
      });

      setSessionId(response.session_id);

      // Get the full session data with the proper structure
      const sessionData = await apiCall(`/sessions/${response.session_id}`);
      setSessionData(sessionData);
      setCurrentView("interview");
    } catch (err) {
      console.error("Failed to create session:", err);
    } finally {
      setLoading(false);
    }
  };

  // Submit answer and get feedback
  const submitAnswer = async (answer) => {
    setLoading(true);
    setError(null);

    try {
      const response = await apiCall(`/sessions/${sessionId}/answers`, {
        method: "POST",
        body: JSON.stringify({ answer }),
      });

      // Update session data
      const updatedSession = await apiCall(`/sessions/${sessionId}`);
      setSessionData(updatedSession);

      // If interview is complete, show report
      if (response.done) {
        setCurrentView("report");
      }

      return response;
    } catch (err) {
      console.error("Failed to submit answer:", err);
    } finally {
      setLoading(false);
    }
  };

  // Get final report
  const getReport = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await apiCall(`/sessions/${sessionId}/report`);
      return response;
    } catch (err) {
      console.error("Failed to get report:", err);
    } finally {
      setLoading(false);
    }
  };

  // Reset to start new interview
  const resetInterview = () => {
    setCurrentView("session-form");
    setSessionId(null);
    setSessionData(null);
    setError(null);
  };

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <h1 className="app-title">
            <span className="ai-icon">🤖</span>
            AI Interviewer
          </h1>
          <p className="app-subtitle">
            Intelligent Technical Interviews Powered by AI
          </p>
        </div>
      </header>

      <main className="app-main">
        {error && (
          <div className="error-banner">
            <span className="error-icon">⚠️</span>
            {error}
            <button className="error-close" onClick={() => setError(null)}>
              ×
            </button>
          </div>
        )}

        {currentView === "session-form" && (
          <SessionForm onCreateSession={createSession} loading={loading} />
        )}

        {currentView === "interview" && sessionData && (
          <Interview
            sessionData={sessionData}
            onSubmitAnswer={submitAnswer}
            loading={loading}
            onComplete={() => setCurrentView("report")}
          />
        )}

        {currentView === "report" && (
          <Report
            sessionId={sessionId}
            onNewInterview={resetInterview}
            getReport={getReport}
            loading={loading}
          />
        )}
      </main>

      <footer className="app-footer">
        <p>Built with React + FastAPI + OpenAI</p>
      </footer>
    </div>
  );
}

// Session Form Component
function SessionForm({ onCreateSession, loading }) {
  const [jobRole, setJobRole] = useState("");
  const [experience, setExperience] = useState(2);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (jobRole.trim()) {
      onCreateSession(jobRole.trim(), experience);
    }
  };

  return (
    <div className="session-form-container">
      <div className="form-card">
        <div className="form-header">
          <h2>Start Your AI Interview</h2>
          <p>Tell us about the position and your experience level</p>
        </div>

        <form onSubmit={handleSubmit} className="session-form">
          <div className="form-group">
            <label htmlFor="jobRole">Job Role</label>
            <input
              type="text"
              id="jobRole"
              value={jobRole}
              onChange={(e) => setJobRole(e.target.value)}
              placeholder="e.g., React Developer, Python Engineer, Data Scientist"
              required
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="experience">Years of Experience</label>
            <input
              type="number"
              id="experience"
              value={experience}
              onChange={(e) => setExperience(parseInt(e.target.value) || 0)}
              min="0"
              max="50"
              disabled={loading}
            />
          </div>

          <button
            type="submit"
            className="submit-btn"
            disabled={loading || !jobRole.trim()}
          >
            {loading ? (
              <>
                <span className="spinner"></span>
                Creating Interview...
              </>
            ) : (
              <>
                <span className="btn-icon">🚀</span>
                Start Interview
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

// Interview Component
function Interview({ sessionData, onSubmitAnswer, loading, onComplete }) {
  const [currentAnswer, setCurrentAnswer] = useState("");
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [feedback, setFeedback] = useState(null);
  const [showFeedback, setShowFeedback] = useState(false);

  const currentQuestion = sessionData.data[currentQuestionIndex];
  const isLastQuestion = currentQuestionIndex >= sessionData.data.length - 1;

  const handleSubmitAnswer = async (e) => {
    e.preventDefault();
    if (!currentAnswer.trim()) return;

    try {
      const response = await onSubmitAnswer(currentAnswer.trim());
      setFeedback(response.feedback);
      setShowFeedback(true);

      if (response.done) {
        setTimeout(() => onComplete(), 2000);
      } else {
        setTimeout(() => {
          setCurrentQuestionIndex((prev) => prev + 1);
          setCurrentAnswer("");
          setShowFeedback(false);
          setFeedback(null);
        }, 3000);
      }
    } catch (err) {
      console.error("Failed to submit answer:", err);
    }
  };

  const progress = ((currentQuestionIndex + 1) / sessionData.data.length) * 100;

  return (
    <div className="interview-container">
      <div className="interview-header">
        <div className="interview-info">
          <h2>Technical Interview</h2>
          <p>
            <strong>Role:</strong> {sessionData.job_role}
          </p>
          <p>
            <strong>Experience Level:</strong> {sessionData.experience} years
          </p>
        </div>

        <div className="progress-container">
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
          <span className="progress-text">
            Question {currentQuestionIndex + 1} of {sessionData.data.length}
          </span>
        </div>
      </div>

      <div className="question-container">
        <div className="question-card">
          <div className="question-header">
            <span className="question-number">Q{currentQuestionIndex + 1}</span>
            <h3 className="question-text">{currentQuestion.question}</h3>
          </div>

          {!showFeedback ? (
            <form onSubmit={handleSubmitAnswer} className="answer-form">
              <textarea
                value={currentAnswer}
                onChange={(e) => setCurrentAnswer(e.target.value)}
                placeholder="Type your answer here..."
                rows="8"
                disabled={loading}
                required
              />

              <button
                type="submit"
                className="submit-answer-btn"
                disabled={loading || !currentAnswer.trim()}
              >
                {loading ? (
                  <>
                    <span className="spinner"></span>
                    Evaluating...
                  </>
                ) : (
                  <>
                    <span className="btn-icon">📝</span>
                    Submit Answer
                  </>
                )}
              </button>
            </form>
          ) : (
            <div className="feedback-container">
              <div className="feedback-card">
                <h4>AI Feedback</h4>
                <div className="feedback-content">{feedback}</div>
                {isLastQuestion ? (
                  <div className="completion-message">
                    <span className="completion-icon">🎉</span>
                    <p>Interview Complete! Generating your report...</p>
                  </div>
                ) : (
                  <div className="next-question-message">
                    <span className="next-icon">➡️</span>
                    <p>Moving to next question...</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Report Component
function Report({ sessionId, onNewInterview, getReport, loading }) {
  const [report, setReport] = useState(null);

  useEffect(() => {
    const fetchReport = async () => {
      try {
        const reportData = await getReport();
        setReport(reportData);
      } catch (err) {
        console.error("Failed to fetch report:", err);
      }
    };

    fetchReport();
  }, [sessionId, getReport]);

  if (loading && !report) {
    return (
      <div className="report-container">
        <div className="loading-report">
          <span className="spinner large"></span>
          <p>Generating your interview report...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="report-container">
      <div className="report-header">
        <h2>Interview Report</h2>
        <button onClick={onNewInterview} className="new-interview-btn">
          <span className="btn-icon">🔄</span>
          Start New Interview
        </button>
      </div>

      {report && (
        <div className="report-content">
          <div className="report-summary">
            <h3>Interview Summary</h3>
            <div className="summary-grid">
              <div className="summary-item">
                <span className="summary-label">Position</span>
                <span className="summary-value">{report.job_role}</span>
              </div>
              <div className="summary-item">
                <span className="summary-label">Experience Level</span>
                <span className="summary-value">{report.experience} years</span>
              </div>
            </div>
          </div>

          <div className="report-details">
            <h3>Detailed Assessment</h3>
            <div className="report-text">{report.final_report}</div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
