export type LanguageOption = 'English' | 'Hindi' | 'Marathi';

export type WorkspaceScreen =
  | 'start'
  | 'verify'
  | 'simulate'
  | 'teachBack'
  | 'understandingCheck';

export type DiagramArchetype =
  | 'inclined_plane'
  | 'projectile'
  | 'simple_pendulum'
  | 'electric_circuit'
  | 'unsupported'
  | 'ambiguous';

export type SupportedArchetype =
  | 'inclined_plane'
  | 'projectile'
  | 'simple_pendulum'
  | 'electric_circuit';

export type FieldSource = 'read_from_diagram' | 'missing' | 'unclear';

export type CircuitTopology = 'series' | 'parallel';

export type ParallelBranchKind = 'resistor' | 'bulb_only' | 'resistor_and_bulb';

export const MAX_PARALLEL_BRANCHES = 5;

export interface ExtractedParameters {
  angle_degrees: number | null;
  mass_kg: number | null;
  friction_coefficient: number | null;
  initial_velocity_mps: number | null;
  length_m: number | null;
  height_m: number | null;
  gravity_mps2: number;
  battery_voltage_v: number | null;
  total_resistance_ohm: number | null;
  switch_closed: boolean | null;
  circuit_topology: CircuitTopology | null;
  branch_resistances_ohm: Array<number | null>;
  branch_kinds?: ParallelBranchKind[];
}

export interface ExtractionFieldSources {
  angle_degrees: FieldSource;
  mass_kg: FieldSource;
  friction_coefficient: FieldSource;
  initial_velocity_mps: FieldSource;
  length_m: FieldSource;
  height_m: FieldSource;
  battery_voltage_v: FieldSource;
  total_resistance_ohm: FieldSource;
  switch_closed: FieldSource;
  branch_resistances_ohm: FieldSource[];
}

export interface ExtractionResponse {
  diagram_type: DiagramArchetype;
  confidence: number;
  parameters: ExtractedParameters;
  field_sources: ExtractionFieldSources;
  unclear_fields: string[];
  confirmation_note: string;
  explanation: string;
  rubric_principles: string[];
}

export interface ConfirmedInclineParams {
  diagram_type: 'inclined_plane';
  angle_degrees: number;
  mass_kg: number;
  friction_coefficient: number;
  gravity_mps2: number;
  assumedFrictionless: boolean;
  assumedUnitMass?: boolean;
}

export interface ConfirmedPendulumParams {
  diagram_type: 'simple_pendulum';
  length_m: number;
  angle_degrees: number;
  mass_kg: number;
  gravity_mps2: number;
  assumedUnitMass?: boolean;
}

export interface ConfirmedProjectileParams {
  diagram_type: 'projectile';
  initial_velocity_mps: number;
  angle_degrees: number;
  height_m: number;
  gravity_mps2: number;
  assumedGroundLevel?: boolean;
}

export interface ConfirmedCircuitParams {
  diagram_type: 'electric_circuit';
  battery_voltage_v: number;
  total_resistance_ohm: number | null;
  switch_closed: boolean;
  circuit_topology?: CircuitTopology;
  branch_resistances_ohm?: Array<number | null>;
  branch_kinds?: ParallelBranchKind[];
  student_entered_bulb_branches?: boolean[];
}

export type ConfirmedParameters =
  | ConfirmedInclineParams
  | ConfirmedPendulumParams
  | ConfirmedProjectileParams
  | ConfirmedCircuitParams;

export type AudioClarity = 'clear' | 'partial' | 'inconclusive';

export type DetectedLanguage = 'en' | 'hi' | 'mr' | 'mixed';

export interface RubricPrincipleEvaluation {
  principle: string;
  met: boolean;
}

export interface TeachBackResponse {
  correct_point: string | null;
  misconception: string | null;
  rubric_coverage: number | null;
  principles_met: string[];
  principles_considered?: RubricPrincipleEvaluation[];
  follow_up_question: string;
  feedback: string;
  transcript?: string;
  audio_clarity?: AudioClarity;
  detected_language?: DetectedLanguage;
}

export type FollowUpVerdict = 'fixed' | 'still_shaky' | 'inconclusive';

export interface FollowUpTeachBackResponse {
  verdict: FollowUpVerdict;
  explanation: string;
  transcript?: string;
  audio_clarity?: AudioClarity;
  detected_language?: DetectedLanguage;
}
