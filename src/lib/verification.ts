import { VERIFY_COPY, type Lang } from './i18n';
import {
  MAX_PARALLEL_BRANCHES,
  type ExtractionResponse,
  type FieldSource,
} from '../types/kalakriti';

export interface VerifyFormState {
  angleInput: string;
  massInput: string;
  frictionInput: string;
  lengthInput: string;
  velocityInput: string;
  heightInput: string;
  voltageInput: string;
  resistanceInput: string;
  branchResistanceInputs: string[];
  switchClosed: boolean | null;
  assumedFrictionless: boolean;
  assumedUnitMass: boolean;
  assumedGroundLevel: boolean;
}

export interface VerificationStatus {
  supported: boolean;
  angleValid: boolean;
  massValid: boolean;
  frictionValid: boolean;
  lengthValid: boolean;
  velocityValid: boolean;
  heightValid: boolean;
  voltageValid: boolean;
  resistanceValid: boolean;
  branchResistancesValid: boolean[];
  branchIsOptionalIndicator: boolean[];
  switchValid: boolean;
  parsedAngle: number;
  parsedMass: number;
  parsedFriction: number;
  parsedLength: number;
  parsedVelocity: number;
  parsedHeight: number;
  parsedVoltage: number;
  parsedResistance: number;
  parsedBranchResistances: Array<number | null>;
  parsedSwitchClosed: boolean | null;
  canProceed: boolean;
}

export interface FieldSourceDisplay {
  label: string;
  tone: 'vector' | 'copper' | 'ink';
  rowHighlighted: boolean;
}

function toInitialInput(val: number | null, src: FieldSource): string {
  return val !== null && src !== 'missing' ? String(val) : '';
}

function parseBounded(
  raw: string,
  min: number,
  max: number,
  minExclusive = false
): { valid: boolean; value: number } {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return { valid: false, value: NaN };
  }
  const num = Number(trimmed);
  if (
    !Number.isFinite(num) ||
    (minExclusive ? num <= min : num < min) ||
    num > max
  ) {
    return { valid: false, value: NaN };
  }
  return { valid: true, value: num };
}

export function createInitialVerifyFormState(
  extraction: ExtractionResponse
): VerifyFormState {
  const { parameters, field_sources } = extraction;
  return {
    angleInput: toInitialInput(parameters.angle_degrees, field_sources.angle_degrees),
    massInput: toInitialInput(parameters.mass_kg, field_sources.mass_kg),
    frictionInput: toInitialInput(
      parameters.friction_coefficient,
      field_sources.friction_coefficient
    ),
    lengthInput: toInitialInput(parameters.length_m, field_sources.length_m),
    velocityInput: toInitialInput(
      parameters.initial_velocity_mps,
      field_sources.initial_velocity_mps
    ),
    heightInput: toInitialInput(parameters.height_m, field_sources.height_m),
    voltageInput: toInitialInput(
      parameters.battery_voltage_v,
      field_sources.battery_voltage_v
    ),
    resistanceInput: toInitialInput(
      parameters.total_resistance_ohm,
      field_sources.total_resistance_ohm
    ),
    branchResistanceInputs: parameters.branch_resistances_ohm.map((val, i) =>
      toInitialInput(val, field_sources.branch_resistances_ohm[i] ?? 'missing')
    ),
    switchClosed:
      parameters.switch_closed !== null && field_sources.switch_closed !== 'missing'
        ? parameters.switch_closed
        : null,
    assumedFrictionless: false,
    assumedUnitMass: false,
    assumedGroundLevel: false,
  };
}

export function computeVerificationStatus(
  extraction: ExtractionResponse | null,
  form: VerifyFormState
): VerificationStatus {
  const angle = parseBounded(form.angleInput, 1, 89);
  const mass = form.assumedUnitMass
    ? { valid: true, value: 1 }
    : parseBounded(form.massInput, 0.1, 500);
  const friction = form.assumedFrictionless
    ? { valid: true, value: 0 }
    : parseBounded(form.frictionInput, 0, 2);
  const length = parseBounded(form.lengthInput, 0.2, 50);
  const velocity = parseBounded(form.velocityInput, 1, 200);
  const height = form.assumedGroundLevel
    ? { valid: true, value: 0 }
    : parseBounded(form.heightInput, 0, 200);
  const voltage = parseBounded(form.voltageInput, 0, 24, true);
  const resistance = parseBounded(form.resistanceInput, 0.1, 1000);
  const branchIsOptionalIndicator = form.branchResistanceInputs.map(
    (_, idx) => extraction?.parameters.branch_kinds?.[idx] === 'bulb_only'
  );
  const branchParsed: Array<{ valid: boolean; value: number | null }> =
    form.branchResistanceInputs.map((raw, idx) => {
      if (branchIsOptionalIndicator[idx] && raw.trim() === '') {
        return { valid: true, value: null };
      }
      const parsed = parseBounded(raw, 0.1, 1000);
      return { valid: parsed.valid, value: parsed.valid ? parsed.value : null };
    });
  const switchValid = form.switchClosed === true || form.switchClosed === false;

  const dType = extraction?.diagram_type;
  const supported =
    dType === 'inclined_plane' ||
    dType === 'simple_pendulum' ||
    dType === 'projectile' ||
    dType === 'electric_circuit';

  let canProceed = false;
  if (dType === 'inclined_plane') {
    canProceed = angle.valid && mass.valid && friction.valid;
  } else if (dType === 'simple_pendulum') {
    canProceed = length.valid && angle.valid && mass.valid;
  } else if (dType === 'projectile') {
    canProceed = velocity.valid && angle.valid && height.valid;
  } else if (dType === 'electric_circuit') {
    if (extraction?.parameters.circuit_topology === 'parallel') {
      canProceed =
        voltage.valid &&
        switchValid &&
        branchParsed.length >= 2 &&
        branchParsed.length <= MAX_PARALLEL_BRANCHES &&
        branchParsed.every((b) => b.valid);
    } else {
      canProceed = voltage.valid && resistance.valid && switchValid;
    }
  }

  return {
    supported,
    angleValid: angle.valid,
    massValid: mass.valid,
    frictionValid: friction.valid,
    lengthValid: length.valid,
    velocityValid: velocity.valid,
    heightValid: height.valid,
    voltageValid: voltage.valid,
    resistanceValid: resistance.valid,
    branchResistancesValid: branchParsed.map((b) => b.valid),
    branchIsOptionalIndicator,
    switchValid,
    parsedAngle: angle.value,
    parsedMass: mass.value,
    parsedFriction: friction.valid ? friction.value : 0,
    parsedLength: length.value,
    parsedVelocity: velocity.value,
    parsedHeight: height.valid ? height.value : 0,
    parsedVoltage: voltage.value,
    parsedResistance: resistance.value,
    parsedBranchResistances: branchParsed.map((b) => b.value),
    parsedSwitchClosed: switchValid ? form.switchClosed : null,
    canProceed,
  };
}

