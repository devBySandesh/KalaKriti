import {
  type ChangeEvent,
  type DragEvent,
  type ReactNode,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  MessageSquare,
  Mic,
  Pause,
  PenTool,
  Play,
  RotateCcw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { CircuitCanvas } from './CircuitCanvas';
import { MatterCanvas } from './MatterCanvas';
import { TeachBackComposer, type TeachBackVoicePayload } from './TeachBackComposer';
import {
  AnimatedNumber,
  BrandLogoMark,
  InkCheckmark,
  InkStatusNib,
  MagneticButton,
  PaperAlert,
  TactileSlider,
  TiltCard,
  WorkspacePageFlip,
} from './motion/MotionPrimitives';
import {
  EASE_PAGE_SETTLE,
  SPRING_INTERACTIVE,
  useMotionCapabilities,
} from '../lib/motion';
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
  MIN_RECORDING_SECONDS,
  normalizeMisconception,
  normalizePrinciplesConsidered,
} from '../lib/voiceTeachBack';
import type {
  CircuitTopology,
  ConfirmedParameters,
  ExtractionResponse,
  FollowUpTeachBackResponse,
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

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');
const MAX_IMAGE_PAYLOAD_BYTES = 5_000_000;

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
      <span className="ml-1 text-[13px] font-normal text-ink-muted">({localHint})</span>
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

function ProvenanceChip({
  label,
  tone,
  prefersReducedMotion,
}: Readonly<{
  label: string;
  tone: 'vector' | 'copper' | 'ink';
  prefersReducedMotion: boolean;
}>) {
  return (
    <motion.span
      key={label}
      initial={prefersReducedMotion ? { opacity: 0.7 } : { opacity: 0.65, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={SPRING_INTERACTIVE}
      className={`inline-block ${sourceToneClass(tone)}`}
    >
      {label}
    </motion.span>
  );
}

function MissingInkInputWrap({
  highlighted,
  prefersReducedMotion,
  children,
}: Readonly<{
  highlighted: boolean;
  prefersReducedMotion: boolean;
  children: ReactNode;
}>) {
  return (
    <span className="relative inline-block">
      {children}
      {highlighted ? (
        <motion.span
          aria-hidden="true"
          initial={prefersReducedMotion ? { opacity: 0 } : { scaleX: 0, opacity: 0.9 }}
          animate={prefersReducedMotion ? { opacity: 1 } : { scaleX: 1, opacity: 1 }}
          transition={{ duration: prefersReducedMotion ? 0.16 : 0.42, ease: EASE_PAGE_SETTLE }}
          style={{ transformOrigin: 'left center' }}
          className="pointer-events-none absolute right-0 -bottom-0.5 left-0 h-[2px] rounded-full bg-gradient-to-r from-marigold via-accent-orange to-primary"
        />
      ) : null}
    </span>
  );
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
  const dropzoneMaskId = `dropzone-mask-${useId().replace(/:/g, '')}`;
  const { prefersReducedMotion, allow3D, allowPointerEffects } = useMotionCapabilities();

  const [screen, setScreen] = useState<WorkspaceScreen>('start');
  const [flipDirection, setFlipDirection] = useState<1 | -1>(1);
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [extractError, setExtractError] = useState('');
  const [extractErrorNudge, setExtractErrorNudge] = useState(0);
  const [isDragOver, setIsDragOver] = useState(false);
  const [confirmUnlockSignal, setConfirmUnlockSignal] = useState(0);
  const [focusTeachBackNext, setFocusTeachBackNext] = useState(false);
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
  const [teachBackMode, setTeachBackMode] = useState<'type' | 'speak'>('speak');
  const [explanationText, setExplanationText] = useState('');
  const [grading, setGrading] = useState(false);
  const [gradeError, setGradeError] = useState('');
  const [voiceError, setVoiceError] = useState('');
  const [teachBackResetSignal, setTeachBackResetSignal] = useState(0);

  // Step 5 understanding check & optional follow-up state
  const [teachBackResult, setTeachBackResult] = useState<TeachBackResponse | null>(null);
  const [followUpExpanded, setFollowUpExpanded] = useState(false);
  const [followUpMode, setFollowUpMode] = useState<'type' | 'speak'>('speak');
  const [followUpText, setFollowUpText] = useState('');
  const [followUpSubmitting, setFollowUpSubmitting] = useState(false);
  const [followUpTextError, setFollowUpTextError] = useState('');
  const [followUpVoiceError, setFollowUpVoiceError] = useState('');
  const [followUpResult, setFollowUpResult] = useState<FollowUpTeachBackResponse | null>(null);
  const [followUpResetSignal, setFollowUpResetSignal] = useState(0);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const teachBackInputRef = useRef<HTMLTextAreaElement | null>(null);
  const followUpRequestIdRef = useRef(0);
  const dragDepthRef = useRef(0);
  const prevVerifyStateRef = useRef<{
    extraction: ExtractionResponse | null;
    canProceed: boolean;
  }>({
    extraction: null,
    canProceed: false,
  });

  const navigateToScreen = (next: WorkspaceScreen) => {
    setScreen((prev) => {
      const prevIdx = STEP_LIST.findIndex((s) => s.id === prev);
      const nextIdx = STEP_LIST.findIndex((s) => s.id === next);
      if (prevIdx !== nextIdx) {
        setFlipDirection(nextIdx >= prevIdx ? 1 : -1);
      }
      return next;
    });
  };

  const reportExtractError = (message: string) => {
    setExtractError(message);
    setExtractErrorNudge((n) => n + 1);
  };

  const resetFollowUpState = () => {
    followUpRequestIdRef.current += 1;
    setFollowUpExpanded(false);
    setFollowUpMode('speak');
    setFollowUpText('');
    setFollowUpResult(null);
    setFollowUpTextError('');
    setFollowUpVoiceError('');
    setFollowUpSubmitting(false);
    setFollowUpResetSignal((n) => n + 1);
  };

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
    setTeachBackMode('speak');
    setGradeError('');
    setVoiceError('');
    setTeachBackResetSignal((n) => n + 1);
    resetFollowUpState();
    resetPredictionState();
    try {
      if (dataUrl.length > MAX_IMAGE_PAYLOAD_BYTES) {
        throw new Error('Image is too large to upload (must stay under 5 MB). Please choose a smaller image.');
      }
      const response = await fetch(`${API_BASE_URL}/api/extract`, {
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
      navigateToScreen('verify');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      reportExtractError(err instanceof Error ? err.message : circuitCopy.extractFailed);
    } finally {
      setExtracting(false);
    }
  };

  const processSelectedFile = (file: File) => {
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
        reportExtractError(wsCopy.decodeImageError);
      };
      img.src = rawDataUrl;
    };
    reader.onerror = () => {
      reportExtractError(wsCopy.readImageError);
    };
    reader.readAsDataURL(file);
  };

  const handleFileSelected = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    processSelectedFile(file);
  };

  const handleDropZoneDragEnter = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (extracting) return;
    dragDepthRef.current += 1;
    setIsDragOver(true);
  };

  const handleDropZoneDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (extracting) return;
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDropZoneDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragOver(false);
    }
  };

  const handleDropZoneDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragDepthRef.current = 0;
    setIsDragOver(false);
    if (extracting) return;
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    processSelectedFile(file);
  };

  const handleSampleClick = async (spec: SampleDiagramSpec) => {
    setExtractError('');
    setExtracting(true);
    try {
      const pngUrl = await sampleSpecToPngDataUrl(spec);
      await runExtraction(pngUrl, 'image/png');
    } catch (err) {
      setExtracting(false);
      reportExtractError(err instanceof Error ? err.message : wsCopy.loadSampleError);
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

  useEffect(() => {
    const prev = prevVerifyStateRef.current;
    if (screen === 'verify' && extraction) {
      if (prev.extraction === extraction && !prev.canProceed && verificationStatus.canProceed) {
        setConfirmUnlockSignal((n) => n + 1);
      }
      prevVerifyStateRef.current = { extraction, canProceed: verificationStatus.canProceed };
    } else {
      prevVerifyStateRef.current = { extraction: null, canProceed: false };
    }
  }, [screen, extraction, verificationStatus.canProceed]);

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
    navigateToScreen('simulate');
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

  // Step 4: Voice teach-back submission
  const handleSubmitVoiceTeachBack = async ({
    blob,
    mimeType,
    durationSeconds,
  }: TeachBackVoicePayload) => {
    if (durationSeconds < MIN_RECORDING_SECONDS || grading) {
      return;
    }
    setGrading(true);
    setVoiceError('');

    try {
      const audioBase64 = await blobToBase64(blob, wsCopy.readAudioError);
      const response = await fetch(`${API_BASE_URL}/api/teach-back`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          diagramType: activeArchetype,
          confirmedParameters: confirmedParams ?? currentOutcomePayload,
          simulationOutcome: currentOutcomePayload,
          rubricPrinciples: extraction?.rubric_principles ?? [],
          audioBase64,
          audioMimeType: mimeType,
          durationSeconds,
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
      resetFollowUpState();
      setTeachBackResult(payload);
      navigateToScreen('understandingCheck');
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
    resetFollowUpState();
    setExplanationText(teachBackResult?.transcript ?? '');
    setTeachBackMode('type');
    setGradeError('');
    setVoiceError('');
    setFocusTeachBackNext(true);
    navigateToScreen('teachBack');
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
      const response = await fetch(`${API_BASE_URL}/api/teach-back`, {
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
      resetFollowUpState();
      setTeachBackResult(payload);
      navigateToScreen('understandingCheck');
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

  // Step 5: Optional follow-up answer submission (text or voice; never mutates teachBackResult)
  const handleSubmitFollowUpText = async () => {
    if (!teachBackResult || followUpSubmitting || followUpResult) {
      return;
    }
    if (followUpText.trim().length < 3) {
      setFollowUpTextError(wsCopy.shortExplanationError);
      return;
    }

    const reqId = ++followUpRequestIdRef.current;
    setFollowUpSubmitting(true);
    setFollowUpTextError('');

    try {
      const response = await fetch(`${API_BASE_URL}/api/teach-back`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          followUpMode: true,
          diagramType: activeArchetype,
          confirmedParameters: confirmedParams ?? currentOutcomePayload,
          simulationOutcome: currentOutcomePayload,
          originalMisconception: normalizeMisconception(teachBackResult.misconception),
          followUpQuestion: teachBackResult.follow_up_question,
          studentExplanation: followUpText.trim(),
          language,
        }),
      });
      if (followUpRequestIdRef.current !== reqId) return;

      if (!response.ok) {
        throw new Error('follow-up text request failed');
      }

      const payload = (await response.json()) as Partial<FollowUpTeachBackResponse> | null;
      if (followUpRequestIdRef.current !== reqId) return;

      if (!payload || typeof payload !== 'object') {
        throw new Error('invalid follow-up text response');
      }

      if (payload.verdict === 'inconclusive') {
        const msg =
          typeof payload.explanation === 'string' && payload.explanation.trim()
            ? payload.explanation.trim()
            : wsCopy.followUpErrorSaved;
        setFollowUpTextError(msg);
        return;
      }

      if (
        (payload.verdict !== 'fixed' && payload.verdict !== 'still_shaky') ||
        typeof payload.explanation !== 'string' ||
        !payload.explanation.trim()
      ) {
        throw new Error('invalid follow-up verdict');
      }

      setFollowUpResult({
        verdict: payload.verdict,
        explanation: payload.explanation.trim(),
        transcript:
          typeof payload.transcript === 'string' && payload.transcript.trim()
            ? payload.transcript.trim()
            : undefined,
        audio_clarity: payload.audio_clarity,
        detected_language: payload.detected_language,
      });
      setFollowUpExpanded(false);
    } catch {
      if (followUpRequestIdRef.current !== reqId) return;
      setFollowUpTextError(wsCopy.followUpErrorSaved);
    } finally {
      if (followUpRequestIdRef.current === reqId) {
        setFollowUpSubmitting(false);
      }
    }
  };

  const handleSubmitFollowUpVoice = async ({
    blob,
    mimeType,
    durationSeconds,
  }: TeachBackVoicePayload) => {
    if (
      !teachBackResult ||
      followUpSubmitting ||
      followUpResult ||
      durationSeconds < MIN_RECORDING_SECONDS
    ) {
      return;
    }

    const reqId = ++followUpRequestIdRef.current;
    setFollowUpSubmitting(true);
    setFollowUpVoiceError('');

    try {
      const audioBase64 = await blobToBase64(blob, wsCopy.readAudioError);
      if (followUpRequestIdRef.current !== reqId) return;

      const response = await fetch(`${API_BASE_URL}/api/teach-back`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          followUpMode: true,
          diagramType: activeArchetype,
          confirmedParameters: confirmedParams ?? currentOutcomePayload,
          simulationOutcome: currentOutcomePayload,
          originalMisconception: normalizeMisconception(teachBackResult.misconception),
          followUpQuestion: teachBackResult.follow_up_question,
          audioBase64,
          audioMimeType: mimeType,
          durationSeconds,
          language,
        }),
      });
      if (followUpRequestIdRef.current !== reqId) return;

      if (!response.ok) {
        throw new Error('follow-up voice request failed');
      }

      const payload = (await response.json()) as Partial<FollowUpTeachBackResponse> | null;
      if (followUpRequestIdRef.current !== reqId) return;

      if (!payload || typeof payload !== 'object') {
        throw new Error('invalid follow-up voice response');
      }

      if (payload.verdict === 'inconclusive') {
        const msg =
          typeof payload.explanation === 'string' && payload.explanation.trim()
            ? payload.explanation.trim()
            : voiceCopy.inconclusiveNoSpeech;
        setFollowUpVoiceError(msg);
        return;
      }

      if (
        (payload.verdict !== 'fixed' && payload.verdict !== 'still_shaky') ||
        typeof payload.explanation !== 'string' ||
        !payload.explanation.trim()
      ) {
        throw new Error('invalid follow-up verdict');
      }

      setFollowUpResult({
        verdict: payload.verdict,
        explanation: payload.explanation.trim(),
        transcript:
          typeof payload.transcript === 'string' && payload.transcript.trim()
            ? payload.transcript.trim()
            : undefined,
        audio_clarity: payload.audio_clarity,
        detected_language: payload.detected_language,
      });
      setFollowUpExpanded(false);
    } catch {
      if (followUpRequestIdRef.current !== reqId) return;
      setFollowUpVoiceError(wsCopy.followUpErrorSaved);
    } finally {
      if (followUpRequestIdRef.current === reqId) {
        setFollowUpSubmitting(false);
      }
    }
  };

  const handleTryAnotherDiagram = () => {
    navigateToScreen('start');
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
    setTeachBackMode('speak');
    setVoiceError('');
    setTeachBackResetSignal((n) => n + 1);
    resetFollowUpState();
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

  const liveReadouts: Array<{ label: string; value: ReactNode; localHint?: string }> =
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
                  value: (
                    <AnimatedNumber
                      value={circuitMetrics.currentA}
                      decimals={2}
                      suffix=" A"
                      fallback={circuitCopy.unknownValue}
                    />
                  ),
                },
                {
                  label: circuitCopy.branchCurrentsLabel,
                  value: (
                    <span className="inline-flex flex-wrap items-center gap-x-1">
                      {circuitMetrics.branches.map((b, i) => (
                        <span key={`branch-cur-${i}`} className="inline-flex items-center">
                          {i > 0 ? <span className="mr-1 text-ink-faint">/</span> : null}
                          <AnimatedNumber
                            value={b.currentA}
                            decimals={2}
                            suffix=" A"
                            fallback={circuitCopy.unknownValue}
                          />
                        </span>
                      ))}
                    </span>
                  ),
                },
                {
                  label: circuitCopy.eqResistanceLabel,
                  value: (
                    <AnimatedNumber
                      value={circuitMetrics.equivalentResistanceOhm}
                      decimals={2}
                      suffix=" Ω"
                      fallback={circuitCopy.unknownValue}
                    />
                  ),
                },
                {
                  label: circuitCopy.powerLabel,
                  value: (
                    <AnimatedNumber
                      value={circuitMetrics.powerW}
                      decimals={2}
                      suffix=" W"
                      fallback={circuitCopy.unknownValue}
                    />
                  ),
                },
              ]
            : [
                {
                  label: circuitCopy.currentLabel,
                  value: (
                    <AnimatedNumber
                      value={circuitMetrics.currentA ?? 0}
                      decimals={2}
                      suffix=" A"
                    />
                  ),
                },
                {
                  label: circuitCopy.powerLabel,
                  value: (
                    <AnimatedNumber
                      value={circuitMetrics.powerW ?? 0}
                      decimals={2}
                      suffix=" W"
                    />
                  ),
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

  const verifyRowMotion = (idx: number) => ({
    initial: allow3D ? { opacity: 0, x: -16, rotateY: 5 } : { opacity: 0 },
    animate: allow3D ? { opacity: 1, x: 0, rotateY: 0 } : { opacity: 1 },
    transition: {
      duration: prefersReducedMotion ? 0.18 : 0.34,
      delay: prefersReducedMotion ? 0 : idx * 0.055,
      ease: EASE_PAGE_SETTLE,
    },
  });

  return (
    <div className="min-h-screen paper-grid-bg text-ink">
      {/* Top Bar Contract: 3 clean zones (Notion nav-bar) */}
      <header className="sticky top-0 z-40 border-b border-hairline bg-canvas/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 w-full max-w-[1520px] items-center justify-between gap-6 px-5 sm:px-8 lg:px-12 xl:px-14">
          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex items-center gap-2.5 rounded-xs text-[17px] font-bold tracking-[-0.025em] text-ink whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            <BrandLogoMark animateOnMount={true} />
            <span>KalaKritii</span>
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
                  onClick={() => canJump && navigateToScreen(step.id)}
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
            className="btn-utility min-h-10 text-sm whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
            <span>{wsCopy.backToOverview}</span>
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1520px] px-5 py-6 sm:px-8 sm:py-8 lg:px-12 xl:px-14">
        {/* Top utility row: mobile step indicator + compact Steps 2–5 mode switcher */}
        <div
          className={
            screen !== 'start'
              ? 'mb-5 flex flex-wrap items-center justify-between gap-3'
              : 'mb-4 md:hidden'
          }
        >
          <p className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-muted md:hidden">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
            <span>
              Step {currentStepIndex + 1} of 5 · {STEP_LIST[currentStepIndex]?.label}
            </span>
          </p>

          {screen !== 'start' ? (
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <span className="font-mono text-[13px] text-ink-muted whitespace-nowrap">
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
                    className={`min-h-9 rounded-sm px-2.5 py-1 text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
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

        <WorkspacePageFlip stepKey={screen} direction={flipDirection}>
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
                <p className="type-body-md mt-4 max-w-2xl text-ink-secondary">
                  {wsCopy.step1Sub}
                </p>

                {/* Language selector */}
                <div className="mt-7">
                  <span className="mb-2 block text-sm font-semibold text-ink">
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
                        className={`min-h-10 rounded-sm px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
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

                {/* Interactive Drag-and-Drop Zone wrapping Upload & Camera buttons */}
                <div
                  style={allow3D ? { perspective: 1000 } : undefined}
                  className="mt-7"
                >
                  <motion.div
                    onDragEnter={handleDropZoneDragEnter}
                    onDragOver={handleDropZoneDragOver}
                    onDragLeave={handleDropZoneDragLeave}
                    onDrop={handleDropZoneDrop}
                    animate={
                      isDragOver
                        ? allow3D
                          ? { y: -4, scale: 1.01, rotateX: 2 }
                          : { y: 0, scale: 1, rotateX: 0 }
                        : { y: 0, scale: 1, rotateX: 0 }
                    }
                    transition={SPRING_INTERACTIVE}
                    style={
                      isDragOver
                        ? {
                            boxShadow:
                              '0 18px 36px -14px rgba(20, 33, 61, 0.16), 0 6px 0 -2px #fbf9f4, 0 7px 0 -1px rgba(20, 33, 61, 0.12), 0 12px 0 -4px #f3f8fb, 0 13px 0 -3px rgba(42, 157, 153, 0.2)',
                          }
                        : undefined
                    }
                    className={`relative rounded-xl bg-surface/90 p-5 transition-colors duration-200 ${
                      isDragOver ? 'bg-primary-tint/45' : ''
                    }`}
                  >
                    {/* Self-drawing SVG dashed ink border (marches smoothly on drag-over) */}
                    <svg
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-[1px] h-[calc(100%-2px)] w-[calc(100%-2px)] overflow-visible"
                    >
                      <defs>
                        <mask id={dropzoneMaskId}>
                          <motion.rect
                            x="0"
                            y="0"
                            width="100%"
                            height="100%"
                            rx="11"
                            ry="11"
                            fill="none"
                            stroke="#ffffff"
                            strokeWidth="4"
                            initial={prefersReducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
                            animate={{ pathLength: 1 }}
                            transition={{
                              duration: prefersReducedMotion ? 0.18 : 0.75,
                              ease: EASE_PAGE_SETTLE,
                            }}
                          />
                        </mask>
                      </defs>
                      <rect
                        x="0"
                        y="0"
                        width="100%"
                        height="100%"
                        rx="11"
                        ry="11"
                        fill="none"
                        stroke={isDragOver ? 'var(--color-primary)' : 'var(--color-hairline-strong)'}
                        strokeWidth={isDragOver ? '2' : '1.5'}
                        strokeDasharray="7 7"
                        mask={prefersReducedMotion ? undefined : `url(#${dropzoneMaskId})`}
                        className={isDragOver && !prefersReducedMotion ? 'dropzone-marching-dash' : ''}
                      />
                    </svg>

                    <div className="relative z-10 flex flex-col gap-3 sm:flex-row sm:items-center">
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
                      <MagneticButton
                        type="button"
                        disabled={extracting}
                        onClick={() => fileInputRef.current?.click()}
                        className="btn-primary min-h-12 px-6 py-3 text-sm shrink-0"
                      >
                        {extracting ? (
                          <InkStatusNib className="h-4 w-4" />
                        ) : (
                          <Upload className="h-4 w-4" aria-hidden="true" />
                        )}
                        <span>{extracting ? wsCopy.readingDiagramButton : wsCopy.uploadPhotoButton}</span>
                      </MagneticButton>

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
                    <p className="relative z-10 mt-4 flex items-start gap-2 text-sm leading-relaxed text-ink-muted">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent-teal" aria-hidden="true" />
                      <span>{wsCopy.privacyNote}</span>
                    </p>
                  </motion.div>
                </div>

                <AnimatePresence>
                  {extractError ? (
                    <PaperAlert
                      key="extract-error"
                      nudgeKey={extractErrorNudge}
                      className="mt-4 rounded-md border border-accent-orange/40 bg-tint-orange px-4 py-3 text-sm font-medium text-accent-orange-deep"
                    >
                      {extractError}
                    </PaperAlert>
                  ) : null}
                </AnimatePresence>
              </div>

              {/* Right 5-step session loop summary */}
              <div className="feature-card p-6 lg:col-span-5">
                <p className="type-eyebrow text-ink-muted">{wsCopy.sessionKicker}</p>
                <ol className="mt-4 space-y-3.5 text-[15px] leading-relaxed text-ink-secondary">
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
                {SAMPLE_DIAGRAMS.map((spec, idx) => {
                  const sticker = sampleStickerStyle(spec);
                  const colIdx = idx % 3;
                  const fanAngle = colIdx === 0 ? -1.6 : colIdx === 2 ? 1.6 : 0;
                  return (
                    <motion.button
                      key={spec.id}
                      type="button"
                      disabled={extracting}
                      onClick={() => void handleSampleClick(spec)}
                      style={allowPointerEffects ? { transformOrigin: 'bottom center' } : undefined}
                      whileHover={
                        allowPointerEffects && !extracting
                          ? {
                              y: -6,
                              rotate: fanAngle,
                              filter: 'drop-shadow(0 12px 18px rgba(20, 33, 61, 0.12))',
                            }
                          : undefined
                      }
                      whileTap={!prefersReducedMotion && !extracting ? { scale: 0.985 } : undefined}
                      transition={SPRING_INTERACTIVE}
                      className="feature-card group flex flex-col overflow-hidden text-left transition-colors duration-150 hover:border-hairline-strong disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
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
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[13px] font-semibold ${sticker.pill}`}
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
                          <p className="mt-1 font-mono text-[13px] text-ink-muted">{spec.subtitle}</p>
                        </div>
                        <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                          <span>{wsCopy.analyzeSampleCta}</span>
                          <ArrowRight
                            className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </span>
                      </div>
                    </motion.button>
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
                    <p className="text-[15.5px] leading-relaxed text-ink-secondary">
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
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-green/30 bg-tint-green px-2.5 py-0.5 text-[13px] font-semibold tabular-nums text-accent-green">
                        <span className="h-1.5 w-1.5 rounded-full bg-accent-green" aria-hidden="true" />
                        <span>
                          {verifyCopy.confidenceLabel} {Math.round(extraction.confidence * 100)}%
                        </span>
                      </span>
                    </div>
                    <p className="mt-3 text-[15.5px] leading-relaxed text-ink">
                      {extraction.explanation || extraction.confirmation_note}
                    </p>
                    {extraction.confirmation_note && extraction.explanation ? (
                      <p className="mt-3 border-t border-hairline pt-3 text-sm leading-relaxed text-ink-muted">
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
                        <motion.tr {...verifyRowMotion(0)}>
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
                          <td className="py-3.5 pl-3 text-sm text-ink-muted">
                            {verifyCopy.provenance.readFromDiagram}
                          </td>
                        </motion.tr>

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
                              <motion.tr
                                {...verifyRowMotion(1)}
                                className={angleSrc.rowHighlighted ? 'verify-missing-glow' : ''}
                              >
                                <td className="py-3.5 pr-3 font-medium text-ink">
                                  <label htmlFor="verify-angle">
                                    <ParamLabel english="Angle" symbol="θ" hintKey="angle" lang={lang} />
                                  </label>
                                </td>
                                <td className="py-3.5 px-3">
                                  <div className="flex items-center gap-1.5">
                                    <MissingInkInputWrap
                                      highlighted={angleSrc.rowHighlighted}
                                      prefersReducedMotion={prefersReducedMotion}
                                    >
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
                                    </MissingInkInputWrap>
                                    <span className="font-mono text-sm text-ink-muted">°</span>
                                  </div>
                                </td>
                                <td className="py-3.5 pl-3 text-sm">
                                  <ProvenanceChip
                                    label={angleSrc.label}
                                    tone={angleSrc.tone}
                                    prefersReducedMotion={prefersReducedMotion}
                                  />
                                </td>
                              </motion.tr>

                              <motion.tr
                                {...verifyRowMotion(2)}
                                className={massSrc.rowHighlighted ? 'verify-missing-glow' : ''}
                              >
                                <td className="py-3.5 pr-3 font-medium text-ink">
                                  <label htmlFor="verify-mass">
                                    <ParamLabel english="Mass" symbol="m" hintKey="mass" lang={lang} />
                                  </label>
                                </td>
                                <td className="py-3.5 px-3">
                                  <div className="space-y-2">
                                    <div className="flex items-center gap-1.5">
                                      <MissingInkInputWrap
                                        highlighted={massSrc.rowHighlighted}
                                        prefersReducedMotion={prefersReducedMotion}
                                      >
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
                                      </MissingInkInputWrap>
                                      <span className="font-mono text-sm text-ink-muted">kg</span>
                                    </div>
                                    <label className="flex min-h-9 cursor-pointer items-center gap-2 text-sm font-medium text-ink-secondary">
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
                                <td className="py-3.5 pl-3 text-sm">
                                  <ProvenanceChip
                                    label={massSrc.label}
                                    tone={massSrc.tone}
                                    prefersReducedMotion={prefersReducedMotion}
                                  />
                                </td>
                              </motion.tr>

                              <motion.tr
                                {...verifyRowMotion(3)}
                                className={frictionSrc.rowHighlighted ? 'verify-missing-glow' : ''}
                              >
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
                                    <MissingInkInputWrap
                                      highlighted={frictionSrc.rowHighlighted}
                                      prefersReducedMotion={prefersReducedMotion}
                                    >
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
                                    </MissingInkInputWrap>
                                    <label className="flex min-h-9 cursor-pointer items-center gap-2 text-sm font-medium text-ink-secondary">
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
                                <td className="py-3.5 pl-3 text-sm">
                                  <ProvenanceChip
                                    label={frictionSrc.label}
                                    tone={frictionSrc.tone}
                                    prefersReducedMotion={prefersReducedMotion}
                                  />
                                </td>
                              </motion.tr>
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
                              <motion.tr
                                {...verifyRowMotion(1)}
                                className={lengthSrc.rowHighlighted ? 'verify-missing-glow' : ''}
                              >
                                <td className="py-3.5 pr-3 font-medium text-ink">
                                  <label htmlFor="verify-length">
                                    <ParamLabel english="String length" symbol="L" hintKey="length" lang={lang} />
                                  </label>
                                </td>
                                <td className="py-3.5 px-3">
                                  <div className="flex items-center gap-1.5">
                                    <MissingInkInputWrap
                                      highlighted={lengthSrc.rowHighlighted}
                                      prefersReducedMotion={prefersReducedMotion}
                                    >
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
                                    </MissingInkInputWrap>
                                    <span className="font-mono text-sm text-ink-muted">m</span>
                                  </div>
                                </td>
                                <td className="py-3.5 pl-3 text-sm">
                                  <ProvenanceChip
                                    label={lengthSrc.label}
                                    tone={lengthSrc.tone}
                                    prefersReducedMotion={prefersReducedMotion}
                                  />
                                </td>
                              </motion.tr>

                              <motion.tr
                                {...verifyRowMotion(2)}
                                className={angleSrc.rowHighlighted ? 'verify-missing-glow' : ''}
                              >
                                <td className="py-3.5 pr-3 font-medium text-ink">
                                  <label htmlFor="verify-pend-angle">
                                    <ParamLabel english="Release angle" symbol="θ₀" hintKey="angle" lang={lang} />
                                  </label>
                                </td>
                                <td className="py-3.5 px-3">
                                  <div className="flex items-center gap-1.5">
                                    <MissingInkInputWrap
                                      highlighted={angleSrc.rowHighlighted}
                                      prefersReducedMotion={prefersReducedMotion}
                                    >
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
                                    </MissingInkInputWrap>
                                    <span className="font-mono text-sm text-ink-muted">°</span>
                                  </div>
                                </td>
                                <td className="py-3.5 pl-3 text-sm">
                                  <ProvenanceChip
                                    label={angleSrc.label}
                                    tone={angleSrc.tone}
                                    prefersReducedMotion={prefersReducedMotion}
                                  />
                                </td>
                              </motion.tr>

                              <motion.tr
                                {...verifyRowMotion(3)}
                                className={massSrc.rowHighlighted ? 'verify-missing-glow' : ''}
                              >
                                <td className="py-3.5 pr-3 font-medium text-ink">
                                  <label htmlFor="verify-pend-mass">
                                    <ParamLabel english="Bob mass" symbol="m" hintKey="mass" lang={lang} />
                                  </label>
                                </td>
                                <td className="py-3.5 px-3">
                                  <div className="space-y-2">
                                    <div className="flex items-center gap-1.5">
                                      <MissingInkInputWrap
                                        highlighted={massSrc.rowHighlighted}
                                        prefersReducedMotion={prefersReducedMotion}
                                      >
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
                                      </MissingInkInputWrap>
                                      <span className="font-mono text-sm text-ink-muted">kg</span>
                                    </div>
                                    <label className="flex min-h-9 cursor-pointer items-center gap-2 text-sm font-medium text-ink-secondary">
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
                                <td className="py-3.5 pl-3 text-sm">
                                  <ProvenanceChip
                                    label={massSrc.label}
                                    tone={massSrc.tone}
                                    prefersReducedMotion={prefersReducedMotion}
                                  />
                                </td>
                              </motion.tr>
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
                              <motion.tr
                                {...verifyRowMotion(1)}
                                className={velocitySrc.rowHighlighted ? 'verify-missing-glow' : ''}
                              >
                                <td className="py-3.5 pr-3 font-medium text-ink">
                                  <label htmlFor="verify-vel">
                                    <ParamLabel english="Launch speed" symbol="v₀" hintKey="speed" lang={lang} />
                                  </label>
                                </td>
                                <td className="py-3.5 px-3">
                                  <div className="flex items-center gap-1.5">
                                    <MissingInkInputWrap
                                      highlighted={velocitySrc.rowHighlighted}
                                      prefersReducedMotion={prefersReducedMotion}
                                    >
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
                                    </MissingInkInputWrap>
                                    <span className="font-mono text-sm text-ink-muted">m/s</span>
                                  </div>
                                </td>
                                <td className="py-3.5 pl-3 text-sm">
                                  <ProvenanceChip
                                    label={velocitySrc.label}
                                    tone={velocitySrc.tone}
                                    prefersReducedMotion={prefersReducedMotion}
                                  />
                                </td>
                              </motion.tr>

                              <motion.tr
                                {...verifyRowMotion(2)}
                                className={angleSrc.rowHighlighted ? 'verify-missing-glow' : ''}
                              >
                                <td className="py-3.5 pr-3 font-medium text-ink">
                                  <label htmlFor="verify-proj-angle">
                                    <ParamLabel english="Launch angle" symbol="θ" hintKey="angle" lang={lang} />
                                  </label>
                                </td>
                                <td className="py-3.5 px-3">
                                  <div className="flex items-center gap-1.5">
                                    <MissingInkInputWrap
                                      highlighted={angleSrc.rowHighlighted}
                                      prefersReducedMotion={prefersReducedMotion}
                                    >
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
                                    </MissingInkInputWrap>
                                    <span className="font-mono text-sm text-ink-muted">°</span>
                                  </div>
                                </td>
                                <td className="py-3.5 pl-3 text-sm">
                                  <ProvenanceChip
                                    label={angleSrc.label}
                                    tone={angleSrc.tone}
                                    prefersReducedMotion={prefersReducedMotion}
                                  />
                                </td>
                              </motion.tr>

                              <motion.tr
                                {...verifyRowMotion(3)}
                                className={heightSrc.rowHighlighted ? 'verify-missing-glow' : ''}
                              >
                                <td className="py-3.5 pr-3 font-medium text-ink">
                                  <label htmlFor="verify-height">
                                    <ParamLabel english="Release height" symbol="h" hintKey="height" lang={lang} />
                                  </label>
                                </td>
                                <td className="py-3.5 px-3">
                                  <div className="space-y-2">
                                    <div className="flex items-center gap-1.5">
                                      <MissingInkInputWrap
                                        highlighted={heightSrc.rowHighlighted}
                                        prefersReducedMotion={prefersReducedMotion}
                                      >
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
                                      </MissingInkInputWrap>
                                      <span className="font-mono text-sm text-ink-muted">m</span>
                                    </div>
                                    <label className="flex min-h-9 cursor-pointer items-center gap-2 text-sm font-medium text-ink-secondary">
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
                                <td className="py-3.5 pl-3 text-sm">
                                  <ProvenanceChip
                                    label={heightSrc.label}
                                    tone={heightSrc.tone}
                                    prefersReducedMotion={prefersReducedMotion}
                                  />
                                </td>
                              </motion.tr>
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
                          const switchRowIdx = isParallelExtraction
                            ? 2 + branchResistanceInputs.length
                            : 3;

                          return (
                            <>
                              <motion.tr
                                {...verifyRowMotion(1)}
                                className={voltageSrc.rowHighlighted ? 'verify-missing-glow' : ''}
                              >
                                <td className="py-3.5 pr-3 font-medium text-ink">
                                  <label htmlFor="verify-voltage">{verifyCopy.voltageLabel}</label>
                                </td>
                                <td className="py-3.5 px-3">
                                  <div className="flex items-center gap-1.5">
                                    <MissingInkInputWrap
                                      highlighted={voltageSrc.rowHighlighted}
                                      prefersReducedMotion={prefersReducedMotion}
                                    >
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
                                    </MissingInkInputWrap>
                                    <span className="font-mono text-sm text-ink-muted">V</span>
                                  </div>
                                </td>
                                <td className="py-3.5 pl-3 text-sm">
                                  <ProvenanceChip
                                    label={voltageSrc.label}
                                    tone={voltageSrc.tone}
                                    prefersReducedMotion={prefersReducedMotion}
                                  />
                                </td>
                              </motion.tr>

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
                                      <motion.tr
                                        key={inputId}
                                        {...verifyRowMotion(2 + idx)}
                                        className={branchSrc.rowHighlighted ? 'verify-missing-glow' : ''}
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
                                            <MissingInkInputWrap
                                              highlighted={branchSrc.rowHighlighted}
                                              prefersReducedMotion={prefersReducedMotion}
                                            >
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
                                            </MissingInkInputWrap>
                                            <span className="font-mono text-sm text-ink-muted">Ω</span>
                                          </div>
                                        </td>
                                        <td className="py-3.5 pl-3 text-sm">
                                          <ProvenanceChip
                                            label={branchSrc.label}
                                            tone={branchSrc.tone}
                                            prefersReducedMotion={prefersReducedMotion}
                                          />
                                        </td>
                                      </motion.tr>
                                    );
                                  })}
                                </>
                              ) : (
                                <motion.tr
                                  {...verifyRowMotion(2)}
                                  className={resistanceSrc.rowHighlighted ? 'verify-missing-glow' : ''}
                                >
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
                                      <MissingInkInputWrap
                                        highlighted={resistanceSrc.rowHighlighted}
                                        prefersReducedMotion={prefersReducedMotion}
                                      >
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
                                      </MissingInkInputWrap>
                                      <span className="font-mono text-sm text-ink-muted">Ω</span>
                                    </div>
                                  </td>
                                  <td className="py-3.5 pl-3 text-sm">
                                    <ProvenanceChip
                                      label={resistanceSrc.label}
                                      tone={resistanceSrc.tone}
                                      prefersReducedMotion={prefersReducedMotion}
                                    />
                                  </td>
                                </motion.tr>
                              )}

                              <motion.tr
                                {...verifyRowMotion(switchRowIdx)}
                                className={switchSrc.rowHighlighted ? 'verify-missing-glow' : ''}
                              >
                                <td className="py-3.5 pr-3 font-medium text-ink">
                                  <span>{verifyCopy.switchLabel}</span>
                                </td>
                                <td className="py-3.5 px-3">
                                  <MissingInkInputWrap
                                    highlighted={switchSrc.rowHighlighted}
                                    prefersReducedMotion={prefersReducedMotion}
                                  >
                                    <div
                                      className="inline-grid grid-cols-2 gap-1 rounded-md border border-hairline bg-surface p-1"
                                      role="group"
                                      aria-label={verifyCopy.switchLabel}
                                    >
                                      <button
                                        type="button"
                                        onClick={() => setSwitchClosedInput(false)}
                                        aria-pressed={switchClosedInput === false}
                                        className={`min-h-10 rounded-sm px-3 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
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
                                        className={`min-h-10 rounded-sm px-3 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                                          switchClosedInput === true
                                            ? 'bg-primary text-on-primary'
                                            : 'text-ink-secondary hover:bg-canvas-soft hover:text-ink'
                                        }`}
                                      >
                                        {verifyCopy.switchClosed}
                                      </button>
                                    </div>
                                  </MissingInkInputWrap>
                                </td>
                                <td className="py-3.5 pl-3 text-sm">
                                  <ProvenanceChip
                                    label={switchSrc.label}
                                    tone={switchSrc.tone}
                                    prefersReducedMotion={prefersReducedMotion}
                                  />
                                </td>
                              </motion.tr>
                            </>
                          );
                        })()}
                      </tbody>
                    </table>
                  </div>

                  <div className="mt-6 flex flex-col items-stretch justify-between gap-3 border-t border-hairline pt-5 sm:flex-row sm:items-center">
                    <p className="text-sm text-ink-muted">
                      {verificationStatus.canProceed
                        ? verifyCopy.footerReady
                        : verifyCopy.footerBlocked}
                    </p>
                    <MagneticButton
                      type="button"
                      disabled={!verificationStatus.canProceed}
                      unlockSignal={confirmUnlockSignal}
                      onClick={handleConfirmValues}
                      className="btn-primary min-h-12 px-6 py-2.5 text-sm shrink-0 disabled:bg-hairline-strong disabled:text-ink-muted disabled:opacity-100"
                    >
                      <span>{verifyCopy.confirmButton}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </MagneticButton>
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
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-accent-orange/35 bg-tint-orange px-3 py-1.5 text-[13px] font-medium text-accent-orange-deep">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-accent-orange" aria-hidden="true" />
                    <span>{wsCopy.assumedFrictionZeroBadge}</span>
                  </div>
                ) : null}
                {(activeArchetype === 'inclined_plane' || activeArchetype === 'simple_pendulum') &&
                simAssumedUnitMass ? (
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-accent-orange/35 bg-tint-orange px-3 py-1.5 text-[13px] font-medium text-accent-orange-deep">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-accent-orange" aria-hidden="true" />
                    <span>{wsCopy.assumedMassOneBadge}</span>
                  </div>
                ) : null}
                {activeArchetype === 'projectile' && simAssumedGroundLevel ? (
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-accent-orange/35 bg-tint-orange px-3 py-1.5 text-[13px] font-medium text-accent-orange-deep">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-accent-orange" aria-hidden="true" />
                    <span>{wsCopy.assumedHeightZeroBadge}</span>
                  </div>
                ) : null}
                {activeArchetype === 'electric_circuit' && isParallelCircuit && (() => {
                  const enteredNums = simStudentEnteredBulbBranches
                    .map((v, i) => (v && simBranchResistances[i] !== null ? i + 1 : 0))
                    .filter((n) => n > 0);
                  return enteredNums.length > 0 ? (
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-accent-orange/35 bg-tint-orange px-3 py-1.5 text-[13px] font-medium text-accent-orange-deep">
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
                {activePredictionBundle.options.map((opt) => {
                  const isSelected = prediction === opt.id;
                  return (
                    <TiltCard
                      key={opt.id}
                      maxTilt={4}
                      marigoldBorder={isSelected}
                      activeHighlight={isSelected}
                      pressable={!hasPlayedOnce}
                      disabled={hasPlayedOnce}
                      className="rounded-md"
                    >
                      <button
                        type="button"
                        disabled={hasPlayedOnce}
                        onClick={() => setPrediction(opt.id)}
                        aria-pressed={isSelected}
                        className={`flex h-full min-h-12 w-full items-start justify-between gap-2.5 rounded-md border px-4 py-3 text-left text-sm font-semibold leading-snug transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                          isSelected
                            ? 'border-primary bg-primary-tint text-ink shadow-soft'
                            : hasPlayedOnce
                              ? 'border-hairline bg-canvas-soft text-ink-faint opacity-75'
                              : 'border-hairline bg-surface text-ink-secondary hover:border-primary/50 hover:text-ink'
                        } ${hasPlayedOnce ? 'cursor-default' : 'cursor-pointer'}`}
                      >
                        <span>{opt.label}</span>
                        {isSelected ? (
                          <InkCheckmark className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                        ) : null}
                      </button>
                    </TiltCard>
                  );
                })}
              </div>

              <AnimatePresence>
                {isOutcomeRevealed && predictionVerdict ? (
                  <div style={allow3D ? { perspective: 1000 } : undefined}>
                    <motion.div
                      key="prediction-verdict"
                      initial={allow3D ? { rotateY: -88, opacity: 0 } : { opacity: 0 }}
                      animate={allow3D ? { rotateY: 0, opacity: 1 } : { opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{
                        duration: prefersReducedMotion ? 0.18 : 0.48,
                        ease: EASE_PAGE_SETTLE,
                      }}
                      style={allow3D ? { transformOrigin: 'left center' } : undefined}
                      className="mt-4 border-t border-hairline pt-4"
                    >
                      <div className="flex items-start gap-2">
                        <InkCheckmark className="mt-0.5 h-4 w-4 shrink-0 text-accent-green" />
                        <p className="text-[15px] font-semibold leading-relaxed text-ink">
                          {predictionVerdict}
                        </p>
                      </div>
                      {paramsChanged ? (
                        <p className="mt-1.5 pl-6 text-sm font-medium text-accent-orange-deep">
                          {predictionCopy.paramsChangedNote}
                        </p>
                      ) : null}
                    </motion.div>
                  </div>
                ) : null}
              </AnimatePresence>
            </div>

            {/* Live Simulation Stage + Controls */}
            <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
              <div
                className="lg:col-span-8"
                style={allow3D ? { perspective: 1100 } : undefined}
              >
                <motion.div
                  animate={
                    allow3D
                      ? {
                          rotateX: isOutcomeRevealed ? 0 : 3.5,
                          scale: isOutcomeRevealed ? 1 : 0.992,
                        }
                      : { opacity: 1 }
                  }
                  transition={{
                    duration: prefersReducedMotion ? 0.16 : 0.52,
                    ease: EASE_PAGE_SETTLE,
                  }}
                  style={allow3D ? { transformOrigin: 'center top' } : undefined}
                  className="feature-card-elevated overflow-hidden"
                >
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
                      {isOutcomeRevealed ? (
                        <button
                          type="button"
                          disabled={!prediction}
                          onClick={handleTogglePlay}
                          className={`btn-utility min-h-11 px-4 py-2 text-sm font-semibold shrink-0 ${
                            isPlaying
                              ? 'border-primary bg-primary-tint text-primary hover:bg-primary-tint hover:border-primary'
                              : ''
                          }`}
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
                      ) : (
                        <MagneticButton
                          type="button"
                          disabled={!prediction}
                          onClick={handleTogglePlay}
                          className="btn-primary min-h-11 px-5 py-2 text-sm font-semibold shrink-0 disabled:bg-hairline-strong disabled:text-ink-muted disabled:opacity-100"
                        >
                          <Play className="h-4 w-4" aria-hidden="true" />
                          <span>
                            {prediction ? predictionCopy.playReadyLabel : predictionCopy.playPromptLabel}
                          </span>
                        </MagneticButton>
                      )}

                      <button
                        type="button"
                        onClick={handleResetSim}
                        className="btn-utility min-h-11 px-3.5 py-2 text-sm shrink-0"
                      >
                        <RotateCcw className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                        <span>{predictionCopy.resetLabel}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSketchMode((v) => !v)}
                        aria-pressed={sketchMode}
                        className={`btn-utility min-h-11 px-3.5 py-2 text-sm shrink-0 ${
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
                          className={`btn-utility min-h-11 px-3.5 py-2 text-sm shrink-0 ${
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
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[13px] font-semibold tracking-wide whitespace-nowrap shrink-0 ${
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
                          className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[13px] font-semibold tracking-wide ${
                            !simSwitchClosed
                              ? 'border-accent-orange/35 bg-tint-orange text-accent-orange-deep'
                              : !isPlaying
                                ? 'border-hairline bg-canvas-soft text-ink-secondary'
                                : 'border-accent-green/35 bg-tint-green text-accent-green'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full shrink-0 ${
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

                      {isOutcomeRevealed ? (
                        <MagneticButton
                          type="button"
                          onClick={() => {
                            setIsPlaying(false);
                            navigateToScreen('teachBack');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="btn-primary min-h-11 px-5 py-2 text-sm font-semibold shrink-0"
                        >
                          <span>{wsCopy.teachItBackButton}</span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </MagneticButton>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setIsPlaying(false);
                            navigateToScreen('teachBack');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="btn-utility min-h-11 px-4 py-2 text-sm font-semibold shrink-0"
                        >
                          <span>{wsCopy.teachItBackButton}</span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Deterministic tabular readouts: confirmed params before Play, live outcomes after Play */}
                  <div className="grid grid-cols-2 divide-x divide-y divide-hairline border-t border-hairline bg-canvas-soft sm:grid-cols-4 sm:divide-y-0">
                    {(isOutcomeRevealed ? liveReadouts : confirmedParamReadouts).map(
                      (r: { label: string; value: ReactNode; localHint?: string }) => {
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
                        <div key={r.label} className="min-w-0 px-4 py-3">
                          <p className="text-[13px] font-medium text-ink-muted">
                            {displayLabel}
                            {localHint ? (
                              <span className="ml-1 text-[13px] font-normal text-ink-faint">
                                ({localHint})
                              </span>
                            ) : null}
                          </p>
                          <div
                            className={`mt-0.5 break-words font-mono font-medium tabular-nums text-ink ${
                              isDenseParallelBranches ? 'text-[13px] leading-snug' : 'text-[15px]'
                            }`}
                          >
                            {r.value}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              </div>

              {/* Right: Confirmed parameters (locked before Play) / Live parameter sliders (after Play) */}
              <div className="feature-card p-6 space-y-5 lg:col-span-4">
                <div>
                  <h3 className="type-title text-ink">
                    {isOutcomeRevealed ? wsCopy.liveParamsTitle : predictionCopy.confirmedParamsTitle}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-ink-muted">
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
                        <div className="flex items-center justify-between text-sm">
                          <label htmlFor="ws-angle" className="font-medium text-ink">
                            <ParamLabel english="Slope angle" symbol="θ" hintKey="angle" lang={lang} />
                          </label>
                          <span className="font-mono font-medium tabular-nums text-primary">{simAngle}°</span>
                        </div>
                        <TactileSlider
                          id="ws-angle"
                          disabled={!isOutcomeRevealed}
                          min={Math.min(5, confirmedParams.angle_degrees)}
                          max={Math.max(55, confirmedParams.angle_degrees)}
                          step={sliderStep(confirmedParams.angle_degrees, 1, 0.1)}
                          value={simAngle}
                          onChange={(next) => setSimAngle(next)}
                          formatValue={(v) => `${v}°`}
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-sm">
                          <label htmlFor="ws-mass" className="font-medium text-ink">
                            <ParamLabel english="Block mass" symbol="m" hintKey="mass" lang={lang} />
                          </label>
                          <span className="font-mono font-medium tabular-nums text-primary">{simMass.toFixed(1)} kg</span>
                        </div>
                        <TactileSlider
                          id="ws-mass"
                          disabled={!isOutcomeRevealed}
                          min={Math.min(0.5, confirmedParams.mass_kg)}
                          max={Math.max(10, confirmedParams.mass_kg)}
                          step={sliderStep(confirmedParams.mass_kg, 0.5, 0.1)}
                          value={simMass}
                          onChange={(next) => {
                            setSimMass(next);
                            if (Math.abs(next - 1) > 1e-4 && simAssumedUnitMass) {
                              setSimAssumedUnitMass(false);
                            }
                          }}
                          formatValue={(v) => `${v.toFixed(1)} kg`}
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-sm">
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
                        <TactileSlider
                          id="ws-mu"
                          disabled={!isOutcomeRevealed}
                          min={Math.min(0, confirmedMu)}
                          max={Math.max(0.9, confirmedMu)}
                          step={sliderStep(confirmedMu, 0.05, 0.01)}
                          value={simAssumedFrictionless ? 0 : simFriction}
                          onChange={(next) => {
                            setSimFriction(next);
                            if (next > 0 && simAssumedFrictionless) {
                              setSimAssumedFrictionless(false);
                            }
                          }}
                          formatValue={(v) => v.toFixed(2)}
                        />
                      </div>
                    </div>
                  );
                })()}

                {activeArchetype === 'simple_pendulum' && confirmedParams.diagram_type === 'simple_pendulum' && (
                  <div className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between text-sm">
                        <label htmlFor="ws-len" className="font-medium text-ink">
                          <ParamLabel english="String length" symbol="L" hintKey="length" lang={lang} />
                        </label>
                        <span className="font-mono font-medium tabular-nums text-primary">{simLength.toFixed(1)} m</span>
                      </div>
                      <TactileSlider
                        id="ws-len"
                        disabled={!isOutcomeRevealed}
                        min={Math.min(0.6, confirmedParams.length_m)}
                        max={Math.max(3.5, confirmedParams.length_m)}
                        step={sliderStep(confirmedParams.length_m, 0.1, 0.01)}
                        value={simLength}
                        onChange={(next) => setSimLength(next)}
                        formatValue={(v) => `${v.toFixed(1)} m`}
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-sm">
                        <label htmlFor="ws-pangle" className="font-medium text-ink">
                          <ParamLabel english="Release angle" symbol="θ₀" hintKey="angle" lang={lang} />
                        </label>
                        <span className="font-mono font-medium tabular-nums text-primary">{simAngle}°</span>
                      </div>
                      <TactileSlider
                        id="ws-pangle"
                        disabled={!isOutcomeRevealed}
                        min={Math.min(8, confirmedParams.angle_degrees)}
                        max={Math.max(65, confirmedParams.angle_degrees)}
                        step={sliderStep(confirmedParams.angle_degrees, 1, 0.1)}
                        value={simAngle}
                        onChange={(next) => setSimAngle(next)}
                        formatValue={(v) => `${v}°`}
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-sm">
                        <label htmlFor="ws-pmass" className="font-medium text-ink">
                          <ParamLabel english="Bob mass" symbol="m" hintKey="mass" lang={lang} />
                        </label>
                        <span className="font-mono font-medium tabular-nums text-primary">{simMass.toFixed(1)} kg</span>
                      </div>
                      <TactileSlider
                        id="ws-pmass"
                        disabled={!isOutcomeRevealed}
                        min={Math.min(0.5, confirmedParams.mass_kg)}
                        max={Math.max(8, confirmedParams.mass_kg)}
                        step={sliderStep(confirmedParams.mass_kg, 0.5, 0.1)}
                        value={simMass}
                        onChange={(next) => {
                          setSimMass(next);
                          if (Math.abs(next - 1) > 1e-4 && simAssumedUnitMass) {
                            setSimAssumedUnitMass(false);
                          }
                        }}
                        formatValue={(v) => `${v.toFixed(1)} kg`}
                      />
                    </div>
                  </div>
                )}

                {activeArchetype === 'projectile' && confirmedParams.diagram_type === 'projectile' && (
                  <div className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between text-sm">
                        <label htmlFor="ws-vel" className="font-medium text-ink">
                          <ParamLabel english="Launch speed" symbol="v₀" hintKey="speed" lang={lang} />
                        </label>
                        <span className="font-mono font-medium tabular-nums text-primary">{simVelocity} m/s</span>
                      </div>
                      <TactileSlider
                        id="ws-vel"
                        disabled={!isOutcomeRevealed}
                        min={Math.min(6, confirmedParams.initial_velocity_mps)}
                        max={Math.max(35, confirmedParams.initial_velocity_mps)}
                        step={sliderStep(confirmedParams.initial_velocity_mps, 1, 0.1)}
                        value={simVelocity}
                        onChange={(next) => setSimVelocity(next)}
                        formatValue={(v) => `${v} m/s`}
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-sm">
                        <label htmlFor="ws-proj-angle" className="font-medium text-ink">
                          <ParamLabel english="Launch angle" symbol="θ" hintKey="angle" lang={lang} />
                        </label>
                        <span className="font-mono font-medium tabular-nums text-primary">{simAngle}°</span>
                      </div>
                      <TactileSlider
                        id="ws-proj-angle"
                        disabled={!isOutcomeRevealed}
                        min={Math.min(10, confirmedParams.angle_degrees)}
                        max={Math.max(78, confirmedParams.angle_degrees)}
                        step={sliderStep(confirmedParams.angle_degrees, 1, 0.1)}
                        value={simAngle}
                        onChange={(next) => setSimAngle(next)}
                        formatValue={(v) => `${v}°`}
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-sm">
                        <label htmlFor="ws-height" className="font-medium text-ink">
                          <ParamLabel english="Release height" symbol="h" hintKey="height" lang={lang} />
                        </label>
                        <span className="font-mono font-medium tabular-nums text-primary">{simHeight} m</span>
                      </div>
                      <TactileSlider
                        id="ws-height"
                        disabled={!isOutcomeRevealed}
                        min={Math.min(0, confirmedParams.height_m)}
                        max={Math.max(16, confirmedParams.height_m)}
                        step={sliderStep(confirmedParams.height_m, 1, 0.1)}
                        value={simHeight}
                        onChange={(next) => {
                          setSimHeight(next);
                          if (next > 0 && simAssumedGroundLevel) {
                            setSimAssumedGroundLevel(false);
                          }
                        }}
                        formatValue={(v) => `${v} m`}
                      />
                    </div>
                  </div>
                )}

                {activeArchetype === 'electric_circuit' && confirmedParams.diagram_type === 'electric_circuit' && (
                  <div className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between text-sm">
                        <label htmlFor="ws-voltage" className="font-medium text-ink">
                          {circuitCopy.voltageSliderLabel}
                        </label>
                        <span className="font-mono font-medium tabular-nums text-primary">{simVoltage} V</span>
                      </div>
                      <TactileSlider
                        id="ws-voltage"
                        disabled={!isOutcomeRevealed}
                        min={Math.min(1, confirmedParams.battery_voltage_v)}
                        max={Math.max(12, confirmedParams.battery_voltage_v)}
                        step={sliderStep(confirmedParams.battery_voltage_v, 0.5, 0.1)}
                        value={simVoltage}
                        onChange={(next) => setSimVoltage(next)}
                        formatValue={(v) => `${v} V`}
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
                                <div className="flex items-center justify-between gap-2 text-sm">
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
                                    className="notion-input min-h-10 min-w-0 flex-1 font-mono text-sm tabular-nums"
                                  />
                                  <span className="font-mono text-sm text-ink-muted shrink-0">Ω</span>
                                  <button
                                    type="button"
                                    disabled={!isOutcomeRevealed || !draftValid}
                                    onClick={applyDraft}
                                    className="btn-utility min-h-10 px-3 py-1 text-sm shrink-0"
                                  >
                                    {circuitCopy.optionalBulbApply}
                                  </button>
                                </div>
                                <p className="mt-1 text-[13px] leading-snug text-ink-muted">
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
                              <div className="flex items-center justify-between text-sm">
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
                              <TactileSlider
                                id={sliderId}
                                disabled={!isOutcomeRevealed}
                                min={Math.min(1, confirmedVal)}
                                max={Math.max(100, confirmedVal)}
                                step={sliderStep(confirmedVal, 1, 0.1)}
                                value={val}
                                onChange={(next) => {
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
                                formatValue={(v) => `${v} Ω`}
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
                                    className="rounded-xs text-[13px] font-medium text-ink-muted underline-offset-2 hover:text-ink hover:underline disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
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
                          <div className="flex items-center justify-between text-sm">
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
                          <TactileSlider
                            id="ws-resistance"
                            disabled={!isOutcomeRevealed}
                            min={Math.min(1, confirmedR)}
                            max={Math.max(100, confirmedR)}
                            step={sliderStep(confirmedR, 1, 0.1)}
                            value={simResistance}
                            onChange={(next) => setSimResistance(next)}
                            formatValue={(v) => `${v} Ω`}
                          />
                        </div>
                      );
                    })()}

                    <div className="space-y-2 pt-1">
                      <span className="block text-sm font-medium text-ink">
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
                          className={`min-h-10 rounded-sm px-3 py-1.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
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
                          className={`min-h-10 rounded-sm px-3 py-1.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                            simSwitchClosed
                              ? 'bg-primary text-on-primary'
                              : 'text-ink-secondary hover:bg-surface hover:text-ink'
                          }`}
                        >
                          {circuitCopy.switchClosed}
                        </button>
                      </div>
                      {!isOutcomeRevealed ? (
                        <p className="text-[13px] text-ink-muted">{circuitCopy.switchLockedHint}</p>
                      ) : null}
                    </div>
                  </div>
                )}

                <div className="border-t border-hairline pt-4 text-sm leading-relaxed text-ink-muted">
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

          return (
            <section className="space-y-6">
              {/* Top row: Step 4 prompt & snapshot alongside dominant voice-first TeachBackComposer */}
              <div className="grid gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
                <div className="min-w-0 space-y-4 lg:col-span-5">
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
                  <div className="feature-card flex flex-col gap-1.5 px-5 py-4 text-sm text-ink-secondary">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-accent-teal shrink-0" aria-hidden="true" />
                      <span className="font-semibold text-ink">{activeArchetypeLabel}</span>
                    </div>
                    <p className="break-words font-mono leading-relaxed tabular-nums text-ink-secondary">
                      {observedSummary}
                    </p>
                  </div>
                </div>

                {/* Right column: Dominant voice-first TeachBackComposer */}
                <div className="min-w-0 lg:col-span-7">
                  <TeachBackComposer
                    lang={lang}
                    mode={teachBackMode}
                    onModeChange={setTeachBackMode}
                    text={explanationText}
                    onTextChange={setExplanationText}
                    submitting={grading}
                    textError={gradeError}
                    voiceError={voiceError}
                    onClearTextError={() => setGradeError('')}
                    onClearVoiceError={() => setVoiceError('')}
                    onSubmitText={handleSubmitTeachBack}
                    onSubmitVoice={handleSubmitVoiceTeachBack}
                    label={`${wsCopy.yourExplanationLabel} (${LANG_LABELS[lang]})`}
                    placeholder={teachBackPlaceholder}
                    textareaId="teach-back-input"
                    textareaRef={teachBackInputRef}
                    autoFocusText={focusTeachBackNext}
                    onAutoFocusConsumed={() => setFocusTeachBackNext(false)}
                    rows={5}
                    submitTextLabel={wsCopy.submitExplanation}
                    submittingTextLabel={wsCopy.checkingUnderstanding}
                    submitVoiceLabel={voiceCopy.checkMyExplanation}
                    submittingVoiceLabel={voiceCopy.checkingExplanation}
                    secondaryAction={{
                      label: wsCopy.backToSimulation,
                      onClick: () => {
                        if (grading) return;
                        navigateToScreen('simulate');
                      },
                      icon: <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />,
                    }}
                    resetSignal={teachBackResetSignal}
                  />
                </div>
              </div>

              {/* Visual reference pair: enlarged uploaded diagram alongside live visualized simulation */}
              <div className={`grid gap-5 ${imageDataUrl ? 'md:grid-cols-2' : ''}`}>
                {imageDataUrl ? (
                  <div className="feature-card flex flex-col overflow-hidden">
                    <div className="flex items-center justify-between gap-2 border-b border-hairline bg-canvas-soft/70 px-4 py-2.5">
                      <span className="inline-flex items-center gap-2 text-[13px] font-semibold uppercase tracking-wide text-ink-secondary">
                        <span className="h-2 w-2 rounded-full bg-ink-navy shrink-0" aria-hidden="true" />
                        <span>Your notebook diagram</span>
                      </span>
                    </div>
                    <div className="flex flex-1 items-center justify-center bg-surface p-3 sm:p-4">
                      <img
                        src={imageDataUrl}
                        alt="Uploaded physics diagram"
                        referrerPolicy="no-referrer"
                        className="block h-[260px] sm:h-[310px] w-full rounded-md bg-canvas-soft object-contain"
                      />
                    </div>
                  </div>
                ) : null}

                <div className="feature-card flex flex-col overflow-hidden">
                  <div className="flex items-center justify-between gap-2 border-b border-hairline bg-canvas-soft/70 px-4 py-2.5">
                    <span className="inline-flex items-center gap-2 text-[13px] font-semibold uppercase tracking-wide text-ink-secondary">
                      <span className="h-2 w-2 rounded-full bg-accent-teal shrink-0" aria-hidden="true" />
                      <span>Visualized diagram</span>
                    </span>
                    <span className="text-[13px] font-medium text-ink-muted">
                      {activeArchetypeLabel}
                    </span>
                  </div>
                  <div className="flex flex-1 items-center justify-center bg-surface">
                    {activeArchetype === 'electric_circuit' ? (
                      <CircuitCanvas
                        voltageV={simVoltage}
                        resistanceOhm={simResistance}
                        switchClosed={simSwitchClosed}
                        isPlaying={!prefersReducedMotion}
                        revealOutcome={true}
                        sketchMode={sketchMode}
                        lang={lang}
                        topology={isParallelCircuit ? 'parallel' : 'series'}
                        branchResistancesOhm={isParallelCircuit ? simBranchResistances : undefined}
                        branchKinds={isParallelCircuit ? simBranchKinds : undefined}
                        compact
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
                        isPlaying={!prefersReducedMotion}
                        showVectors={true}
                        revealOutcome={true}
                        sketchMode={sketchMode}
                        resetToken={resetToken}
                        compact
                      />
                    )}
                  </div>
                </div>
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
              <section className="mx-auto max-w-4xl space-y-6">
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
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-orange/35 bg-tint-orange px-3 py-1 text-[13px] font-semibold text-accent-orange-deep">
                      <AlertTriangle className="h-3.5 w-3.5 text-accent-orange" aria-hidden="true" />
                      <span>{voiceCopy.inconclusiveBadge}</span>
                    </span>
                    <span className="text-[13px] text-ink-muted">
                      {activeArchetypeLabel} · {LANG_LABELS[lang]}
                    </span>
                  </div>

                  <div className="rounded-md border border-hairline bg-canvas-soft px-4 py-3.5">
                    <p className="type-eyebrow text-ink-muted">{voiceCopy.weHeardLabel}</p>
                    <p className="mt-1.5 text-[15px] leading-relaxed text-ink-secondary">
                      {teachBackResult.transcript?.trim()
                        ? teachBackResult.transcript
                        : voiceCopy.inconclusiveNoSpeech}
                    </p>
                  </div>

                  <p className="text-[15.5px] leading-relaxed text-ink">{teachBackResult.feedback}</p>

                  <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                    <div className="flex flex-col gap-2.5 sm:flex-row">
                      <MagneticButton
                        type="button"
                        onClick={() => {
                          setTeachBackResetSignal((n) => n + 1);
                          setVoiceError('');
                          setGradeError('');
                          setTeachBackMode('speak');
                          navigateToScreen('teachBack');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="btn-primary min-h-12 px-5 py-2.5 text-sm shrink-0"
                      >
                        <Mic className="h-4 w-4" aria-hidden="true" />
                        <span>{voiceCopy.recordAgain}</span>
                      </MagneticButton>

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

          const consideredPrinciples = normalizePrinciplesConsidered(
            teachBackResult.principles_considered,
            teachBackResult.principles_met,
            extraction?.rubric_principles
          );
          const totalPrinciples = consideredPrinciples.length || 3;
          const coveredCount =
            teachBackResult.principles_considered && teachBackResult.principles_considered.length > 0
              ? consideredPrinciples.filter((p) => p.met).length
              : Math.max(0, Math.min(totalPrinciples, teachBackResult.rubric_coverage ?? 0));
          const detectedMisconception = normalizeMisconception(teachBackResult.misconception);
          const hasFollowUpVerdict = Boolean(
            followUpResult &&
              (followUpResult.verdict === 'fixed' || followUpResult.verdict === 'still_shaky')
          );
          const scoreRatio = totalPrinciples > 0 ? coveredCount / totalPrinciples : 0;
          const resultCardMotion = (delay: number) => ({
            initial: allow3D ? { opacity: 0, y: 14, rotateX: 4 } : { opacity: 0 },
            animate: allow3D ? { opacity: 1, y: 0, rotateX: 0 } : { opacity: 1 },
            transition: {
              duration: prefersReducedMotion ? 0.18 : 0.42,
              delay: prefersReducedMotion ? 0 : delay,
              ease: EASE_PAGE_SETTLE,
            },
            style: allow3D ? { transformOrigin: 'top center' } : undefined,
          });

          return (
            <section className="space-y-6">
              <div>
                <span className="badge-pill">Step 5 of 5 · Understanding Check</span>
                <h1 className="type-heading-1 mt-3 text-ink">
                  Understanding Check
                </h1>
              </div>

              <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
                {/* Left column: Rubric Coverage Score Ring + 3-principle breakdown + Voice transcript */}
                <div
                  className="min-w-0 space-y-5 lg:col-span-5"
                  style={allow3D ? { perspective: 1100 } : undefined}
                >
                  {/* Rubric Coverage Summary Card (Light Notion daylight card + SVG Score Ring) */}
                  <motion.div
                    {...resultCardMotion(0)}
                    className="feature-card-elevated px-6 py-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        {/* Circular SVG Score Ring with count-up number */}
                        <div
                          className="relative flex h-16 w-16 shrink-0 items-center justify-center"
                          aria-hidden="true"
                        >
                          <svg
                            width="64"
                            height="64"
                            viewBox="0 0 64 64"
                            className="-rotate-90"
                          >
                            <circle
                              cx="32"
                              cy="32"
                              r="26"
                              fill="none"
                              stroke="var(--color-hairline)"
                              strokeWidth="5"
                            />
                            {coveredCount > 0 ? (
                              <motion.circle
                                cx="32"
                                cy="32"
                                r="26"
                                fill="none"
                                stroke={
                                  coveredCount >= 2
                                    ? 'var(--color-accent-green)'
                                    : 'var(--color-marigold)'
                                }
                                strokeWidth="5"
                                strokeLinecap="round"
                                initial={
                                  prefersReducedMotion
                                    ? { pathLength: scoreRatio }
                                    : { pathLength: 0 }
                                }
                                animate={{ pathLength: scoreRatio }}
                                transition={{
                                  duration: prefersReducedMotion ? 0.16 : 0.78,
                                  delay: prefersReducedMotion ? 0 : 0.12,
                                  ease: EASE_PAGE_SETTLE,
                                }}
                              />
                            ) : null}
                          </svg>
                          <div className="absolute inset-0 flex items-center justify-center font-mono leading-none">
                            <AnimatedNumber
                              value={coveredCount}
                              initialValue={0}
                              decimals={0}
                              duration={0.75}
                              className="text-base font-bold text-ink"
                            />
                            <span className="text-[13px] font-medium text-ink-muted">
                              /{totalPrinciples}
                            </span>
                          </div>
                        </div>

                        <div>
                          <p className="type-eyebrow text-ink-muted">{wsCopy.rubricCoverageTitle}</p>
                          <p className="type-heading-2 mt-1 tabular-nums text-ink">
                            {wsCopy.principlesCountLabel(coveredCount)}
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-canvas-soft px-3 py-1 text-[13px] font-medium text-ink-secondary">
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
                      aria-label={`${coveredCount} of ${totalPrinciples} rubric principles covered`}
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

                    {consideredPrinciples.length > 0 ? (
                      <div className="mt-4 border-t border-hairline pt-4">
                        <p className="type-eyebrow text-ink-muted">{wsCopy.principlesConsideredLabel}</p>
                        <ul className="mt-3 space-y-2.5 text-[15px] leading-relaxed">
                          {consideredPrinciples.map((item, idx) => (
                            <li
                              key={`${idx}-${item.principle}`}
                              className="flex items-start justify-between gap-3"
                            >
                              <div className="flex min-w-0 items-start gap-2.5">
                                {item.met ? (
                                  <CheckCircle2
                                    className="mt-1 h-4 w-4 shrink-0 text-accent-green"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Circle
                                    className="mt-1 h-4 w-4 shrink-0 text-ink-faint"
                                    aria-hidden="true"
                                  />
                                )}
                                <span className={item.met ? 'text-ink' : 'text-ink-secondary'}>
                                  {item.principle}
                                </span>
                              </div>
                              <span
                                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[13px] font-semibold whitespace-nowrap ${
                                  item.met
                                    ? 'bg-tint-green text-accent-green'
                                    : 'border border-hairline bg-canvas-soft text-ink-muted'
                                }`}
                              >
                                {item.met ? wsCopy.principleCoveredBadge : wsCopy.principleNotCoveredBadge}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </motion.div>

                  {isVoiceResult ? (
                    <motion.div
                      {...resultCardMotion(0.08)}
                      className="feature-card space-y-3 p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="type-eyebrow text-ink-muted">
                          {voiceCopy.weHeardLabel}
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          {teachBackResult.detected_language ? (
                            <span className="rounded-full border border-hairline bg-canvas-soft px-2.5 py-0.5 text-[13px] font-medium text-ink-secondary">
                              {voiceCopy.detectedLanguageLabels[teachBackResult.detected_language]}
                            </span>
                          ) : null}
                          {teachBackResult.audio_clarity === 'partial' ? (
                            <span className="rounded-full border border-accent-orange/35 bg-tint-orange px-2.5 py-0.5 text-[13px] font-semibold text-accent-orange-deep">
                              {voiceCopy.partialClarityBadge}
                            </span>
                          ) : null}
                        </div>
                      </div>
                      <p className="text-[15px] leading-relaxed text-ink">{teachBackResult.transcript}</p>
                      <div>
                        <button
                          type="button"
                          onClick={handleEditTranscriptAndRecheck}
                          className="btn-utility min-h-11 text-sm"
                        >
                          <PenTool className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                          <span>{voiceCopy.editTranscriptAndRecheck}</span>
                        </button>
                      </div>
                    </motion.div>
                  ) : null}
                </div>

                {/* Right column: Got Right / Misconception, Feedback, Follow-up & Actions */}
                <div
                  className="min-w-0 space-y-5 lg:col-span-7"
                  style={allow3D ? { perspective: 1100 } : undefined}
                >
                  {/* Outcome card(s): side-by-side when misconception detected, full-width + quiet line when none */}
                  {detectedMisconception ? (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <motion.article
                        {...resultCardMotion(0.08)}
                        className="feature-card border-t-[3px] border-t-accent-green p-5"
                      >
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-tint-green px-2.5 py-0.5 text-[13px] font-semibold text-accent-green">
                          <span className="h-1.5 w-1.5 rounded-full bg-accent-green" aria-hidden="true" />
                          <span>{wsCopy.gotRightBadge}</span>
                        </span>
                        <p className="mt-3 text-[15.5px] leading-relaxed text-ink">
                          {teachBackResult.correct_point ?? wsCopy.gotRightFallback}
                        </p>
                      </motion.article>

                      <motion.article
                        initial={allow3D ? { opacity: 0, x: 28 } : { opacity: 0 }}
                        animate={allow3D ? { opacity: 1, x: 0 } : { opacity: 1 }}
                        transition={{
                          duration: prefersReducedMotion ? 0.18 : 0.44,
                          delay: prefersReducedMotion ? 0 : 0.16,
                          ease: EASE_PAGE_SETTLE,
                        }}
                        className="feature-card misconception-edge-light border-t-[3px] border-t-accent-orange p-5"
                      >
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-tint-orange px-2.5 py-0.5 text-[13px] font-semibold text-accent-orange-deep">
                          <span className="h-1.5 w-1.5 rounded-full bg-accent-orange" aria-hidden="true" />
                          <span>{wsCopy.misconceptionBadge}</span>
                        </span>
                        <p className="mt-3 text-[15.5px] leading-relaxed text-ink">
                          {detectedMisconception}
                        </p>
                      </motion.article>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <motion.article
                        {...resultCardMotion(0.08)}
                        className="feature-card border-t-[3px] border-t-accent-green p-5"
                      >
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-tint-green px-2.5 py-0.5 text-[13px] font-semibold text-accent-green">
                          <span className="h-1.5 w-1.5 rounded-full bg-accent-green" aria-hidden="true" />
                          <span>{wsCopy.gotRightBadge}</span>
                        </span>
                        <p className="mt-3 text-[15.5px] leading-relaxed text-ink">
                          {teachBackResult.correct_point ?? wsCopy.gotRightFallback}
                        </p>
                      </motion.article>
                      <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{
                          duration: prefersReducedMotion ? 0.16 : 0.36,
                          delay: prefersReducedMotion ? 0 : 0.16,
                          ease: EASE_PAGE_SETTLE,
                        }}
                        className="flex items-center gap-1.5 px-1 text-sm text-ink-muted"
                      >
                        <InkCheckmark className="h-4 w-4 shrink-0 text-accent-green" />
                        <span>{wsCopy.noMisconceptionFallback}</span>
                      </motion.p>
                    </div>
                  )}

                  {/* Detailed feedback and follow-up / stretch question */}
                  <motion.div
                    {...resultCardMotion(0.18)}
                    className="feature-card space-y-5 p-5 sm:p-6"
                  >
                    <div>
                      <p className="type-eyebrow text-ink-muted">{wsCopy.feedbackLabel}</p>
                      <p className="mt-1.5 text-[15.5px] leading-relaxed text-ink">{teachBackResult.feedback}</p>
                    </div>

                    <div
                      className={`rounded-md border border-hairline bg-canvas-soft p-4 ${
                        teachBackResult.follow_up_question.trim() && !hasFollowUpVerdict
                          ? 'followup-breathe-border'
                          : ''
                      }`}
                    >
                      <p className="type-eyebrow text-primary">
                        {detectedMisconception
                          ? wsCopy.followUpQuestionLabel
                          : wsCopy.stretchQuestionLabel}
                      </p>
                      <p className="mt-1.5 text-[15.5px] font-medium leading-relaxed text-ink">
                        {teachBackResult.follow_up_question}
                      </p>

                      {teachBackResult.follow_up_question.trim() ? (
                        hasFollowUpVerdict && followUpResult ? (
                          <div style={allow3D ? { perspective: 1000 } : undefined}>
                            <motion.div
                              role="status"
                              initial={allow3D ? { opacity: 0, rotateY: -22, y: 8 } : { opacity: 0 }}
                              animate={allow3D ? { opacity: 1, rotateY: 0, y: 0 } : { opacity: 1 }}
                              transition={{
                                duration: prefersReducedMotion ? 0.18 : 0.42,
                                ease: EASE_PAGE_SETTLE,
                              }}
                              style={allow3D ? { transformOrigin: 'left center' } : undefined}
                              className={`mt-4 space-y-2.5 rounded-md border bg-surface p-4 ${
                                followUpResult.verdict === 'fixed'
                                  ? 'border-accent-green/35'
                                  : 'border-accent-orange/35'
                              }`}
                            >
                              <div>
                                {followUpResult.verdict === 'fixed' ? (
                                  <span className="inline-flex items-center gap-1.5 rounded-full bg-tint-green px-2.5 py-1 text-[13px] font-semibold text-accent-green">
                                    <InkCheckmark className="h-3.5 w-3.5 shrink-0 text-accent-green" />
                                    <span>{wsCopy.followUpVerdictFixed}</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 rounded-full bg-tint-orange px-2.5 py-1 text-[13px] font-semibold text-accent-orange-deep">
                                    <AlertTriangle
                                      className="h-3.5 w-3.5 shrink-0 text-accent-orange"
                                      aria-hidden="true"
                                    />
                                    <span>{wsCopy.followUpVerdictShaky}</span>
                                  </span>
                                )}
                              </div>

                              {followUpResult.transcript?.trim() ? (
                                <p className="text-sm leading-relaxed text-ink-muted">
                                  <span className="font-semibold text-ink-secondary">
                                    {voiceCopy.weHeardLabel}
                                  </span>{' '}
                                  {followUpResult.transcript.trim()}
                                </p>
                              ) : null}

                              <p className="text-[15.5px] leading-relaxed text-ink">
                                {followUpResult.explanation}
                              </p>
                            </motion.div>
                          </div>
                        ) : followUpExpanded ? (
                          <div className="mt-4">
                            <TeachBackComposer
                              compact
                              lang={lang}
                              mode={followUpMode}
                              onModeChange={setFollowUpMode}
                              text={followUpText}
                              onTextChange={setFollowUpText}
                              submitting={followUpSubmitting}
                              textError={followUpTextError}
                              voiceError={followUpVoiceError}
                              onClearTextError={() => setFollowUpTextError('')}
                              onClearVoiceError={() => setFollowUpVoiceError('')}
                              onSubmitText={handleSubmitFollowUpText}
                              onSubmitVoice={handleSubmitFollowUpVoice}
                              label={`${wsCopy.followUpAnswerLabel} (${LANG_LABELS[lang]})`}
                              placeholder={wsCopy.followUpPlaceholder}
                              textareaId="follow-up-input"
                              rows={3}
                              submitTextLabel={wsCopy.followUpSubmitLabel}
                              submittingTextLabel={wsCopy.followUpSubmittingLabel}
                              submitVoiceLabel={wsCopy.followUpSubmitLabel}
                              submittingVoiceLabel={wsCopy.followUpSubmittingLabel}
                              secondaryAction={{
                                label: wsCopy.followUpHideButton,
                                onClick: () => {
                                  if (followUpSubmitting) return;
                                  setFollowUpVoiceError('');
                                  setFollowUpExpanded(false);
                                },
                                icon: <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />,
                              }}
                              resetSignal={followUpResetSignal}
                            />
                          </div>
                        ) : (
                          <div className="mt-3.5">
                            <button
                              type="button"
                              onClick={() => setFollowUpExpanded(true)}
                              className="btn-utility min-h-11 text-sm"
                            >
                              <MessageSquare
                                className="h-3.5 w-3.5 text-ink-muted"
                                aria-hidden="true"
                              />
                              <span>{wsCopy.answerFollowUpButton}</span>
                              <ChevronDown
                                className="h-3.5 w-3.5 text-ink-muted"
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                        )
                      ) : null}
                    </div>

                    {hasFollowUpVerdict ? (
                      <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
                        <MagneticButton
                          type="button"
                          onClick={() => {
                            navigateToScreen('simulate');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="btn-primary min-h-12 px-6 py-2.5 text-sm shrink-0"
                        >
                          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                          <span>{wsCopy.followUpBackToSimulation}</span>
                        </MagneticButton>

                        <button
                          type="button"
                          onClick={handleTryAnotherDiagram}
                          className="btn-secondary min-h-12 px-6 py-2.5 text-sm shrink-0"
                        >
                          <span>{wsCopy.tryAnotherDiagram}</span>
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
                        <MagneticButton
                          type="button"
                          onClick={() => {
                            navigateToScreen('simulate');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="btn-primary min-h-12 px-6 py-2.5 text-sm shrink-0"
                        >
                          <RotateCcw className="h-4 w-4" aria-hidden="true" />
                          <span>{wsCopy.changeSliderTryAgain}</span>
                        </MagneticButton>

                        <button
                          type="button"
                          onClick={handleTryAnotherDiagram}
                          className="inline-flex min-h-11 items-center justify-center rounded-xs text-sm font-medium text-primary hover:underline underline-offset-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        >
                          {wsCopy.tryAnotherDiagram}
                        </button>
                      </div>
                    )}
                  </motion.div>
                </div>
              </div>
            </section>
          );
        })()}
        </WorkspacePageFlip>
      </main>
    </div>
  );
}
