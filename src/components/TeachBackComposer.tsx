import { type ReactNode, type RefObject, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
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
import { InkStatusNib, MagneticButton, PaperAlert } from './motion/MotionPrimitives';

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

const TIMER_ARC_RADIUS = 20;
const TIMER_ARC_CIRCUMFERENCE = 2 * Math.PI * TIMER_ARC_RADIUS;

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

  const handleStopRecording = (wasAutoStop = false) => {
    clearRecordingTimer();
    autoStoppedRef.current = wasAutoStop;
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch {
        stopMicTracks();
        setVoiceState('idle');
      }
    } else {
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

        const roundedDuration = Number(elapsedSec.toFixed(2));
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
      {heading ? <p className="mb-2 text-xs font-semibold text-ink">{heading}</p> : null}
      <textarea
        ref={textareaRef}
        id={textareaId}
        rows={rows}
        value={text}
        onChange={(e) => onTextChange(e.target.value)}
        placeholder={placeholder}
        className="notion-input w-full p-3.5 text-sm leading-relaxed"
      />

      <AnimatePresence>
        {textError ? (
          <PaperAlert
            key="composer-text-error"
            nudgeKey={textErrorNudge}
            className="mt-3 rounded-md border border-accent-orange/40 bg-tint-orange px-3.5 py-2.5 text-xs font-medium text-accent-orange-deep"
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
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xs text-xs font-medium text-ink-secondary hover:text-ink disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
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
      <p className="flex items-start gap-2 rounded-md border border-hairline bg-canvas-soft px-3.5 py-2.5 text-xs leading-relaxed text-ink-secondary">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent-teal" aria-hidden="true" />
        <span>{voiceCopy.privacyLine}</span>
      </p>

      {effectiveVoiceBlock ? (
        <div className="space-y-3">
          <PaperAlert
            nudgeKey={voiceBlockNudge}
            className="flex items-start gap-2.5 rounded-md border border-accent-orange/40 bg-tint-orange px-4 py-3 text-xs leading-relaxed text-accent-orange-deep"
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
                  className="btn-utility min-h-9 px-3 py-1 text-xs disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Mic className="h-3.5 w-3.5 text-ink-secondary" aria-hidden="true" />
                  <span>{voiceCopy.tryMicAgain}</span>
                </button>
              ) : null}
            </div>
          </PaperAlert>

          {renderTypedForm(voiceCopy.typedFallbackHeading)}
        </div>
      ) : (
        <>
          <div
            className={`overflow-hidden rounded-lg border border-hairline bg-canvas-soft ${
              compact ? 'p-4' : 'p-5'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3.5">
                {voiceState === 'recording' ? (
                  <div className="flex items-center gap-3">
                    {/* Concentric waveform ripples + proportional SVG timer arc */}
                    <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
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
                        width="48"
                        height="48"
                        viewBox="0 0 48 48"
                        aria-hidden="true"
                        className="relative z-10 -rotate-90"
                      >
                        <circle
                          cx="24"
                          cy="24"
                          r={TIMER_ARC_RADIUS}
                          fill="var(--color-surface)"
                          stroke="var(--color-hairline)"
                          strokeWidth="2.5"
                        />
                        <circle
                          cx="24"
                          cy="24"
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
                      <span
                        aria-hidden="true"
                        className="absolute z-20 h-2.5 w-2.5 rounded-full bg-accent-orange"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => handleStopRecording(false)}
                      className="relative z-10 inline-flex min-h-12 items-center gap-2 rounded-full border border-accent-orange bg-surface px-5 py-2.5 text-sm font-semibold text-accent-orange-deep shadow-soft transition-colors hover:bg-tint-orange whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      <span>{voiceCopy.stopRecording}</span>
                    </button>
                  </div>
                ) : voiceState === 'recorded' ? (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleStartRecording()}
                    className="btn-utility min-h-12 px-4 py-2.5 text-sm shrink-0"
                  >
                    <RotateCcw className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                    <span>{voiceCopy.reRecord}</span>
                  </button>
                ) : (
                  <MagneticButton
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleStartRecording()}
                    className="btn-primary min-h-12 px-5 py-2.5 text-sm shrink-0"
                  >
                    <Mic className="h-4 w-4" aria-hidden="true" />
                    <span>{voiceCopy.startRecording}</span>
                  </MagneticButton>
                )}

                <div>
                  <p className="font-mono text-base font-semibold tabular-nums text-ink">
                    {formatRecordingTime(recordingElapsedSec)} /{' '}
                    {formatRecordingTime(MAX_RECORDING_SECONDS)}
                  </p>
                  <p className="text-[11px] text-ink-muted">
                    {voiceState === 'recording' ? voiceCopy.recordingNow : voiceCopy.timerHint}
                  </p>
                </div>
              </div>
            </div>

            {voiceState === 'recorded' && audioPreviewUrl ? (
              <div className="mt-4 border-t border-hairline pt-4">
                <p className="mb-2 text-xs font-medium text-ink-secondary">
                  {voiceCopy.previewLabel} ({formatRecordingTime(recordedDurationSec)})
                </p>
                <audio controls src={audioPreviewUrl} className="w-full" />
              </div>
            ) : null}
          </div>

          {voiceNoticeMessage ? (
            <p className="text-xs font-medium text-ink-secondary">{voiceNoticeMessage}</p>
          ) : null}

          <AnimatePresence>
            {displayedVoiceError ? (
              <PaperAlert
                key="composer-voice-error"
                nudgeKey={voiceErrorNudge}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-accent-orange/40 bg-tint-orange px-4 py-3 text-xs font-medium text-accent-orange-deep"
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
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xs text-xs font-medium text-ink-secondary hover:text-ink disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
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
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <label htmlFor={textareaId} className="text-xs font-semibold text-ink">
          {label}
        </label>

        <div
          role="group"
          aria-label={label}
          className="inline-grid grid-cols-2 gap-1 rounded-md border border-hairline bg-canvas-soft p-1"
        >
          <button
            type="button"
            disabled={submitting}
            aria-pressed={mode === 'type'}
            onClick={() => {
              onModeChange('type');
              onClearTextError();
            }}
            className={`inline-flex min-h-9 items-center justify-center rounded-sm px-3.5 py-1.5 text-xs transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
              mode === 'type'
                ? 'bg-surface font-semibold text-primary shadow-soft'
                : 'font-medium text-ink-secondary hover:text-ink'
            }`}
          >
            {voiceCopy.typeTab}
          </button>
          <button
            type="button"
            disabled={submitting}
            aria-pressed={mode === 'speak'}
            onClick={() => {
              onModeChange('speak');
              setLocalVoiceError('');
              onClearVoiceError();
            }}
            className={`inline-flex min-h-9 items-center justify-center gap-1.5 rounded-sm px-3.5 py-1.5 text-xs transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
              mode === 'speak'
                ? 'bg-surface font-semibold text-primary shadow-soft'
                : 'font-medium text-ink-secondary hover:text-ink'
            }`}
          >
            <Mic className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{voiceCopy.speakTab}</span>
          </button>
        </div>
      </div>

      <div style={allow3D ? { perspective: 1100 } : undefined}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={mode}
            initial={
              allow3D
                ? { rotateY: mode === 'speak' ? 14 : -14, opacity: 0 }
                : { opacity: 0 }
            }
            animate={allow3D ? { rotateY: 0, opacity: 1 } : { opacity: 1 }}
            exit={
              allow3D
                ? { rotateY: mode === 'speak' ? -10 : 10, opacity: 0 }
                : { opacity: 0 }
            }
            transition={{
              duration: prefersReducedMotion ? 0.16 : 0.32,
              ease: EASE_PAGE_SETTLE,
            }}
            style={allow3D ? { transformOrigin: 'center center' } : undefined}
          >
            {mode === 'type' ? renderTypedForm() : renderSpeakPanel()}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