export function getFieldSourceDisplay(params: {
  rawSource: FieldSource;
  extractedValue: number | null;
  inputValue: string;
  isValid: boolean;
  invalidMessage: string;
  assumedLabel?: string | null;
  optionalIndicator?: boolean;
  lang?: Lang;
}): FieldSourceDisplay {
  const {
    rawSource,
    extractedValue,
    inputValue,
    isValid,
    invalidMessage,
    assumedLabel,
    optionalIndicator,
    lang = 'en',
  } = params;
  const verifyCopy = VERIFY_COPY[lang];
  const provenance = verifyCopy.provenance;

  if (assumedLabel) {
    return {
      label: assumedLabel,
      tone: 'copper',
      rowHighlighted: false,
    };
  }

  if (optionalIndicator) {
    if (inputValue.trim() === '') {
      return {
        label: verifyCopy.indicatorBulbUnknownSource,
        tone: 'ink',
        rowHighlighted: false,
      };
    }
    if (!isValid) {
      return {
        label: invalidMessage,
        tone: 'copper',
        rowHighlighted: true,
      };
    }
    if (
      rawSource === 'read_from_diagram' &&
      extractedValue !== null &&
      Number(inputValue) === extractedValue
    ) {
      return {
        label: provenance.readFromDiagram,
        tone: 'vector',
        rowHighlighted: false,
      };
    }
    return {
      label: verifyCopy.studentEnteredBulbSource,
      tone: 'copper',
      rowHighlighted: false,
    };
  }

  if (inputValue.trim() === '') {
    if (rawSource === 'missing') {
      return {
        label: provenance.missingEnterValue,
        tone: 'copper',
        rowHighlighted: true,
      };
    }
    if (rawSource === 'unclear') {
      return {
        label: provenance.unclearConfirm,
        tone: 'copper',
        rowHighlighted: true,
      };
    }
    return {
      label: invalidMessage,
      tone: 'copper',
      rowHighlighted: true,
    };
  }

  if (!isValid) {
    return {
      label: invalidMessage,
      tone: 'copper',
      rowHighlighted: true,
    };
  }

  if (rawSource === 'read_from_diagram') {
    return extractedValue !== null && Number(inputValue) === extractedValue
      ? {
          label: provenance.readFromDiagram,
          tone: 'vector',
          rowHighlighted: false,
        }
      : {
          label: provenance.editedByStudent,
          tone: 'ink',
          rowHighlighted: false,
        };
  }

  if (rawSource === 'unclear') {
    return extractedValue !== null && Number(inputValue) === extractedValue
      ? {
          label: provenance.unclearConfirm,
          tone: 'copper',
          rowHighlighted: true,
        }
      : {
          label: provenance.enteredByStudent,
          tone: 'ink',
          rowHighlighted: false,
        };
  }

  return {
    label: provenance.enteredByStudent,
    tone: 'ink',
    rowHighlighted: false,
  };
}

export function getSwitchSourceDisplay(params: {
  rawSource: FieldSource;
  extractedValue: boolean | null;
  currentValue: boolean | null;
  lang?: Lang;
}): FieldSourceDisplay {
  const { rawSource, extractedValue, currentValue, lang = 'en' } = params;
  const provenance = VERIFY_COPY[lang].provenance;

  if (currentValue === null) {
    if (rawSource === 'unclear') {
      return {
        label: provenance.unclearConfirm,
        tone: 'copper',
        rowHighlighted: true,
      };
    }
    return {
      label: provenance.missingSelectState,
      tone: 'copper',
      rowHighlighted: true,
    };
  }

  if (rawSource === 'read_from_diagram') {
    return currentValue === extractedValue
      ? {
          label: provenance.readFromDiagram,
          tone: 'vector',
          rowHighlighted: false,
        }
      : {
          label: provenance.editedByStudent,
          tone: 'ink',
          rowHighlighted: false,
        };
  }

  if (rawSource === 'unclear') {
    return currentValue === extractedValue
      ? {
          label: provenance.unclearConfirm,
          tone: 'copper',
          rowHighlighted: true,
        }
      : {
          label: provenance.enteredByStudent,
          tone: 'ink',
          rowHighlighted: false,
        };
  }

  return {
    label: provenance.enteredByStudent,
    tone: 'ink',
    rowHighlighted: false,
  };
}
