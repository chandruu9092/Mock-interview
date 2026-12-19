import { Bot, Volume2 } from 'lucide-react';

export default function AiAvatar({ isSpeaking, question, onSpeak }) {
  return (
    <div className="ai-stage">
      <div className={`ai-avatar ${isSpeaking ? 'speaking' : ''}`}>
        <Bot size={64} />
      </div>
      <p className="ai-label">AI Technical Interviewer</p>
      {question && (
        <div className="question-card">
          <div className="question-card-top">
            <span className="badge">{question.questionType}</span>
            <button
              type="button"
              className="chip speak-btn"
              onClick={onSpeak}
              title="Ask question aloud"
            >
              <Volume2 size={15} /> {isSpeaking ? 'Speaking...' : 'Read Question'}
            </button>
          </div>
          <h2>
            Q{question.questionOrder}. {question.questionText}
          </h2>
        </div>
      )}
    </div>
  );
}
