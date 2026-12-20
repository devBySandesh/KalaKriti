import { type ReactNode, type RefObject, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Keyboard,
  Mic,
  RotateCcw,
  ShieldCheck,
  Square,
} from 'lucide-react';
import { VOICE_TEACH_BACK_COPY, type Lang } from '../lib/i18n';
import { EASE_PAGE_SETTLE, useMotionCapabilities } from '../lib/motion';
import {
  MAX_AUDIO_BYTES,
  MAX_RECORDING_SECONDS,
  MIN_RECORDING_SECONDS,
  formatRecordingTime,
  pickSupportedAudioMimeType,
} from '../lib/voiceTeachBack';
import {
  InkCheckmark,
  InkStatusNib,
  MagneticButton,
  PaperAlert,
} from './motion/MotionPrimitives';

export interface TeachBackVoicePayload {
  blob: Blob;
  mimeType: string;
  durationSeconds: number;
}

export interface TeachBackSecondaryAction {
  label: string;
  onClick: () => void;
  icon?: ReactNode;
}

export interface TeachBackComposerProps {
  lang: Lang;
  mode: 'type' | 'speak';
  onModeChange: (nextMode: 'type' | 'speak') => void;
  text: string;
  onTextChange: (nextText: string) => void;
  submitting: boolean;
  textError: string;
  voiceError: string;
  onClearTextError: () => void;
  onClearVoiceError: () => void;
  onSubmitText: () => void | Promise<void>;
  onSubmitVoice: (payload: TeachBackVoicePayload) => void | Promise<void>;
  label: string;
  placeholder: string;
  textareaId: string;
  textareaRef?: RefObject<HTMLTextAreaElement | null>;
  autoFocusText?: boolean;
  onAutoFocusConsumed?: () => void;
  rows?: number;
  submitTextLabel: string;
  submittingTextLabel: string;
  submitVoiceLabel: string;
  submittingVoiceLabel: string;
  secondaryAction?: TeachBackSecondaryAction;
  resetSignal?: number;
  compact?: boolean;
}

const TIMER_ARC_RADIUS = 19;
const TIMER_ARC_CIRCUMFERENCE = 2 * Math.PI * TIMER_ARC_RADIUS;
const WAVEFORM_BAR_COUNT = 32;
const WAVEFORM_HALF_CENTER = (WAVEFORM_BAR_COUNT - 1) / 2;

const WAVEFORM_BAR_SPECS = Array.from({ length: WAVEFORM_BAR_COUNT }, (_, idx) => {
  const dist = Math.abs(idx - WAVEFORM_HALF_CENTER) / WAVEFORM_HALF_CENTER;
  const pairIndex = Math.floor(Math.abs(idx - WAVEFORM_HALF_CENTER));
  // Smooth Gaussian bell envelope so voice swells organically from the center and tapers at edges
  const envelope = 0.3 + 0.7 * Math.exp(-dist * dist * 3.2);
  // Notebook physics lab palette: burnt orange/marigold center, teal mid, ink navy outer
  const gradient =
    dist < 0.34
      ? 'linear-gradient(180deg, #dd5b00 0%, #e89c17 100%)'
      : dist < 0.68
        ? 'linear-gradient(180deg, #2a9d99 0%, #48b8b3 100%)'
        : 'linear-gradient(180deg, #14213d 0%, #3b4d70 100%)';
  const idleScale = Number(
    (0.09 + 0.17 * Math.exp(-dist * dist * 5.2) * (0.76 + 0.24 * Math.cos(idx * 1.4))).toFixed(3)
  );
  const frozenFallback = Number(
    (0.16 + 0.66 * Math.exp(-dist * dist * 3.0) * (0.68 + 0.32 * Math.cos(idx * 1.25))).toFixed(3)
  );
  return { idx, dist, pairIndex, envelope, gradient, idleScale, frozenFallback };
});

const DEFAULT_FROZEN_SNAPSHOT = WAVEFORM_BAR_SPECS.map((b) => b.frozenFallback);

