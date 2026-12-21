import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  evaluateInterview,
  fetchSpeechAudio,
  getChatMessages,
  getInterviewSession,
  nextQuestion,
  sendChatMessage,
  transcribeAudio,
} from '../api/interviewApi.js';
import AiAvatar from '../components/AiAvatar.jsx';
import ChatDrawer from '../components/ChatDrawer.jsx';
import ControlBar from '../components/ControlBar.jsx';
import ScoreCard from '../components/ScoreCard.jsx';
import { useInterviewRecorder } from '../hooks/useInterviewRecorder.js';

const SILENCE_THRESHOLD = 0.015;
const SILENCE_TIMEOUT_MS = 10000;

export default function InterviewRoomPage({ onRestart }) {
  const { id } = useParams();
  const [micReady, setMicReady] = useState(false);
  const [camReady, setCamReady] = useState(false);
  const [setupError, setSetupError] = useState('');
  const [session, setSession] = useState(null);
  const [connectingVoice, setConnectingVoice] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [messages, setMessages] = useState([]);
  const [chatOpen, setChatOpen] = useState(true);
  const [cameraOn, setCameraOn] = useState(false);
  const [micOn, setMicOn] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [micError, setMicError] = useState('');
  const [sending, setSending] = useState(false);
  const [evaluation, setEvaluation] = useState(null);
  const { isRecording, recordingUrl, startRecording, stopRecording } = useInterviewRecorder();

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const audioRef = useRef(null);
  const audioUrlRef = useRef(null);
  const micDelayRef = useRef(null);
  const sessionRef = useRef(null);

  const micStreamRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const audioCtxRef = useRef(null);
  const vadTimerRef = useRef(null);
  const lastSoundRef = useRef(0);
  const finishingRef = useRef(false);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useEffect(() => {
    if (videoRef.current && streamRef.current && cameraOn) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraOn, connectingVoice, session]);

  useEffect(() => {
    return () => {
      stopListening(false);
      stopCamera();
      stopAudio();
    };
  }, []);

  useEffect(() => {
    if (!micReady || !camReady) return undefined;
    let active = true;
    setConnectingVoice(true);
    getInterviewSession(id)
      .then(async (loaded) => {
        if (!active) return;
        const chatList = await getChatMessages(loaded.id).catch(() => []);
        if (!active) return;
        setSession(loaded);
        setMessages(chatList);
        await startRecording();
        const firstQuestion = loaded.questions[loaded.currentQuestionIndex];
        if (firstQuestion) {
          await speakText(firstQuestion.questionText);
        }
      })
      .catch((err) => {
        if (active) setLoadError(err.message);
      })
      .finally(() => {
        if (active) setConnectingVoice(false);
      });
    return () => {
      active = false;
    };
  }, [id, micReady, camReady]);

  const currentQuestion = session?.questions?.[session.currentQuestionIndex];
  const isLastQuestion = session ? session.currentQuestionIndex >= session.questions.length - 1 : false;

  async function requestMicrophone() {
    setSetupError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
      setMicReady(true);
    } catch {
      setSetupError('Microphone permission is required to proceed.');
    }
  }

  async function requestCamera() {
    if (!micReady) return;
    setSetupError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      setCameraOn(true);
      setCamReady(true);
    } catch {
      setSetupError('Webcam permission is required to proceed.');
    }
  }

  function clearMicDelay() {
    if (micDelayRef.current) {
      clearTimeout(micDelayRef.current);
      micDelayRef.current = null;
    }
  }

  function stopAudio() {
    clearMicDelay();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    setIsSpeaking(false);
    setAudioBlocked(false);
  }

  async function speakText(text) {
    stopListening(false);
    stopAudio();
    try {
      const url = await fetchSpeechAudio(text);
      audioUrlRef.current = url;
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onplay = () => {
        setAudioBlocked(false);
        setIsSpeaking(true);
      };
      audio.onended = () => {
        setIsSpeaking(false);
        micDelayRef.current = setTimeout(() => startListening(), 400);
      };
      audio.onerror = () => {
        setIsSpeaking(false);
        micDelayRef.current = setTimeout(() => startListening(), 400);
      };
      await audio.play().catch(() => {
        setIsSpeaking(false);
        setAudioBlocked(true);
      });
    } catch {
      setIsSpeaking(false);
      startListening();
    }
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

  function cleanupVad() {
    if (vadTimerRef.current) {
      clearInterval(vadTimerRef.current);
      vadTimerRef.current = null;
    }
    audioCtxRef.current?.close().catch(() => {});
    audioCtxRef.current = null;
    micStreamRef.current?.getTracks().forEach((t) => t.stop());
    micStreamRef.current = null;
  }

  function stopListening(submitAfterStop = true) {
    clearMicDelay();
    if (!submitAfterStop) {
      cleanupVad();
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.onstop = null;
        recorderRef.current.stop();
      }
      recorderRef.current = null;
      chunksRef.current = [];
      setMicOn(false);
      return;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  }

  async function startListening() {
    if (finishingRef.current) return;
    stopListening(false);
    setMicError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      chunksRef.current = [];

      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '';
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        chunksRef.current = [];
        recorderRef.current = null;
        cleanupVad();
        setMicOn(false);
        await handleRecordedAnswer(blob);
      };

      const audioCtx = new AudioContext();
      audioCtxRef.current = audioCtx;
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      audioCtx.createMediaStreamSource(stream).connect(analyser);
      const data = new Uint8Array(analyser.fftSize);
      lastSoundRef.current = Date.now();

      vadTimerRef.current = setInterval(() => {
        analyser.getByteTimeDomainData(data);
        let maxAmp = 0;
        for (let i = 0; i < data.length; i += 1) {
          const amp = Math.abs(data[i] - 128) / 128;
          if (amp > maxAmp) maxAmp = amp;
        }
        if (maxAmp > SILENCE_THRESHOLD) {
          lastSoundRef.current = Date.now();
        } else if (Date.now() - lastSoundRef.current >= SILENCE_TIMEOUT_MS) {
          stopListening(true);
        }
      }, 150);

      recorder.start();
      setMicOn(true);
    } catch {
      setMicError('Could not access microphone.');
      setMicOn(false);
    }
  }

  function toggleMic() {
    if (micOn) {
      stopListening(true);
      return;
    }
    startListening();
  }

  function isThankYouPhrase(text) {
    const normalized = text.toLowerCase().replace(/[^a-z\s]/g, '').trim();
    return normalized.includes('thank you') || normalized.includes('thankyou');
  }

  async function handleRecordedAnswer(blob) {
    const current = sessionRef.current;
    if (!current || finishingRef.current) return;
    setSending(true);
    try {
      const spoken = blob.size > 0 ? await transcribeAudio(blob).catch(() => '') : '';
      if (spoken) {
        await sendChatMessage(current.id, spoken).catch(() => {});
        const updatedChat = await getChatMessages(current.id).catch(() => []);
        setMessages(updatedChat);
      }
      if (current.currentQuestionIndex >= current.questions.length - 1) {
        await handleFinish();
        return;
      }
      await handleNext();
    } finally {
      setSending(false);
    }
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
      await speakText(aiReply.content);
    } finally {
      setSending(false);
    }
  }

  async function handleNext() {
    const current = sessionRef.current;
    if (!current) return;
    const updatedSession = await nextQuestion(current.id);
    setSession(updatedSession);
    const updatedMessages = await getChatMessages(current.id);
    setMessages(updatedMessages);
    const nextQ = updatedSession.questions[updatedSession.currentQuestionIndex];
    if (nextQ) await speakText(nextQ.questionText);
  }

  async function handleFinish() {
    finishingRef.current = true;
    const current = sessionRef.current;
    stopListening(false);
    stopCamera();
    stopRecording();
    stopAudio();
    if (!current) return;
    const result = await evaluateInterview(current.id);
    setEvaluation(result);
  }

  if (!micReady || !camReady) {
    return (
      <div className="setup-wrapper">
        <div className="card setup-form">
          <h1>Before You Start</h1>
          <p className="subtitle">Enable your microphone and webcam to begin the interview.</p>

          <button type="button" className="primary-btn full" onClick={requestMicrophone} disabled={micReady}>
            {micReady ? '1. Microphone Enabled' : '1. Enable Microphone'}
          </button>

          <button type="button" className="primary-btn full" onClick={requestCamera} disabled={!micReady || camReady}>
            {camReady ? '2. Webcam Enabled' : '2. Enable Webcam'}
          </button>

          {setupError && <p className="error-text">{setupError}</p>}
        </div>
      </div>
    );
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

  if (!session || connectingVoice) {
    return (
      <div className="setup-wrapper">
        <p className="subtitle">Connecting to AI interviewer voice...</p>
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
        <AiAvatar isSpeaking={isSpeaking} question={currentQuestion} />
        {micError && <p className="error-text">{micError}</p>}
        {audioBlocked && (
          <button
            type="button"
            className="primary-btn small"
            onClick={() => audioRef.current?.play().catch(() => {})}
          >
            Enable Audio &amp; Play
          </button>
        )}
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
