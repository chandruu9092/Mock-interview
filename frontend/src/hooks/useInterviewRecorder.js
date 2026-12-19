import { useEffect, useRef, useState } from 'react';

export function useInterviewRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingUrl, setRecordingUrl] = useState(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const streamsRef = useRef([]);
  const frameRef = useRef(null);
  const audioCtxRef = useRef(null);

  useEffect(() => {
    return () => {
      cleanup();
      if (recordingUrl) URL.revokeObjectURL(recordingUrl);
    };
  }, []);

  async function startRecording() {
    if (isRecording) return;
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      const camStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamsRef.current = [screenStream, camStream];

      const canvas = createPipCanvas(screenStream, camStream);
      const videoStream = canvas.captureStream(30);
      const audioTrack = mixAudioTracks(screenStream, camStream);
      const combined = new MediaStream([
        ...videoStream.getVideoTracks(),
        ...(audioTrack ? [audioTrack] : []),
      ]);

      chunksRef.current = [];
      const recorder = new MediaRecorder(combined, { mimeType: getSupportedMimeType() });
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        setRecordingUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob);
        });
        cleanup();
        setIsRecording(false);
      };

      screenStream.getVideoTracks()[0].onended = () => stopRecording();
      recorderRef.current = recorder;
      recorder.start(1000);
      setIsRecording(true);
    } catch {
      cleanup();
      alert('Screen or camera permission denied.');
    }
  }

  function stopRecording() {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  }

  function createPipCanvas(screenStream, camStream) {
    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 720;
    const ctx = canvas.getContext('2d');

    const screenVideo = createHiddenVideo(screenStream);
    const camVideo = createHiddenVideo(camStream);

    function draw() {
      ctx.drawImage(screenVideo, 0, 0, canvas.width, canvas.height);
      const pipW = 260;
      const pipH = 160;
      ctx.drawImage(camVideo, canvas.width - pipW - 20, canvas.height - pipH - 20, pipW, pipH);
      frameRef.current = requestAnimationFrame(draw);
    }
    draw();
    return canvas;
  }

  function createHiddenVideo(stream) {
    const video = document.createElement('video');
    video.srcObject = stream;
    video.muted = true;
    video.play().catch(() => {});
    return video;
  }

  function mixAudioTracks(screenStream, camStream) {
    const tracks = [...screenStream.getAudioTracks(), ...camStream.getAudioTracks()];
    if (tracks.length === 0) return null;
    const audioCtx = new AudioContext();
    audioCtxRef.current = audioCtx;
    const destination = audioCtx.createMediaStreamDestination();
    [screenStream, camStream].forEach((stream) => {
      if (stream.getAudioTracks().length > 0) {
        audioCtx.createMediaStreamSource(stream).connect(destination);
      }
    });
    return destination.stream.getAudioTracks()[0] || null;
  }

  function getSupportedMimeType() {
    const preferred = 'video/webm;codecs=vp8,opus';
    return MediaRecorder.isTypeSupported(preferred) ? preferred : 'video/webm';
  }

  function cleanup() {
    if (frameRef.current) cancelAnimationFrame(frameRef.current);
    streamsRef.current.forEach((stream) => stream.getTracks().forEach((t) => t.stop()));
    streamsRef.current = [];
    audioCtxRef.current?.close().catch(() => {});
    audioCtxRef.current = null;
  }

  return { isRecording, recordingUrl, startRecording, stopRecording };
}
