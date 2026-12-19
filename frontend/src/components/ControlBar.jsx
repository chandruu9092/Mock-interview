import { Camera, CameraOff, Mic, MicOff, MessageSquare, SkipForward, CheckCircle, Disc, Square } from 'lucide-react';

export default function ControlBar({
  cameraOn,
  micOn,
  chatOpen,
  isRecording,
  isLastQuestion,
  onToggleCamera,
  onToggleMic,
  onToggleChat,
  onToggleRecord,
  onNext,
  onFinish,
}) {
  return (
    <div className="control-bar">
      <button className={`icon-btn ${cameraOn ? 'active' : ''}`} onClick={onToggleCamera} title="Toggle Camera">
        {cameraOn ? <Camera size={22} /> : <CameraOff size={22} />}
      </button>
      <button className={`icon-btn ${micOn ? 'active' : ''}`} onClick={onToggleMic} title="Toggle Microphone">
        {micOn ? <Mic size={22} /> : <MicOff size={22} />}
      </button>
      <button className={`icon-btn ${chatOpen ? 'active' : ''}`} onClick={onToggleChat} title="Toggle Chat">
        <MessageSquare size={22} />
      </button>
      <button
        className={`icon-btn ${isRecording ? 'recording' : ''}`}
        onClick={onToggleRecord}
        title={isRecording ? 'Stop Recording' : 'Record Screen & Webcam'}
      >
        {isRecording ? <Square size={18} /> : <Disc size={22} />}
      </button>
      {isLastQuestion ? (
        <button className="primary-btn" onClick={onFinish}>
          <CheckCircle size={18} /> Finish &amp; Score
        </button>
      ) : (
        <button className="primary-btn" onClick={onNext}>
          Next Question <SkipForward size={18} />
        </button>
      )}
    </div>
  );
}