export function TeachBackComposer({
  lang,
  mode,
  onModeChange,
  text,
  onTextChange,
  submitting,
  textError,
  voiceError,
  onClearTextError,
  onClearVoiceError,
  onSubmitText,
  onSubmitVoice,
  label,
  placeholder,
  textareaId,
  textareaRef,
  autoFocusText = false,
  onAutoFocusConsumed,
  rows = 5,
  submitTextLabel,
  submittingTextLabel,
  submitVoiceLabel,
  submittingVoiceLabel,
  secondaryAction,
  resetSignal,
  compact = false,
}: TeachBackComposerProps) {
  const { prefersReducedMotion, allow3D, isPageVisible } = useMotionCapabilities();
  const voiceCopy = VOICE_TEACH_BACK_COPY[lang];
  const voiceCopyRef = useRef(voiceCopy);
  voiceCopyRef.current = voiceCopy;

  const [voiceState, setVoiceState] = useState<'idle' | 'recording' | 'recorded'>('idle');
  const [recordingElapsedSec, setRecordingElapsedSec] = useState(0);
  const [recordedDurationSec, setRecordedDurationSec] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedMimeType, setRecordedMimeType] = useState('');
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [voiceNoticeKey, setVoiceNoticeKey] = useState<'auto_stopped' | 'too_short' | null>(null);
  const [voiceBlockReason, setVoiceBlockReason] = useState<
    'unsupported' | 'permission_denied' | 'mic_unavailable' | null
  >(null);
  const [localVoiceError, setLocalVoiceError] = useState('');
  const [textErrorNudge, setTextErrorNudge] = useState(0);
  const [voiceErrorNudge, setVoiceErrorNudge] = useState(0);
  const [voiceBlockNudge, setVoiceBlockNudge] = useState(0);
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [recordedSnapshot, setRecordedSnapshot] = useState<number[]>(DEFAULT_FROZEN_SNAPSHOT);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<number | null>(null);
  const recordingStartedAtRef = useRef<number>(0);
  const autoStoppedRef = useRef(false);
  const discardOnStopRef = useRef(false);
  const recordingSessionIdRef = useRef(0);
  const isMountedRef = useRef(true);
  const prevResetSignalRef = useRef(resetSignal);

  // Web Audio real-time waveform analysis refs (reuses the single MediaStream, zero extra getUserMedia)
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const freqDataRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const timeDataRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const waveformRafRef = useRef<number | null>(null);
  const waveformBarRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const waveformLevelsRef = useRef<number[]>(WAVEFORM_BAR_SPECS.map((b) => b.idleScale));
  const peakLevelsRef = useRef<number[]>(WAVEFORM_BAR_SPECS.map((b) => b.idleScale));
  const voiceActiveRef = useRef(false);
  const voiceActiveHoldUntilRef = useRef(0);

  const supportedVoiceMimeType = useMemo(() => {
    if (
      typeof window === 'undefined' ||
      typeof MediaRecorder === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      return null;
    }
    return pickSupportedAudioMimeType(MediaRecorder);
  }, []);

  const clearRecordingTimer = () => {
    if (recordingTimerRef.current !== null) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
  };

  const cleanupAudioAnalysis = () => {
    if (waveformRafRef.current !== null) {
      window.cancelAnimationFrame(waveformRafRef.current);
      waveformRafRef.current = null;
    }
    if (audioSourceRef.current) {
      try {
        audioSourceRef.current.disconnect();
      } catch {
        // Ignore disconnect errors on already-closed nodes.
      }
      audioSourceRef.current = null;
    }
    analyserRef.current = null;
    freqDataRef.current = null;
    timeDataRef.current = null;
    if (audioContextRef.current) {
      const ctx = audioContextRef.current;
      audioContextRef.current = null;
      if (ctx.state !== 'closed') {
        void ctx.close().catch(() => {
          // Ignore close errors.
        });
      }
    }
    voiceActiveRef.current = false;
    voiceActiveHoldUntilRef.current = 0;
    if (isMountedRef.current) {
      setIsVoiceActive(false);
    }
  };

  const attachAudioAnalyser = (stream: MediaStream) => {
    cleanupAudioAnalysis();
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.76;

      const source = ctx.createMediaStreamSource(stream);
      source.connect(analyser);

      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {
          // Ignore resume errors if suspended by autoplay policy.
        });
      }

      audioContextRef.current = ctx;
      audioSourceRef.current = source;
      analyserRef.current = analyser;
      freqDataRef.current = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      timeDataRef.current = new Uint8Array(new ArrayBuffer(analyser.fftSize));
    } catch {
      // Fallback: gentle organic baseline wave still runs cleanly without AnalyserNode.
      cleanupAudioAnalysis();
    }
  };

  const stopMicTracks = () => {
    const stream = mediaStreamRef.current;
    if (stream) {
      for (const track of stream.getTracks()) {
        track.stop();
      }
      mediaStreamRef.current = null;
    }
  };

  const cancelActiveRecording = () => {
    recordingSessionIdRef.current += 1;
    discardOnStopRef.current = true;
    clearRecordingTimer();
    cleanupAudioAnalysis();
    const recorder = mediaRecorderRef.current;
    mediaRecorderRef.current = null;
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch {
        // Ignore if already inactive.
      }
    }
    stopMicTracks();
    audioChunksRef.current = [];
  };

  const resetVoiceRecording = () => {
    cancelActiveRecording();
    waveformLevelsRef.current = WAVEFORM_BAR_SPECS.map((b) => b.idleScale);
    peakLevelsRef.current = WAVEFORM_BAR_SPECS.map((b) => b.idleScale);
    setRecordedSnapshot(DEFAULT_FROZEN_SNAPSHOT);
    setVoiceState('idle');
    setRecordingElapsedSec(0);
    setRecordedDurationSec(0);
    setRecordedBlob(null);
    setRecordedMimeType('');
    setAudioPreviewUrl(null);
    setVoiceNoticeKey(null);
    setLocalVoiceError('');
  };

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      cancelActiveRecording();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (audioPreviewUrl) {
        URL.revokeObjectURL(audioPreviewUrl);
      }
    };
  }, [audioPreviewUrl]);

  useEffect(() => {
    if (mode !== 'speak') {
      discardOnStopRef.current = true;
      recordingSessionIdRef.current += 1;
      if (mediaRecorderRef.current || mediaStreamRef.current) {
        cancelActiveRecording();
        setVoiceState((prev) => (prev === 'recording' ? 'idle' : prev));
        setRecordingElapsedSec(0);
      }
    }
  }, [mode]);

  useEffect(() => {
    if (prevResetSignalRef.current !== resetSignal) {
      prevResetSignalRef.current = resetSignal;
      resetVoiceRecording();
      setVoiceBlockReason(null);
    }
  }, [resetSignal]);

  useEffect(() => {
    if (autoFocusText && mode === 'type' && textareaRef?.current) {
      textareaRef.current.focus();
      onAutoFocusConsumed?.();
    }
  }, [autoFocusText, mode, textareaRef, onAutoFocusConsumed]);

  // Real-time 60fps acoustic waveform RAF loop (zero per-frame React state updates; pauses when hidden)
  useEffect(() => {
    if (voiceState !== 'recording' || !isPageVisible) {
      if (waveformRafRef.current !== null) {
        window.cancelAnimationFrame(waveformRafRef.current);
        waveformRafRef.current = null;
      }
      return;
    }

    // Under prefers-reduced-motion: no fast 60fps waveform oscillation, only calm RMS speech cue polling
    if (prefersReducedMotion) {
      const reducedInterval = window.setInterval(() => {
        const analyser = analyserRef.current;
        const timeData = timeDataRef.current;
        if (!analyser || !timeData) return;
        analyser.getByteTimeDomainData(timeData);
        let sumSq = 0;
        for (let i = 0; i < timeData.length; i += 1) {
          const norm = (timeData[i] - 128) / 128;
          sumSq += norm * norm;
        }
        const rms = Math.sqrt(sumSq / timeData.length);
        const now = performance.now();
        if (rms > 0.024) {
          voiceActiveHoldUntilRef.current = now + 500;
        }
        const active = now < voiceActiveHoldUntilRef.current;
        if (active !== voiceActiveRef.current) {
          voiceActiveRef.current = active;
          setIsVoiceActive(active);
        }
      }, 240);

      return () => {
        window.clearInterval(reducedInterval);
      };
    }

    let rafId = 0;
    const tick = (nowMs: number) => {
      const t = nowMs / 1000;
      const analyser = analyserRef.current;
      const freqData = freqDataRef.current;
      const timeData = timeDataRef.current;

      let speechBandAvg = 0;
      let rms = 0;

      if (analyser && freqData && timeData) {
        analyser.getByteFrequencyData(freqData);
        analyser.getByteTimeDomainData(timeData);

        let sumSq = 0;
        for (let i = 0; i < timeData.length; i += 1) {
          const centered = (timeData[i] - 128) / 128;
          sumSq += centered * centered;
        }
        rms = Math.sqrt(sumSq / timeData.length);

        let speechSum = 0;
        const speechBins = Math.min(20, freqData.length - 1);
        for (let b = 1; b <= speechBins; b += 1) {
          speechSum += freqData[b] / 255;
        }
        speechBandAvg = speechBins > 0 ? speechSum / speechBins : 0;
      }

      if (rms > 0.022 || speechBandAvg > 0.11) {
        voiceActiveHoldUntilRef.current = nowMs + 450;
      }
      const nextVoiceActive = nowMs < voiceActiveHoldUntilRef.current;
      if (nextVoiceActive !== voiceActiveRef.current) {
        voiceActiveRef.current = nextVoiceActive;
        setIsVoiceActive(nextVoiceActive);
      }

      const levels = waveformLevelsRef.current;
      const peaks = peakLevelsRef.current;

      for (let i = 0; i < WAVEFORM_BAR_COUNT; i += 1) {
        const spec = WAVEFORM_BAR_SPECS[i];
        // Gentle organic living baseline wave so listening is unmistakably alive even between words
        const waveA = 0.5 + 0.5 * Math.sin(t * 3.8 - spec.dist * 5.4 + spec.idx * 0.22);
        const waveB = 0.5 + 0.5 * Math.cos(t * 2.3 + spec.pairIndex * 0.78);
        const baseline = (0.12 + 0.12 * waveA + 0.06 * waveB) * (0.55 + 0.45 * spec.envelope);

        let targetScale = baseline;
        if (freqData && freqData.length > 4) {
          // Spread across speech spectrum bins + add sculptural traveling-wave ripple so loud voice stays dynamic (never flat-topped)
          const binIdx = Math.min(freqData.length - 2, 1 + Math.round(spec.pairIndex * 1.6));
          const rawEnergy = (freqData[binIdx] * 0.65 + freqData[binIdx + 1] * 0.35) / 255;
          const timeSample = timeData
            ? Math.abs((timeData[(i * 3) % timeData.length] - 128) / 128)
            : 0;
          const harmonicRipple =
            0.62 +
            0.24 * Math.sin(t * 8.4 - spec.idx * 0.68) +
            0.14 * Math.cos(t * 5.1 + spec.pairIndex * 1.05);
          const rawDrive =
            (Math.pow(rawEnergy, 0.85) * 0.92 + Math.min(0.8, rms * 1.9) * 0.38 + timeSample * 0.32) *
            spec.envelope *
            harmonicRipple;
          // Soft-knee tanh compression keeps sculptural peaks & valleys even at peak vocal volume
          const compressed = Math.tanh(rawDrive * 1.25) * 0.94;
          targetScale = Math.min(0.96, Math.max(baseline, baseline * 0.35 + compressed));
        }

        const prev = levels[i] ?? spec.idleScale;
        const alpha = targetScale > prev ? 0.46 : 0.2;
        const next = prev + (targetScale - prev) * alpha;
        levels[i] = next;
        if (next > (peaks[i] ?? 0)) {
          peaks[i] = next;
        }

        const barEl = waveformBarRefs.current[i];
        if (barEl) {
          barEl.style.transform = `scaleY(${next.toFixed(3)})`;
          barEl.style.opacity = (0.45 + next * 0.55).toFixed(3);
        }
      }

      rafId = window.requestAnimationFrame(tick);
      waveformRafRef.current = rafId;
    };

    rafId = window.requestAnimationFrame(tick);
    waveformRafRef.current = rafId;

    return () => {
      if (waveformRafRef.current !== null) {
        window.cancelAnimationFrame(waveformRafRef.current);
        waveformRafRef.current = null;
      }
    };
  }, [voiceState, isPageVisible, prefersReducedMotion]);

  const handleStopRecording = (wasAutoStop = false) => {
    clearRecordingTimer();
    autoStoppedRef.current = wasAutoStop;
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch {
        cleanupAudioAnalysis();
        stopMicTracks();
        setVoiceState('idle');
      }
    } else {
      cleanupAudioAnalysis();
      stopMicTracks();
      setVoiceState('idle');
    }
  };

  const handleStartRecording = async () => {
    if (submitting || voiceState === 'recording') return;
    if (!supportedVoiceMimeType || !navigator.mediaDevices?.getUserMedia) {
      setVoiceBlockReason('unsupported');
      setVoiceBlockNudge((n) => n + 1);
      return;
    }

    const hadBlockReason = voiceBlockReason !== null;
    resetVoiceRecording();
    onClearVoiceError();
    setVoiceBlockReason(null);
    discardOnStopRef.current = false;
    const sessionId = ++recordingSessionIdRef.current;

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      stopMicTracks();
      if (!isMountedRef.current || recordingSessionIdRef.current !== sessionId) {
        return;
      }
      const errName = err instanceof DOMException || err instanceof Error ? err.name : '';
      const errMsg = err instanceof Error ? err.message : String(err);
      console.warn('[VoiceTeachBack] getUserMedia failed:', errName, errMsg);
      if (
        errName === 'NotAllowedError' ||
        errName === 'PermissionDeniedError' ||
        errName === 'SecurityError'
      ) {
        setVoiceBlockReason('permission_denied');
      } else {
        setVoiceBlockReason('mic_unavailable');
      }
      if (hadBlockReason) {
        setVoiceBlockNudge((n) => n + 1);
      }
      return;
    }

    if (
      !isMountedRef.current ||
      discardOnStopRef.current ||
      recordingSessionIdRef.current !== sessionId
    ) {
      for (const track of stream.getTracks()) {
        track.stop();
      }
      return;
    }

    try {
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];
      autoStoppedRef.current = false;
      discardOnStopRef.current = false;
      waveformLevelsRef.current = WAVEFORM_BAR_SPECS.map((b) => b.idleScale);
      peakLevelsRef.current = WAVEFORM_BAR_SPECS.map((b) => b.idleScale);

      attachAudioAnalyser(stream);

      let recorder: MediaRecorder;
      try {
        recorder = new MediaRecorder(stream, { mimeType: supportedVoiceMimeType });
      } catch {
        recorder = new MediaRecorder(stream);
      }
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onerror = () => {
        clearRecordingTimer();
        cleanupAudioAnalysis();
        mediaRecorderRef.current = null;
        stopMicTracks();
        audioChunksRef.current = [];
        if (isMountedRef.current) {
          setVoiceState('idle');
          setRecordingElapsedSec(0);
          setVoiceBlockReason('mic_unavailable');
        }
      };

      recorder.onstop = () => {
        clearRecordingTimer();
        const capturedPeaks = [...peakLevelsRef.current];
        cleanupAudioAnalysis();
        mediaRecorderRef.current = null;
        stopMicTracks();

        const chunks = audioChunksRef.current;
        audioChunksRef.current = [];

        if (discardOnStopRef.current || !isMountedRef.current) {
          return;
        }

        const elapsedSec = Math.min(
          MAX_RECORDING_SECONDS,
          Math.max(0, (Date.now() - recordingStartedAtRef.current) / 1000)
        );
        const mimeType = recorder.mimeType || supportedVoiceMimeType;
        const blob = new Blob(chunks, { type: mimeType });

        if (elapsedSec < MIN_RECORDING_SECONDS || blob.size === 0) {
          setVoiceState('idle');
          setRecordingElapsedSec(0);
          setRecordedDurationSec(0);
          setRecordedBlob(null);
          setAudioPreviewUrl(null);
          setVoiceNoticeKey('too_short');
          return;
        }

        if (blob.size > MAX_AUDIO_BYTES) {
          setVoiceState('idle');
          setRecordingElapsedSec(0);
          setRecordedDurationSec(0);
          setRecordedBlob(null);
          setAudioPreviewUrl(null);
          setLocalVoiceError(voiceCopyRef.current.fileTooLargeNotice);
          setVoiceErrorNudge((n) => n + 1);
          return;
        }

        const maxCaptured = Math.max(...capturedPeaks, 0);
        const normalizedSnapshot =
          maxCaptured > 0.32
            ? capturedPeaks.map((v, i) =>
                Math.max(
                  0.18,
                  Math.min(0.95, (v / maxCaptured) * 0.85 * WAVEFORM_BAR_SPECS[i].envelope + 0.12)
                )
              )
            : DEFAULT_FROZEN_SNAPSHOT;

        const roundedDuration = Number(elapsedSec.toFixed(2));
        setRecordedSnapshot(normalizedSnapshot);
        setRecordedBlob(blob);
        setRecordedMimeType(mimeType);
        setRecordedDurationSec(roundedDuration);
        setRecordingElapsedSec(roundedDuration);
        setAudioPreviewUrl(URL.createObjectURL(blob));
        setVoiceNoticeKey(autoStoppedRef.current ? 'auto_stopped' : null);
        setVoiceState('recorded');
      };

      recordingStartedAtRef.current = Date.now();
      setRecordingElapsedSec(0);
      setVoiceState('recording');
      recorder.start(250);

      recordingTimerRef.current = window.setInterval(() => {
        const elapsedSec = (Date.now() - recordingStartedAtRef.current) / 1000;
        if (elapsedSec >= MAX_RECORDING_SECONDS) {
          setRecordingElapsedSec(MAX_RECORDING_SECONDS);
          handleStopRecording(true);
        } else {
          setRecordingElapsedSec(elapsedSec);
        }
      }, 200);
    } catch (err) {
      console.warn(
        '[VoiceTeachBack] MediaRecorder start failed:',
        err instanceof Error ? `${err.name}: ${err.message}` : String(err)
      );
      cancelActiveRecording();
      setVoiceState('idle');
      setVoiceBlockReason('mic_unavailable');
    }
  };

  const effectiveVoiceBlock = !supportedVoiceMimeType ? 'unsupported' : voiceBlockReason;
  const voiceBlockMessage =
    effectiveVoiceBlock === 'unsupported'
      ? voiceCopy.unsupportedBrowser
      : effectiveVoiceBlock === 'permission_denied'
        ? voiceCopy.permissionDenied
        : effectiveVoiceBlock === 'mic_unavailable'
          ? voiceCopy.micUnavailable
          : '';

  const voiceNoticeMessage =
    voiceNoticeKey === 'auto_stopped'
      ? voiceCopy.autoStoppedNotice(submitVoiceLabel)
      : voiceNoticeKey === 'too_short'
        ? voiceCopy.tooShortNotice
        : '';

  const displayedVoiceError = voiceError || localVoiceError;
  const recordingProgress = Math.min(1, Math.max(0, recordingElapsedSec / MAX_RECORDING_SECONDS));
  const timerArcOffset = TIMER_ARC_CIRCUMFERENCE * (1 - recordingProgress);
  const pauseVoiceRipples = !isPageVisible || prefersReducedMotion;

  const primaryButtonSizeClass = compact
    ? 'min-h-11 px-5 py-2 text-sm'
    : 'min-h-12 px-6 py-2.5 text-sm';

  const handleTextSubmitClick = () => {
    if (textError) {
      setTextErrorNudge((n) => n + 1);
    }
    void onSubmitText();
  };

  const handleVoiceSubmitClick = () => {
    if (!recordedBlob || recordedDurationSec < MIN_RECORDING_SECONDS || submitting) {
      return;
    }
    if (displayedVoiceError) {
      setVoiceErrorNudge((n) => n + 1);
    }
    void onSubmitVoice({
      blob: recordedBlob,
      mimeType: recordedMimeType,
      durationSeconds: recordedDurationSec,
    });
  };

  const renderTypedForm = (heading?: string) => (
    <div className={heading ? 'mt-5 border-t border-hairline pt-5' : ''}>
      {heading ? <p className="mb-2 text-sm font-semibold text-ink">{heading}</p> : null}
      <textarea
        ref={textareaRef}
        id={textareaId}
        rows={rows}
        value={text}
        onChange={(e) => onTextChange(e.target.value)}
        placeholder={placeholder}
        className="notion-input w-full p-3.5 text-[15.5px] leading-relaxed"
      />

      <AnimatePresence>
        {textError ? (
          <PaperAlert
            key="composer-text-error"
            nudgeKey={textErrorNudge}
            className="mt-3 rounded-md border border-accent-orange/40 bg-tint-orange px-3.5 py-2.5 text-sm font-medium text-accent-orange-deep"
          >
            {textError}
          </PaperAlert>
        ) : null}
      </AnimatePresence>

      <div
        className={`${compact ? 'mt-4' : 'mt-5'} flex flex-col-reverse gap-3 sm:flex-row sm:items-center ${
          secondaryAction ? 'sm:justify-between' : 'sm:justify-end'
        }`}
      >
        {secondaryAction ? (
          <button
            type="button"
            disabled={submitting}
            onClick={secondaryAction.onClick}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xs text-sm font-medium text-ink-secondary hover:text-ink disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {secondaryAction.icon ?? null}
            <span>{secondaryAction.label}</span>
          </button>
        ) : null}

        <MagneticButton
          type="button"
          disabled={submitting}
          onClick={handleTextSubmitClick}
          className={`btn-primary ${primaryButtonSizeClass} shrink-0`}
        >
          {submitting ? <InkStatusNib className="h-4 w-4" /> : null}
          <span>{submitting ? submittingTextLabel : submitTextLabel}</span>
        </MagneticButton>
      </div>
    </div>
  );

  const renderSpeakPanel = () => (
    <div className="space-y-4">
      {effectiveVoiceBlock ? (
        <div className="space-y-3">
          <p className="flex items-start gap-2 rounded-md border border-hairline bg-canvas-soft px-3.5 py-2.5 text-sm leading-relaxed text-ink-secondary">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent-teal" aria-hidden="true" />
            <span>{voiceCopy.privacyLine}</span>
          </p>

          <PaperAlert
            nudgeKey={voiceBlockNudge}
            className="flex items-start gap-2.5 rounded-md border border-accent-orange/40 bg-tint-orange px-4 py-3 text-sm leading-relaxed text-accent-orange-deep"
          >
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-accent-orange"
              aria-hidden="true"
            />
            <div className="space-y-2">
              <p className="font-medium">{voiceBlockMessage}</p>
              {effectiveVoiceBlock !== 'unsupported' ? (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleStartRecording()}
                  className="btn-utility min-h-11 px-3.5 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Mic className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
                  <span>{voiceCopy.tryMicAgain}</span>
                </button>
              ) : null}
            </div>
          </PaperAlert>

          {renderTypedForm(voiceCopy.typedFallbackHeading)}
        </div>
      ) : (
        <>
          {/* Dominant Voice Stage Card */}
          <div
            className={`overflow-hidden rounded-lg border transition-colors duration-200 ${
              voiceState === 'recording'
                ? 'border-accent-orange/45 bg-canvas-soft'
                : 'border-hairline bg-canvas-soft'
            } ${compact ? 'p-4' : 'p-5 sm:p-6'}`}
          >
            {voiceState === 'recording' ? (
              <div className="space-y-4">
                {/* Live Listening Status Header + Timer Orb */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2" aria-live="polite">
                    <span className="inline-flex items-center gap-2 rounded-full border border-accent-orange/35 bg-tint-orange px-3 py-1 text-[13px] font-semibold text-accent-orange-deep">
                      <span
                        aria-hidden="true"
                        className="voice-live-dot h-2 w-2 rounded-full bg-accent-orange shrink-0"
                        style={{ animationPlayState: pauseVoiceRipples ? 'paused' : 'running' }}
                      />
                      <span>{voiceCopy.listeningStatus}</span>
                    </span>

                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[13px] font-semibold transition-opacity duration-200 ${
                        isVoiceActive
                          ? 'border-accent-teal/35 bg-tint-teal text-accent-teal opacity-100'
                          : 'border-transparent bg-transparent text-transparent opacity-0 pointer-events-none select-none'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-accent-teal shrink-0"
                      />
                      <span>{voiceCopy.voiceActiveCue}</span>
                    </span>
                  </div>

                  {/* Concentric ripple + proportional SVG timer arc + tabular timer */}
                  <div className="flex items-center gap-3">
                    <div className="relative flex h-11 w-11 shrink-0 items-center justify-center">
                      {[0, 0.6, 1.2].map((delaySec) => (
                        <span
                          key={delaySec}
                          aria-hidden="true"
                          className="voice-ripple-ring absolute inset-1 rounded-full border border-accent-orange/45"
                          style={{
                            animationDelay: `${delaySec}s`,
                            animationPlayState: pauseVoiceRipples ? 'paused' : 'running',
                          }}
                        />
                      ))}
                      <svg
                        width="44"
                        height="44"
                        viewBox="0 0 44 44"
                        aria-hidden="true"
                        className="relative z-10 -rotate-90"
                      >
                        <circle
                          cx="22"
                          cy="22"
                          r={TIMER_ARC_RADIUS}
                          fill="var(--color-surface)"
                          stroke="var(--color-hairline)"
                          strokeWidth="2.5"
                        />
                        <circle
                          cx="22"
                          cy="22"
                          r={TIMER_ARC_RADIUS}
                          fill="none"
                          stroke="var(--color-accent-orange)"
                          strokeWidth="2.75"
                          strokeLinecap="round"
                          strokeDasharray={TIMER_ARC_CIRCUMFERENCE}
                          strokeDashoffset={timerArcOffset}
                          style={{
                            transition: prefersReducedMotion
                              ? 'none'
                              : 'stroke-dashoffset 200ms linear',
                          }}
                        />
                      </svg>
                      <Mic
                        className="absolute z-20 h-4 w-4 text-accent-orange"
                        aria-hidden="true"
                      />
                    </div>

                    <div>
                      <p className="font-mono text-base font-semibold tabular-nums text-ink">
                        {formatRecordingTime(recordingElapsedSec)} /{' '}
                        {formatRecordingTime(MAX_RECORDING_SECONDS)}
                      </p>
                      <p className="text-[13px] text-ink-muted">{voiceCopy.timerHint}</p>
                    </div>
                  </div>
                </div>

                {/* Real-time 32-bar symmetrical acoustic lab-oscilloscope strip */}
                <div
                  aria-hidden="true"
                  className={`relative flex items-center justify-between gap-[2px] overflow-hidden rounded-md border border-hairline bg-surface px-3 sm:gap-1 sm:px-5 ${
                    compact ? 'h-16' : 'h-20 sm:h-24'
                  }`}
                >
                  {/* Dashed ink center axis */}
                  <div className="pointer-events-none absolute inset-x-3 top-1/2 border-t border-dashed border-ink-navy/20 sm:inset-x-5" />
                  {/* Subtle edge lab calibration ticks */}
                  <div className="pointer-events-none absolute inset-y-2.5 left-1.5 w-px bg-ink-navy/15" />
                  <div className="pointer-events-none absolute inset-y-2.5 right-1.5 w-px bg-ink-navy/15" />

                  {prefersReducedMotion ? (
                    <div className="relative z-10 flex w-full items-center justify-center gap-2">
                      <span
                        className={`h-2 w-full max-w-xs rounded-full transition-opacity duration-200 ${
                          isVoiceActive ? 'bg-accent-orange opacity-90' : 'bg-accent-teal opacity-45'
                        }`}
                      />
                    </div>
                  ) : (
                    WAVEFORM_BAR_SPECS.map((bar, idx) => (
                      <span
                        key={bar.idx}
                        ref={(el) => {
                          waveformBarRefs.current[idx] = el;
                        }}
                        className={`relative z-10 flex-1 max-w-[4px] sm:max-w-[5.5px] rounded-full ${
                          compact ? 'h-12' : 'h-16 sm:h-[72px]'
                        }`}
                        style={{
                          backgroundImage: bar.gradient,
                          transformOrigin: 'center center',
                          transform: `scaleY(${bar.idleScale})`,
                          opacity: 0.5,
                        }}
                      />
                    ))
                  )}
                </div>

                {/* Steady high-contrast Stop control (fixed left/center anchor, never shifts) */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => handleStopRecording(false)}
                    className="inline-flex min-h-12 items-center gap-2.5 rounded-full border border-accent-orange bg-surface px-6 py-2.5 text-sm font-semibold text-accent-orange-deep shadow-soft transition-colors hover:bg-tint-orange whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    <span>{voiceCopy.stopRecording}</span>
                  </button>

                  <p className="text-[13px] font-medium text-ink-muted">
                    {voiceCopy.recordingNow}
                  </p>
                </div>
              </div>
            ) : voiceState === 'recorded' ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-tint-green px-3 py-1 text-[13px] font-semibold text-accent-green">
                      <InkCheckmark className="h-4 w-4 shrink-0 text-accent-green" />
                      <span>{voiceCopy.recordingReadyBadge}</span>
                    </span>
                    <span className="font-mono text-sm font-semibold tabular-nums text-ink">
                      {formatRecordingTime(recordedDurationSec)} /{' '}
                      {formatRecordingTime(MAX_RECORDING_SECONDS)}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleStartRecording()}
                    className="btn-utility min-h-11 px-4 py-2 text-sm shrink-0"
                  >
                    <RotateCcw className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                    <span>{voiceCopy.reRecord}</span>
                  </button>
                </div>

                {/* Calm frozen acoustic trace */}
                <div
                  aria-hidden="true"
                  className="relative flex h-11 items-center justify-between gap-[2px] overflow-hidden rounded-md border border-hairline bg-surface px-3 sm:gap-1 sm:px-5"
                >
                  <div className="pointer-events-none absolute inset-x-3 top-1/2 border-t border-dashed border-ink-navy/15 sm:inset-x-5" />
                  {WAVEFORM_BAR_SPECS.map((bar, idx) => {
                    const level = recordedSnapshot[idx] ?? bar.frozenFallback;
                    return (
                      <span
                        key={bar.idx}
                        className="relative z-10 h-8 flex-1 max-w-[4px] sm:max-w-[5px] rounded-full"
                        style={{
                          backgroundImage: bar.gradient,
                          transformOrigin: 'center center',
                          transform: `scaleY(${level.toFixed(3)})`,
                          opacity: 0.78,
                        }}
                      />
                    );
                  })}
                </div>

                {audioPreviewUrl ? (
                  <div className="border-t border-hairline pt-3.5">
                    <p className="mb-2 text-sm font-medium text-ink-secondary">
                      {voiceCopy.previewLabel} ({formatRecordingTime(recordedDurationSec)})
                    </p>
                    <audio controls src={audioPreviewUrl} className="w-full" />
                  </div>
                ) : null}
              </div>
            ) : (
              /* Idle Voice-First Centerpiece Stage */
              <div className={compact ? 'space-y-4' : 'space-y-5'}>
                {/* Calm resting lab-oscilloscope baseline waiting to wake up */}
                <div
                  aria-hidden="true"
                  className={`relative flex items-center justify-between gap-[2px] overflow-hidden rounded-md border border-hairline bg-surface px-3 sm:gap-1 sm:px-5 ${
                    compact ? 'h-12' : 'h-14'
                  }`}
                >
                  <div className="pointer-events-none absolute inset-x-3 top-1/2 border-t border-dashed border-ink-navy/20 sm:inset-x-5" />
                  <div className="pointer-events-none absolute inset-y-2 left-1.5 w-px bg-ink-navy/12" />
                  <div className="pointer-events-none absolute inset-y-2 right-1.5 w-px bg-ink-navy/12" />
                  {WAVEFORM_BAR_SPECS.map((bar) => (
                    <span
                      key={bar.idx}
                      className={`relative z-10 flex-1 max-w-[4px] sm:max-w-[5px] rounded-full ${
                        compact ? 'h-9' : 'h-11'
                      }`}
                      style={{
                        backgroundImage: bar.gradient,
                        transformOrigin: 'center center',
                        transform: `scaleY(${bar.idleScale})`,
                        opacity: 0.45,
                      }}
                    />
                  ))}
                </div>

                <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-4">
                    <MagneticButton
                      type="button"
                      disabled={submitting}
                      onClick={() => void handleStartRecording()}
                      className={`btn-primary shrink-0 ${
                        compact ? 'min-h-12 px-5 py-2.5 text-sm' : 'min-h-13 px-6 py-3 text-[15px]'
                      }`}
                    >
                      <Mic className="h-5 w-5" aria-hidden="true" />
                      <span>{voiceCopy.startRecording}</span>
                    </MagneticButton>

                    <div>
                      <p className="font-mono text-base font-semibold tabular-nums text-ink">
                        {formatRecordingTime(recordingElapsedSec)} /{' '}
                        {formatRecordingTime(MAX_RECORDING_SECONDS)}
                      </p>
                      <p className="text-[13px] text-ink-muted">{voiceCopy.timerHint}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      onModeChange('type');
                      onClearTextError();
                    }}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xs text-sm font-medium text-ink-muted transition-colors hover:text-primary hover:underline underline-offset-4 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <Keyboard className="h-4 w-4" aria-hidden="true" />
                    <span>{voiceCopy.preferTypingLink}</span>
                  </button>
                </div>

                {!compact ? (
                  <p className="text-[13px] leading-relaxed text-ink-muted">
                    {voiceCopy.readyToListenHint}
                  </p>
                ) : null}
              </div>
            )}
          </div>

          <p className="flex items-start gap-2 rounded-md border border-hairline bg-canvas-soft px-3.5 py-2.5 text-sm leading-relaxed text-ink-secondary">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent-teal" aria-hidden="true" />
            <span>{voiceCopy.privacyLine}</span>
          </p>

          {voiceNoticeMessage ? (
            <p className="text-sm font-medium text-ink-secondary">{voiceNoticeMessage}</p>
          ) : null}

          <AnimatePresence>
            {displayedVoiceError ? (
              <PaperAlert
                key="composer-voice-error"
                nudgeKey={voiceErrorNudge}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-accent-orange/40 bg-tint-orange px-4 py-3 text-sm font-medium text-accent-orange-deep"
              >
                <span>{displayedVoiceError}</span>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    onModeChange('type');
                    onClearTextError();
                  }}
                  className="font-semibold text-primary hover:underline underline-offset-4 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                >
                  {voiceCopy.switchToType}
                </button>
              </PaperAlert>
            ) : null}
          </AnimatePresence>

          <div
            className={`${compact ? 'mt-4' : 'mt-5'} flex flex-col-reverse gap-3 sm:flex-row sm:items-center ${
              secondaryAction ? 'sm:justify-between' : 'sm:justify-end'
            }`}
          >
            {secondaryAction ? (
              <button
                type="button"
                disabled={submitting}
                onClick={secondaryAction.onClick}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xs text-sm font-medium text-ink-secondary hover:text-ink disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {secondaryAction.icon ?? null}
                <span>{secondaryAction.label}</span>
              </button>
            ) : null}

            <MagneticButton
              type="button"
              disabled={
                submitting ||
                voiceState !== 'recorded' ||
                !recordedBlob ||
                recordedDurationSec < MIN_RECORDING_SECONDS
              }
              onClick={handleVoiceSubmitClick}
              className={`btn-primary ${primaryButtonSizeClass} shrink-0 disabled:bg-hairline-strong disabled:text-ink-muted disabled:opacity-100`}
            >
              {submitting ? <InkStatusNib className="h-4 w-4" /> : null}
              <span>{submitting ? submittingVoiceLabel : submitVoiceLabel}</span>
            </MagneticButton>
          </div>
        </>
      )}
    </div>
  );

  return (
    <div
      className={
        compact
          ? 'rounded-lg border border-hairline bg-surface p-4'
          : 'feature-card-elevated p-5 sm:p-6'
      }
    >
      {/* Header bar: Voice FIRST & dominant, Type SECOND & quieter */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <label htmlFor={textareaId} className="text-sm font-semibold text-ink">
          {label}
        </label>

        <div
          role="group"
          aria-label={label}
          className="inline-flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            disabled={submitting}
            aria-pressed={mode === 'speak'}
            onClick={() => {
              onModeChange('speak');
              setLocalVoiceError('');
              onClearVoiceError();
            }}
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
              mode === 'speak'
                ? 'bg-primary text-on-primary shadow-soft'
                : 'border border-primary/40 bg-primary-tint/70 text-primary hover:bg-primary-tint'
            }`}
          >
            <Mic className="h-4 w-4" aria-hidden="true" />
            <span>{voiceCopy.speakTab}</span>
          </button>

          <button
            type="button"
            disabled={submitting}
            aria-pressed={mode === 'type'}
            onClick={() => {
              onModeChange('type');
              onClearTextError();
            }}
            className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md px-3.5 py-2 text-sm transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
              mode === 'type'
                ? 'border border-hairline-strong bg-canvas-soft font-semibold text-ink'
                : 'border border-transparent bg-transparent font-medium text-ink-secondary hover:bg-canvas-soft hover:text-ink'
            }`}
          >
            <Keyboard className="h-4 w-4" aria-hidden="true" />
            <span>{voiceCopy.typeTab}</span>
          </button>
        </div>
      </div>

      <div style={allow3D ? { perspective: 1100 } : undefined}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={mode}
            initial={
              allow3D
                ? { rotateY: mode === 'speak' ? -14 : 14, opacity: 0 }
                : { opacity: 0 }
            }
            animate={allow3D ? { rotateY: 0, opacity: 1 } : { opacity: 1 }}
            exit={
              allow3D
                ? { rotateY: mode === 'speak' ? 10 : -10, opacity: 0 }
                : { opacity: 0 }
            }
            transition={{
              duration: prefersReducedMotion ? 0.16 : 0.32,
              ease: EASE_PAGE_SETTLE,
            }}
            style={allow3D ? { transformOrigin: 'center center' } : undefined}
          >
            {mode === 'speak' ? renderSpeakPanel() : renderTypedForm()}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
