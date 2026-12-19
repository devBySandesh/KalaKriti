import { type ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Camera,
  CheckCircle2,
  Loader2,
  Mic,
  Pause,
  PenTool,
  Play,
  RotateCcw,
  ShieldCheck,
  Square,
  Upload,
} from 'lucide-react';
import { CircuitCanvas } from './CircuitCanvas';
import { MatterCanvas } from './MatterCanvas';
import {
  computeCircuitMetrics,
  computeInclineMetrics,
  computePendulumMetrics,
  computeProjectileMetrics,
  type ArchetypeId,
} from '../lib/physics';
import {
  buildPredictionVerdict,
  getConfirmedParamReadouts,
  getPredictionBundle,
  getPredictionCopy,
  haveParamsChangedSincePrediction,
} from '../lib/prediction';
import {
  computeVerificationStatus,
  createInitialVerifyFormState,
  getFieldSourceDisplay,
  getSwitchSourceDisplay,
} from '../lib/verification';
import { CIRCUIT_UI_COPY, VERIFY_COPY, VOICE_TEACH_BACK_COPY, type Lang } from '../lib/i18n';
import {
  MAX_AUDIO_BYTES,
  MAX_RECORDING_SECONDS,
  MIN_RECORDING_SECONDS,
  formatRecordingTime,
  pickSupportedAudioMimeType,
} from '../lib/voiceTeachBack';
import type {
  CircuitTopology,
  ConfirmedParameters,
  ExtractionResponse,
  LanguageOption,
  SupportedArchetype,
  TeachBackResponse,
  WorkspaceScreen,
} from '../types/kalakriti';
import {
  SAMPLE_DIAGRAMS,
  buildSampleDiagramSvg,
  sampleSpecToPngDataUrl,
  type SampleDiagramSpec,
} from '../utils/sampleDiagrams';

interface KalaKritiWorkspaceProps {
  lang: Lang;
  onLangChange: (next: Lang) => void;
  onBackToLanding: () => void;
}

const LANG_TO_OPTION: Record<Lang, LanguageOption> = {
  en: 'English',
  hi: 'Hindi',
  mr: 'Marathi',
};

const OPTION_TO_LANG: Record<LanguageOption, Lang> = {
  English: 'en',
  Hindi: 'hi',
  Marathi: 'mr',
};

const ARCHETYPE_TO_CANVAS: Record<Exclude<SupportedArchetype, 'electric_circuit'>, ArchetypeId> = {
  inclined_plane: 'incline',
  simple_pendulum: 'pendulum',
  projectile: 'projectile',
};

const STEP_LIST: Array<{ id: WorkspaceScreen; num: string; label: string }> = [
  { id: 'start', num: '1', label: 'Start' },
  { id: 'verify', num: '2', label: 'Verify' },
  { id: 'simulate', num: '3', label: 'Simulate' },
  { id: 'teachBack', num: '4', label: 'Teach Back' },
  { id: 'understandingCheck', num: '5', label: 'Check' },
];

function isSupportedArchetype(type: string): type is SupportedArchetype {
  return (
    type === 'inclined_plane' ||
    type === 'simple_pendulum' ||
    type === 'projectile' ||
    type === 'electric_circuit'
  );
}

function sliderStep(value: number, defaultStep: number, fineStep: number): number {
  return Math.abs(value / defaultStep - Math.round(value / defaultStep)) < 1e-6
    ? defaultStep
    : fineStep;
}

function sourceToneClass(tone: 'vector' | 'copper' | 'ink'): string {
  if (tone === 'vector') return 'text-vector';
  if (tone === 'copper') return 'font-medium text-copper-dark';
  return 'font-medium text-ink';
}

function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Could not read audio recording.'));
        return;
      }
      const commaIdx = reader.result.indexOf(',');
      resolve(commaIdx >= 0 ? reader.result.slice(commaIdx + 1) : reader.result);
    };
    reader.onerror = () => reject(new Error('Could not read audio recording.'));
    reader.readAsDataURL(blob);
  });
}

