import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  evaluateInterview,
  getChatMessages,
  getInterviewSession,
  nextQuestion,
  sendChatMessage,
} from '../api/interviewApi.js';
import AiAvatar from '../components/AiAvatar.jsx';
import ChatDrawer from '../components/ChatDrawer.jsx';
import ControlBar from '../components/ControlBar.jsx';
import ScoreCard from '../components/ScoreCard.jsx';
import { useInterviewRecorder } from '../hooks/useInterviewRecorder.js';

export default function InterviewRoomPage({ onRestart }) {
  const { id } = useParams();
  const [session, setSession] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [messages, setMessages] = useState([]);
  const [chatOpen, setChatOpen] = useState(true);
  const [cameraOn, setCameraOn] = useState(false);
  const [micOn, setMicOn] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [sending, setSending] = useState(false);
  const [evaluation, setEvaluation] = useState(null);
  const { isRecording, recordingUrl, startRecording, stopRecording } = useInterviewRecorder();
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const recognitionRef = useRef(null);

  const currentQuestion = session?.questions?.[session.currentQuestionIndex];
  const isLastQuestion = session ? session.currentQuestionIndex >= session.questions.length - 1 : false;

  useEffect(() => {
    getInterviewSession(id)
      .then((loaded) => {
        setSession(loaded);
        const q = loaded.questions[loaded.currentQuestionIndex];
        if (q) speakText(`Question ${q.questionOrder}. ${q.questionText}`);
        return getChatMessages(loaded.id).then(setMessages);
      })
      .catch((err) => setLoadError(err.message));
    return () => stopCamera();
  }, [id]);

  function speakText(text) {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    window.speechSynthesis.resume();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.95;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  }

  async function toggleCamera() {
    if (cameraOn) {
      stopCamera();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCameraOn(true);
    } catch {
      alert('Camera permission denied or unavailable.');
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraOn(false);
  }

  function toggleMic() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Speech recognition is not supported in this browser.');
      return;
    }
    if (micOn) {
      recognitionRef.current?.stop();
      setMicOn(false);
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      handleSendMessage(transcript);
    };
    recognition.onend = () => setMicOn(false);
    recognitionRef.current = recognition;
    recognition.start();
    setMicOn(true);
  }

  function isThankYouPhrase(text) {
    const normalized = text.toLowerCase().replace(/[^a-z\s]/g, '').trim();
    return normalized.includes('thank you') || normalized.includes('thankyou');
  }

  async function handleSendMessage(content) {
    if (isThankYouPhrase(content) && !isLastQuestion) {
      await handleNext();
      return;
    }
    setSending(true);
    try {
      const aiReply = await sendChatMessage(session.id, content);
      const updated = await getChatMessages(session.id);
      setMessages(updated);
      speakText(aiReply.content);
    } finally {
      setSending(false);
    }
  }

  async function handleNext() {
    const updatedSession = await nextQuestion(session.id);
    setSession(updatedSession);
    const updatedMessages = await getChatMessages(session.id);
    setMessages(updatedMessages);
    const nextQ = updatedSession.questions[updatedSession.currentQuestionIndex];
    if (nextQ) speakText(`Question ${nextQ.questionOrder}. ${nextQ.questionText}`);
  }

  async function handleFinish() {
    stopCamera();
    stopRecording();
    const result = await evaluateInterview(session.id);
    setEvaluation(result);
  }

  if (loadError) {
    return (
      <div className="setup-wrapper">
        <div className="card score-card">
          <p className="error-text">{loadError}</p>
          <button className="primary-btn full" onClick={onRestart}>Back to Interviews</button>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="setup-wrapper">
        <p className="subtitle">Loading interview...</p>
      </div>
    );
  }

  if (evaluation) {
    return <ScoreCard evaluation={evaluation} recordingUrl={recordingUrl} onRestart={onRestart} />;
  }

  return (
    <div className="room-layout">
      <main className="stage-area">
        <div className="progress-bar">
          Question {session.currentQuestionIndex + 1} of {session.questions.length}
        </div>
        <AiAvatar
          isSpeaking={isSpeaking}
          question={currentQuestion}
          onSpeak={() =>
            currentQuestion &&
            speakText(`Question ${currentQuestion.questionOrder}. ${currentQuestion.questionText}`)
          }
        />
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className={`user-video ${cameraOn ? 'visible' : ''}`}
        />
        <ControlBar
          cameraOn={cameraOn}
          micOn={micOn}
          chatOpen={chatOpen}
          isRecording={isRecording}
          isLastQuestion={isLastQuestion}
          onToggleCamera={toggleCamera}
          onToggleMic={toggleMic}
          onToggleChat={() => setChatOpen((open) => !open)}
          onToggleRecord={() => (isRecording ? stopRecording() : startRecording())}
          onNext={handleNext}
          onFinish={handleFinish}
        />
      </main>
      <ChatDrawer
        open={chatOpen}
        messages={messages}
        sending={sending}
        onSend={handleSendMessage}
        onClose={() => setChatOpen(false)}
      />
    </div>
  );
}
