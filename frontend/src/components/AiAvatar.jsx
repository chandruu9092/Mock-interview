import { Bot } from 'lucide-react';

export default function AiAvatar({ isSpeaking, question }) {
  return (
    <div className="ai-stage">
      <div className={`ai-avatar ${isSpeaking ? 'speaking' : ''}`}>
        <Bot size={64} />
      </div>
      <p className="ai-label">AI Technical Interviewer</p>
      {question && (
        <div className="question-card">
          <span className="badge">{question.questionType}</span>
          <h2>
            Q{question.questionOrder}. {question.questionText}
          </h2>
        </div>
      )}
    </div>
  );
}
