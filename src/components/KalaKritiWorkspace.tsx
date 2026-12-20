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
import {
  CIRCUIT_UI_COPY,
  LANG_LABELS,
  PARAM_LOCAL_HINTS,
  VERIFY_COPY,
  VOICE_TEACH_BACK_COPY,
  WORKSPACE_COPY,
  type Lang,
  type ParamHintKey,
} from '../lib/i18n';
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
  ParallelBranchKind,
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

const WORKSPACE_LANGS: readonly Lang[] = ['en', 'mr', 'hi'];
const BRANCH_SUBSCRIPTS = ['₁', '₂', '₃', '₄', '₅'];

function branchSymbol(n: number): string {
  return `R${BRANCH_SUBSCRIPTS[n - 1] ?? n}`;
}

interface ParamLabelProps {
  english: string;
  symbol?: string;
  hintKey?: ParamHintKey;
  lang: Lang;
  suffix?: string;
}

function ParamLabel({ english, symbol, hintKey, lang, suffix }: ParamLabelProps) {
  const localHint = hintKey ? PARAM_LOCAL_HINTS[lang][hintKey] : undefined;
  if (!localHint) {
    return (
      <>
        {symbol ? `${english} (${symbol}${suffix ? `, ${suffix}` : ''})` : english}
      </>
    );
  }
  return (
    <>
      {english}
      {symbol ? (
        <span className="ml-1 font-mono text-ink-muted">
          {symbol}
          {suffix ? `, ${suffix}` : ''}
        </span>
      ) : null}
      <span className="ml-1 text-[11px] font-normal text-ink-muted">({localHint})</span>
    </>
  );
}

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
  if (tone === 'vector') return 'text-accent-green font-medium';
  if (tone === 'copper') return 'font-medium text-accent-orange-deep';
  return 'font-medium text-ink';
}

function sampleStickerStyle(spec: SampleDiagramSpec): { pill: string; dot: string } {
  if (spec.archetype === 'inclined_plane') {
    return {
      pill: 'border-accent-teal/25 bg-tint-teal text-accent-teal',
      dot: 'bg-accent-teal',
    };
  }
  if (spec.archetype === 'simple_pendulum') {
    return {
      pill: 'border-accent-purple/45 bg-tint-purple text-accent-purple-deep',
      dot: 'bg-accent-purple',
    };
  }
  if (spec.archetype === 'projectile') {
    return {
      pill: 'border-accent-orange/25 bg-tint-orange text-accent-orange-deep',
      dot: 'bg-accent-orange',
    };
  }
  if (spec.circuitTopology === 'parallel') {
    return {
      pill: 'border-accent-pink/35 bg-tint-pink text-accent-purple-deep',
      dot: 'bg-accent-pink',
    };
  }
  return {
    pill: 'border-accent-sky/35 bg-tint-sky text-primary',
    dot: 'bg-accent-sky',
  };
}

function archetypeDotClass(type: SupportedArchetype, topology?: CircuitTopology | null): string {
  if (type === 'inclined_plane') return 'bg-accent-teal';
  if (type === 'simple_pendulum') return 'bg-accent-purple';
  if (type === 'projectile') return 'bg-accent-orange';
  return topology === 'parallel' ? 'bg-accent-pink' : 'bg-accent-sky';
}

const SESSION_LOOP_DOT_COLORS = [
  'bg-accent-sky',
  'bg-accent-teal',
  'bg-accent-purple',
  'bg-accent-orange',
  'bg-accent-green',
] as const;