export function KalaKritiWorkspace({
  lang,
  onLangChange,
  onBackToLanding,
}: KalaKritiWorkspaceProps) {
  const language = LANG_TO_OPTION[lang];
  const verifyCopy = VERIFY_COPY[lang];
  const circuitCopy = CIRCUIT_UI_COPY[lang];
  const voiceCopy = VOICE_TEACH_BACK_COPY[lang];

  const [screen, setScreen] = useState<WorkspaceScreen>('start');
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [extractError, setExtractError] = useState('');
  const [extraction, setExtraction] = useState<ExtractionResponse | null>(null);

  // Step 2 editable verification inputs
  const [angleInput, setAngleInput] = useState('');
  const [massInput, setMassInput] = useState('');
  const [frictionInput, setFrictionInput] = useState('');
  const [assumedFrictionless, setAssumedFrictionless] = useState(false);
  const [assumedUnitMass, setAssumedUnitMass] = useState(false);
  const [assumedGroundLevel, setAssumedGroundLevel] = useState(false);
  const [lengthInput, setLengthInput] = useState('');
  const [velocityInput, setVelocityInput] = useState('');
  const [heightInput, setHeightInput] = useState('');
  const [voltageInput, setVoltageInput] = useState('');
  const [resistanceInput, setResistanceInput] = useState('');
  const [branchResistanceInputs, setBranchResistanceInputs] = useState<string[]>([]);
  const [switchClosedInput, setSwitchClosedInput] = useState<boolean | null>(null);

  // Step 3 confirmed & live simulation parameters
  const [confirmedParams, setConfirmedParams] = useState<ConfirmedParameters | null>(null);
  const [simAngle, setSimAngle] = useState(30);
  const [simMass, setSimMass] = useState(2);
  const [simFriction, setSimFriction] = useState(0.2);
  const [simAssumedFrictionless, setSimAssumedFrictionless] = useState(false);
  const [simAssumedUnitMass, setSimAssumedUnitMass] = useState(false);
  const [simAssumedGroundLevel, setSimAssumedGroundLevel] = useState(false);
  const [simLength, setSimLength] = useState(1.8);
  const [simVelocity, setSimVelocity] = useState(18);
  const [simHeight, setSimHeight] = useState(4);
  const [simVoltage, setSimVoltage] = useState(9);
  const [simResistance, setSimResistance] = useState(9);
  const [simBranchResistances, setSimBranchResistances] = useState<number[]>([6, 12]);
  const [simSwitchClosed, setSimSwitchClosed] = useState(false);

  const [prediction, setPrediction] = useState<string | null>(null);
  const [hasPlayedOnce, setHasPlayedOnce] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showVectors, setShowVectors] = useState(true);
  const [sketchMode, setSketchMode] = useState(false);
  const [resetToken, setResetToken] = useState(0);

  // Step 4 teach-back state
  const [teachBackMode, setTeachBackMode] = useState<'type' | 'speak'>('type');
  const [explanationText, setExplanationText] = useState('');
  const [grading, setGrading] = useState(false);
  const [gradeError, setGradeError] = useState('');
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
  const [voiceError, setVoiceError] = useState('');

  // Step 5 understanding check state
  const [teachBackResult, setTeachBackResult] = useState<TeachBackResponse | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const teachBackInputRef = useRef<HTMLTextAreaElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<number | null>(null);
  const recordingStartedAtRef = useRef<number>(0);
  const autoStoppedRef = useRef(false);
  const discardOnStopRef = useRef(false);
  const isMountedRef = useRef(true);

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
    setVoiceError('');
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
    if (screen !== 'teachBack' || teachBackMode !== 'speak') {
      discardOnStopRef.current = true;
      if (mediaRecorderRef.current || mediaStreamRef.current) {
        cancelActiveRecording();
        setVoiceState((prev) => (prev === 'recording' ? 'idle' : prev));
        setRecordingElapsedSec(0);
      }
    }
  }, [screen, teachBackMode]);

  const currentStepIndex = STEP_LIST.findIndex((s) => s.id === screen);

  const activeArchetype: SupportedArchetype =
    confirmedParams?.diagram_type ??
    (extraction && isSupportedArchetype(extraction.diagram_type)
      ? extraction.diagram_type
      : 'inclined_plane');

  const isParallelCircuit =
    (confirmedParams?.diagram_type === 'electric_circuit'
      ? confirmedParams.circuit_topology
      : extraction?.parameters.circuit_topology) === 'parallel';

  const getArchetypeLabel = (
    type: SupportedArchetype,
    topology?: CircuitTopology | null
  ) =>
    type === 'electric_circuit' && topology === 'parallel'
      ? verifyCopy.parallelArchetypeLabel
      : verifyCopy.archetypeLabels[type];

  const activeArchetypeLabel = getArchetypeLabel(
    activeArchetype,
    isParallelCircuit ? 'parallel' : 'series'
  );

  // Deterministic live physics readouts (0 AI calls)
  const inclineMetrics = useMemo(
    () =>
      computeInclineMetrics({
        angleDeg: simAngle,
        massKg: simMass,
        muK: simAssumedFrictionless ? 0 : simFriction,
      }),
    [simAngle, simMass, simFriction, simAssumedFrictionless]
  );

  const pendulumMetrics = useMemo(
    () =>
      computePendulumMetrics({
        lengthM: simLength,
        angleDeg: simAngle,
        massKg: simMass,
      }),
    [simLength, simAngle, simMass]
  );

  const projectileMetrics = useMemo(
    () =>
      computeProjectileMetrics({
        velocityMs: simVelocity,
        angleDeg: simAngle,
        heightM: simHeight,
      }),
    [simVelocity, simAngle, simHeight]
  );

  const circuitMetrics = useMemo(
    () =>
      computeCircuitMetrics({
        voltageV: simVoltage,
        resistanceOhm: simResistance,
        branchResistancesOhm: isParallelCircuit ? simBranchResistances : undefined,
        switchClosed: simSwitchClosed,
        topology: isParallelCircuit ? 'parallel' : 'series',
      }),
    [simVoltage, simResistance, simBranchResistances, simSwitchClosed, isParallelCircuit]
  );

  const resetPredictionState = () => {
    setPrediction(null);
    setHasPlayedOnce(false);
    setIsPlaying(false);
  };

  // Step 1: Run Gemini Vision extraction
  const runExtraction = async (dataUrl: string, mimeType: string) => {
    setExtracting(true);
    setExtractError('');
    setImageDataUrl(dataUrl);
    setConfirmedParams(null);
    setAssumedFrictionless(false);
    setAssumedUnitMass(false);
    setAssumedGroundLevel(false);
    setSimAssumedFrictionless(false);
    setSimAssumedUnitMass(false);
    setSimAssumedGroundLevel(false);
    setTeachBackResult(null);
    setExplanationText('');
    setTeachBackMode('type');
    setVoiceBlockReason(null);
    resetVoiceRecording();
    resetPredictionState();
    try {
      const response = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: dataUrl,
          mimeType,
          language,
        }),
      });
      const payload = (await response.json()) as ExtractionResponse & { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || circuitCopy.extractFailed);
      }

      const init = createInitialVerifyFormState(payload);
      setExtraction(payload);
      setAngleInput(init.angleInput);
      setMassInput(init.massInput);
      setFrictionInput(init.frictionInput);
      setLengthInput(init.lengthInput);
      setVelocityInput(init.velocityInput);
      setHeightInput(init.heightInput);
      setVoltageInput(init.voltageInput);
      setResistanceInput(init.resistanceInput);
      setBranchResistanceInputs(init.branchResistanceInputs);
      setSwitchClosedInput(init.switchClosed);
      setAssumedFrictionless(init.assumedFrictionless);
      setAssumedUnitMass(init.assumedUnitMass);
      setAssumedGroundLevel(init.assumedGroundLevel);
      setScreen('verify');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setExtractError(err instanceof Error ? err.message : circuitCopy.extractFailed);
    } finally {
      setExtracting(false);
    }
  };

  const handleFileSelected = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const rawDataUrl = reader.result;
      const img = new Image();
      img.onload = () => {
        const maxDim = 1280;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          void runExtraction(rawDataUrl, file.type || 'image/jpeg');
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const compressedUrl = canvas.toDataURL('image/jpeg', 0.86);
        void runExtraction(compressedUrl, 'image/jpeg');
      };
      img.onerror = () => {
        setExtractError('Could not decode the selected image. Please try PNG, JPEG, or WebP.');
      };
      img.src = rawDataUrl;
    };
    reader.onerror = () => {
      setExtractError('Could not read the selected image file.');
    };
    reader.readAsDataURL(file);
  };

  const handleSampleClick = async (spec: SampleDiagramSpec) => {
    setExtractError('');
    setExtracting(true);
    try {
      const pngUrl = await sampleSpecToPngDataUrl(spec);
      await runExtraction(pngUrl, 'image/png');
    } catch (err) {
      setExtracting(false);
      setExtractError(err instanceof Error ? err.message : 'Could not load sample diagram.');
    }
  };

  // Step 2: Validation per detected archetype
  const verificationStatus = useMemo(
    () =>
      computeVerificationStatus(extraction, {
        angleInput,
        massInput,
        frictionInput,
        lengthInput,
        velocityInput,
        heightInput,
        voltageInput,
        resistanceInput,
        branchResistanceInputs,
        switchClosed: switchClosedInput,
        assumedFrictionless,
        assumedUnitMass,
        assumedGroundLevel,
      }),
    [
      extraction,
      angleInput,
      massInput,
      frictionInput,
      lengthInput,
      velocityInput,
      heightInput,
      voltageInput,
      resistanceInput,
      branchResistanceInputs,
      switchClosedInput,
      assumedFrictionless,
      assumedUnitMass,
      assumedGroundLevel,
    ]
  );

  const handleConfirmValues = () => {
    if (!extraction || !verificationStatus.canProceed || !isSupportedArchetype(extraction.diagram_type)) {
      return;
    }

    const g = extraction.parameters.gravity_mps2 || 9.81;

    if (extraction.diagram_type === 'inclined_plane') {
      setConfirmedParams({
        diagram_type: 'inclined_plane',
        angle_degrees: verificationStatus.parsedAngle,
        mass_kg: verificationStatus.parsedMass,
        friction_coefficient: verificationStatus.parsedFriction,
        gravity_mps2: g,
        assumedFrictionless,
        assumedUnitMass,
      });
      setSimAngle(verificationStatus.parsedAngle);
      setSimMass(verificationStatus.parsedMass);
      setSimFriction(verificationStatus.parsedFriction);
      setSimAssumedFrictionless(assumedFrictionless);
      setSimAssumedUnitMass(assumedUnitMass);
      setSimAssumedGroundLevel(false);
    } else if (extraction.diagram_type === 'simple_pendulum') {
      setConfirmedParams({
        diagram_type: 'simple_pendulum',
        length_m: verificationStatus.parsedLength,
        angle_degrees: verificationStatus.parsedAngle,
        mass_kg: verificationStatus.parsedMass,
        gravity_mps2: g,
        assumedUnitMass,
      });
      setSimLength(verificationStatus.parsedLength);
      setSimAngle(verificationStatus.parsedAngle);
      setSimMass(verificationStatus.parsedMass);
      setSimAssumedFrictionless(false);
      setSimAssumedUnitMass(assumedUnitMass);
      setSimAssumedGroundLevel(false);
    } else if (extraction.diagram_type === 'electric_circuit') {
      const resolvedSwitch = verificationStatus.parsedSwitchClosed === true;
      if (extraction.parameters.circuit_topology === 'parallel') {
        const branches = verificationStatus.parsedBranchResistances;
        const invReq = branches.reduce((sum, r) => sum + 1 / r, 0);
        const rEq = Number((1 / invReq).toFixed(4));
        setConfirmedParams({
          diagram_type: 'electric_circuit',
          circuit_topology: 'parallel',
          battery_voltage_v: verificationStatus.parsedVoltage,
          total_resistance_ohm: rEq,
          branch_resistances_ohm: branches,
          switch_closed: resolvedSwitch,
        });
        setSimVoltage(verificationStatus.parsedVoltage);
        setSimResistance(branches[0] ?? 6);
        setSimBranchResistances(branches);
        setSimSwitchClosed(resolvedSwitch);
      } else {
        setConfirmedParams({
          diagram_type: 'electric_circuit',
          circuit_topology: 'series',
          battery_voltage_v: verificationStatus.parsedVoltage,
          total_resistance_ohm: verificationStatus.parsedResistance,
          switch_closed: resolvedSwitch,
        });
        setSimVoltage(verificationStatus.parsedVoltage);
        setSimResistance(verificationStatus.parsedResistance);
        setSimSwitchClosed(resolvedSwitch);
      }
      setSimAssumedFrictionless(false);
      setSimAssumedUnitMass(false);
      setSimAssumedGroundLevel(false);
    } else {
      setConfirmedParams({
        diagram_type: 'projectile',
        initial_velocity_mps: verificationStatus.parsedVelocity,
        angle_degrees: verificationStatus.parsedAngle,
        height_m: verificationStatus.parsedHeight,
        gravity_mps2: g,
        assumedGroundLevel,
      });
      setSimVelocity(verificationStatus.parsedVelocity);
      setSimAngle(verificationStatus.parsedAngle);
      setSimHeight(verificationStatus.parsedHeight);
      setSimAssumedFrictionless(false);
      setSimAssumedUnitMass(false);
      setSimAssumedGroundLevel(assumedGroundLevel);
    }

    resetPredictionState();
    setResetToken((n) => n + 1);
    setScreen('simulate');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Step 3 handlers
  const handleTogglePlay = () => {
    if (!prediction) return;
    setHasPlayedOnce(true);
    setIsPlaying((p) => !p);
  };

  const handleResetSim = () => {
    setResetToken((n) => n + 1);
    setIsPlaying(hasPlayedOnce);
  };

  // Step 4: Voice Recording (MediaRecorder -> inline audio to Gemini)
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
    if (grading || voiceState === 'recording') return;
    if (!supportedVoiceMimeType || !navigator.mediaDevices?.getUserMedia) {
      setVoiceBlockReason('unsupported');
      return;
    }

    resetVoiceRecording();
    setVoiceBlockReason(null);
    discardOnStopRef.current = false;

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      stopMicTracks();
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
      return;
    }

    if (!isMountedRef.current || discardOnStopRef.current) {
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
          setVoiceError(voiceCopy.fileTooLargeNotice);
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

  const handleSubmitVoiceTeachBack = async () => {
    if (!recordedBlob || recordedDurationSec < MIN_RECORDING_SECONDS || grading) {
      return;
    }
    setGrading(true);
    setVoiceError('');

    try {
      const audioBase64 = await blobToBase64(recordedBlob);
      const response = await fetch('/api/teach-back', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          diagramType: activeArchetype,
          confirmedParameters: confirmedParams ?? currentOutcomePayload,
          simulationOutcome: currentOutcomePayload,
          rubricPrinciples: extraction?.rubric_principles ?? [],
          audioBase64,
          audioMimeType: recordedMimeType,
          durationSeconds: recordedDurationSec,
          language,
        }),
      });
      const payload = (await response.json()) as TeachBackResponse & { error?: string };
      if (!response.ok) {
        throw new Error(
          payload.error ||
            (activeArchetype === 'electric_circuit'
              ? circuitCopy.teachBackFailed
              : 'Could not grade your explanation.')
        );
      }
      setTeachBackResult(payload);
      setScreen('understandingCheck');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setVoiceError(
        err instanceof Error
          ? err.message
          : activeArchetype === 'electric_circuit'
            ? circuitCopy.teachBackFailed
            : 'Could not submit explanation.'
      );
    } finally {
      setGrading(false);
    }
  };

  const handleEditTranscriptAndRecheck = () => {
    setExplanationText(teachBackResult?.transcript ?? '');
    setTeachBackMode('type');
    setGradeError('');
    setVoiceError('');
    setScreen('teachBack');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.requestAnimationFrame(() => {
      teachBackInputRef.current?.focus();
    });
  };

  const currentOutcomePayload = useMemo(() => {
    if (activeArchetype === 'inclined_plane') {
      return {
        diagram_type: 'inclined_plane',
        angle_degrees: simAngle,
        mass_kg: simMass,
        friction_coefficient: simAssumedFrictionless ? 0 : simFriction,
        assumedFrictionless: simAssumedFrictionless,
        weightN: Number(inclineMetrics.weightN.toFixed(2)),
        normalN: Number(inclineMetrics.normalN.toFixed(2)),
        parallelForceN: Number(inclineMetrics.parallelN.toFixed(2)),
        frictionN: Number(inclineMetrics.frictionN.toFixed(2)),
        netForceN: Number(inclineMetrics.netForceN.toFixed(2)),
        accelerationMps2: Number(inclineMetrics.accelMs2.toFixed(2)),
        isMoving: inclineMetrics.isSliding,
      };
    }
    if (activeArchetype === 'simple_pendulum') {
      return {
        diagram_type: 'simple_pendulum',
        length_m: simLength,
        angle_degrees: simAngle,
        mass_kg: simMass,
        periodS: Number(pendulumMetrics.periodS.toFixed(2)),
        maxSpeedMs: Number(pendulumMetrics.maxSpeedMs.toFixed(2)),
        maxTensionN: Number(pendulumMetrics.maxTensionN.toFixed(2)),
        releaseHeightM: Number(pendulumMetrics.releaseHeightM.toFixed(2)),
      };
    }
    if (activeArchetype === 'electric_circuit') {
      if (isParallelCircuit) {
        return {
          diagram_type: 'electric_circuit',
          circuit_topology: 'parallel',
          battery_voltage_v: simVoltage,
          branch_resistances_ohm: simBranchResistances,
          equivalentResistanceOhm: Number(circuitMetrics.equivalentResistanceOhm.toFixed(2)),
          branchCurrentsA: circuitMetrics.branches.map((b) => Number(b.currentA.toFixed(2))),
          totalCurrentA: Number(circuitMetrics.currentA.toFixed(2)),
          totalPowerW: Number(circuitMetrics.powerW.toFixed(2)),
          switch_closed: simSwitchClosed,
          bulbOn: circuitMetrics.bulbOn,
        };
      }
      return {
        diagram_type: 'electric_circuit',
        circuit_topology: 'series',
        battery_voltage_v: simVoltage,
        total_resistance_ohm: simResistance,
        switch_closed: simSwitchClosed,
        currentA: Number(circuitMetrics.currentA.toFixed(2)),
        powerW: Number(circuitMetrics.powerW.toFixed(2)),
        bulbOn: circuitMetrics.bulbOn,
      };
    }
    return {
      diagram_type: 'projectile',
      initial_velocity_mps: simVelocity,
      angle_degrees: simAngle,
      height_m: simHeight,
      timeOfFlightS: Number(projectileMetrics.timeOfFlightS.toFixed(2)),
      maxHeightM: Number(projectileMetrics.maxHeightM.toFixed(2)),
      rangeM: Number(projectileMetrics.rangeM.toFixed(2)),
      impactSpeedMs: Number(projectileMetrics.impactSpeedMs.toFixed(2)),
    };
  }, [
    activeArchetype,
    simAngle,
    simMass,
    simFriction,
    simAssumedFrictionless,
    simLength,
    simVelocity,
    simHeight,
    simVoltage,
    simResistance,
    simBranchResistances,
    simSwitchClosed,
    isParallelCircuit,
    inclineMetrics,
    pendulumMetrics,
    projectileMetrics,
    circuitMetrics,
  ]);

  const handleSubmitTeachBack = async () => {
    if (explanationText.trim().length < 3) {
      setGradeError('Please write a short explanation before checking your understanding.');
      return;
    }
    setGrading(true);
    setGradeError('');

    try {
      const response = await fetch('/api/teach-back', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          diagramType: activeArchetype,
          confirmedParameters: confirmedParams ?? currentOutcomePayload,
          simulationOutcome: currentOutcomePayload,
          rubricPrinciples: extraction?.rubric_principles ?? [],
          studentExplanation: explanationText.trim(),
          language,
        }),
      });
      const payload = (await response.json()) as TeachBackResponse & { error?: string };
      if (!response.ok) {
        throw new Error(
          payload.error ||
            (activeArchetype === 'electric_circuit'
              ? circuitCopy.teachBackFailed
              : 'Could not grade your explanation.')
        );
      }
      setTeachBackResult(payload);
      setScreen('understandingCheck');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setGradeError(
        err instanceof Error
          ? err.message
          : activeArchetype === 'electric_circuit'
            ? circuitCopy.teachBackFailed
            : 'Could not submit explanation.'
      );
    } finally {
      setGrading(false);
    }
  };

  const handleTryAnotherDiagram = () => {
    setScreen('start');
    setExtraction(null);
    setImageDataUrl(null);
    setConfirmedParams(null);
    setAssumedFrictionless(false);
    setAssumedUnitMass(false);
    setAssumedGroundLevel(false);
    setSimAssumedFrictionless(false);
    setSimAssumedUnitMass(false);
    setSimAssumedGroundLevel(false);
    setTeachBackResult(null);
    setExplanationText('');
    setTeachBackMode('type');
    setVoiceBlockReason(null);
    resetVoiceRecording();
    resetPredictionState();
    setExtractError('');
    setGradeError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const observedSummary =
    activeArchetype === 'inclined_plane'
      ? inclineMetrics.isSliding
        ? `Sliding down at ${inclineMetrics.accelMs2.toFixed(2)} m/s²`
        : `Stationary (static friction balances ${inclineMetrics.parallelN.toFixed(1)} N down-slope)`
      : activeArchetype === 'simple_pendulum'
        ? `Oscillating with period T = ${pendulumMetrics.periodS.toFixed(2)} s · peak speed ${pendulumMetrics.maxSpeedMs.toFixed(2)} m/s`
        : activeArchetype === 'electric_circuit'
          ? isParallelCircuit
            ? `I = ${circuitMetrics.currentA.toFixed(2)} A (${circuitMetrics.branches.map((b, i) => `I${['₁', '₂', '₃', '₄', '₅'][i] ?? (i + 1)} = ${b.currentA.toFixed(2)} A`).join(', ')}) · R_eq = ${circuitMetrics.equivalentResistanceOhm.toFixed(2)} Ω · P = ${circuitMetrics.powerW.toFixed(2)} W`
            : `I = ${circuitMetrics.currentA.toFixed(2)} A · P = ${circuitMetrics.powerW.toFixed(2)} W · ${circuitCopy.bulbStateLabel} ${circuitMetrics.bulbOn ? circuitCopy.bulbOn : circuitCopy.bulbOff} · ${circuitCopy.switchStateLabel} ${simSwitchClosed ? circuitCopy.switchClosed : circuitCopy.switchOpen}`
          : `Flight time ${projectileMetrics.timeOfFlightS.toFixed(2)} s · peak ${projectileMetrics.maxHeightM.toFixed(1)} m · range ${projectileMetrics.rangeM.toFixed(1)} m`;

  const isOutcomeRevealed = Boolean(prediction && hasPlayedOnce);
  const predictionCopy = useMemo(() => getPredictionCopy(lang), [lang]);
  const activePredictionBundle = confirmedParams
    ? getPredictionBundle(confirmedParams, lang)
    : predictionCopy.archetypes[activeArchetype];
  const confirmedParamReadouts = useMemo(
    () => (confirmedParams ? getConfirmedParamReadouts(confirmedParams, lang) : []),
    [confirmedParams, lang]
  );
  const paramsChanged = useMemo(
    () =>
      confirmedParams
        ? haveParamsChangedSincePrediction(confirmedParams, {
            angle: simAngle,
            mass: simMass,
            friction: simFriction,
            assumedFrictionless: simAssumedFrictionless,
            length: simLength,
            velocity: simVelocity,
            height: simHeight,
            voltage: simVoltage,
            resistance: simResistance,
            branchResistances: isParallelCircuit ? simBranchResistances : undefined,
            switchClosed: simSwitchClosed,
          })
        : false,
    [
      confirmedParams,
      simAngle,
      simMass,
      simFriction,
      simAssumedFrictionless,
      simLength,
      simVelocity,
      simHeight,
      simVoltage,
      simResistance,
      simBranchResistances,
      isParallelCircuit,
      simSwitchClosed,
    ]
  );
  const predictionVerdict = useMemo(
    () =>
      confirmedParams && prediction && hasPlayedOnce
        ? buildPredictionVerdict(confirmedParams, prediction, lang)
        : '',
    [confirmedParams, prediction, hasPlayedOnce, lang]
  );

  const liveReadouts =
    activeArchetype === 'inclined_plane'
      ? [
          { label: 'mg sin θ', value: `${inclineMetrics.parallelN.toFixed(1)} N` },
          { label: 'Normal N', value: `${inclineMetrics.normalN.toFixed(1)} N` },
          { label: 'Friction', value: `${inclineMetrics.frictionN.toFixed(1)} N` },
          { label: 'Acceleration', value: `${inclineMetrics.accelMs2.toFixed(2)} m/s²` },
        ]
      : activeArchetype === 'simple_pendulum'
        ? [
            { label: 'Period T', value: `${pendulumMetrics.periodS.toFixed(2)} s` },
            { label: 'Peak speed', value: `${pendulumMetrics.maxSpeedMs.toFixed(2)} m/s` },
            { label: 'Max tension', value: `${pendulumMetrics.maxTensionN.toFixed(1)} N` },
            { label: 'Drop height', value: `${pendulumMetrics.releaseHeightM.toFixed(2)} m` },
          ]
        : activeArchetype === 'electric_circuit'
          ? isParallelCircuit
            ? [
                {
                  label: circuitCopy.totalCurrentLabel,
                  value: `${circuitMetrics.currentA.toFixed(2)} A`,
                },
                {
                  label: circuitCopy.branchCurrentsLabel,
                  value: `${circuitMetrics.branches.map((b) => b.currentA.toFixed(2)).join(' / ')} A`,
                },
                {
                  label: circuitCopy.eqResistanceLabel,
                  value: `${circuitMetrics.equivalentResistanceOhm.toFixed(2)} Ω`,
                },
                {
                  label: circuitCopy.powerLabel,
                  value: `${circuitMetrics.powerW.toFixed(2)} W`,
                },
              ]
            : [
                { label: circuitCopy.currentLabel, value: `${circuitMetrics.currentA.toFixed(2)} A` },
                { label: circuitCopy.powerLabel, value: `${circuitMetrics.powerW.toFixed(2)} W` },
                {
                  label: circuitCopy.bulbStateLabel,
                  value: circuitMetrics.bulbOn ? circuitCopy.bulbOn : circuitCopy.bulbOff,
                },
                {
                  label: circuitCopy.switchStateLabel,
                  value: simSwitchClosed ? circuitCopy.switchClosed : circuitCopy.switchOpen,
                },
              ]
          : [
              { label: 'Flight time', value: `${projectileMetrics.timeOfFlightS.toFixed(2)} s` },
              { label: 'Max height', value: `${projectileMetrics.maxHeightM.toFixed(1)} m` },
              { label: 'Range R', value: `${projectileMetrics.rangeM.toFixed(1)} m` },
              { label: 'Impact speed', value: `${projectileMetrics.impactSpeedMs.toFixed(1)} m/s` },
            ];

  return (
    <div className="min-h-screen text-ink">
      {/* Top Bar Contract: 3 clean zones */}
      <header className="sticky top-0 z-40 border-b border-rule/80 bg-paper/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-5 sm:px-8">
          <button
            type="button"
            onClick={onBackToLanding}
            className="font-display text-xl font-bold tracking-tight text-ink whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-copper"
          >
            KalaKriti
          </button>

          {/* 5-step progress breadcrumb (clean unboxed text) */}
          <nav className="hidden items-center gap-5 text-xs font-medium md:flex" aria-label="Session steps">
            {STEP_LIST.map((step, idx) => {
              const isCurrent = idx === currentStepIndex;
              const isPast = idx < currentStepIndex;
              const canJump =
                step.id === 'start' ||
                (step.id === 'verify' && extraction !== null) ||
                (step.id === 'simulate' && confirmedParams !== null) ||
                (step.id === 'teachBack' && confirmedParams !== null) ||
                (step.id === 'understandingCheck' && teachBackResult !== null);

              return (
                <button
                  key={step.id}
                  type="button"
                  disabled={!canJump}
                  onClick={() => canJump && setScreen(step.id)}
                  className={`whitespace-nowrap shrink-0 transition-colors ${
                    isCurrent
                      ? 'font-semibold text-copper underline decoration-copper underline-offset-4'
                      : isPast
                        ? 'text-vector hover:text-ink cursor-pointer'
                        : canJump
                          ? 'text-ink-soft hover:text-ink cursor-pointer'
                          : 'text-ink-muted/60 cursor-default'
                  }`}
                >
                  {step.num}. {step.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-rule bg-paper-card px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:border-rule-strong whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-copper"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to overview
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] px-5 py-8 sm:px-8 sm:py-12">
        {/* Mobile step indicator */}
        <p className="mb-4 text-xs font-medium text-ink-muted md:hidden">
          Step {currentStepIndex + 1} of 5 · {STEP_LIST[currentStepIndex]?.label}
        </p>

        {/* STEP 1 — START: UPLOAD OR CHOOSE SAMPLE */}
        {screen === 'start' && (
          <section className="space-y-10">
            <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-7">
                <p className="text-xs font-medium text-copper">Step 1 of 5 · Upload Diagram</p>
                <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl [text-wrap:balance]">
                  Upload a hand-drawn physics diagram
                </h1>
                <p className="mt-3 max-w-xl text-base leading-relaxed text-ink-soft">
                  Gemini reads your labeled values from mechanics and series electric circuit sketches without guessing
                  missing numbers. Then you verify, predict, run a live simulation, and teach the physics back in your
                  language.
                </p>

                {/* Language selector */}
                <div className="mt-6">
                  <span className="mb-2 block text-xs font-semibold text-ink">
                    Explanation &amp; feedback language
                  </span>
                  <div
                    className="inline-grid grid-cols-3 gap-1 rounded-lg border border-rule bg-paper-card p-1"
                    role="group"
                    aria-label="Explanation language"
                  >
                    {(['English', 'Hindi', 'Marathi'] as const).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => onLangChange(OPTION_TO_LANG[opt])}
                        aria-pressed={language === opt}
                        className={`min-h-10 rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-copper ${
                          language === opt ? 'bg-vector text-paper-card' : 'text-ink-soft hover:text-ink'
                        }`}
                      >
                        {opt === 'English' ? 'English' : opt === 'Hindi' ? 'हिंदी' : 'मराठी'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Upload & Camera buttons */}
                <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleFileSelected}
                    className="hidden"
                  />
                  <input
                    ref={cameraInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleFileSelected}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={extracting}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-vector px-5 py-3 text-sm font-semibold text-paper-card transition-colors hover:bg-vector-dark disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-copper"
                  >
                    {extracting ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Upload className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>{extracting ? 'Reading diagram…' : 'Upload Diagram Photo'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={extracting}
                    onClick={() => cameraInputRef.current?.click()}
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-rule bg-paper-card px-5 py-3 text-sm font-semibold text-ink transition-colors hover:border-vector disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-copper"
                  >
                    <Camera className="h-4 w-4 text-vector" aria-hidden="true" />
                    <span>Capture with Camera</span>
                  </button>
                </div>

                {/* Privacy note */}
                <p className="mt-4 flex items-start gap-2 text-xs text-ink-muted">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-vector" aria-hidden="true" />
                  <span>
                    The image is sent to Google Gemini for structured extraction and is not stored by KalaKriti.
                  </span>
                </p>

                {extractError ? (
                  <div
                    role="alert"
                    className="mt-4 rounded-xl border border-copper bg-copper-tint px-4 py-3 text-xs font-medium text-copper-dark"
                  >
                    {extractError}
                  </div>
                ) : null}
              </div>

              {/* Right 5-step session loop summary */}
              <div className="rounded-xl border border-rule bg-paper-card p-6 lg:col-span-5">
                <p className="font-mono text-xs font-medium text-vector">How your session works · 5 quick steps</p>
                <ol className="mt-4 space-y-3 text-sm leading-relaxed text-ink-soft">
                  <li>
                    <span className="font-semibold text-ink">1. Read:</span> KalaKriti reads mechanics values (angles,
                    mass, length, velocity, friction) and electric circuit values (voltage, resistance, switch state)
                    without inventing missing numbers.
                  </li>
                  <li>
                    <span className="font-semibold text-ink">2. Verify:</span> You edit extracted numbers or explicitly
                    choose “Assume frictionless”.
                  </li>
                  <li>
                    <span className="font-semibold text-ink">3. Predict &amp; Simulate:</span> Make a prediction, then
                    press play to see the physics react live.
                  </li>
                  <li>
                    <span className="font-semibold text-ink">4. Teach Back:</span> Type or speak your reasoning in
                    English, हिंदी, or मराठी.
                  </li>
                  <li>
                    <span className="font-semibold text-ink">5. Understanding Check:</span> See 3-principle rubric
                    coverage, one misconception to fix, and a follow-up experiment.
                  </li>
                </ol>
              </div>
            </div>

            {/* Sample Diagrams */}
            <div className="border-t border-rule pt-8">
              <div className="mb-5">
                <h2 className="font-display text-xl font-bold text-ink">
                  Or start with a sample notebook diagram
                </h2>
                <p className="mt-1 text-sm text-ink-soft">
                  Each sample runs through the real Gemini vision extraction step so you can inspect how missing or
                  labeled values behave.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {SAMPLE_DIAGRAMS.map((spec) => (
                  <button
                    key={spec.id}
                    type="button"
                    disabled={extracting}
                    onClick={() => void handleSampleClick(spec)}
                    className="group flex flex-col overflow-hidden rounded-xl border border-rule bg-paper-card text-left transition-colors hover:border-vector disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-copper"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden border-b border-rule bg-[#fbf8f0]">
                      <img
                        src={svgToDataUri(buildSampleDiagramSvg(spec))}
                        alt={spec.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <p className="font-mono text-[11px] text-copper">{spec.tag}</p>
                        <h3 className="mt-1 font-display text-base font-bold text-ink group-hover:text-vector">
                          {spec.title}
                        </h3>
                        <p className="mt-1 font-mono text-xs text-ink-soft">{spec.subtitle}</p>
                      </div>
                      <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-vector">
                        <span>Analyze this sample</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* STEP 2 — VERIFY WHAT GEMINI READ */}
        {screen === 'verify' && extraction && (
          <section className="space-y-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-medium text-copper">{verifyCopy.stepKicker}</p>
                <h1 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">
                  {verifyCopy.heading}
                </h1>
              </div>
              <button
                type="button"
                onClick={handleTryAnotherDiagram}
                className="min-h-10 self-start text-xs font-semibold text-ink-soft underline underline-offset-4 hover:text-ink cursor-pointer"
              >
                {verifyCopy.uploadDifferent}
              </button>
            </div>

            {!verificationStatus.supported ? (
              <div className="rounded-xl border border-copper bg-copper-tint p-6">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-copper-dark" aria-hidden="true" />
                  <div className="space-y-2">
                    <h2 className="font-display text-lg font-bold text-ink">
                      {extraction.diagram_type === 'ambiguous'
                        ? verifyCopy.ambiguousTitle
                        : verifyCopy.unsupportedTitle}
                    </h2>
                    <p className="text-sm leading-relaxed text-ink-soft">
                      {extraction.explanation || verifyCopy.unsupportedFallback}
                    </p>
                    <button
                      type="button"
                      onClick={handleTryAnotherDiagram}
                      className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-paper-card hover:bg-copper cursor-pointer"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      {verifyCopy.chooseAnother}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
                {/* Left: Student diagram + Gemini explanation */}
                <div className="space-y-4 lg:col-span-5">
                  {imageDataUrl ? (
                    <div className="overflow-hidden rounded-xl border border-rule bg-paper-card">
                      <img
                        src={imageDataUrl}
                        alt="Uploaded physics diagram"
                        referrerPolicy="no-referrer"
                        className="block w-full object-contain max-h-72 bg-[#fbf8f0]"
                      />
                    </div>
                  ) : null}

                  <div className="rounded-xl border border-rule bg-paper-card p-5">
                    <p className="text-xs font-semibold text-vector">
                      {verifyCopy.geminiReadingPrefix} · {language} · {verifyCopy.confidenceLabel}{' '}
                      {Math.round(extraction.confidence * 100)}%
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-ink">
                      {extraction.explanation || extraction.confirmation_note}
                    </p>
                    {extraction.confirmation_note && extraction.explanation ? (
                      <p className="mt-3 border-t border-rule pt-3 text-xs text-ink-soft">
                        {extraction.confirmation_note}
                      </p>
                    ) : null}
                  </div>
                </div>

                {/* Right: Editable verification table */}
                <div className="rounded-xl border border-rule bg-paper-card p-5 sm:p-6 lg:col-span-7">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-rule text-xs text-ink-muted">
                          <th className="pb-3 pr-3 font-medium">{verifyCopy.paramCol}</th>
                          <th className="pb-3 px-3 font-medium">{verifyCopy.valueCol}</th>
                          <th className="pb-3 pl-3 font-medium">{verifyCopy.sourceCol}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-rule/70">
                        <tr>
                          <td className="py-3.5 pr-3 font-medium text-ink">{verifyCopy.diagramTypeRow}</td>
                          <td className="py-3.5 px-3 font-mono text-sm text-vector">
                            {getArchetypeLabel(
                              extraction.diagram_type as SupportedArchetype,
                              extraction.parameters.circuit_topology
                            )}
                          </td>
                          <td className="py-3.5 pl-3 text-xs text-ink-soft">
                            {verifyCopy.provenance.readFromDiagram}
                          </td>
                        </tr>

                        {/* Inclined Plane fields */}
                        {extraction.diagram_type === 'inclined_plane' && (() => {
                          const angleSrc = getFieldSourceDisplay({
                            rawSource: extraction.field_sources.angle_degrees,
                            extractedValue: extraction.parameters.angle_degrees,
                            inputValue: angleInput,
                            isValid: verificationStatus.angleValid,
                            invalidMessage: 'Needs valid angle (1–89°)',
                            lang,
                          });
                          const massSrc = getFieldSourceDisplay({
                            rawSource: extraction.field_sources.mass_kg,
                            extractedValue: extraction.parameters.mass_kg,
                            inputValue: massInput,
                            isValid: verificationStatus.massValid,
                            invalidMessage: 'Needs valid mass (0.1–500 kg)',
                            assumedLabel: assumedUnitMass ? verifyCopy.assumedUnitMassLabel : null,
                            lang,
                          });
                          const frictionSrc = getFieldSourceDisplay({
                            rawSource: extraction.field_sources.friction_coefficient,
                            extractedValue: extraction.parameters.friction_coefficient,
                            inputValue: frictionInput,
                            isValid: verificationStatus.frictionValid,
                            invalidMessage: 'Needs valid friction (0–2)',
                            assumedLabel: assumedFrictionless ? verifyCopy.assumedFrictionlessLabel : null,
                            lang,
                          });

                          return (
                            <>
                              <tr className={angleSrc.rowHighlighted ? 'bg-copper-tint/55' : ''}>
                                <td className="py-3.5 pr-3 font-medium text-ink">
                                  <label htmlFor="verify-angle">Angle (θ)</label>
                                </td>
                                <td className="py-3.5 px-3">
                                  <div className="flex items-center gap-1.5">
                                    <input
                                      id="verify-angle"
                                      type="number"
                                      min={1}
                                      max={89}
                                      step="any"
                                      value={angleInput}
                                      onChange={(e) => setAngleInput(e.target.value)}
                                      placeholder={verifyCopy.placeholderNotWritten}
                                      className="min-h-10 w-28 rounded-md border border-rule bg-white px-3 py-1.5 font-mono text-sm tabular-nums text-ink focus-visible:outline-2 focus-visible:outline-vector"
                                    />
                                    <span className="font-mono text-xs text-ink-muted">°</span>
                                  </div>
                                </td>
                                <td className="py-3.5 pl-3 text-xs">
                                  <span className={sourceToneClass(angleSrc.tone)}>{angleSrc.label}</span>
                                </td>
                              </tr>

                              <tr className={massSrc.rowHighlighted ? 'bg-copper-tint/55' : ''}>
                                <td className="py-3.5 pr-3 font-medium text-ink">
                                  <label htmlFor="verify-mass">Mass (m)</label>
                                </td>
                                <td className="py-3.5 px-3">
                                  <div className="space-y-2">
                                    <div className="flex items-center gap-1.5">
                                      <input
                                        id="verify-mass"
                                        type="number"
                                        min={0.1}
                                        max={500}
                                        step="any"
                                        disabled={assumedUnitMass}
                                        value={assumedUnitMass ? '1' : massInput}
                                        onChange={(e) => {
                                          setAssumedUnitMass(false);
                                          setMassInput(e.target.value);
                                        }}
                                        placeholder={verifyCopy.placeholderNotWritten}
                                        className="min-h-10 w-28 rounded-md border border-rule bg-white px-3 py-1.5 font-mono text-sm tabular-nums text-ink focus-visible:outline-2 focus-visible:outline-vector disabled:bg-paper disabled:text-ink-muted"
                                      />
                                      <span className="font-mono text-xs text-ink-muted">kg</span>
                                    </div>
                                    <label className="flex min-h-9 cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                                      <input
                                        type="checkbox"
                                        checked={assumedUnitMass}
                                        onChange={(e) => setAssumedUnitMass(e.target.checked)}
                                        className="h-4 w-4 accent-vector"
                                      />
                                      <span>Assume unit mass (m = 1 kg)</span>
                                    </label>
                                  </div>
                                </td>
                                <td className="py-3.5 pl-3 text-xs">
                                  <span className={sourceToneClass(massSrc.tone)}>{massSrc.label}</span>
                                </td>
                              </tr>

                              <tr className={frictionSrc.rowHighlighted ? 'bg-copper-tint/55' : ''}>
                                <td className="py-3.5 pr-3 font-medium text-ink">
                                  <label htmlFor="verify-friction">Friction coefficient (μ)</label>
                                </td>
                                <td className="py-3.5 px-3">
                                  <div className="space-y-2">
                                    <input
                                      id="verify-friction"
                                      type="number"
                                      min={0}
                                      max={2}
                                      step="0.01"
                                      disabled={assumedFrictionless}
                                      value={assumedFrictionless ? '0' : frictionInput}
                                      onChange={(e) => {
                                        setAssumedFrictionless(false);
                                        setFrictionInput(e.target.value);
                                      }}
                                      placeholder={verifyCopy.placeholderNotWritten}
                                      className="min-h-10 w-28 rounded-md border border-rule bg-white px-3 py-1.5 font-mono text-sm tabular-nums text-ink focus-visible:outline-2 focus-visible:outline-vector disabled:bg-paper disabled:text-ink-muted"
                                    />
                                    <label className="flex min-h-9 cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                                      <input
                                        type="checkbox"
                                        checked={assumedFrictionless}
                                        onChange={(e) => setAssumedFrictionless(e.target.checked)}
                                        className="h-4 w-4 accent-vector"
                                      />
                                      <span>Assume frictionless (μ = 0)</span>
                                    </label>
                                  </div>
                                </td>
                                <td className="py-3.5 pl-3 text-xs">
                                  <span className={sourceToneClass(frictionSrc.tone)}>{frictionSrc.label}</span>
                                </td>
                              </tr>
                            </>
                          );
                        })()}

                        {/* Simple Pendulum fields */}
                        {extraction.diagram_type === 'simple_pendulum' && (() => {
                          const lengthSrc = getFieldSourceDisplay({
                            rawSource: extraction.field_sources.length_m,
                            extractedValue: extraction.parameters.length_m,
                            inputValue: lengthInput,
                            isValid: verificationStatus.lengthValid,
                            invalidMessage: 'Needs length (0.2–50 m)',
                            lang,
                          });
                          const angleSrc = getFieldSourceDisplay({
                            rawSource: extraction.field_sources.angle_degrees,
                            extractedValue: extraction.parameters.angle_degrees,
                            inputValue: angleInput,
                            isValid: verificationStatus.angleValid,
                            invalidMessage: 'Needs angle (1–89°)',
                            lang,
                          });
                          const massSrc = getFieldSourceDisplay({
                            rawSource: extraction.field_sources.mass_kg,
                            extractedValue: extraction.parameters.mass_kg,
                            inputValue: massInput,
                            isValid: verificationStatus.massValid,
                            invalidMessage: 'Needs valid mass (0.1–500 kg)',
                            assumedLabel: assumedUnitMass ? verifyCopy.assumedUnitMassLabel : null,
                            lang,
                          });

                          return (
                            <>
                              <tr className={lengthSrc.rowHighlighted ? 'bg-copper-tint/55' : ''}>
                                <td className="py-3.5 pr-3 font-medium text-ink">
                                  <label htmlFor="verify-length">String length (L)</label>
                                </td>
                                <td className="py-3.5 px-3">
                                  <div className="flex items-center gap-1.5">
                                    <input
                                      id="verify-length"
                                      type="number"
                                      min={0.2}
                                      max={50}
                                      step="0.1"
                                      value={lengthInput}
                                      onChange={(e) => setLengthInput(e.target.value)}
                                      placeholder={verifyCopy.placeholderNotWritten}
                                      className="min-h-10 w-28 rounded-md border border-rule bg-white px-3 py-1.5 font-mono text-sm tabular-nums text-ink focus-visible:outline-2 focus-visible:outline-vector"
                                    />
                                    <span className="font-mono text-xs text-ink-muted">m</span>
                                  </div>
                                </td>
                                <td className="py-3.5 pl-3 text-xs">
                                  <span className={sourceToneClass(lengthSrc.tone)}>{lengthSrc.label}</span>
                                </td>
                              </tr>

                              <tr className={angleSrc.rowHighlighted ? 'bg-copper-tint/55' : ''}>
                                <td className="py-3.5 pr-3 font-medium text-ink">
                                  <label htmlFor="verify-pend-angle">Release angle (θ₀)</label>
                                </td>
                                <td className="py-3.5 px-3">
                                  <div className="flex items-center gap-1.5">
                                    <input
                                      id="verify-pend-angle"
                                      type="number"
                                      min={1}
                                      max={89}
                                      step="1"
                                      value={angleInput}
                                      onChange={(e) => setAngleInput(e.target.value)}
                                      placeholder={verifyCopy.placeholderNotWritten}
                                      className="min-h-10 w-28 rounded-md border border-rule bg-white px-3 py-1.5 font-mono text-sm tabular-nums text-ink focus-visible:outline-2 focus-visible:outline-vector"
                                    />
                                    <span className="font-mono text-xs text-ink-muted">°</span>
                                  </div>
                                </td>
                                <td className="py-3.5 pl-3 text-xs">
                                  <span className={sourceToneClass(angleSrc.tone)}>{angleSrc.label}</span>
                                </td>
                              </tr>

                              <tr className={massSrc.rowHighlighted ? 'bg-copper-tint/55' : ''}>
                                <td className="py-3.5 pr-3 font-medium text-ink">
                                  <label htmlFor="verify-pend-mass">Bob mass (m)</label>
                                </td>
                                <td className="py-3.5 px-3">
                                  <div className="space-y-2">
                                    <div className="flex items-center gap-1.5">
                                      <input
                                        id="verify-pend-mass"
                                        type="number"
                                        min={0.1}
                                        max={500}
                                        step="0.1"
                                        disabled={assumedUnitMass}
                                        value={assumedUnitMass ? '1' : massInput}
                                        onChange={(e) => {
                                          setAssumedUnitMass(false);
                                          setMassInput(e.target.value);
                                        }}
                                        placeholder={verifyCopy.placeholderNotWritten}
                                        className="min-h-10 w-28 rounded-md border border-rule bg-white px-3 py-1.5 font-mono text-sm tabular-nums text-ink focus-visible:outline-2 focus-visible:outline-vector disabled:bg-paper disabled:text-ink-muted"
                                      />
                                      <span className="font-mono text-xs text-ink-muted">kg</span>
                                    </div>
                                    <label className="flex min-h-9 cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                                      <input
                                        type="checkbox"
                                        checked={assumedUnitMass}
                                        onChange={(e) => setAssumedUnitMass(e.target.checked)}
                                        className="h-4 w-4 accent-vector"
                                      />
                                      <span>Assume unit mass (m = 1 kg)</span>
                                    </label>
                                  </div>
                                </td>
                                <td className="py-3.5 pl-3 text-xs">
                                  <span className={sourceToneClass(massSrc.tone)}>{massSrc.label}</span>
                                </td>
                              </tr>
                            </>
                          );
                        })()}

                        {/* Projectile Motion fields */}
                        {extraction.diagram_type === 'projectile' && (() => {
                          const velocitySrc = getFieldSourceDisplay({
                            rawSource: extraction.field_sources.initial_velocity_mps,
                            extractedValue: extraction.parameters.initial_velocity_mps,
                            inputValue: velocityInput,
                            isValid: verificationStatus.velocityValid,
                            invalidMessage: 'Needs speed (1–200 m/s)',
                            lang,
                          });
                          const angleSrc = getFieldSourceDisplay({
                            rawSource: extraction.field_sources.angle_degrees,
                            extractedValue: extraction.parameters.angle_degrees,
                            inputValue: angleInput,
                            isValid: verificationStatus.angleValid,
                            invalidMessage: 'Needs angle (1–89°)',
                            lang,
                          });
                          const heightSrc = getFieldSourceDisplay({
                            rawSource: extraction.field_sources.height_m,
                            extractedValue: extraction.parameters.height_m,
                            inputValue: heightInput,
                            isValid: verificationStatus.heightValid,
                            invalidMessage: 'Needs valid height (0–200 m)',
                            assumedLabel: assumedGroundLevel ? verifyCopy.assumedGroundLevelLabel : null,
                            lang,
                          });

                          return (
                            <>
                              <tr className={velocitySrc.rowHighlighted ? 'bg-copper-tint/55' : ''}>
                                <td className="py-3.5 pr-3 font-medium text-ink">
                                  <label htmlFor="verify-vel">Launch speed (v₀)</label>
                                </td>
                                <td className="py-3.5 px-3">
                                  <div className="flex items-center gap-1.5">
                                    <input
                                      id="verify-vel"
                                      type="number"
                                      min={1}
                                      max={200}
                                      step="0.5"
                                      value={velocityInput}
                                      onChange={(e) => setVelocityInput(e.target.value)}
                                      placeholder={verifyCopy.placeholderNotWritten}
                                      className="min-h-10 w-28 rounded-md border border-rule bg-white px-3 py-1.5 font-mono text-sm tabular-nums text-ink focus-visible:outline-2 focus-visible:outline-vector"
                                    />
                                    <span className="font-mono text-xs text-ink-muted">m/s</span>
                                  </div>
                                </td>
                                <td className="py-3.5 pl-3 text-xs">
                                  <span className={sourceToneClass(velocitySrc.tone)}>{velocitySrc.label}</span>
                                </td>
                              </tr>

                              <tr className={angleSrc.rowHighlighted ? 'bg-copper-tint/55' : ''}>
                                <td className="py-3.5 pr-3 font-medium text-ink">
                                  <label htmlFor="verify-proj-angle">Launch angle (θ)</label>
                                </td>
                                <td className="py-3.5 px-3">
                                  <div className="flex items-center gap-1.5">
                                    <input
                                      id="verify-proj-angle"
                                      type="number"
                                      min={1}
                                      max={89}
                                      step="1"
                                      value={angleInput}
                                      onChange={(e) => setAngleInput(e.target.value)}
                                      placeholder={verifyCopy.placeholderNotWritten}
                                      className="min-h-10 w-28 rounded-md border border-rule bg-white px-3 py-1.5 font-mono text-sm tabular-nums text-ink focus-visible:outline-2 focus-visible:outline-vector"
                                    />
                                    <span className="font-mono text-xs text-ink-muted">°</span>
                                  </div>
                                </td>
                                <td className="py-3.5 pl-3 text-xs">
                                  <span className={sourceToneClass(angleSrc.tone)}>{angleSrc.label}</span>
                                </td>
                              </tr>

                              <tr className={heightSrc.rowHighlighted ? 'bg-copper-tint/55' : ''}>
                                <td className="py-3.5 pr-3 font-medium text-ink">
                                  <label htmlFor="verify-height">Release height (h)</label>
                                </td>
                                <td className="py-3.5 px-3">
                                  <div className="space-y-2">
                                    <div className="flex items-center gap-1.5">
                                      <input
                                        id="verify-height"
                                        type="number"
                                        min={0}
                                        max={200}
                                        step="0.5"
                                        disabled={assumedGroundLevel}
                                        value={assumedGroundLevel ? '0' : heightInput}
                                        onChange={(e) => {
                                          setAssumedGroundLevel(false);
                                          setHeightInput(e.target.value);
                                        }}
                                        placeholder={verifyCopy.placeholderNotWritten}
                                        className="min-h-10 w-28 rounded-md border border-rule bg-white px-3 py-1.5 font-mono text-sm tabular-nums text-ink focus-visible:outline-2 focus-visible:outline-vector disabled:bg-paper disabled:text-ink-muted"
                                      />
                                      <span className="font-mono text-xs text-ink-muted">m</span>
                                    </div>
                                    <label className="flex min-h-9 cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                                      <input
                                        type="checkbox"
                                        checked={assumedGroundLevel}
                                        onChange={(e) => setAssumedGroundLevel(e.target.checked)}
                                        className="h-4 w-4 accent-vector"
                                      />
                                      <span>Assume ground level (h = 0)</span>
                                    </label>
                                  </div>
                                </td>
                                <td className="py-3.5 pl-3 text-xs">
                                  <span className={sourceToneClass(heightSrc.tone)}>{heightSrc.label}</span>
                                </td>
                              </tr>
                            </>
                          );
                        })()}

                        {/* Electric Circuit fields */}
                        {extraction.diagram_type === 'electric_circuit' && (() => {
                          const isParallelExtraction =
                            extraction.parameters.circuit_topology === 'parallel';
                          const voltageSrc = getFieldSourceDisplay({
                            rawSource: extraction.field_sources.battery_voltage_v,
                            extractedValue: extraction.parameters.battery_voltage_v,
                            inputValue: voltageInput,
                            isValid: verificationStatus.voltageValid,
                            invalidMessage: verifyCopy.invalidVoltage,
                            lang,
                          });
                          const resistanceSrc = getFieldSourceDisplay({
                            rawSource: extraction.field_sources.total_resistance_ohm,
                            extractedValue: extraction.parameters.total_resistance_ohm,
                            inputValue: resistanceInput,
                            isValid: verificationStatus.resistanceValid,
                            invalidMessage: verifyCopy.invalidResistance,
                            lang,
                          });
                          const switchSrc = getSwitchSourceDisplay({
                            rawSource: extraction.field_sources.switch_closed,
                            extractedValue: extraction.parameters.switch_closed,
                            currentValue: switchClosedInput,
                            lang,
                          });

                          return (
                            <>
                              <tr className={voltageSrc.rowHighlighted ? 'bg-copper-tint/55' : ''}>
                                <td className="py-3.5 pr-3 font-medium text-ink">
                                  <label htmlFor="verify-voltage">{verifyCopy.voltageLabel}</label>
                                </td>
                                <td className="py-3.5 px-3">
                                  <div className="flex items-center gap-1.5">
                                    <input
                                      id="verify-voltage"
                                      type="number"
                                      min={0.01}
                                      max={24}
                                      step="any"
                                      value={voltageInput}
                                      onChange={(e) => setVoltageInput(e.target.value)}
                                      placeholder={verifyCopy.placeholderNotWritten}
                                      className="min-h-10 w-28 rounded-md border border-rule bg-white px-3 py-1.5 font-mono text-sm tabular-nums text-ink focus-visible:outline-2 focus-visible:outline-vector"
                                    />
                                    <span className="font-mono text-xs text-ink-muted">V</span>
                                  </div>
                                </td>
                                <td className="py-3.5 pl-3 text-xs">
                                  <span className={sourceToneClass(voltageSrc.tone)}>{voltageSrc.label}</span>
                                </td>
                              </tr>

                              {isParallelExtraction ? (
                                <>
                                  {branchResistanceInputs.map((inputVal, idx) => {
                                    const branchSrc = getFieldSourceDisplay({
                                      rawSource:
                                        extraction.field_sources.branch_resistances_ohm[idx] ?? 'missing',
                                      extractedValue:
                                        extraction.parameters.branch_resistances_ohm[idx] ?? null,
                                      inputValue: inputVal,
                                      isValid: verificationStatus.branchResistancesValid[idx] ?? false,
                                      invalidMessage: verifyCopy.invalidResistance,
                                      lang,
                                    });
                                    const inputId = `verify-branch-resistance-${idx + 1}`;
                                    return (
                                      <tr
                                        key={inputId}
                                        className={branchSrc.rowHighlighted ? 'bg-copper-tint/55' : ''}
                                      >
                                        <td className="py-3.5 pr-3 font-medium text-ink">
                                          <label htmlFor={inputId}>
                                            {verifyCopy.branchResistanceLabel(idx + 1)}
                                          </label>
                                        </td>
                                        <td className="py-3.5 px-3">
                                          <div className="flex items-center gap-1.5">
                                            <input
                                              id={inputId}
                                              type="number"
                                              min={0.1}
                                              max={1000}
                                              step="any"
                                              value={inputVal}
                                              onChange={(e) => {
                                                const nextVal = e.target.value;
                                                setBranchResistanceInputs((prev) =>
                                                  prev.map((v, i) => (i === idx ? nextVal : v))
                                                );
                                              }}
                                              placeholder={verifyCopy.placeholderNotWritten}
                                              className="min-h-10 w-28 rounded-md border border-rule bg-white px-3 py-1.5 font-mono text-sm tabular-nums text-ink focus-visible:outline-2 focus-visible:outline-vector"
                                            />
                                            <span className="font-mono text-xs text-ink-muted">Ω</span>
                                          </div>
                                        </td>
                                        <td className="py-3.5 pl-3 text-xs">
                                          <span className={sourceToneClass(branchSrc.tone)}>
                                            {branchSrc.label}
                                          </span>
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </>
                              ) : (
                                <tr className={resistanceSrc.rowHighlighted ? 'bg-copper-tint/55' : ''}>
                                  <td className="py-3.5 pr-3 font-medium text-ink">
                                    <label htmlFor="verify-resistance">{verifyCopy.resistanceLabel}</label>
                                  </td>
                                  <td className="py-3.5 px-3">
                                    <div className="flex items-center gap-1.5">
                                      <input
                                        id="verify-resistance"
                                        type="number"
                                        min={0.1}
                                        max={1000}
                                        step="any"
                                        value={resistanceInput}
                                        onChange={(e) => setResistanceInput(e.target.value)}
                                        placeholder={verifyCopy.placeholderNotWritten}
                                        className="min-h-10 w-28 rounded-md border border-rule bg-white px-3 py-1.5 font-mono text-sm tabular-nums text-ink focus-visible:outline-2 focus-visible:outline-vector"
                                      />
                                      <span className="font-mono text-xs text-ink-muted">Ω</span>
                                    </div>
                                  </td>
                                  <td className="py-3.5 pl-3 text-xs">
                                    <span className={sourceToneClass(resistanceSrc.tone)}>{resistanceSrc.label}</span>
                                  </td>
                                </tr>
                              )}

                              <tr className={switchSrc.rowHighlighted ? 'bg-copper-tint/55' : ''}>
                                <td className="py-3.5 pr-3 font-medium text-ink">
                                  <span>{verifyCopy.switchLabel}</span>
                                </td>
                                <td className="py-3.5 px-3">
                                  <div
                                    className="inline-grid grid-cols-2 gap-1 rounded-lg border border-rule bg-paper p-1"
                                    role="group"
                                    aria-label={verifyCopy.switchLabel}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => setSwitchClosedInput(false)}
                                      aria-pressed={switchClosedInput === false}
                                      className={`min-h-9 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-copper ${
                                        switchClosedInput === false
                                          ? 'bg-vector text-paper-card'
                                          : 'text-ink-soft hover:text-ink'
                                      }`}
                                    >
                                      {verifyCopy.switchOpen}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setSwitchClosedInput(true)}
                                      aria-pressed={switchClosedInput === true}
                                      className={`min-h-9 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-copper ${
                                        switchClosedInput === true
                                          ? 'bg-vector text-paper-card'
                                          : 'text-ink-soft hover:text-ink'
                                      }`}
                                    >
                                      {verifyCopy.switchClosed}
                                    </button>
                                  </div>
                                </td>
                                <td className="py-3.5 pl-3 text-xs">
                                  <span className={sourceToneClass(switchSrc.tone)}>{switchSrc.label}</span>
                                </td>
                              </tr>
                            </>
                          );
                        })()}
                      </tbody>
                    </table>
                  </div>

                  <div className="mt-6 flex flex-col items-stretch justify-between gap-3 border-t border-rule pt-5 sm:flex-row sm:items-center">
                    <p className="text-xs text-ink-soft">
                      {verificationStatus.canProceed
                        ? verifyCopy.footerReady
                        : verifyCopy.footerBlocked}
                    </p>
                    <button
                      type="button"
                      disabled={!verificationStatus.canProceed}
                      onClick={handleConfirmValues}
                      className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-vector px-5 py-2.5 text-sm font-semibold text-paper-card transition-colors hover:bg-vector-dark disabled:cursor-not-allowed disabled:bg-ink-muted/50 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-copper"
                    >
                      <span>{verifyCopy.confirmButton}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* STEP 3 — PREDICT AND SIMULATE */}
        {screen === 'simulate' && confirmedParams && (
          <section className="space-y-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-medium text-vector">
                  Step 3 of 5 · Predict &amp; Simulate · {activeArchetypeLabel}
                </p>
                <h1 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">
                  Predict first, then explore the forces
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-3 self-start sm:self-end">
                {activeArchetype === 'inclined_plane' && simAssumedFrictionless ? (
                  <div className="inline-flex items-center gap-2 rounded-lg border border-copper bg-copper-tint px-3.5 py-2 text-xs font-semibold text-copper-dark">
                    <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Friction assumed to be 0</span>
                  </div>
                ) : null}
                {(activeArchetype === 'inclined_plane' || activeArchetype === 'simple_pendulum') &&
                simAssumedUnitMass ? (
                  <div className="inline-flex items-center gap-2 rounded-lg border border-copper bg-copper-tint px-3.5 py-2 text-xs font-semibold text-copper-dark">
                    <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Mass assumed to be 1 kg</span>
                  </div>
                ) : null}
                {activeArchetype === 'projectile' && simAssumedGroundLevel ? (
                  <div className="inline-flex items-center gap-2 rounded-lg border border-copper bg-copper-tint px-3.5 py-2 text-xs font-semibold text-copper-dark">
                    <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Height assumed to be 0 m</span>
                  </div>
                ) : null}
                <button
                  type="button"
                  onClick={handleTryAnotherDiagram}
                  className="min-h-10 text-xs font-semibold text-ink-soft underline underline-offset-4 hover:text-ink whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Try another diagram
                </button>
              </div>
            </div>

            {/* Mandatory Prediction Gate before Play */}
            <div className="rounded-xl border border-rule bg-paper-card p-5 sm:p-6">
              <div>
                <p className="font-mono text-xs font-medium text-copper">{predictionCopy.gateKicker}</p>
                <h2 className="mt-1 font-display text-lg font-bold text-ink">
                  {activePredictionBundle.question}
                </h2>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {activePredictionBundle.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={hasPlayedOnce}
                    onClick={() => setPrediction(opt.id)}
                    aria-pressed={prediction === opt.id}
                    className={`min-h-12 rounded-lg border px-4 py-2.5 text-left text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-copper ${
                      prediction === opt.id
                        ? 'border-vector bg-vector-tint text-ink'
                        : hasPlayedOnce
                          ? 'border-rule bg-paper text-ink-muted opacity-65'
                          : 'border-rule bg-paper text-ink-soft hover:border-vector hover:text-ink'
                    } ${hasPlayedOnce ? 'cursor-default' : 'cursor-pointer'}`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {isOutcomeRevealed && predictionVerdict ? (
                <div className="mt-4 border-t border-rule pt-3.5">
                  <p className="text-xs font-semibold leading-relaxed text-vector-dark">
                    {predictionVerdict}
                  </p>
                  {paramsChanged ? (
                    <p className="mt-1 text-xs font-medium text-copper-dark">
                      {predictionCopy.paramsChangedNote}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>

            {/* Live Simulation Stage + Controls */}
            <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-8">
                <div className="overflow-hidden rounded-xl border border-rule bg-paper-card">
                  {activeArchetype === 'electric_circuit' ? (
                    <CircuitCanvas
                      voltageV={simVoltage}
                      resistanceOhm={simResistance}
                      switchClosed={simSwitchClosed}
                      isPlaying={isPlaying}
                      revealOutcome={isOutcomeRevealed}
                      sketchMode={sketchMode}
                      lang={lang}
                      topology={isParallelCircuit ? 'parallel' : 'series'}
                      branchResistancesOhm={isParallelCircuit ? simBranchResistances : undefined}
                    />
                  ) : (
                    <MatterCanvas
                      archetype={ARCHETYPE_TO_CANVAS[activeArchetype]}
                      inclineParams={{
                        angleDeg: simAngle,
                        massKg: simMass,
                        muK: simAssumedFrictionless ? 0 : simFriction,
                      }}
                      pendulumParams={{
                        lengthM: simLength,
                        angleDeg: simAngle,
                        massKg: simMass,
                      }}
                      projectileParams={{
                        velocityMs: simVelocity,
                        angleDeg: simAngle,
                        heightM: simHeight,
                      }}
                      isPlaying={isPlaying}
                      showVectors={isOutcomeRevealed && showVectors}
                      revealOutcome={isOutcomeRevealed}
                      sketchMode={sketchMode}
                      resetToken={resetToken}
                    />
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule bg-paper-card px-5 py-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={!prediction}
                        onClick={handleTogglePlay}
                        className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-vector px-4 py-2 text-xs font-semibold text-paper-card transition-colors hover:bg-vector-dark disabled:cursor-not-allowed disabled:bg-ink-muted/50 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-copper"
                      >
                        {isPlaying ? (
                          <>
                            <Pause className="h-4 w-4" aria-hidden="true" />
                            <span>{predictionCopy.pauseLabel}</span>
                          </>
                        ) : (
                          <>
                            <Play className="h-4 w-4" aria-hidden="true" />
                            <span>
                              {prediction ? predictionCopy.playReadyLabel : predictionCopy.playPromptLabel}
                            </span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={handleResetSim}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-rule bg-paper px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:border-rule-strong whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{predictionCopy.resetLabel}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSketchMode((v) => !v)}
                        aria-pressed={sketchMode}
                        className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          sketchMode
                            ? 'border-copper bg-copper-tint text-copper-dark'
                            : 'border-rule bg-paper text-ink-soft hover:text-ink'
                        }`}
                      >
                        <PenTool className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Sketch</span>
                      </button>

                      {activeArchetype !== 'electric_circuit' ? (
                        <button
                          type="button"
                          disabled={!isOutcomeRevealed}
                          onClick={() => setShowVectors((v) => !v)}
                          aria-pressed={isOutcomeRevealed && showVectors}
                          className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer ${
                            isOutcomeRevealed && showVectors
                              ? 'border-vector bg-vector-tint text-vector-dark'
                              : 'border-rule bg-paper text-ink-soft hover:text-ink'
                          }`}
                        >
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Vectors</span>
                        </button>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isOutcomeRevealed && activeArchetype === 'inclined_plane' ? (
                        <span
                          className={`inline-flex items-center rounded-md border px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wide whitespace-nowrap shrink-0 ${
                            inclineMetrics.isSliding
                              ? 'border-copper/60 bg-copper-tint text-copper-dark'
                              : 'border-vector/60 bg-vector-tint text-vector-dark'
                          }`}
                        >
                          {inclineMetrics.isSliding ? 'SLIDING' : 'STATIC'}
                        </span>
                      ) : null}

                      {isOutcomeRevealed && activeArchetype === 'electric_circuit' ? (
                        <span
                          className={`inline-flex items-center rounded-md border px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wide whitespace-nowrap shrink-0 ${
                            !simSwitchClosed
                              ? 'border-copper/60 bg-copper-tint text-copper-dark'
                              : !isPlaying
                                ? 'border-rule-strong bg-paper text-ink-soft'
                                : 'border-vector/60 bg-vector-tint text-vector-dark'
                          }`}
                        >
                          {!simSwitchClosed
                            ? circuitCopy.statusSwitchOpen
                            : !isPlaying
                              ? circuitCopy.statusPaused
                              : circuitCopy.statusCurrentFlowing}
                        </span>
                      ) : null}

                      <button
                        type="button"
                        onClick={() => {
                          setIsPlaying(false);
                          setScreen('teachBack');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-paper-card transition-colors hover:bg-copper whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-copper"
                      >
                        <span>Teach It Back</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Deterministic tabular readouts: confirmed params before Play, live outcomes after Play */}
                  <div className="grid grid-cols-2 divide-x divide-y divide-rule border-t border-rule bg-paper sm:grid-cols-4 sm:divide-y-0">
                    {(isOutcomeRevealed ? liveReadouts : confirmedParamReadouts).map((r) => (
                      <div key={r.label} className="px-4 py-3">
                        <p className="text-[11px] font-medium text-ink-muted">{r.label}</p>
                        <p className="mt-0.5 font-mono text-sm font-medium tabular-nums text-ink">{r.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right: Confirmed parameters (locked before Play) / Live parameter sliders (after Play) */}
              <div className="rounded-xl border border-rule bg-paper-card p-5 space-y-5 lg:col-span-4">
                <div>
                  <h3 className="font-display text-base font-bold text-ink">
                    {isOutcomeRevealed ? 'Live parameters' : predictionCopy.confirmedParamsTitle}
                  </h3>
                  <p className="mt-1 text-xs text-ink-muted">
                    {isOutcomeRevealed
                      ? 'Adjust any slider to test your intuition — updates happen instantaneously as you explore.'
                      : predictionCopy.confirmedParamsHint}
                  </p>
                </div>

                {activeArchetype === 'inclined_plane' && confirmedParams.diagram_type === 'inclined_plane' && (() => {
                  const confirmedMu = confirmedParams.assumedFrictionless
                    ? 0
                    : confirmedParams.friction_coefficient;
                  return (
                    <div className="space-y-4">
                      <div>
                        <div className="flex items-center justify-between text-xs">
                          <label htmlFor="ws-angle" className="font-medium text-ink">
                            Slope angle (θ)
                          </label>
                          <span className="font-mono tabular-nums text-copper">{simAngle}°</span>
                        </div>
                        <input
                          id="ws-angle"
                          type="range"
                          disabled={!isOutcomeRevealed}
                          min={Math.min(5, confirmedParams.angle_degrees)}
                          max={Math.max(55, confirmedParams.angle_degrees)}
                          step={sliderStep(confirmedParams.angle_degrees, 1, 0.1)}
                          value={simAngle}
                          onChange={(e) => setSimAngle(Number(e.target.value))}
                          className="kk-slider disabled:cursor-not-allowed disabled:opacity-50"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-xs">
                          <label htmlFor="ws-mass" className="font-medium text-ink">
                            Block mass (m)
                          </label>
                          <span className="font-mono tabular-nums text-copper">{simMass.toFixed(1)} kg</span>
                        </div>
                        <input
                          id="ws-mass"
                          type="range"
                          disabled={!isOutcomeRevealed}
                          min={Math.min(0.5, confirmedParams.mass_kg)}
                          max={Math.max(10, confirmedParams.mass_kg)}
                          step={sliderStep(confirmedParams.mass_kg, 0.5, 0.1)}
                          value={simMass}
                          onChange={(e) => {
                            const next = Number(e.target.value);
                            setSimMass(next);
                            if (Math.abs(next - 1) > 1e-4 && simAssumedUnitMass) {
                              setSimAssumedUnitMass(false);
                            }
                          }}
                          className="kk-slider disabled:cursor-not-allowed disabled:opacity-50"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-xs">
                          <label htmlFor="ws-mu" className="font-medium text-ink">
                            Kinetic friction (μₖ)
                          </label>
                          <span className="font-mono tabular-nums text-copper">
                            {(simAssumedFrictionless ? 0 : simFriction).toFixed(2)}
                          </span>
                        </div>
                        <input
                          id="ws-mu"
                          type="range"
                          disabled={!isOutcomeRevealed}
                          min={Math.min(0, confirmedMu)}
                          max={Math.max(0.9, confirmedMu)}
                          step={sliderStep(confirmedMu, 0.05, 0.01)}
                          value={simAssumedFrictionless ? 0 : simFriction}
                          onChange={(e) => {
                            const next = Number(e.target.value);
                            setSimFriction(next);
                            if (next > 0 && simAssumedFrictionless) {
                              setSimAssumedFrictionless(false);
                            }
                          }}
                          className="kk-slider disabled:cursor-not-allowed disabled:opacity-50"
                        />
                      </div>
                    </div>
                  );
                })()}

                {activeArchetype === 'simple_pendulum' && confirmedParams.diagram_type === 'simple_pendulum' && (
                  <div className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between text-xs">
                        <label htmlFor="ws-len" className="font-medium text-ink">
                          String length (L)
                        </label>
                        <span className="font-mono tabular-nums text-copper">{simLength.toFixed(1)} m</span>
                      </div>
                      <input
                        id="ws-len"
                        type="range"
                        disabled={!isOutcomeRevealed}
                        min={Math.min(0.6, confirmedParams.length_m)}
                        max={Math.max(3.5, confirmedParams.length_m)}
                        step={sliderStep(confirmedParams.length_m, 0.1, 0.01)}
                        value={simLength}
                        onChange={(e) => setSimLength(Number(e.target.value))}
                        className="kk-slider disabled:cursor-not-allowed disabled:opacity-50"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs">
                        <label htmlFor="ws-pangle" className="font-medium text-ink">
                          Release angle (θ₀)
                        </label>
                        <span className="font-mono tabular-nums text-copper">{simAngle}°</span>
                      </div>
                      <input
                        id="ws-pangle"
                        type="range"
                        disabled={!isOutcomeRevealed}
                        min={Math.min(8, confirmedParams.angle_degrees)}
                        max={Math.max(65, confirmedParams.angle_degrees)}
                        step={sliderStep(confirmedParams.angle_degrees, 1, 0.1)}
                        value={simAngle}
                        onChange={(e) => setSimAngle(Number(e.target.value))}
                        className="kk-slider disabled:cursor-not-allowed disabled:opacity-50"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs">
                        <label htmlFor="ws-pmass" className="font-medium text-ink">
                          Bob mass (m)
                        </label>
                        <span className="font-mono tabular-nums text-copper">{simMass.toFixed(1)} kg</span>
                      </div>
                      <input
                        id="ws-pmass"
                        type="range"
                        disabled={!isOutcomeRevealed}
                        min={Math.min(0.5, confirmedParams.mass_kg)}
                        max={Math.max(8, confirmedParams.mass_kg)}
                        step={sliderStep(confirmedParams.mass_kg, 0.5, 0.1)}
                        value={simMass}
                        onChange={(e) => {
                          const next = Number(e.target.value);
                          setSimMass(next);
                          if (Math.abs(next - 1) > 1e-4 && simAssumedUnitMass) {
                            setSimAssumedUnitMass(false);
                          }
                        }}
                        className="kk-slider disabled:cursor-not-allowed disabled:opacity-50"
                      />
                    </div>
                  </div>
                )}

                {activeArchetype === 'projectile' && confirmedParams.diagram_type === 'projectile' && (
                  <div className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between text-xs">
                        <label htmlFor="ws-vel" className="font-medium text-ink">
                          Launch speed (v₀)
                        </label>
                        <span className="font-mono tabular-nums text-copper">{simVelocity} m/s</span>
                      </div>
                      <input
                        id="ws-vel"
                        type="range"
                        disabled={!isOutcomeRevealed}
                        min={Math.min(6, confirmedParams.initial_velocity_mps)}
                        max={Math.max(35, confirmedParams.initial_velocity_mps)}
                        step={sliderStep(confirmedParams.initial_velocity_mps, 1, 0.1)}
                        value={simVelocity}
                        onChange={(e) => setSimVelocity(Number(e.target.value))}
                        className="kk-slider disabled:cursor-not-allowed disabled:opacity-50"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs">
                        <label htmlFor="ws-proj-angle" className="font-medium text-ink">
                          Launch angle (θ)
                        </label>
                        <span className="font-mono tabular-nums text-copper">{simAngle}°</span>
                      </div>
                      <input
                        id="ws-proj-angle"
                        type="range"
                        disabled={!isOutcomeRevealed}
                        min={Math.min(10, confirmedParams.angle_degrees)}
                        max={Math.max(78, confirmedParams.angle_degrees)}
                        step={sliderStep(confirmedParams.angle_degrees, 1, 0.1)}
                        value={simAngle}
                        onChange={(e) => setSimAngle(Number(e.target.value))}
                        className="kk-slider disabled:cursor-not-allowed disabled:opacity-50"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs">
                        <label htmlFor="ws-height" className="font-medium text-ink">
                          Release height (h)
                        </label>
                        <span className="font-mono tabular-nums text-copper">{simHeight} m</span>
                      </div>
                      <input
                        id="ws-height"
                        type="range"
                        disabled={!isOutcomeRevealed}
                        min={Math.min(0, confirmedParams.height_m)}
                        max={Math.max(16, confirmedParams.height_m)}
                        step={sliderStep(confirmedParams.height_m, 1, 0.1)}
                        value={simHeight}
                        onChange={(e) => {
                          const next = Number(e.target.value);
                          setSimHeight(next);
                          if (next > 0 && simAssumedGroundLevel) {
                            setSimAssumedGroundLevel(false);
                          }
                        }}
                        className="kk-slider disabled:cursor-not-allowed disabled:opacity-50"
                      />
                    </div>
                  </div>
                )}

                {activeArchetype === 'electric_circuit' && confirmedParams.diagram_type === 'electric_circuit' && (
                  <div className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between text-xs">
                        <label htmlFor="ws-voltage" className="font-medium text-ink">
                          {circuitCopy.voltageSliderLabel}
                        </label>
                        <span className="font-mono tabular-nums text-copper">{simVoltage} V</span>
                      </div>
                      <input
                        id="ws-voltage"
                        type="range"
                        disabled={!isOutcomeRevealed}
                        min={Math.min(1, confirmedParams.battery_voltage_v)}
                        max={Math.max(12, confirmedParams.battery_voltage_v)}
                        step={sliderStep(confirmedParams.battery_voltage_v, 0.5, 0.1)}
                        value={simVoltage}
                        onChange={(e) => setSimVoltage(Number(e.target.value))}
                        className="kk-slider disabled:cursor-not-allowed disabled:opacity-50"
                      />
                    </div>

                    {isParallelCircuit ? (
                      <>
                        {simBranchResistances.map((val, idx) => {
                          const confirmedVal =
                            confirmedParams.branch_resistances_ohm?.[idx] ?? val;
                          const sliderId = `ws-branch-resistance-${idx + 1}`;
                          return (
                            <div key={sliderId}>
                              <div className="flex items-center justify-between text-xs">
                                <label htmlFor={sliderId} className="font-medium text-ink">
                                  {circuitCopy.branchSliderLabel(idx + 1)}
                                </label>
                                <span className="font-mono tabular-nums text-copper">{val} Ω</span>
                              </div>
                              <input
                                id={sliderId}
                                type="range"
                                disabled={!isOutcomeRevealed}
                                min={Math.min(1, confirmedVal)}
                                max={Math.max(100, confirmedVal)}
                                step={sliderStep(confirmedVal, 1, 0.1)}
                                value={val}
                                onChange={(e) => {
                                  const next = Number(e.target.value);
                                  setSimBranchResistances((prev) =>
                                    prev.map((r, i) => (i === idx ? next : r))
                                  );
                                  if (idx === 0) {
                                    setSimResistance(next);
                                  }
                                }}
                                className="kk-slider disabled:cursor-not-allowed disabled:opacity-50"
                              />
                            </div>
                          );
                        })}
                      </>
                    ) : (
                      <div>
                        <div className="flex items-center justify-between text-xs">
                          <label htmlFor="ws-resistance" className="font-medium text-ink">
                            {circuitCopy.resistanceSliderLabel}
                          </label>
                          <span className="font-mono tabular-nums text-copper">{simResistance} Ω</span>
                        </div>
                        <input
                          id="ws-resistance"
                          type="range"
                          disabled={!isOutcomeRevealed}
                          min={Math.min(1, confirmedParams.total_resistance_ohm)}
                          max={Math.max(100, confirmedParams.total_resistance_ohm)}
                          step={sliderStep(confirmedParams.total_resistance_ohm, 1, 0.1)}
                          value={simResistance}
                          onChange={(e) => setSimResistance(Number(e.target.value))}
                          className="kk-slider disabled:cursor-not-allowed disabled:opacity-50"
                        />
                      </div>
                    )}

                    <div className="space-y-2 pt-1">
                      <span className="block text-xs font-medium text-ink">
                        {circuitCopy.circuitSwitchLabel}
                      </span>
                      <div
                        className="grid grid-cols-2 gap-1 rounded-lg border border-rule bg-paper p-1"
                        role="group"
                        aria-label={circuitCopy.circuitSwitchLabel}
                      >
                        <button
                          type="button"
                          disabled={!isOutcomeRevealed}
                          onClick={() => setSimSwitchClosed(false)}
                          aria-pressed={!simSwitchClosed}
                          className={`min-h-10 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-copper ${
                            !simSwitchClosed
                              ? 'bg-copper text-paper-card'
                              : 'text-ink-soft hover:text-ink'
                          }`}
                        >
                          {circuitCopy.switchOpen}
                        </button>
                        <button
                          type="button"
                          disabled={!isOutcomeRevealed}
                          onClick={() => setSimSwitchClosed(true)}
                          aria-pressed={simSwitchClosed}
                          className={`min-h-10 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-copper ${
                            simSwitchClosed
                              ? 'bg-vector text-paper-card'
                              : 'text-ink-soft hover:text-ink'
                          }`}
                        >
                          {circuitCopy.switchClosed}
                        </button>
                      </div>
                      {!isOutcomeRevealed ? (
                        <p className="text-[11px] text-ink-muted">{circuitCopy.switchLockedHint}</p>
                      ) : null}
                    </div>
                  </div>
                )}

                <div className="border-t border-rule pt-4 text-xs leading-relaxed text-ink-soft">
                  <p className="font-semibold text-ink">Ready to check your understanding?</p>
                  <p className="mt-1">
                    Click <span className="font-semibold text-ink">Teach It Back</span> to explain in your own words why
                    the system behaves this way.
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* STEP 4 — TEACH IT BACK */}
        {screen === 'teachBack' && confirmedParams && (() => {
          const teachBackPlaceholder =
            activeArchetype === 'inclined_plane'
              ? 'For example: As the angle increases, the gravity component down the slope (mg sin θ) grows larger while normal force and friction decrease, so the block slides once down-slope gravity beats friction.'
              : activeArchetype === 'simple_pendulum'
                ? 'For example: Gravity provides a restoring force along the arc, and the swing period depends on string length L and g rather than bob mass.'
                : activeArchetype === 'electric_circuit'
                  ? isParallelCircuit
                    ? circuitCopy.parallelTeachBackPlaceholder
                    : circuitCopy.teachBackPlaceholder
                  : 'For example: Horizontal velocity stays constant across the arc while gravity continuously accelerates the object downward, even at the peak.';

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
              ? voiceCopy.autoStoppedNotice
              : voiceNoticeKey === 'too_short'
                ? voiceCopy.tooShortNotice
                : '';

          const renderTypedForm = (heading?: string) => (
            <div className={heading ? 'mt-5 border-t border-rule pt-5' : ''}>
              {heading ? (
                <p className="mb-2 text-xs font-semibold text-ink">{heading}</p>
              ) : null}
              <textarea
                ref={teachBackInputRef}
                id="teach-back-input"
                rows={5}
                value={explanationText}
                onChange={(e) => setExplanationText(e.target.value)}
                placeholder={teachBackPlaceholder}
                className="w-full rounded-lg border border-rule bg-white p-3.5 text-sm leading-relaxed text-ink placeholder:text-ink-muted focus-visible:outline-2 focus-visible:outline-vector"
              />

              {gradeError ? (
                <p role="alert" className="mt-3 text-xs font-medium text-copper-dark">
                  {gradeError}
                </p>
              ) : null}

              <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={() => setScreen('simulate')}
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 text-xs font-semibold text-ink-soft hover:text-ink cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Back to Simulation</span>
                </button>

                <button
                  type="button"
                  disabled={grading}
                  onClick={() => void handleSubmitTeachBack()}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-vector px-6 py-2.5 text-sm font-semibold text-paper-card transition-colors hover:bg-vector-dark disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-copper"
                >
                  {grading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                  <span>{grading ? 'Checking understanding…' : 'Submit Explanation'}</span>
                </button>
              </div>
            </div>
          );

          return (
            <section className="mx-auto max-w-3xl space-y-6">
              <div>
                <p className="text-xs font-medium text-copper">Step 4 of 5 · Teach It Back</p>
                <h1 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">
                  Explain what happened in your own words
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                  Write or speak a short explanation in <span className="font-semibold text-ink">{language}</span>.
                  Grammar and accent are never graded — Gemini checks the physics ideas against your live simulation.
                </p>
              </div>

              {/* Current simulation snapshot */}
              <div className="rounded-xl border border-rule bg-paper-card px-5 py-4 text-xs text-ink-soft">
                <span className="font-semibold text-ink">{activeArchetypeLabel}</span>
                <span className="mx-2" aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-vector">{observedSummary}</span>
              </div>

              <div className="rounded-xl border border-rule bg-paper-card p-5 sm:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <label htmlFor="teach-back-input" className="text-xs font-semibold text-ink">
                    Your explanation ({language})
                  </label>

                  <div
                    role="group"
                    aria-label="Teach-back input mode"
                    className="inline-grid grid-cols-2 gap-1 rounded-lg border border-rule bg-paper p-1"
                  >
                    <button
                      type="button"
                      aria-pressed={teachBackMode === 'type'}
                      onClick={() => {
                        setTeachBackMode('type');
                        setGradeError('');
                      }}
                      className={`inline-flex min-h-9 items-center justify-center rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-copper ${
                        teachBackMode === 'type'
                          ? 'bg-ink text-paper-card'
                          : 'text-ink-soft hover:text-ink'
                      }`}
                    >
                      {voiceCopy.typeTab}
                    </button>
                    <button
                      type="button"
                      aria-pressed={teachBackMode === 'speak'}
                      onClick={() => {
                        setTeachBackMode('speak');
                        setVoiceError('');
                      }}
                      className={`inline-flex min-h-9 items-center justify-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-copper ${
                        teachBackMode === 'speak'
                          ? 'bg-ink text-paper-card'
                          : 'text-ink-soft hover:text-ink'
                      }`}
                    >
                      <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{voiceCopy.speakTab}</span>
                    </button>
                  </div>
                </div>

                {teachBackMode === 'type' ? (
                  renderTypedForm()
                ) : (
                  <div className="space-y-4">
                    <p className="flex items-start gap-2 rounded-lg border border-rule bg-paper px-3.5 py-2.5 text-xs leading-relaxed text-ink-soft">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-vector" aria-hidden="true" />
                      <span>{voiceCopy.privacyLine}</span>
                    </p>

                    {effectiveVoiceBlock ? (
                      <div className="space-y-3">
                        <div
                          role="alert"
                          className="flex items-start gap-2.5 rounded-lg border border-copper/50 bg-copper-tint px-4 py-3 text-xs leading-relaxed text-copper-dark"
                        >
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                          <div className="space-y-2">
                            <p className="font-medium">{voiceBlockMessage}</p>
                            {effectiveVoiceBlock !== 'unsupported' ? (
                              <button
                                type="button"
                                onClick={() => void handleStartRecording()}
                                className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-copper/50 bg-paper-card px-3 py-1 text-xs font-semibold text-copper-dark hover:bg-paper cursor-pointer"
                              >
                                <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{voiceCopy.tryMicAgain}</span>
                              </button>
                            ) : null}
                          </div>
                        </div>

                        {renderTypedForm(voiceCopy.typedFallbackHeading)}
                      </div>
                    ) : (
                      <>
                        <div className="rounded-xl border border-rule bg-paper p-5">
                          <div className="flex flex-wrap items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                              {voiceState === 'recording' ? (
                                <button
                                  type="button"
                                  onClick={() => handleStopRecording(false)}
                                  className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-copper px-5 py-2.5 text-sm font-semibold text-paper-card transition-colors hover:bg-copper-dark whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-copper"
                                >
                                  <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                                  <span>{voiceCopy.stopRecording}</span>
                                </button>
                              ) : voiceState === 'recorded' ? (
                                <button
                                  type="button"
                                  disabled={grading}
                                  onClick={() => void handleStartRecording()}
                                  className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-rule-strong bg-paper-card px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-copper hover:text-copper-dark disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-copper"
                                >
                                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                                  <span>{voiceCopy.reRecord}</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={grading}
                                  onClick={() => void handleStartRecording()}
                                  className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-ink px-5 py-2.5 text-sm font-semibold text-paper-card transition-colors hover:bg-copper disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-copper"
                                >
                                  <Mic className="h-4 w-4" aria-hidden="true" />
                                  <span>{voiceCopy.startRecording}</span>
                                </button>
                              )}

                              <div>
                                <p className="font-mono text-base font-semibold tabular-nums text-ink">
                                  {formatRecordingTime(recordingElapsedSec)} / {formatRecordingTime(MAX_RECORDING_SECONDS)}
                                </p>
                                <p className="text-[11px] text-ink-muted">
                                  {voiceState === 'recording' ? voiceCopy.recordingNow : voiceCopy.timerHint}
                                </p>
                              </div>
                            </div>
                          </div>

                          {voiceState === 'recorded' && audioPreviewUrl ? (
                            <div className="mt-4 border-t border-rule pt-4">
                              <p className="mb-2 text-xs font-medium text-ink-soft">
                                {voiceCopy.previewLabel} ({formatRecordingTime(recordedDurationSec)})
                              </p>
                              <audio controls src={audioPreviewUrl} className="w-full" />
                            </div>
                          ) : null}
                        </div>

                        {voiceNoticeMessage ? (
                          <p className="text-xs font-medium text-ink-soft">{voiceNoticeMessage}</p>
                        ) : null}

                        {voiceError ? (
                          <div
                            role="alert"
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-copper/50 bg-copper-tint px-4 py-3 text-xs font-medium text-copper-dark"
                          >
                            <span>{voiceError}</span>
                            <button
                              type="button"
                              onClick={() => {
                                setTeachBackMode('type');
                                setGradeError('');
                              }}
                              className="underline underline-offset-4 hover:text-ink cursor-pointer"
                            >
                              {voiceCopy.switchToType}
                            </button>
                          </div>
                        ) : null}

                        <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <button
                            type="button"
                            onClick={() => setScreen('simulate')}
                            className="inline-flex min-h-11 items-center justify-center gap-1.5 text-xs font-semibold text-ink-soft hover:text-ink cursor-pointer"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Back to Simulation</span>
                          </button>

                          <button
                            type="button"
                            disabled={
                              grading ||
                              voiceState !== 'recorded' ||
                              !recordedBlob ||
                              recordedDurationSec < MIN_RECORDING_SECONDS
                            }
                            onClick={() => void handleSubmitVoiceTeachBack()}
                            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-vector px-6 py-2.5 text-sm font-semibold text-paper-card transition-colors hover:bg-vector-dark disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-copper"
                          >
                            {grading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                            <span>
                              {grading ? voiceCopy.checkingExplanation : voiceCopy.checkMyExplanation}
                            </span>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </section>
          );
        })()}

        {/* STEP 5 — UNDERSTANDING CHECK */}
        {screen === 'understandingCheck' && teachBackResult && (() => {
          const isVoiceResult = teachBackResult.audio_clarity !== undefined;
          const isInconclusive = teachBackResult.audio_clarity === 'inconclusive';

          if (isInconclusive) {
            return (
              <section className="mx-auto max-w-3xl space-y-6">
                <div>
                  <p className="text-xs font-medium text-ink-muted">Step 5 of 5 · Understanding Check</p>
                  <h1 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">
                    {voiceCopy.inconclusiveTitle}
                  </h1>
                </div>

                <div className="space-y-5 rounded-xl border border-rule-strong bg-paper-card p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-rule-strong bg-paper px-2.5 py-1 font-mono text-[11px] font-semibold text-ink-soft">
                      <AlertTriangle className="h-3.5 w-3.5 text-copper" aria-hidden="true" />
                      <span>{voiceCopy.inconclusiveBadge}</span>
                    </span>
                    <span className="text-xs text-ink-muted">
                      {activeArchetypeLabel} · {language}
                    </span>
                  </div>

                  <div className="rounded-lg border border-rule bg-paper px-4 py-3">
                    <p className="font-mono text-xs font-semibold text-ink-muted">{voiceCopy.weHeardLabel}</p>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
                      {teachBackResult.transcript?.trim()
                        ? teachBackResult.transcript
                        : voiceCopy.inconclusiveNoSpeech}
                    </p>
                  </div>

                  <p className="text-sm leading-relaxed text-ink">{teachBackResult.feedback}</p>

                  <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                    <div className="flex flex-col gap-2.5 sm:flex-row">
                      <button
                        type="button"
                        onClick={() => {
                          resetVoiceRecording();
                          setTeachBackMode('speak');
                          setScreen('teachBack');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-ink px-5 py-2.5 text-sm font-semibold text-paper-card transition-colors hover:bg-copper whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-copper"
                      >
                        <Mic className="h-4 w-4" aria-hidden="true" />
                        <span>{voiceCopy.recordAgain}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleEditTranscriptAndRecheck}
                        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-rule-strong bg-paper px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-vector whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-copper"
                      >
                        <PenTool className="h-4 w-4 text-vector" aria-hidden="true" />
                        <span>
                          {teachBackResult.transcript?.trim()
                            ? voiceCopy.editTranscriptAndRecheck
                            : voiceCopy.typeInstead}
                        </span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleTryAnotherDiagram}
                      className="inline-flex min-h-11 items-center justify-center text-xs font-semibold text-ink-soft underline underline-offset-4 hover:text-ink cursor-pointer"
                    >
                      Try another diagram
                    </button>
                  </div>
                </div>
              </section>
            );
          }

          return (
            <section className="mx-auto max-w-3xl space-y-6">
              <div>
                <p className="text-xs font-medium text-vector">Step 5 of 5 · Understanding Check</p>
                <h1 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">
                  Understanding Check
                </h1>
              </div>

              {isVoiceResult ? (
                <div className="space-y-3 rounded-xl border border-rule bg-paper-card p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono text-xs font-semibold text-ink-muted">
                      {voiceCopy.weHeardLabel}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      {teachBackResult.detected_language ? (
                        <span className="rounded-md border border-rule bg-paper px-2 py-0.5 font-mono text-[11px] text-ink-soft">
                          {voiceCopy.detectedLanguageLabels[teachBackResult.detected_language]}
                        </span>
                      ) : null}
                      {teachBackResult.audio_clarity === 'partial' ? (
                        <span className="rounded-md border border-copper/50 bg-copper-tint px-2 py-0.5 text-[11px] font-medium text-copper-dark">
                          {voiceCopy.partialClarityBadge}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed text-ink">{teachBackResult.transcript}</p>
                  <div>
                    <button
                      type="button"
                      onClick={handleEditTranscriptAndRecheck}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-rule-strong bg-paper px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-vector cursor-pointer focus-visible:outline-2 focus-visible:outline-copper"
                    >
                      <PenTool className="h-3.5 w-3.5 text-vector" aria-hidden="true" />
                      <span>{voiceCopy.editTranscriptAndRecheck}</span>
                    </button>
                  </div>
                </div>
              ) : null}

              {/* Rubric Coverage Summary Bar */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-ink px-6 py-4 text-paper-card">
                <div>
                  <p className="font-mono text-xs text-[#e09f74]">Rubric coverage</p>
                  <p className="mt-1 font-display text-xl font-bold tabular-nums">
                    {teachBackResult.rubric_coverage ?? 0} of 3 principles
                  </p>
                </div>
                <p className="text-xs text-paper-card/80">
                  {activeArchetypeLabel} · {language}
                </p>
              </div>

              {/* Two side-by-side outcome cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <article className="rounded-xl border border-vector/50 bg-vector-tint p-5">
                  <p className="font-mono text-xs font-semibold text-vector-dark">One thing you got right</p>
                  <p className="mt-2 text-sm leading-relaxed text-ink">
                    {teachBackResult.correct_point ?? 'You shared your observation of the physics simulation.'}
                  </p>
                </article>

                <article className="rounded-xl border border-copper/50 bg-copper-tint p-5">
                  <p className="font-mono text-xs font-semibold text-copper-dark">Biggest misconception</p>
                  <p className="mt-2 text-sm leading-relaxed text-ink">
                    {teachBackResult.misconception ?? 'No major misconception found'}
                  </p>
                </article>
              </div>

              {/* Detailed feedback, principles demonstrated, and follow-up experiment */}
              <div className="space-y-5 rounded-xl border border-rule bg-paper-card p-5 sm:p-6">
                <div>
                  <p className="text-xs font-semibold text-ink-muted">Feedback</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink">{teachBackResult.feedback}</p>
                </div>

                {teachBackResult.principles_met.length > 0 ? (
                  <div className="border-t border-rule pt-4">
                    <p className="text-xs font-semibold text-ink-muted">Principles demonstrated</p>
                    <ul className="mt-2 space-y-1.5 text-sm text-ink">
                      {teachBackResult.principles_met.map((p) => (
                        <li key={p} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-vector" aria-hidden="true" />
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                <div className="rounded-lg border border-rule bg-paper p-4">
                  <p className="font-mono text-xs font-semibold text-copper-dark">Follow-up question</p>
                  <p className="mt-1.5 text-sm font-medium text-ink">{teachBackResult.follow_up_question}</p>
                </div>

                <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setScreen('simulate');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-vector px-5 py-2.5 text-sm font-semibold text-paper-card transition-colors hover:bg-vector-dark whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-copper"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>Change a slider &amp; try again</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleTryAnotherDiagram}
                    className="inline-flex min-h-11 items-center justify-center text-xs font-semibold text-ink-soft underline underline-offset-4 hover:text-ink cursor-pointer"
                  >
                    Try another diagram
                  </button>
                </div>
              </div>
            </section>
          );
        })()}
      </main>
    </div>
  );
}
