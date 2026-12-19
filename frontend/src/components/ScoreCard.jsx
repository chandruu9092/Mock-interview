export default function ScoreCard({ evaluation, recordingUrl, onRestart }) {
  return (
    <div className="setup-wrapper">
      <div className="card score-card">
        <h1>Interview Score Card</h1>
        <div className="score-circle">{evaluation.overallScore} / 100</div>
        <div className="score-section">
          <h3>Summary</h3>
          <p>{evaluation.summary}</p>
        </div>
        <div className="score-section">
          <h3>Strengths</h3>
          <p>{evaluation.strengths}</p>
        </div>
        <div className="score-section">
          <h3>Areas to Improve</h3>
          <p>{evaluation.weakAreas}</p>
        </div>
        {recordingUrl && (
          <div className="score-section">
            <h3>Interview Recording</h3>
            <video className="replay-video" src={recordingUrl} controls />
            <a className="download-link" href={recordingUrl} download="mock-interview-recording.webm">
              Download Recording (.webm)
            </a>
          </div>
        )}
        <button className="primary-btn full" onClick={onRestart}>
          Start New Mock Interview
        </button>
      </div>
    </div>
  );
}