function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function blobToBase64(blob: Blob, errorMessage: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error(errorMessage));
        return;
      }
      const commaIdx = reader.result.indexOf(',');
      resolve(commaIdx >= 0 ? reader.result.slice(commaIdx + 1) : reader.result);
    };
    reader.onerror = () => reject(new Error(errorMessage));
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
  const wsCopy = WORKSPACE_COPY[lang];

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
  const [simBranchResistances, setSimBranchResistances] = useState<Array<number | null>>([6, 12]);
  const [simBranchKinds, setSimBranchKinds] = useState<ParallelBranchKind[]>([]);
  const [simStudentEnteredBulbBranches, setSimStudentEnteredBulbBranches] = useState<boolean[]>([]);
  const [optionalBulbDrafts, setOptionalBulbDrafts] = useState<string[]>([]);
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
        branchKinds: isParallelCircuit ? simBranchKinds : undefined,
        switchClosed: simSwitchClosed,
        topology: isParallelCircuit ? 'parallel' : 'series',
      }),
    [
      simVoltage,
      simResistance,
      simBranchResistances,
      simBranchKinds,
      simSwitchClosed,
      isParallelCircuit,
    ]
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
    setSimBranchKinds([]);
    setSimStudentEnteredBulbBranches([]);
    setOptionalBulbDrafts([]);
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
        setExtractError(wsCopy.decodeImageError);
      };
      img.src = rawDataUrl;
    };
    reader.onerror = () => {
      setExtractError(wsCopy.readImageError);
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
      setExtractError(err instanceof Error ? err.message : wsCopy.loadSampleError);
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
      setSimBranchKinds([]);
      setSimStudentEnteredBulbBranches([]);
      setOptionalBulbDrafts([]);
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
      setSimBranchKinds([]);
      setSimStudentEnteredBulbBranches([]);
      setOptionalBulbDrafts([]);
    } else if (extraction.diagram_type === 'electric_circuit') {
      const resolvedSwitch = verificationStatus.parsedSwitchClosed === true;
      if (extraction.parameters.circuit_topology === 'parallel') {
        const branches = verificationStatus.parsedBranchResistances;
        const kinds: ParallelBranchKind[] =
          extraction.parameters.branch_kinds?.length === branches.length
            ? [...extraction.parameters.branch_kinds]
            : branches.map(() => 'resistor_and_bulb');
        const hasUnknown = branches.some((r) => r === null);
        const rEq = hasUnknown
          ? null
          : Number(
              (1 / branches.reduce<number>((sum, r) => sum + 1 / (r as number), 0)).toFixed(4)
            );
        const studentEnteredBulbs = branches.map(
          (r, i) =>
            kinds[i] === 'bulb_only' &&
            r !== null &&
            !(
              extraction.field_sources.branch_resistances_ohm[i] === 'read_from_diagram' &&
              extraction.parameters.branch_resistances_ohm[i] === r
            )
        );
        setConfirmedParams({
          diagram_type: 'electric_circuit',
          circuit_topology: 'parallel',
          battery_voltage_v: verificationStatus.parsedVoltage,
          total_resistance_ohm: rEq,
          branch_resistances_ohm: branches,
          branch_kinds: kinds,
          student_entered_bulb_branches: studentEnteredBulbs,
          switch_closed: resolvedSwitch,
        });
        setSimVoltage(verificationStatus.parsedVoltage);
        setSimResistance(branches.find((r): r is number => r !== null) ?? 9);
        setSimBranchResistances(branches);
        setSimBranchKinds(kinds);
        setSimStudentEnteredBulbBranches(studentEnteredBulbs);
        setOptionalBulbDrafts(branches.map((r) => (r === null ? '' : String(r))));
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
        setSimBranchKinds([]);
        setSimStudentEnteredBulbBranches([]);
        setOptionalBulbDrafts([]);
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
      setSimBranchKinds([]);
      setSimStudentEnteredBulbBranches([]);
      setOptionalBulbDrafts([]);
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
      const audioBase64 = await blobToBase64(recordedBlob, wsCopy.readAudioError);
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
              : wsCopy.genericGradeError)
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
            : wsCopy.genericSubmitError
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
          branch_kinds: simBranchKinds,
          student_entered_bulb_branches: simStudentEnteredBulbBranches,
          equivalentResistanceOhm:
            circuitMetrics.equivalentResistanceOhm === null
              ? null
              : Number(circuitMetrics.equivalentResistanceOhm.toFixed(2)),
          branchCurrentsA: circuitMetrics.branches.map((b) =>
            b.currentA === null ? null : Number(b.currentA.toFixed(2))
          ),
          totalCurrentA:
            circuitMetrics.currentA === null ? null : Number(circuitMetrics.currentA.toFixed(2)),
          totalPowerW:
            circuitMetrics.powerW === null ? null : Number(circuitMetrics.powerW.toFixed(2)),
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
        currentA: Number((circuitMetrics.currentA ?? 0).toFixed(2)),
        powerW: Number((circuitMetrics.powerW ?? 0).toFixed(2)),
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
    simBranchKinds,
    simStudentEnteredBulbBranches,
    simSwitchClosed,
    isParallelCircuit,
    inclineMetrics,
    pendulumMetrics,
    projectileMetrics,
    circuitMetrics,
  ]);

  const handleSubmitTeachBack = async () => {
    if (explanationText.trim().length < 3) {
      setGradeError(wsCopy.shortExplanationError);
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
              : wsCopy.genericGradeError)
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
            : wsCopy.genericSubmitError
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
    setSimBranchKinds([]);
    setSimStudentEnteredBulbBranches([]);
    setOptionalBulbDrafts([]);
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
            ? `I = ${circuitMetrics.currentA === null ? circuitCopy.unknownValue : `${circuitMetrics.currentA.toFixed(2)} A`} (${circuitMetrics.branches.map((b, i) => `I${['₁', '₂', '₃', '₄', '₅'][i] ?? (i + 1)} = ${b.currentA === null ? circuitCopy.unknownValue : `${b.currentA.toFixed(2)} A`}`).join(', ')}) · R_eq = ${circuitMetrics.equivalentResistanceOhm === null ? circuitCopy.unknownValue : `${circuitMetrics.equivalentResistanceOhm.toFixed(2)} Ω`} · P = ${circuitMetrics.powerW === null ? circuitCopy.unknownValue : `${circuitMetrics.powerW.toFixed(2)} W`}`
            : `I = ${(circuitMetrics.currentA ?? 0).toFixed(2)} A · P = ${(circuitMetrics.powerW ?? 0).toFixed(2)} W · ${circuitCopy.bulbStateLabel} ${circuitMetrics.bulbOn ? circuitCopy.bulbOn : circuitCopy.bulbOff} · ${circuitCopy.switchStateLabel} ${simSwitchClosed ? circuitCopy.switchClosed : circuitCopy.switchOpen}`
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
                  value:
                    circuitMetrics.currentA === null
                      ? circuitCopy.unknownValue
                      : `${circuitMetrics.currentA.toFixed(2)} A`,
                },
                {
                  label: circuitCopy.branchCurrentsLabel,
                  value: circuitMetrics.branches
                    .map((b) =>
                      b.currentA === null ? circuitCopy.unknownValue : `${b.currentA.toFixed(2)} A`
                    )
                    .join(' / '),
                },
                {
                  label: circuitCopy.eqResistanceLabel,
                  value:
                    circuitMetrics.equivalentResistanceOhm === null
                      ? circuitCopy.unknownValue
                      : `${circuitMetrics.equivalentResistanceOhm.toFixed(2)} Ω`,
                },
                {
                  label: circuitCopy.powerLabel,
                  value:
                    circuitMetrics.powerW === null
                      ? circuitCopy.unknownValue
                      : `${circuitMetrics.powerW.toFixed(2)} W`,
                },
              ]
            : [
                {
                  label: circuitCopy.currentLabel,
                  value: `${(circuitMetrics.currentA ?? 0).toFixed(2)} A`,
                },
                {
                  label: circuitCopy.powerLabel,
                  value: `${(circuitMetrics.powerW ?? 0).toFixed(2)} W`,
                },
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
    <div className="min-h-screen paper-grid-bg text-ink">
      {/* Top Bar Contract: 3 clean zones (Notion nav-bar) */}
      <header className="sticky top-0 z-40 border-b border-hairline bg-canvas/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-6 px-5 sm:px-8">
          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex items-center gap-2.5 rounded-xs text-[17px] font-bold tracking-[-0.025em] text-ink whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect
                x="2.25"
                y="2.25"
                width="15.5"
                height="15.5"
                rx="3.5"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <path d="M6.5 2.5V17.5" stroke="currentColor" strokeWidth="1.4" />
              <path d="M9.5 13L12.75 7.25L15 13H9.5Z" fill="#0075de" />
            </svg>
            <span>KalaKriti</span>
          </button>

          {/* 5-step progress breadcrumb */}
          <nav className="hidden items-center gap-5 text-[14px] md:flex" aria-label="Session steps">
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
                  className={`inline-flex items-center gap-1.5 py-1 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded-xs ${
                    isCurrent
                      ? 'border-b-2 border-primary font-semibold text-primary'
                      : isPast
                        ? 'font-medium text-ink-secondary hover:text-ink cursor-pointer'
                        : canJump
                          ? 'font-medium text-ink-muted hover:text-ink cursor-pointer'
                          : 'font-normal text-ink-faint cursor-default'
                  }`}
                >
                  {isCurrent ? (
                    <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" aria-hidden="true" />
                  ) : isPast ? (
                    <span className="h-1.5 w-1.5 rounded-full bg-accent-green shrink-0" aria-hidden="true" />
                  ) : null}
                  <span>
                    {step.num}. {step.label}
                  </span>
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={onBackToLanding}
            className="btn-utility min-h-10 text-xs sm:text-sm whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
            <span>{wsCopy.backToOverview}</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] px-5 py-8 sm:px-8 sm:py-12">
        {/* Top utility row: mobile step indicator + compact Steps 2–5 mode switcher */}
        <div
          className={
            screen !== 'start'
              ? `mb-5 flex flex-wrap items-center justify-between gap-3 ${
                  screen === 'teachBack' || screen === 'understandingCheck' ? 'mx-auto max-w-3xl' : ''
                }`
              : 'mb-4 md:hidden'
          }
        >
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted md:hidden">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
            <span>
              Step {currentStepIndex + 1} of 5 · {STEP_LIST[currentStepIndex]?.label}
            </span>
          </p>

          {screen !== 'start' ? (
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] text-ink-muted whitespace-nowrap">
                {wsCopy.modeLabel}:
              </span>
              <div
                className="inline-flex flex-wrap items-center gap-0.5 rounded-md border border-hairline bg-surface p-0.5 shadow-soft"
                role="group"
                aria-label={wsCopy.modeLabel}
              >
                {WORKSPACE_LANGS.map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onLangChange(code)}
                    aria-pressed={lang === code}
                    className={`min-h-8 rounded-sm px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                      lang === code
                        ? 'bg-primary text-on-primary'
                        : 'text-ink-secondary hover:bg-canvas-soft hover:text-ink'
                    }`}
                  >
                    {LANG_LABELS[code]}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {/* STEP 1 — START: UPLOAD OR CHOOSE SAMPLE */}
        {screen === 'start' && (
          <section className="space-y-12">
            <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-7">
                <span className="badge-pill">{wsCopy.step1Badge}</span>
                <h1
                  className={`type-heading-1 mt-4 text-ink [text-wrap:balance] ${
                    lang !== 'en' ? 'leading-[1.22] tracking-[-0.01em]' : ''
                  }`}
                >
                  {wsCopy.step1Heading}
                </h1>
                <p className="type-body-md mt-4 max-w-xl text-ink-secondary">
                  {wsCopy.step1Sub}
                </p>

                {/* Language selector */}
                <div className="mt-7">
                  <span className="mb-2 block text-xs font-semibold text-ink">
                    {wsCopy.languageSelectorLabel}
                  </span>
                  <div
                    className="inline-flex flex-wrap items-center gap-1 rounded-md border border-hairline bg-surface p-1"
                    role="group"
                    aria-label={wsCopy.languageSelectorLabel}
                  >
                    {(['English', 'Marathi', 'Hindi'] as const).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => onLangChange(OPTION_TO_LANG[opt])}
                        aria-pressed={language === opt}
                        className={`min-h-10 rounded-sm px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                          language === opt
                            ? 'bg-primary text-on-primary'
                            : 'text-ink-secondary hover:bg-canvas-soft hover:text-ink'
                        }`}
                      >
                        {LANG_LABELS[OPTION_TO_LANG[opt]]}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Upload & Camera buttons */}
                <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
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
                    className="btn-primary min-h-12 px-6 py-3 text-sm shrink-0"
                  >
                    {extracting ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Upload className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>{extracting ? wsCopy.readingDiagramButton : wsCopy.uploadPhotoButton}</span>
                  </button>

                  <button
                    type="button"
                    disabled={extracting}
                    onClick={() => cameraInputRef.current?.click()}
                    className="btn-secondary min-h-12 px-6 py-3 text-sm shrink-0"
                  >
                    <Camera className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
                    <span>{wsCopy.captureCameraButton}</span>
                  </button>
                </div>

                {/* Privacy note */}
                <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-ink-muted">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent-teal" aria-hidden="true" />
                  <span>{wsCopy.privacyNote}</span>
                </p>

                {extractError ? (
                  <div
                    role="alert"
                    className="mt-4 rounded-md border border-accent-orange/40 bg-tint-orange px-4 py-3 text-xs font-medium text-accent-orange-deep"
                  >
                    {extractError}
                  </div>
                ) : null}
              </div>

              {/* Right 5-step session loop summary */}
              <div className="feature-card p-6 lg:col-span-5">
                <p className="type-eyebrow text-ink-muted">{wsCopy.sessionKicker}</p>
                <ol className="mt-4 space-y-3.5 text-sm leading-relaxed text-ink-secondary">
                  {wsCopy.sessionSteps.map((step, idx) => (
                    <li key={step.lead} className="flex items-start gap-3">
                      <span
                        className={`mt-1.5 h-2.5 w-2.5 rounded-full shrink-0 ${
                          SESSION_LOOP_DOT_COLORS[idx] ?? SESSION_LOOP_DOT_COLORS[0]
                        }`}
                        aria-hidden="true"
                      />
                      <span>
                        <span className="font-semibold text-ink">{step.lead}</span> {step.body}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            {/* Sample Diagrams */}
            <div className="border-t border-hairline pt-10">
              <div className="mb-6">
                <h2 className="type-heading-2 text-ink">{wsCopy.samplesHeading}</h2>
                <p className="type-body-sm mt-1.5 text-ink-muted">{wsCopy.samplesSub}</p>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {SAMPLE_DIAGRAMS.map((spec) => {
                  const sticker = sampleStickerStyle(spec);
                  return (
                    <button
                      key={spec.id}
                      type="button"
                      disabled={extracting}
                      onClick={() => void handleSampleClick(spec)}
                      className="feature-card group flex flex-col overflow-hidden text-left transition-all duration-150 hover:border-hairline-strong hover:shadow-soft disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <div className="aspect-[16/10] w-full overflow-hidden border-b border-hairline bg-canvas-soft">
                        <img
                          src={svgToDataUri(buildSampleDiagramSvg(spec))}
                          alt={spec.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="flex flex-1 flex-col justify-between p-5">
                        <div>
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${sticker.pill}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full shrink-0 ${sticker.dot}`}
                              aria-hidden="true"
                            />
                            <span>{spec.tag}</span>
                          </span>
                          <h3 className="mt-2.5 font-display text-base font-bold tracking-[-0.01em] text-ink transition-colors group-hover:text-primary">
                            {spec.title}
                          </h3>
                          <p className="mt-1 font-mono text-xs text-ink-muted">{spec.subtitle}</p>
                        </div>
                        <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                          <span>{wsCopy.analyzeSampleCta}</span>
                          <ArrowRight
                            className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* STEP 2 — VERIFY WHAT GEMINI READ */}
        {screen === 'verify' && extraction && (
          <section className="space-y-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <span className="badge-pill">{verifyCopy.stepKicker}</span>
                <h1
                  className={`type-heading-1 mt-3 text-ink ${
                    lang !== 'en' ? 'leading-[1.22] tracking-[-0.01em]' : ''
                  }`}
                >
                  {verifyCopy.heading}
                </h1>
              </div>
              <button
                type="button"
                onClick={handleTryAnotherDiagram}
                className="min-h-10 self-start rounded-xs text-sm font-medium text-primary hover:underline underline-offset-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {verifyCopy.uploadDifferent}
              </button>
            </div>

            {!verificationStatus.supported ? (
              <div className="feature-card p-6">
                <div className="flex items-start gap-3 rounded-md border border-accent-orange/40 bg-tint-orange px-4 py-3.5">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-accent-orange" aria-hidden="true" />
                  <div className="space-y-1.5">
                    <h2 className="type-heading-3 text-ink">
                      {extraction.diagram_type === 'ambiguous'
                        ? verifyCopy.ambiguousTitle
                        : verifyCopy.unsupportedTitle}
                    </h2>
                    <p className="text-sm leading-relaxed text-ink-secondary">
                      {extraction.explanation || verifyCopy.unsupportedFallback}
                    </p>
                  </div>
                </div>
                <div className="mt-5">
                  <button
                    type="button"
                    onClick={handleTryAnotherDiagram}
                    className="btn-primary min-h-11 px-5 py-2.5 text-sm"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>{verifyCopy.chooseAnother}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
                {/* Left: Student diagram + Gemini explanation */}
                <div className="space-y-4 lg:col-span-5">
                  {imageDataUrl ? (
                    <div className="overflow-hidden rounded-lg border border-hairline bg-surface p-2">
                      <img
                        src={imageDataUrl}
                        alt="Uploaded physics diagram"
                        referrerPolicy="no-referrer"
                        className="block max-h-72 w-full rounded-md bg-canvas-soft object-contain"
                      />
                    </div>
                  ) : null}

                  <div className="feature-card p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="type-eyebrow text-ink-muted">
                        {verifyCopy.geminiReadingPrefix} · {LANG_LABELS[lang]}
                      </p>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-green/30 bg-tint-green px-2.5 py-0.5 text-xs font-semibold tabular-nums text-accent-green">
                        <span className="h-1.5 w-1.5 rounded-full bg-accent-green" aria-hidden="true" />
                        <span>
                          {verifyCopy.confidenceLabel} {Math.round(extraction.confidence * 100)}%
                        </span>
                      </span>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-ink">
                      {extraction.explanation || extraction.confirmation_note}
                    </p>
                    {extraction.confirmation_note && extraction.explanation ? (
                      <p className="mt-3 border-t border-hairline pt-3 text-xs leading-relaxed text-ink-muted">
                        {extraction.confirmation_note}
                      </p>
                    ) : null}
                  </div>
                </div>

                {/* Right: Editable verification table */}
                <div className="feature-card p-5 sm:p-6 lg:col-span-7">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-hairline">
                          <th className="type-eyebrow pb-3 pr-3 text-ink-muted">{verifyCopy.paramCol}</th>
                          <th className="type-eyebrow pb-3 px-3 text-ink-muted">{verifyCopy.valueCol}</th>
                          <th className="type-eyebrow pb-3 pl-3 text-ink-muted">{verifyCopy.sourceCol}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-hairline">
                        <tr>
                          <td className="py-3.5 pr-3 font-medium text-ink">{verifyCopy.diagramTypeRow}</td>
                          <td className="py-3.5 px-3">
                            <span className="inline-flex items-center gap-2 font-mono text-sm font-medium text-ink">
                              <span
                                className={`h-2 w-2 rounded-full shrink-0 ${archetypeDotClass(
                                  extraction.diagram_type as SupportedArchetype,
                                  extraction.parameters.circuit_topology
                                )}`}
                                aria-hidden="true"
                              />
                              <span>
                                {getArchetypeLabel(
                                  extraction.diagram_type as SupportedArchetype,
                                  extraction.parameters.circuit_topology
                                )}
                              </span>
                            </span>
                          </td>
                          <td className="py-3.5 pl-3 text-xs text-ink-muted">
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
                            invalidMessage: verifyCopy.invalidAngle,
                            lang,
                          });
                          const massSrc = getFieldSourceDisplay({
                            rawSource: extraction.field_sources.mass_kg,
                            extractedValue: extraction.parameters.mass_kg,
                            inputValue: massInput,
                            isValid: verificationStatus.massValid,
                            invalidMessage: verifyCopy.invalidMass,
                            assumedLabel: assumedUnitMass ? verifyCopy.assumedUnitMassLabel : null,
                            lang,
                          });
                          const frictionSrc = getFieldSourceDisplay({
                            rawSource: extraction.field_sources.friction_coefficient,
                            extractedValue: extraction.parameters.friction_coefficient,
                            inputValue: frictionInput,
                            isValid: verificationStatus.frictionValid,
                            invalidMessage: verifyCopy.invalidFriction,
                            assumedLabel: assumedFrictionless ? verifyCopy.assumedFrictionlessLabel : null,
                            lang,
                          });

                          return (
                            <>
                              <tr className={angleSrc.rowHighlighted ? 'bg-tint-orange/70' : ''}>
                                <td className="py-3.5 pr-3 font-medium text-ink">
                                  <label htmlFor="verify-angle">
                                    <ParamLabel english="Angle" symbol="θ" hintKey="angle" lang={lang} />
                                  </label>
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
                                      className="notion-input min-h-10 w-36 font-mono text-sm tabular-nums"
                                    />
                                    <span className="font-mono text-xs text-ink-muted">°</span>
                                  </div>
                                </td>
                                <td className="py-3.5 pl-3 text-xs">
                                  <span className={sourceToneClass(angleSrc.tone)}>{angleSrc.label}</span>
                                </td>
                              </tr>

                              <tr className={massSrc.rowHighlighted ? 'bg-tint-orange/70' : ''}>
                                <td className="py-3.5 pr-3 font-medium text-ink">
                                  <label htmlFor="verify-mass">
                                    <ParamLabel english="Mass" symbol="m" hintKey="mass" lang={lang} />
                                  </label>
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
                                        className="notion-input min-h-10 w-36 font-mono text-sm tabular-nums"
                                      />
                                      <span className="font-mono text-xs text-ink-muted">kg</span>
                                    </div>
                                    <label className="flex min-h-9 cursor-pointer items-center gap-2 text-xs font-medium text-ink-secondary">
                                      <input
                                        type="checkbox"
                                        checked={assumedUnitMass}
                                        onChange={(e) => setAssumedUnitMass(e.target.checked)}
                                        className="h-4 w-4 rounded-xs accent-primary cursor-pointer"
                                      />
                                      <span>{verifyCopy.assumeUnitMassCheckbox}</span>
                                    </label>
                                  </div>
                                </td>
                                <td className="py-3.5 pl-3 text-xs">
                                  <span className={sourceToneClass(massSrc.tone)}>{massSrc.label}</span>
                                </td>
                              </tr>

                              <tr className={frictionSrc.rowHighlighted ? 'bg-tint-orange/70' : ''}>
                                <td className="py-3.5 pr-3 font-medium text-ink">
                                  <label htmlFor="verify-friction">
                                    <ParamLabel
                                      english="Friction coefficient"
                                      symbol="μ"
                                      hintKey="friction"
                                      lang={lang}
                                    />
                                  </label>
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
                                      className="notion-input min-h-10 w-36 font-mono text-sm tabular-nums"
                                    />
                                    <label className="flex min-h-9 cursor-pointer items-center gap-2 text-xs font-medium text-ink-secondary">
                                      <input
                                        type="checkbox"
                                        checked={assumedFrictionless}
                                        onChange={(e) => setAssumedFrictionless(e.target.checked)}
                                        className="h-4 w-4 rounded-xs accent-primary cursor-pointer"
                                      />
                                      <span>{verifyCopy.assumeFrictionlessCheckbox}</span>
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
                            invalidMessage: verifyCopy.invalidLength,
                            lang,
                          });
                          const angleSrc = getFieldSourceDisplay({
                            rawSource: extraction.field_sources.angle_degrees,
                            extractedValue: extraction.parameters.angle_degrees,
                            inputValue: angleInput,
                            isValid: verificationStatus.angleValid,
                            invalidMessage: verifyCopy.invalidAngle,
                            lang,
                          });
                          const massSrc = getFieldSourceDisplay({
                            rawSource: extraction.field_sources.mass_kg,
                            extractedValue: extraction.parameters.mass_kg,
                            inputValue: massInput,
                            isValid: verificationStatus.massValid,
                            invalidMessage: verifyCopy.invalidMass,
                            assumedLabel: assumedUnitMass ? verifyCopy.assumedUnitMassLabel : null,
                            lang,
                          });

                          return (
                            <>
                              <tr className={lengthSrc.rowHighlighted ? 'bg-tint-orange/70' : ''}>
                                <td className="py-3.5 pr-3 font-medium text-ink">
                                  <label htmlFor="verify-length">
                                    <ParamLabel english="String length" symbol="L" hintKey="length" lang={lang} />
                                  </label>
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
                                      className="notion-input min-h-10 w-36 font-mono text-sm tabular-nums"
                                    />
                                    <span className="font-mono text-xs text-ink-muted">m</span>
                                  </div>
                                </td>
                                <td className="py-3.5 pl-3 text-xs">
                                  <span className={sourceToneClass(lengthSrc.tone)}>{lengthSrc.label}</span>
                                </td>
                              </tr>

                              <tr className={angleSrc.rowHighlighted ? 'bg-tint-orange/70' : ''}>
                                <td className="py-3.5 pr-3 font-medium text-ink">
                                  <label htmlFor="verify-pend-angle">
                                    <ParamLabel english="Release angle" symbol="θ₀" hintKey="angle" lang={lang} />
                                  </label>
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
                                      className="notion-input min-h-10 w-36 font-mono text-sm tabular-nums"
                                    />
                                    <span className="font-mono text-xs text-ink-muted">°</span>
                                  </div>
                                </td>
                                <td className="py-3.5 pl-3 text-xs">
                                  <span className={sourceToneClass(angleSrc.tone)}>{angleSrc.label}</span>
                                </td>
                              </tr>

                              <tr className={massSrc.rowHighlighted ? 'bg-tint-orange/70' : ''}>
                                <td className="py-3.5 pr-3 font-medium text-ink">
                                  <label htmlFor="verify-pend-mass">
                                    <ParamLabel english="Bob mass" symbol="m" hintKey="mass" lang={lang} />
                                  </label>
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
                                        className="notion-input min-h-10 w-36 font-mono text-sm tabular-nums"
                                      />
                                      <span className="font-mono text-xs text-ink-muted">kg</span>
                                    </div>
                                    <label className="flex min-h-9 cursor-pointer items-center gap-2 text-xs font-medium text-ink-secondary">
                                      <input
                                        type="checkbox"
                                        checked={assumedUnitMass}
                                        onChange={(e) => setAssumedUnitMass(e.target.checked)}
                                        className="h-4 w-4 rounded-xs accent-primary cursor-pointer"
                                      />
                                      <span>{verifyCopy.assumeUnitMassCheckbox}</span>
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
                            invalidMessage: verifyCopy.invalidVelocity,
                            lang,
                          });
                          const angleSrc = getFieldSourceDisplay({
                            rawSource: extraction.field_sources.angle_degrees,
                            extractedValue: extraction.parameters.angle_degrees,
                            inputValue: angleInput,
                            isValid: verificationStatus.angleValid,
                            invalidMessage: verifyCopy.invalidAngle,
                            lang,
                          });
                          const heightSrc = getFieldSourceDisplay({
                            rawSource: extraction.field_sources.height_m,
                            extractedValue: extraction.parameters.height_m,
                            inputValue: heightInput,
                            isValid: verificationStatus.heightValid,
                            invalidMessage: verifyCopy.invalidHeight,
                            assumedLabel: assumedGroundLevel ? verifyCopy.assumedGroundLevelLabel : null,
                            lang,
                          });

                          return (
                            <>
                              <tr className={velocitySrc.rowHighlighted ? 'bg-tint-orange/70' : ''}>
                                <td className="py-3.5 pr-3 font-medium text-ink">
                                  <label htmlFor="verify-vel">
                                    <ParamLabel english="Launch speed" symbol="v₀" hintKey="speed" lang={lang} />
                                  </label>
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
                                      className="notion-input min-h-10 w-36 font-mono text-sm tabular-nums"
                                    />
                                    <span className="font-mono text-xs text-ink-muted">m/s</span>
                                  </div>
                                </td>
                                <td className="py-3.5 pl-3 text-xs">
                                  <span className={sourceToneClass(velocitySrc.tone)}>{velocitySrc.label}</span>
                                </td>
                              </tr>

                              <tr className={angleSrc.rowHighlighted ? 'bg-tint-orange/70' : ''}>
                                <td className="py-3.5 pr-3 font-medium text-ink">
                                  <label htmlFor="verify-proj-angle">
                                    <ParamLabel english="Launch angle" symbol="θ" hintKey="angle" lang={lang} />
                                  </label>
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
                                      className="notion-input min-h-10 w-36 font-mono text-sm tabular-nums"
                                    />
                                    <span className="font-mono text-xs text-ink-muted">°</span>
                                  </div>
                                </td>
                                <td className="py-3.5 pl-3 text-xs">
                                  <span className={sourceToneClass(angleSrc.tone)}>{angleSrc.label}</span>
                                </td>
                              </tr>

                              <tr className={heightSrc.rowHighlighted ? 'bg-tint-orange/70' : ''}>
                                <td className="py-3.5 pr-3 font-medium text-ink">
                                  <label htmlFor="verify-height">
                                    <ParamLabel english="Release height" symbol="h" hintKey="height" lang={lang} />
                                  </label>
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
                                        className="notion-input min-h-10 w-36 font-mono text-sm tabular-nums"
                                      />
                                      <span className="font-mono text-xs text-ink-muted">m</span>
                                    </div>
                                    <label className="flex min-h-9 cursor-pointer items-center gap-2 text-xs font-medium text-ink-secondary">
                                      <input
                                        type="checkbox"
                                        checked={assumedGroundLevel}
                                        onChange={(e) => setAssumedGroundLevel(e.target.checked)}
                                        className="h-4 w-4 rounded-xs accent-primary cursor-pointer"
                                      />
                                      <span>{verifyCopy.assumeGroundLevelCheckbox}</span>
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
                              <tr className={voltageSrc.rowHighlighted ? 'bg-tint-orange/70' : ''}>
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
                                      className="notion-input min-h-10 w-36 font-mono text-sm tabular-nums"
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
                                    const isOptionalBulb =
                                      verificationStatus.branchIsOptionalIndicator[idx] ?? false;
                                    const branchSrc = getFieldSourceDisplay({
                                      rawSource:
                                        extraction.field_sources.branch_resistances_ohm[idx] ?? 'missing',
                                      extractedValue:
                                        extraction.parameters.branch_resistances_ohm[idx] ?? null,
                                      inputValue: inputVal,
                                      isValid: verificationStatus.branchResistancesValid[idx] ?? false,
                                      invalidMessage: verifyCopy.invalidResistance,
                                      optionalIndicator: isOptionalBulb,
                                      lang,
                                    });
                                    const inputId = `verify-branch-resistance-${idx + 1}`;
                                    return (
                                      <tr
                                        key={inputId}
                                        className={branchSrc.rowHighlighted ? 'bg-tint-orange/70' : ''}
                                      >
                                        <td className="py-3.5 pr-3 font-medium text-ink">
                                          <label htmlFor={inputId}>
                                            {isOptionalBulb ? (
                                              verifyCopy.bulbBranchLabel(idx + 1)
                                            ) : (
                                              <ParamLabel
                                                english={`Branch ${idx + 1} resistance`}
                                                symbol={branchSymbol(idx + 1)}
                                                hintKey="resistance"
                                                lang={lang}
                                              />
                                            )}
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
                                              placeholder={
                                                isOptionalBulb
                                                  ? verifyCopy.placeholderOptionalUnknown
                                                  : verifyCopy.placeholderNotWritten
                                              }
                                              className="notion-input min-h-10 w-36 font-mono text-sm tabular-nums"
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
                                <tr className={resistanceSrc.rowHighlighted ? 'bg-tint-orange/70' : ''}>
                                  <td className="py-3.5 pr-3 font-medium text-ink">
                                    <label htmlFor="verify-resistance">
                                      <ParamLabel
                                        english="Total resistance"
                                        symbol="R"
                                        hintKey="resistance"
                                        lang={lang}
                                      />
                                    </label>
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
                                        className="notion-input min-h-10 w-36 font-mono text-sm tabular-nums"
                                      />
                                      <span className="font-mono text-xs text-ink-muted">Ω</span>
                                    </div>
                                  </td>
                                  <td className="py-3.5 pl-3 text-xs">
                                    <span className={sourceToneClass(resistanceSrc.tone)}>{resistanceSrc.label}</span>
                                  </td>
                                </tr>
                              )}

                              <tr className={switchSrc.rowHighlighted ? 'bg-tint-orange/70' : ''}>
                                <td className="py-3.5 pr-3 font-medium text-ink">
                                  <span>{verifyCopy.switchLabel}</span>
                                </td>
                                <td className="py-3.5 px-3">
                                  <div
                                    className="inline-grid grid-cols-2 gap-1 rounded-md border border-hairline bg-surface p-1"
                                    role="group"
                                    aria-label={verifyCopy.switchLabel}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => setSwitchClosedInput(false)}
                                      aria-pressed={switchClosedInput === false}
                                      className={`min-h-9 rounded-sm px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                                        switchClosedInput === false
                                          ? 'bg-primary text-on-primary'
                                          : 'text-ink-secondary hover:bg-canvas-soft hover:text-ink'
                                      }`}
                                    >
                                      {verifyCopy.switchOpen}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setSwitchClosedInput(true)}
                                      aria-pressed={switchClosedInput === true}
                                      className={`min-h-9 rounded-sm px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                                        switchClosedInput === true
                                          ? 'bg-primary text-on-primary'
                                          : 'text-ink-secondary hover:bg-canvas-soft hover:text-ink'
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

                  <div className="mt-6 flex flex-col items-stretch justify-between gap-3 border-t border-hairline pt-5 sm:flex-row sm:items-center">
                    <p className="text-xs text-ink-muted">
                      {verificationStatus.canProceed
                        ? verifyCopy.footerReady
                        : verifyCopy.footerBlocked}
                    </p>
                    <button
                      type="button"
                      disabled={!verificationStatus.canProceed}
                      onClick={handleConfirmValues}
                      className="btn-primary min-h-12 px-6 py-2.5 text-sm shrink-0 disabled:bg-hairline-strong disabled:text-ink-muted disabled:opacity-100"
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
                <span className="badge-pill">
                  Step 3 of 5 · Predict &amp; Simulate · {activeArchetypeLabel}
                </span>
                <h1
                  className={`type-heading-1 mt-3 text-ink ${
                    lang !== 'en' ? 'leading-[1.22] tracking-[-0.01em]' : ''
                  }`}
                >
                  {wsCopy.step3Heading}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-3 self-start sm:self-end">
                {activeArchetype === 'inclined_plane' && simAssumedFrictionless ? (
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-accent-orange/35 bg-tint-orange px-3 py-1.5 text-xs font-medium text-accent-orange-deep">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-accent-orange" aria-hidden="true" />
                    <span>{wsCopy.assumedFrictionZeroBadge}</span>
                  </div>
                ) : null}
                {(activeArchetype === 'inclined_plane' || activeArchetype === 'simple_pendulum') &&
                simAssumedUnitMass ? (
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-accent-orange/35 bg-tint-orange px-3 py-1.5 text-xs font-medium text-accent-orange-deep">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-accent-orange" aria-hidden="true" />
                    <span>{wsCopy.assumedMassOneBadge}</span>
                  </div>
                ) : null}
                {activeArchetype === 'projectile' && simAssumedGroundLevel ? (
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-accent-orange/35 bg-tint-orange px-3 py-1.5 text-xs font-medium text-accent-orange-deep">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-accent-orange" aria-hidden="true" />
                    <span>{wsCopy.assumedHeightZeroBadge}</span>
                  </div>
                ) : null}
                {activeArchetype === 'electric_circuit' && isParallelCircuit && (() => {
                  const enteredNums = simStudentEnteredBulbBranches
                    .map((v, i) => (v && simBranchResistances[i] !== null ? i + 1 : 0))
                    .filter((n) => n > 0);
                  return enteredNums.length > 0 ? (
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-accent-orange/35 bg-tint-orange px-3 py-1.5 text-xs font-medium text-accent-orange-deep">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-accent-orange" aria-hidden="true" />
                      <span>{circuitCopy.studentAssumedBulbBadge(enteredNums)}</span>
                    </div>
                  ) : null;
                })()}
                <button
                  type="button"
                  onClick={handleTryAnotherDiagram}
                  className="min-h-10 rounded-xs text-sm font-medium text-primary hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  {wsCopy.tryAnotherDiagram}
                </button>
              </div>
            </div>

            {/* Mandatory Prediction Gate before Play */}
            <div className="feature-card-elevated p-5 sm:p-6">
              <div>
                <p className="type-eyebrow inline-flex items-center gap-1.5 text-accent-orange-deep">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent-orange" aria-hidden="true" />
                  <span>{predictionCopy.gateKicker}</span>
                </p>
                <h2 className="type-heading-3 mt-1.5 text-ink">
                  {activePredictionBundle.question}
                </h2>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {activePredictionBundle.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={hasPlayedOnce}
                    onClick={() => setPrediction(opt.id)}
                    aria-pressed={prediction === opt.id}
                    className={`min-h-12 rounded-md border px-4 py-3 text-left text-xs font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                      prediction === opt.id
                        ? 'border-primary bg-primary-tint text-ink shadow-soft'
                        : hasPlayedOnce
                          ? 'border-hairline bg-canvas-soft text-ink-faint opacity-75'
                          : 'border-hairline bg-surface text-ink-secondary hover:border-primary/50 hover:text-ink'
                    } ${hasPlayedOnce ? 'cursor-default' : 'cursor-pointer'}`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {isOutcomeRevealed && predictionVerdict ? (
                <div className="mt-4 border-t border-hairline pt-4">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent-green" aria-hidden="true" />
                    <p className="text-xs font-semibold leading-relaxed text-ink">
                      {predictionVerdict}
                    </p>
                  </div>
                  {paramsChanged ? (
                    <p className="mt-1.5 pl-6 text-xs font-medium text-accent-orange-deep">
                      {predictionCopy.paramsChangedNote}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>

            {/* Live Simulation Stage + Controls */}
            <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-8">
                <div className="feature-card-elevated overflow-hidden">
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
                      branchKinds={isParallelCircuit ? simBranchKinds : undefined}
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

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline bg-surface px-5 py-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={!prediction}
                        onClick={handleTogglePlay}
                        className={
                          isOutcomeRevealed
                            ? `btn-utility min-h-11 px-4 py-2 text-xs font-semibold shrink-0 ${
                                isPlaying
                                  ? 'border-primary bg-primary-tint text-primary hover:bg-primary-tint hover:border-primary'
                                  : ''
                              }`
                            : 'btn-primary min-h-11 px-5 py-2 text-xs font-semibold shrink-0 disabled:bg-hairline-strong disabled:text-ink-muted disabled:opacity-100'
                        }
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
                        className="btn-utility min-h-11 px-3.5 py-2 text-xs shrink-0"
                      >
                        <RotateCcw className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                        <span>{predictionCopy.resetLabel}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSketchMode((v) => !v)}
                        aria-pressed={sketchMode}
                        className={`btn-utility min-h-11 px-3.5 py-2 text-xs shrink-0 ${
                          sketchMode
                            ? 'border-primary bg-primary-tint text-primary hover:bg-primary-tint hover:border-primary'
                            : 'text-ink-secondary hover:text-ink'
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
                          className={`btn-utility min-h-11 px-3.5 py-2 text-xs shrink-0 ${
                            isOutcomeRevealed && showVectors
                              ? 'border-primary bg-primary-tint text-primary hover:bg-primary-tint hover:border-primary'
                              : 'text-ink-secondary hover:text-ink'
                          }`}
                        >
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Vectors</span>
                        </button>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      {isOutcomeRevealed && activeArchetype === 'inclined_plane' ? (
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-semibold tracking-wide whitespace-nowrap shrink-0 ${
                            inclineMetrics.isSliding
                              ? 'border-accent-orange/35 bg-tint-orange text-accent-orange-deep'
                              : 'border-accent-green/35 bg-tint-green text-accent-green'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              inclineMetrics.isSliding ? 'bg-accent-orange' : 'bg-accent-green'
                            }`}
                            aria-hidden="true"
                          />
                          <span>{inclineMetrics.isSliding ? 'SLIDING' : 'STATIC'}</span>
                        </span>
                      ) : null}

                      {isOutcomeRevealed && activeArchetype === 'electric_circuit' ? (
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-semibold tracking-wide whitespace-nowrap shrink-0 ${
                            !simSwitchClosed
                              ? 'border-accent-orange/35 bg-tint-orange text-accent-orange-deep'
                              : !isPlaying
                                ? 'border-hairline bg-canvas-soft text-ink-secondary'
                                : 'border-accent-green/35 bg-tint-green text-accent-green'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              !simSwitchClosed
                                ? 'bg-accent-orange'
                                : !isPlaying
                                  ? 'bg-ink-faint'
                                  : 'bg-accent-green'
                            }`}
                            aria-hidden="true"
                          />
                          <span>
                            {!simSwitchClosed
                              ? circuitCopy.statusSwitchOpen
                              : !isPlaying
                                ? circuitCopy.statusPaused
                                : circuitMetrics.currentA === null
                                  ? circuitCopy.statusFlowingUnknownTotals
                                  : circuitCopy.statusCurrentFlowing}
                          </span>
                        </span>
                      ) : null}

                      <button
                        type="button"
                        onClick={() => {
                          setIsPlaying(false);
                          setScreen('teachBack');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className={
                          isOutcomeRevealed
                            ? 'btn-primary min-h-11 px-5 py-2 text-xs font-semibold shrink-0'
                            : 'btn-utility min-h-11 px-4 py-2 text-xs font-semibold shrink-0'
                        }
                      >
                        <span>{wsCopy.teachItBackButton}</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Deterministic tabular readouts: confirmed params before Play, live outcomes after Play */}
                  <div className="grid grid-cols-2 divide-x divide-y divide-hairline border-t border-hairline bg-canvas-soft sm:grid-cols-4 sm:divide-y-0">
                    {(isOutcomeRevealed ? liveReadouts : confirmedParamReadouts).map(
                      (r: { label: string; value: string; localHint?: string }) => {
                        const isDenseParallelBranches =
                          isOutcomeRevealed &&
                          activeArchetype === 'electric_circuit' &&
                          isParallelCircuit &&
                          r.label === circuitCopy.branchCurrentsLabel &&
                          circuitMetrics.branches.length >= 3;
                        const localHint = !isOutcomeRevealed ? r.localHint : undefined;
                      const displayLabel = localHint
                        ? r.label.replace(/\s*\(([^()]+)\)$/, ' $1')
                        : r.label;
                      return (
                        <div key={r.label} className="px-4 py-3">
                          <p className="text-[11px] font-medium text-ink-muted">
                            {displayLabel}
                            {localHint ? (
                              <span className="ml-1 text-[10px] font-normal text-ink-faint">
                                ({localHint})
                              </span>
                            ) : null}
                          </p>
                          <p
                            className={`mt-0.5 font-mono font-medium tabular-nums text-ink ${
                              isDenseParallelBranches ? 'text-xs leading-snug' : 'text-sm'
                            }`}
                          >
                            {r.value}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right: Confirmed parameters (locked before Play) / Live parameter sliders (after Play) */}
              <div className="feature-card p-6 space-y-5 lg:col-span-4">
                <div>
                  <h3 className="type-title text-ink">
                    {isOutcomeRevealed ? wsCopy.liveParamsTitle : predictionCopy.confirmedParamsTitle}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                    {isOutcomeRevealed
                      ? wsCopy.liveParamsHint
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
                            <ParamLabel english="Slope angle" symbol="θ" hintKey="angle" lang={lang} />
                          </label>
                          <span className="font-mono font-medium tabular-nums text-primary">{simAngle}°</span>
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
                            <ParamLabel english="Block mass" symbol="m" hintKey="mass" lang={lang} />
                          </label>
                          <span className="font-mono font-medium tabular-nums text-primary">{simMass.toFixed(1)} kg</span>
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
                            <ParamLabel
                              english="Kinetic friction"
                              symbol="μₖ"
                              hintKey="friction"
                              lang={lang}
                            />
                          </label>
                          <span className="font-mono font-medium tabular-nums text-primary">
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
                          <ParamLabel english="String length" symbol="L" hintKey="length" lang={lang} />
                        </label>
                        <span className="font-mono font-medium tabular-nums text-primary">{simLength.toFixed(1)} m</span>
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
                          <ParamLabel english="Release angle" symbol="θ₀" hintKey="angle" lang={lang} />
                        </label>
                        <span className="font-mono font-medium tabular-nums text-primary">{simAngle}°</span>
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
                          <ParamLabel english="Bob mass" symbol="m" hintKey="mass" lang={lang} />
                        </label>
                        <span className="font-mono font-medium tabular-nums text-primary">{simMass.toFixed(1)} kg</span>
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
                          <ParamLabel english="Launch speed" symbol="v₀" hintKey="speed" lang={lang} />
                        </label>
                        <span className="font-mono font-medium tabular-nums text-primary">{simVelocity} m/s</span>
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
                          <ParamLabel english="Launch angle" symbol="θ" hintKey="angle" lang={lang} />
                        </label>
                        <span className="font-mono font-medium tabular-nums text-primary">{simAngle}°</span>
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
                          <ParamLabel english="Release height" symbol="h" hintKey="height" lang={lang} />
                        </label>
                        <span className="font-mono font-medium tabular-nums text-primary">{simHeight} m</span>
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
                        <span className="font-mono font-medium tabular-nums text-primary">{simVoltage} V</span>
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
                          const isBulbOnly = simBranchKinds[idx] === 'bulb_only';
                          if (val === null) {
                            const inputId = `ws-branch-optional-${idx + 1}`;
                            const draft = optionalBulbDrafts[idx] ?? '';
                            const parsedDraft = draft.trim() === '' ? NaN : Number(draft.trim());
                            const draftValid =
                              Number.isFinite(parsedDraft) &&
                              parsedDraft >= 0.1 &&
                              parsedDraft <= 1000;
                            const applyDraft = () => {
                              if (!draftValid) return;
                              setSimBranchResistances((prev) =>
                                prev.map((r, i) => (i === idx ? parsedDraft : r))
                              );
                              if (idx === 0) {
                                setSimResistance(parsedDraft);
                              }
                              const matchesDiagramRead =
                                extraction?.field_sources.branch_resistances_ohm[idx] ===
                                  'read_from_diagram' &&
                                extraction?.parameters.branch_resistances_ohm[idx] === parsedDraft;
                              setSimStudentEnteredBulbBranches((prev) =>
                                simBranchResistances.map((_, i) =>
                                  i === idx ? !matchesDiagramRead : Boolean(prev[i])
                                )
                              );
                              setOptionalBulbDrafts((prev) =>
                                simBranchResistances.map((_, i) =>
                                  i === idx ? String(parsedDraft) : (prev[i] ?? '')
                                )
                              );
                            };
                            return (
                              <div key={`ws-branch-${idx + 1}`}>
                                <div className="flex items-center justify-between gap-2 text-xs">
                                  <label htmlFor={inputId} className="font-medium text-ink">
                                    {verifyCopy.bulbBranchLabel(idx + 1)}
                                  </label>
                                  <span className="font-mono font-medium text-accent-orange-deep">
                                    {circuitCopy.unknownValue}
                                  </span>
                                </div>
                                <div className="mt-1.5 flex items-center gap-1.5">
                                  <input
                                    id={inputId}
                                    type="number"
                                    min={0.1}
                                    max={1000}
                                    step="any"
                                    disabled={!isOutcomeRevealed}
                                    value={draft}
                                    onChange={(e) => {
                                      const nextDraft = e.target.value;
                                      setOptionalBulbDrafts((prev) =>
                                        simBranchResistances.map((_, i) =>
                                          i === idx ? nextDraft : (prev[i] ?? '')
                                        )
                                      );
                                    }}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter' && isOutcomeRevealed && draftValid) {
                                        e.preventDefault();
                                        applyDraft();
                                      }
                                    }}
                                    placeholder={verifyCopy.placeholderOptionalUnknown}
                                    className="notion-input min-h-9 min-w-0 flex-1 font-mono text-xs tabular-nums"
                                  />
                                  <span className="font-mono text-xs text-ink-muted shrink-0">Ω</span>
                                  <button
                                    type="button"
                                    disabled={!isOutcomeRevealed || !draftValid}
                                    onClick={applyDraft}
                                    className="btn-utility min-h-9 px-3 py-1 text-xs shrink-0"
                                  >
                                    {circuitCopy.optionalBulbApply}
                                  </button>
                                </div>
                                <p className="mt-1 text-[11px] leading-snug text-ink-muted">
                                  {circuitCopy.optionalBulbInputHint}
                                </p>
                              </div>
                            );
                          }

                          const confirmedVal =
                            confirmedParams.branch_resistances_ohm?.[idx] ?? val;
                          const sliderId = `ws-branch-resistance-${idx + 1}`;
                          return (
                            <div key={`ws-branch-${idx + 1}`}>
                              <div className="flex items-center justify-between text-xs">
                                <label htmlFor={sliderId} className="font-medium text-ink">
                                  <ParamLabel
                                    english={`Branch ${idx + 1} resistance`}
                                    symbol={branchSymbol(idx + 1)}
                                    hintKey="resistance"
                                    lang={lang}
                                  />
                                </label>
                                <span className="font-mono font-medium tabular-nums text-primary">
                                  {val} Ω
                                </span>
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
                                  if (isBulbOnly) {
                                    const matchesDiagramRead =
                                      extraction?.field_sources.branch_resistances_ohm[idx] ===
                                        'read_from_diagram' &&
                                      extraction?.parameters.branch_resistances_ohm[idx] === next;
                                    setSimStudentEnteredBulbBranches((prev) =>
                                      simBranchResistances.map((_, i) =>
                                        i === idx ? !matchesDiagramRead : Boolean(prev[i])
                                      )
                                    );
                                    setOptionalBulbDrafts((prev) =>
                                      simBranchResistances.map((_, i) =>
                                        i === idx ? String(next) : (prev[i] ?? '')
                                      )
                                    );
                                  }
                                }}
                                className="kk-slider disabled:cursor-not-allowed disabled:opacity-50"
                              />
                              {isBulbOnly ? (
                                <div className="mt-0.5 flex justify-end">
                                  <button
                                    type="button"
                                    disabled={!isOutcomeRevealed}
                                    onClick={() => {
                                      setSimBranchResistances((prev) =>
                                        prev.map((r, i) => (i === idx ? null : r))
                                      );
                                      setSimStudentEnteredBulbBranches((prev) =>
                                        simBranchResistances.map((_, i) =>
                                          i === idx ? false : Boolean(prev[i])
                                        )
                                      );
                                      setOptionalBulbDrafts((prev) =>
                                        simBranchResistances.map((_, i) =>
                                          i === idx ? '' : (prev[i] ?? '')
                                        )
                                      );
                                    }}
                                    className="rounded-xs text-[11px] font-medium text-ink-muted underline-offset-2 hover:text-ink hover:underline disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                                  >
                                    {circuitCopy.optionalBulbClear}
                                  </button>
                                </div>
                              ) : null}
                            </div>
                          );
                        })}
                      </>
                    ) : (() => {
                      const confirmedR = confirmedParams.total_resistance_ohm ?? simResistance;
                      return (
                        <div>
                          <div className="flex items-center justify-between text-xs">
                            <label htmlFor="ws-resistance" className="font-medium text-ink">
                              <ParamLabel
                                english="Total resistance"
                                symbol="R"
                                hintKey="resistance"
                                lang={lang}
                              />
                            </label>
                            <span className="font-mono font-medium tabular-nums text-primary">{simResistance} Ω</span>
                          </div>
                          <input
                            id="ws-resistance"
                            type="range"
                            disabled={!isOutcomeRevealed}
                            min={Math.min(1, confirmedR)}
                            max={Math.max(100, confirmedR)}
                            step={sliderStep(confirmedR, 1, 0.1)}
                            value={simResistance}
                            onChange={(e) => setSimResistance(Number(e.target.value))}
                            className="kk-slider disabled:cursor-not-allowed disabled:opacity-50"
                          />
                        </div>
                      );
                    })()}

                    <div className="space-y-2 pt-1">
                      <span className="block text-xs font-medium text-ink">
                        {circuitCopy.circuitSwitchLabel}
                      </span>
                      <div
                        className="grid grid-cols-2 gap-1 rounded-md border border-hairline bg-canvas-soft p-1"
                        role="group"
                        aria-label={circuitCopy.circuitSwitchLabel}
                      >
                        <button
                          type="button"
                          disabled={!isOutcomeRevealed}
                          onClick={() => setSimSwitchClosed(false)}
                          aria-pressed={!simSwitchClosed}
                          className={`min-h-10 rounded-sm px-3 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                            !simSwitchClosed
                              ? 'bg-primary text-on-primary'
                              : 'text-ink-secondary hover:bg-surface hover:text-ink'
                          }`}
                        >
                          {circuitCopy.switchOpen}
                        </button>
                        <button
                          type="button"
                          disabled={!isOutcomeRevealed}
                          onClick={() => setSimSwitchClosed(true)}
                          aria-pressed={simSwitchClosed}
                          className={`min-h-10 rounded-sm px-3 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                            simSwitchClosed
                              ? 'bg-primary text-on-primary'
                              : 'text-ink-secondary hover:bg-surface hover:text-ink'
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

                <div className="border-t border-hairline pt-4 text-xs leading-relaxed text-ink-muted">
                  <p className="font-semibold text-ink">{wsCopy.readyToCheckTitle}</p>
                  <p className="mt-1">
                    {wsCopy.readyToCheckBodyPrefix}{' '}
                    <span className="font-semibold text-ink">{wsCopy.teachItBackButton}</span>{' '}
                    {wsCopy.readyToCheckBodySuffix}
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
              ? wsCopy.inclineTeachBackPlaceholder
              : activeArchetype === 'simple_pendulum'
                ? wsCopy.pendulumTeachBackPlaceholder
                : activeArchetype === 'electric_circuit'
                  ? isParallelCircuit
                    ? circuitCopy.parallelTeachBackPlaceholder
                    : circuitCopy.teachBackPlaceholder
                  : wsCopy.projectileTeachBackPlaceholder;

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
            <div className={heading ? 'mt-5 border-t border-hairline pt-5' : ''}>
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
                className="notion-input w-full p-3.5 text-sm leading-relaxed"
              />

              {gradeError ? (
                <p role="alert" className="mt-3 text-xs font-medium text-accent-orange-deep">
                  {gradeError}
                </p>
              ) : null}

              <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={() => setScreen('simulate')}
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xs text-xs font-medium text-ink-secondary hover:text-ink cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{wsCopy.backToSimulation}</span>
                </button>

                <button
                  type="button"
                  disabled={grading}
                  onClick={() => void handleSubmitTeachBack()}
                  className="btn-primary min-h-12 px-6 py-2.5 text-sm shrink-0"
                >
                  {grading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                  <span>{grading ? wsCopy.checkingUnderstanding : wsCopy.submitExplanation}</span>
                </button>
              </div>
            </div>
          );

          return (
            <section className="mx-auto max-w-3xl space-y-6">
              <div>
                <span className="badge-pill">Step 4 of 5 · Teach It Back</span>
                <h1
                  className={`type-heading-1 mt-3 text-ink ${
                    lang !== 'en' ? 'leading-[1.22] tracking-[-0.01em]' : ''
                  }`}
                >
                  {wsCopy.step4Heading}
                </h1>
                <p className="type-body-sm mt-2.5 leading-relaxed text-ink-secondary">
                  {wsCopy.step4Sub}
                </p>
              </div>

              {/* Current simulation snapshot */}
              <div className="feature-card flex flex-col gap-1 px-5 py-3.5 text-xs text-ink-secondary">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-accent-teal shrink-0" aria-hidden="true" />
                  <span className="font-semibold text-ink">{activeArchetypeLabel}</span>
                </div>
                <p className="font-mono leading-relaxed tabular-nums text-ink-secondary">{observedSummary}</p>
              </div>

              <div className="feature-card-elevated p-5 sm:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <label htmlFor="teach-back-input" className="text-xs font-semibold text-ink">
                    {wsCopy.yourExplanationLabel} ({LANG_LABELS[lang]})
                  </label>

                  <div
                    role="group"
                    aria-label="Teach-back input mode"
                    className="inline-grid grid-cols-2 gap-1 rounded-md border border-hairline bg-canvas-soft p-1"
                  >
                    <button
                      type="button"
                      aria-pressed={teachBackMode === 'type'}
                      onClick={() => {
                        setTeachBackMode('type');
                        setGradeError('');
                      }}
                      className={`inline-flex min-h-9 items-center justify-center rounded-sm px-3.5 py-1.5 text-xs transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                        teachBackMode === 'type'
                          ? 'bg-surface font-semibold text-primary shadow-soft'
                          : 'font-medium text-ink-secondary hover:text-ink'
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
                      className={`inline-flex min-h-9 items-center justify-center gap-1.5 rounded-sm px-3.5 py-1.5 text-xs transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                        teachBackMode === 'speak'
                          ? 'bg-surface font-semibold text-primary shadow-soft'
                          : 'font-medium text-ink-secondary hover:text-ink'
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
                    <p className="flex items-start gap-2 rounded-md border border-hairline bg-canvas-soft px-3.5 py-2.5 text-xs leading-relaxed text-ink-secondary">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent-teal" aria-hidden="true" />
                      <span>{voiceCopy.privacyLine}</span>
                    </p>

                    {effectiveVoiceBlock ? (
                      <div className="space-y-3">
                        <div
                          role="alert"
                          className="flex items-start gap-2.5 rounded-md border border-accent-orange/40 bg-tint-orange px-4 py-3 text-xs leading-relaxed text-accent-orange-deep"
                        >
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-accent-orange" aria-hidden="true" />
                          <div className="space-y-2">
                            <p className="font-medium">{voiceBlockMessage}</p>
                            {effectiveVoiceBlock !== 'unsupported' ? (
                              <button
                                type="button"
                                onClick={() => void handleStartRecording()}
                                className="btn-utility min-h-9 px-3 py-1 text-xs"
                              >
                                <Mic className="h-3.5 w-3.5 text-ink-secondary" aria-hidden="true" />
                                <span>{voiceCopy.tryMicAgain}</span>
                              </button>
                            ) : null}
                          </div>
                        </div>

                        {renderTypedForm(voiceCopy.typedFallbackHeading)}
                      </div>
                    ) : (
                      <>
                        <div className="rounded-lg border border-hairline bg-canvas-soft p-5">
                          <div className="flex flex-wrap items-center justify-between gap-4">
                            <div className="flex items-center gap-3.5">
                              {voiceState === 'recording' ? (
                                <button
                                  type="button"
                                  onClick={() => handleStopRecording(false)}
                                  className="inline-flex min-h-12 items-center gap-2 rounded-full border border-accent-orange bg-surface px-5 py-2.5 text-sm font-semibold text-accent-orange-deep shadow-soft transition-colors hover:bg-tint-orange whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                                >
                                  <span
                                    className="h-2.5 w-2.5 rounded-full bg-accent-orange animate-pulse shrink-0"
                                    aria-hidden="true"
                                  />
                                  <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                                  <span>{voiceCopy.stopRecording}</span>
                                </button>
                              ) : voiceState === 'recorded' ? (
                                <button
                                  type="button"
                                  disabled={grading}
                                  onClick={() => void handleStartRecording()}
                                  className="btn-utility min-h-12 px-4 py-2.5 text-sm shrink-0"
                                >
                                  <RotateCcw className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                                  <span>{voiceCopy.reRecord}</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={grading}
                                  onClick={() => void handleStartRecording()}
                                  className="btn-primary min-h-12 px-5 py-2.5 text-sm shrink-0"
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

                        {voiceError ? (
                          <div
                            role="alert"
                            className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-accent-orange/40 bg-tint-orange px-4 py-3 text-xs font-medium text-accent-orange-deep"
                          >
                            <span>{voiceError}</span>
                            <button
                              type="button"
                              onClick={() => {
                                setTeachBackMode('type');
                                setGradeError('');
                              }}
                              className="font-semibold text-primary hover:underline underline-offset-4 cursor-pointer"
                            >
                              {voiceCopy.switchToType}
                            </button>
                          </div>
                        ) : null}

                        <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <button
                            type="button"
                            onClick={() => setScreen('simulate')}
                            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xs text-xs font-medium text-ink-secondary hover:text-ink cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{wsCopy.backToSimulation}</span>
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
                            className="btn-primary min-h-12 px-6 py-2.5 text-sm shrink-0 disabled:bg-hairline-strong disabled:text-ink-muted disabled:opacity-100"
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
                  <span className="badge-pill">Step 5 of 5 · Understanding Check</span>
                  <h1
                    className={`type-heading-1 mt-3 text-ink ${
                      lang !== 'en' ? 'leading-[1.22] tracking-[-0.01em]' : ''
                    }`}
                  >
                    {voiceCopy.inconclusiveTitle}
                  </h1>
                </div>

                <div className="feature-card-elevated space-y-5 p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-orange/35 bg-tint-orange px-3 py-1 text-xs font-semibold text-accent-orange-deep">
                      <AlertTriangle className="h-3.5 w-3.5 text-accent-orange" aria-hidden="true" />
                      <span>{voiceCopy.inconclusiveBadge}</span>
                    </span>
                    <span className="text-xs text-ink-muted">
                      {activeArchetypeLabel} · {LANG_LABELS[lang]}
                    </span>
                  </div>

                  <div className="rounded-md border border-hairline bg-canvas-soft px-4 py-3.5">
                    <p className="type-eyebrow text-ink-muted">{voiceCopy.weHeardLabel}</p>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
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
                        className="btn-primary min-h-12 px-5 py-2.5 text-sm shrink-0"
                      >
                        <Mic className="h-4 w-4" aria-hidden="true" />
                        <span>{voiceCopy.recordAgain}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleEditTranscriptAndRecheck}
                        className="btn-secondary min-h-12 px-5 py-2.5 text-sm shrink-0"
                      >
                        <PenTool className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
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
                      className="inline-flex min-h-11 items-center justify-center rounded-xs text-sm font-medium text-primary hover:underline underline-offset-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      {wsCopy.tryAnotherDiagram}
                    </button>
                  </div>
                </div>
              </section>
            );
          }

          const coveredCount = Math.max(0, Math.min(3, teachBackResult.rubric_coverage ?? 0));

          return (
            <section className="mx-auto max-w-3xl space-y-6">
              <div>
                <span className="badge-pill">Step 5 of 5 · Understanding Check</span>
                <h1 className="type-heading-1 mt-3 text-ink">
                  Understanding Check
                </h1>
              </div>

              {isVoiceResult ? (
                <div className="feature-card space-y-3 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="type-eyebrow text-ink-muted">
                      {voiceCopy.weHeardLabel}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      {teachBackResult.detected_language ? (
                        <span className="rounded-full border border-hairline bg-canvas-soft px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary">
                          {voiceCopy.detectedLanguageLabels[teachBackResult.detected_language]}
                        </span>
                      ) : null}
                      {teachBackResult.audio_clarity === 'partial' ? (
                        <span className="rounded-full border border-accent-orange/35 bg-tint-orange px-2.5 py-0.5 text-[11px] font-semibold text-accent-orange-deep">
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
                      className="btn-utility min-h-10 text-xs"
                    >
                      <PenTool className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                      <span>{voiceCopy.editTranscriptAndRecheck}</span>
                    </button>
                  </div>
                </div>
              ) : null}

              {/* Rubric Coverage Summary Card (Light Notion daylight card) */}
              <div className="feature-card-elevated px-6 py-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="type-eyebrow text-ink-muted">{wsCopy.rubricCoverageTitle}</p>
                    <p className="type-heading-2 mt-1 tabular-nums text-ink">
                      {wsCopy.principlesCountLabel(teachBackResult.rubric_coverage ?? 0)}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-canvas-soft px-3 py-1 text-xs font-medium text-ink-secondary">
                    <span
                      className={`h-1.5 w-1.5 rounded-full shrink-0 ${archetypeDotClass(
                        activeArchetype,
                        isParallelCircuit ? 'parallel' : 'series'
                      )}`}
                      aria-hidden="true"
                    />
                    <span>
                      {activeArchetypeLabel} · {LANG_LABELS[lang]}
                    </span>
                  </span>
                </div>
                <div
                  className="mt-4 grid grid-cols-3 gap-2"
                  role="img"
                  aria-label={`${coveredCount} of 3 rubric principles covered`}
                >
                  {[0, 1, 2].map((seg) => (
                    <div
                      key={seg}
                      className={`h-2 rounded-full transition-colors ${
                        seg < coveredCount ? 'bg-accent-green' : 'bg-hairline'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Two side-by-side outcome cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <article className="feature-card border-t-[3px] border-t-accent-green p-5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-tint-green px-2.5 py-0.5 text-xs font-semibold text-accent-green">
                    <span className="h-1.5 w-1.5 rounded-full bg-accent-green" aria-hidden="true" />
                    <span>{wsCopy.gotRightBadge}</span>
                  </span>
                  <p className="mt-3 text-sm leading-relaxed text-ink">
                    {teachBackResult.correct_point ?? wsCopy.gotRightFallback}
                  </p>
                </article>

                <article className="feature-card border-t-[3px] border-t-accent-orange p-5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-tint-orange px-2.5 py-0.5 text-xs font-semibold text-accent-orange-deep">
                    <span className="h-1.5 w-1.5 rounded-full bg-accent-orange" aria-hidden="true" />
                    <span>{wsCopy.misconceptionBadge}</span>
                  </span>
                  <p className="mt-3 text-sm leading-relaxed text-ink">
                    {teachBackResult.misconception ?? wsCopy.noMisconceptionFallback}
                  </p>
                </article>
              </div>

              {/* Detailed feedback, principles demonstrated, and follow-up experiment */}
              <div className="feature-card space-y-5 p-5 sm:p-6">
                <div>
                  <p className="type-eyebrow text-ink-muted">{wsCopy.feedbackLabel}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink">{teachBackResult.feedback}</p>
                </div>

                {teachBackResult.principles_met.length > 0 ? (
                  <div className="border-t border-hairline pt-4">
                    <p className="type-eyebrow text-ink-muted">{wsCopy.principlesDemonstratedLabel}</p>
                    <ul className="mt-2.5 space-y-2 text-sm text-ink">
                      {teachBackResult.principles_met.map((p) => (
                        <li key={p} className="flex items-start gap-2.5">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent-green" aria-hidden="true" />
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                <div className="rounded-md border border-hairline bg-canvas-soft p-4">
                  <p className="type-eyebrow text-primary">{wsCopy.followUpQuestionLabel}</p>
                  <p className="mt-1.5 text-sm font-medium leading-relaxed text-ink">
                    {teachBackResult.follow_up_question}
                  </p>
                </div>

                <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setScreen('simulate');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="btn-primary min-h-12 px-6 py-2.5 text-sm shrink-0"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>{wsCopy.changeSliderTryAgain}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleTryAnotherDiagram}
                    className="inline-flex min-h-11 items-center justify-center rounded-xs text-sm font-medium text-primary hover:underline underline-offset-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    {wsCopy.tryAnotherDiagram}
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
