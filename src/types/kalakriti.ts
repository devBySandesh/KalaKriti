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
  | 'unsupported'
  | 'ambiguous';

export type SupportedArchetype = 'inclined_plane' | 'projectile' | 'simple_pendulum';

export type FieldSource = 'read_from_diagram' | 'missing' | 'unclear';

export interface ExtractedParameters {
  angle_degrees: number | null;
  mass_kg: number | null;
  friction_coefficient: number | null;
  initial_velocity_mps: number | null;
  length_m: number | null;
  height_m: number | null;
  gravity_mps2: number;
}

export interface ExtractionFieldSources {
  angle_degrees: FieldSource;
  mass_kg: FieldSource;
  friction_coefficient: FieldSource;
  initial_velocity_mps: FieldSource;
  length_m: FieldSource;
  height_m: FieldSource;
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
}

export interface ConfirmedPendulumParams {
  diagram_type: 'simple_pendulum';
  length_m: number;
  angle_degrees: number;
  mass_kg: number;
  gravity_mps2: number;
}

export interface ConfirmedProjectileParams {
  diagram_type: 'projectile';
  initial_velocity_mps: number;
  angle_degrees: number;
  height_m: number;
  gravity_mps2: number;
}

export type ConfirmedParameters =
  | ConfirmedInclineParams
  | ConfirmedPendulumParams
  | ConfirmedProjectileParams;

export interface TeachBackResponse {
  correct_point: string;
  misconception: string | null;
  rubric_coverage: number;
  principles_met: string[];
  follow_up_question: string;
  feedback: string;
}
