import type {
  DiagramArchetype,
  ExtractionFieldSources,
  ExtractedParameters,
  ExtractionResponse,
} from '../types/kalakriti';
import { VERIFY_COPY } from './i18n';
import {
  computeVerificationStatus,
  createInitialVerifyFormState,
  getFieldSourceDisplay,
  getSwitchSourceDisplay,
} from './verification';

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(`Verification check failed: ${message}`);
  }
}

function assertEqual<T>(actual: T, expected: T, message: string): void {
  if (actual !== expected) {
    throw new Error(
      `Verification check failed: ${message} (expected ${String(expected)}, got ${String(actual)})`
    );
  }
}

function makeExtraction(
  diagram_type: DiagramArchetype,
  parameters: Partial<ExtractedParameters>,
  field_sources: Partial<ExtractionFieldSources>
): ExtractionResponse {
  return {
    diagram_type,
    confidence: 0.9,
    parameters: {
      angle_degrees: null,
      mass_kg: null,
      friction_coefficient: null,
      initial_velocity_mps: null,
      length_m: null,
      height_m: null,
      gravity_mps2: 9.81,
      battery_voltage_v: null,
      total_resistance_ohm: null,
      switch_closed: null,
      circuit_topology: null,
      branch_resistances_ohm: [],
      ...parameters,
    },
    field_sources: {
      angle_degrees: 'missing',
      mass_kg: 'missing',
      friction_coefficient: 'missing',
      initial_velocity_mps: 'missing',
      length_m: 'missing',
      height_m: 'missing',
      battery_voltage_v: 'missing',
      total_resistance_ohm: 'missing',
      switch_closed: 'missing',
      branch_resistances_ohm: [],
      ...field_sources,
    },
    unclear_fields: [],
    confirmation_note: '',
    explanation: '',
    rubric_principles: [],
  };
}

let checksPassed = 0;
function pass(name: string): void {
  checksPassed += 1;
  console.log(`PASS: ${name}`);
}

// 1. Projectile with missing height
{
  const extraction = makeExtraction(
    'projectile',
    { initial_velocity_mps: 20, angle_degrees: 35, height_m: null },
    {
      initial_velocity_mps: 'read_from_diagram',
      angle_degrees: 'read_from_diagram',
      height_m: 'missing',
    }
  );

  const initial = createInitialVerifyFormState(extraction);
  assertEqual(initial.heightInput, '', 'missing height must start empty');
  assertEqual(initial.assumedGroundLevel, false, 'assumedGroundLevel starts false');

  const initialStatus = computeVerificationStatus(extraction, initial);
  assertEqual(initialStatus.supported, true, 'projectile supported');
  assertEqual(initialStatus.heightValid, false, 'empty height must be invalid');
  assertEqual(initialStatus.canProceed, false, 'missing height blocks proceed');

  const missingDisplay = getFieldSourceDisplay({
    rawSource: extraction.field_sources.height_m,
    extractedValue: extraction.parameters.height_m,
    inputValue: initial.heightInput,
    isValid: initialStatus.heightValid,
    invalidMessage: 'Enter height (0 to 200 m)',
    assumedLabel: null,
  });
  assertEqual(missingDisplay.label, 'Missing — enter value', 'missing height label');
  assertEqual(missingDisplay.tone, 'copper', 'missing height tone');
  assertEqual(missingDisplay.rowHighlighted, true, 'missing height highlighted');

  // Tick assumedGroundLevel
  const assumed = { ...initial, assumedGroundLevel: true };
  const assumedStatus = computeVerificationStatus(extraction, assumed);
  assertEqual(assumedStatus.parsedHeight, 0, 'assumedGroundLevel sets parsedHeight to 0');
  assertEqual(assumedStatus.heightValid, true, 'assumedGroundLevel marks height valid');
  assertEqual(assumedStatus.canProceed, true, 'assumedGroundLevel enables proceed');

  const assumedDisplay = getFieldSourceDisplay({
    rawSource: extraction.field_sources.height_m,
    extractedValue: extraction.parameters.height_m,
    inputValue: assumed.heightInput,
    isValid: assumedStatus.heightValid,
    invalidMessage: 'Enter height (0 to 200 m)',
    assumedLabel: 'Assumed ground level by student',
  });
  assertEqual(
    assumedDisplay.label,
    'Assumed ground level by student',
    'assumed height label'
  );
  assertEqual(assumedDisplay.tone, 'copper', 'assumed height tone');
  assertEqual(assumedDisplay.rowHighlighted, false, 'assumed height not highlighted');

  // Unticking disables canProceed again
  const unassumed = { ...assumed, assumedGroundLevel: false };
  const unassumedStatus = computeVerificationStatus(extraction, unassumed);
  assertEqual(unassumedStatus.heightValid, false, 'unticking invalidates empty height');
  assertEqual(unassumedStatus.canProceed, false, 'unticking blocks proceed again');

  // Typing '0' or '4' without checkbox
  for (const typed of ['0', '4']) {
    const withTyped = { ...initial, heightInput: typed };
    const status = computeVerificationStatus(extraction, withTyped);
    assertEqual(status.heightValid, true, `typed height '${typed}' valid`);
    assertEqual(status.parsedHeight, Number(typed), `typed height '${typed}' parsed`);
    assertEqual(status.canProceed, true, `typed height '${typed}' enables proceed`);

    const display = getFieldSourceDisplay({
      rawSource: extraction.field_sources.height_m,
      extractedValue: extraction.parameters.height_m,
      inputValue: withTyped.heightInput,
      isValid: status.heightValid,
      invalidMessage: 'Enter height (0 to 200 m)',
      assumedLabel: null,
    });
    assertEqual(display.label, 'Entered by student', `typed height '${typed}' label`);
    assertEqual(display.tone, 'ink', `typed height '${typed}' tone`);
    assertEqual(display.rowHighlighted, false, `typed height '${typed}' unhighlighted`);
  }

  pass('projectile missing height lifecycle');
}

// 2. Explicit diagram zero height
{
  const extraction = makeExtraction(
    'projectile',
    { initial_velocity_mps: 15, angle_degrees: 45, height_m: 0 },
    {
      initial_velocity_mps: 'read_from_diagram',
      angle_degrees: 'read_from_diagram',
      height_m: 'read_from_diagram',
    }
  );

  const initial = createInitialVerifyFormState(extraction);
  assertEqual(initial.heightInput, '0', 'explicit diagram zero preserved as "0"');

  const status = computeVerificationStatus(extraction, initial);
  assertEqual(status.heightValid, true, 'diagram zero is valid');
  assertEqual(status.parsedHeight, 0, 'diagram zero parsed as 0');
  assertEqual(status.canProceed, true, 'diagram zero enables proceed');

  const display = getFieldSourceDisplay({
    rawSource: extraction.field_sources.height_m,
    extractedValue: extraction.parameters.height_m,
    inputValue: initial.heightInput,
    isValid: status.heightValid,
    invalidMessage: 'Enter height (0 to 200 m)',
    assumedLabel: null,
  });
  assertEqual(display.label, 'Read from diagram', 'diagram zero source label');
  assertEqual(display.tone, 'vector', 'diagram zero tone');
  assertEqual(display.rowHighlighted, false, 'diagram zero not highlighted');

  pass('explicit diagram zero height preserved');
}

// 3. Missing-source precedence even if extractor supplied a number
{
  const extraction = makeExtraction(
    'projectile',
    { initial_velocity_mps: 15, angle_degrees: 45, height_m: 0 },
    {
      initial_velocity_mps: 'read_from_diagram',
      angle_degrees: 'read_from_diagram',
      height_m: 'missing',
    }
  );
  const initial = createInitialVerifyFormState(extraction);
  assertEqual(initial.heightInput, '', 'src=missing forces empty string even if val=0');
  const status = computeVerificationStatus(extraction, initial);
  assertEqual(status.canProceed, false, 'src=missing blocks proceed');
  pass('src=missing forces empty initial input');
}

// 4. Every required field across all 3 archetypes
// 4a. Inclined plane: angle, mass, friction
{
  const baseParams = { angle_degrees: 30, mass_kg: 5, friction_coefficient: 0.2 };
  const baseSources = {
    angle_degrees: 'read_from_diagram' as const,
    mass_kg: 'read_from_diagram' as const,
    friction_coefficient: 'read_from_diagram' as const,
  };

  // Missing angle
  {
    const ext = makeExtraction(
      'inclined_plane',
      { ...baseParams, angle_degrees: null },
      { ...baseSources, angle_degrees: 'missing' }
    );
    const form = createInitialVerifyFormState(ext);
    assertEqual(form.angleInput, '', 'incline missing angle starts empty');
    assertEqual(computeVerificationStatus(ext, form).canProceed, false, 'incline missing angle blocks');
    assertEqual(
      computeVerificationStatus(ext, { ...form, angleInput: '25' }).canProceed,
      true,
      'incline typed angle unblocks'
    );
  }

  // Missing mass
  {
    const ext = makeExtraction(
      'inclined_plane',
      { ...baseParams, mass_kg: null },
      { ...baseSources, mass_kg: 'missing' }
    );
    const form = createInitialVerifyFormState(ext);
    assertEqual(form.massInput, '', 'incline missing mass starts empty');
    assertEqual(computeVerificationStatus(ext, form).canProceed, false, 'incline missing mass blocks');
    assertEqual(
      computeVerificationStatus(ext, { ...form, massInput: '2' }).canProceed,
      true,
      'incline typed mass unblocks'
    );
    const assumed = computeVerificationStatus(ext, { ...form, assumedUnitMass: true });
    assertEqual(assumed.massValid, true, 'incline assumedUnitMass valid');
    assertEqual(assumed.parsedMass, 1, 'incline assumedUnitMass = 1');
    assertEqual(assumed.canProceed, true, 'incline assumedUnitMass unblocks');
  }

  // Missing friction
  {
    const ext = makeExtraction(
      'inclined_plane',
      { ...baseParams, friction_coefficient: null },
      { ...baseSources, friction_coefficient: 'missing' }
    );
    const form = createInitialVerifyFormState(ext);
    assertEqual(form.frictionInput, '', 'incline missing friction starts empty');
    assertEqual(
      computeVerificationStatus(ext, form).canProceed,
      false,
      'incline missing friction blocks'
    );
    assertEqual(
      computeVerificationStatus(ext, { ...form, frictionInput: '0.1' }).canProceed,
      true,
      'incline typed friction unblocks'
    );
    const assumed = computeVerificationStatus(ext, {
      ...form,
      assumedFrictionless: true,
    });
    assertEqual(assumed.frictionValid, true, 'incline assumedFrictionless valid');
    assertEqual(assumed.parsedFriction, 0, 'incline assumedFrictionless = 0');
    assertEqual(assumed.canProceed, true, 'incline assumedFrictionless unblocks');
  }

  pass('inclined_plane missing required fields');
}

// 4b. Simple pendulum: length, angle, mass
{
  const baseParams = { length_m: 1.5, angle_degrees: 20, mass_kg: 0.5 };
  const baseSources = {
    length_m: 'read_from_diagram' as const,
    angle_degrees: 'read_from_diagram' as const,
    mass_kg: 'read_from_diagram' as const,
  };

  // Missing length
  {
    const ext = makeExtraction(
      'simple_pendulum',
      { ...baseParams, length_m: null },
      { ...baseSources, length_m: 'missing' }
    );
    const form = createInitialVerifyFormState(ext);
    assertEqual(form.lengthInput, '', 'pendulum missing length starts empty');
    assertEqual(
      computeVerificationStatus(ext, form).canProceed,
      false,
      'pendulum missing length blocks'
    );
    assertEqual(
      computeVerificationStatus(ext, { ...form, lengthInput: '2' }).canProceed,
      true,
      'pendulum typed length unblocks'
    );
  }

  // Missing angle
  {
    const ext = makeExtraction(
      'simple_pendulum',
      { ...baseParams, angle_degrees: null },
      { ...baseSources, angle_degrees: 'missing' }
    );
    const form = createInitialVerifyFormState(ext);
    assertEqual(form.angleInput, '', 'pendulum missing angle starts empty');
    assertEqual(
      computeVerificationStatus(ext, form).canProceed,
      false,
      'pendulum missing angle blocks'
    );
    assertEqual(
      computeVerificationStatus(ext, { ...form, angleInput: '15' }).canProceed,
      true,
      'pendulum typed angle unblocks'
    );
  }

  // Missing mass
  {
    const ext = makeExtraction(
      'simple_pendulum',
      { ...baseParams, mass_kg: null },
      { ...baseSources, mass_kg: 'missing' }
    );
    const form = createInitialVerifyFormState(ext);
    assertEqual(form.massInput, '', 'pendulum missing mass starts empty');
    assertEqual(
      computeVerificationStatus(ext, form).canProceed,
      false,
      'pendulum missing mass blocks'
    );
    assertEqual(
      computeVerificationStatus(ext, { ...form, massInput: '1.2' }).canProceed,
      true,
      'pendulum typed mass unblocks'
    );
    const assumed = computeVerificationStatus(ext, { ...form, assumedUnitMass: true });
    assertEqual(assumed.massValid, true, 'pendulum assumedUnitMass valid');
    assertEqual(assumed.parsedMass, 1, 'pendulum assumedUnitMass = 1');
    assertEqual(assumed.canProceed, true, 'pendulum assumedUnitMass unblocks');
  }

  pass('simple_pendulum missing required fields');
}

// 4c. Projectile: velocity, angle, height
{
  const baseParams = { initial_velocity_mps: 18, angle_degrees: 40, height_m: 2 };
  const baseSources = {
    initial_velocity_mps: 'read_from_diagram' as const,
    angle_degrees: 'read_from_diagram' as const,
    height_m: 'read_from_diagram' as const,
  };

  // Missing velocity
  {
    const ext = makeExtraction(
      'projectile',
      { ...baseParams, initial_velocity_mps: null },
      { ...baseSources, initial_velocity_mps: 'missing' }
    );
    const form = createInitialVerifyFormState(ext);
    assertEqual(form.velocityInput, '', 'projectile missing velocity starts empty');
    assertEqual(
      computeVerificationStatus(ext, form).canProceed,
      false,
      'projectile missing velocity blocks'
    );
    assertEqual(
      computeVerificationStatus(ext, { ...form, velocityInput: '12' }).canProceed,
      true,
      'projectile typed velocity unblocks'
    );
  }

  // Missing angle
  {
    const ext = makeExtraction(
      'projectile',
      { ...baseParams, angle_degrees: null },
      { ...baseSources, angle_degrees: 'missing' }
    );
    const form = createInitialVerifyFormState(ext);
    assertEqual(form.angleInput, '', 'projectile missing angle starts empty');
    assertEqual(
      computeVerificationStatus(ext, form).canProceed,
      false,
      'projectile missing angle blocks'
    );
    assertEqual(
      computeVerificationStatus(ext, { ...form, angleInput: '30' }).canProceed,
      true,
      'projectile typed angle unblocks'
    );
  }

  // Missing height
  {
    const ext = makeExtraction(
      'projectile',
      { ...baseParams, height_m: null },
      { ...baseSources, height_m: 'missing' }
    );
    const form = createInitialVerifyFormState(ext);
    assertEqual(form.heightInput, '', 'projectile missing height starts empty');
    assertEqual(
      computeVerificationStatus(ext, form).canProceed,
      false,
      'projectile missing height blocks'
    );
    assertEqual(
      computeVerificationStatus(ext, { ...form, heightInput: '5' }).canProceed,
      true,
      'projectile typed height unblocks'
    );
    const assumed = computeVerificationStatus(ext, {
      ...form,
      assumedGroundLevel: true,
    });
    assertEqual(assumed.heightValid, true, 'projectile assumedGroundLevel valid');
    assertEqual(assumed.parsedHeight, 0, 'projectile assumedGroundLevel = 0');
    assertEqual(assumed.canProceed, true, 'projectile assumedGroundLevel unblocks');
  }

  pass('projectile missing required fields');
}

// 5. Additional getFieldSourceDisplay states (edited, cleared, unclear, invalid)
{
  const edited = getFieldSourceDisplay({
    rawSource: 'read_from_diagram',
    extractedValue: 30,
    inputValue: '35',
    isValid: true,
    invalidMessage: 'Enter angle',
  });
  assertEqual(edited.label, 'Edited by student', 'edited read_from_diagram label');
  assertEqual(edited.tone, 'ink', 'edited tone');
  assertEqual(edited.rowHighlighted, false, 'edited not highlighted');

  const cleared = getFieldSourceDisplay({
    rawSource: 'read_from_diagram',
    extractedValue: 30,
    inputValue: '   ',
    isValid: false,
    invalidMessage: 'Enter angle (1 to 89°)',
  });
  assertEqual(cleared.label, 'Enter angle (1 to 89°)', 'cleared read_from_diagram label');
  assertEqual(cleared.tone, 'copper', 'cleared tone');
  assertEqual(cleared.rowHighlighted, true, 'cleared highlighted');

  const unclearSame = getFieldSourceDisplay({
    rawSource: 'unclear',
    extractedValue: 30,
    inputValue: '30',
    isValid: true,
    invalidMessage: 'Enter angle',
  });
  assertEqual(unclearSame.label, 'Unclear — please confirm', 'unclear unchanged label');
  assertEqual(unclearSame.tone, 'copper', 'unclear unchanged tone');
  assertEqual(unclearSame.rowHighlighted, true, 'unclear unchanged highlighted');

  const unclearEdited = getFieldSourceDisplay({
    rawSource: 'unclear',
    extractedValue: 30,
    inputValue: '32',
    isValid: true,
    invalidMessage: 'Enter angle',
  });
  assertEqual(unclearEdited.label, 'Entered by student', 'unclear edited label');
  assertEqual(unclearEdited.tone, 'ink', 'unclear edited tone');
  assertEqual(unclearEdited.rowHighlighted, false, 'unclear edited not highlighted');

  const invalid = getFieldSourceDisplay({
    rawSource: 'read_from_diagram',
    extractedValue: 30,
    inputValue: '999',
    isValid: false,
    invalidMessage: 'Enter angle (1 to 89°)',
  });
  assertEqual(invalid.label, 'Enter angle (1 to 89°)', 'invalid label');
  assertEqual(invalid.tone, 'copper', 'invalid tone');
  assertEqual(invalid.rowHighlighted, true, 'invalid highlighted');

  const unclearEmpty = getFieldSourceDisplay({
    rawSource: 'unclear',
    extractedValue: null,
    inputValue: '',
    isValid: false,
    invalidMessage: 'Enter angle',
  });
  assertEqual(unclearEmpty.label, 'Unclear — please confirm', 'unclear empty label');
  assertEqual(unclearEmpty.tone, 'copper', 'unclear empty tone');
  assertEqual(unclearEmpty.rowHighlighted, true, 'unclear empty highlighted');

  pass('getFieldSourceDisplay edge cases');
}

// 6. Null / unsupported extraction & whitespace-only height
{
  const emptyForm = {
    angleInput: '30',
    massInput: '5',
    frictionInput: '0.2',
    lengthInput: '1',
    velocityInput: '10',
    heightInput: '   ',
    voltageInput: '',
    resistanceInput: '',
    branchResistanceInputs: [],
    switchClosed: null,
    assumedFrictionless: false,
    assumedUnitMass: false,
    assumedGroundLevel: false,
  };
  const nullStatus = computeVerificationStatus(null, emptyForm);
  assertEqual(nullStatus.supported, false, 'null extraction unsupported');
  assertEqual(nullStatus.canProceed, false, 'null extraction cannot proceed');
  assertEqual(nullStatus.heightValid, false, 'whitespace height must be invalid');
  assertEqual(nullStatus.parsedHeight, 0, 'invalid height defaults parsedHeight to 0');

  const unsupported = makeExtraction('unsupported', {}, {});
  const unsupportedStatus = computeVerificationStatus(unsupported, emptyForm);
  assertEqual(unsupportedStatus.supported, false, 'unsupported archetype');
  assertEqual(unsupportedStatus.canProceed, false, 'unsupported cannot proceed');

  pass('null/unsupported and whitespace edge cases');
}

// 7. Electric circuit acceptance sketch: 9 V read, resistance missing, switch open read
{
  const ext = makeExtraction(
    'electric_circuit',
    { battery_voltage_v: 9, total_resistance_ohm: null, switch_closed: false },
    {
      battery_voltage_v: 'read_from_diagram',
      total_resistance_ohm: 'missing',
      switch_closed: 'read_from_diagram',
    }
  );
  const initial = createInitialVerifyFormState(ext);
  assertEqual(initial.voltageInput, '9', 'circuit voltage read as "9"');
  assertEqual(initial.resistanceInput, '', 'circuit missing resistance starts empty');
  assertEqual(initial.switchClosed, false, 'circuit open switch read as false');

  const initialStatus = computeVerificationStatus(ext, initial);
  assertEqual(initialStatus.supported, true, 'electric_circuit supported');
  assertEqual(initialStatus.voltageValid, true, '9 V valid');
  assertEqual(initialStatus.resistanceValid, false, 'missing resistance invalid');
  assertEqual(initialStatus.switchValid, true, 'false switch state valid');
  assertEqual(initialStatus.parsedVoltage, 9, 'parsedVoltage = 9');
  assertEqual(initialStatus.parsedSwitchClosed, false, 'parsedSwitchClosed = false');
  assertEqual(initialStatus.canProceed, false, 'missing resistance blocks proceed');

  const unblocked = computeVerificationStatus(ext, { ...initial, resistanceInput: '9' });
  assertEqual(unblocked.resistanceValid, true, 'entered 9 Ω valid');
  assertEqual(unblocked.parsedResistance, 9, 'parsedResistance = 9');
  assertEqual(unblocked.canProceed, true, 'entering R=9 unblocks proceed');

  pass('electric_circuit acceptance sketch (9 V, missing R, open switch)');
}

// 8. Electric circuit switch state provenance and null blocking
{
  const missingSwitchExt = makeExtraction(
    'electric_circuit',
    { battery_voltage_v: 9, total_resistance_ohm: 9, switch_closed: null },
    {
      battery_voltage_v: 'read_from_diagram',
      total_resistance_ohm: 'read_from_diagram',
      switch_closed: 'missing',
    }
  );
  const form = createInitialVerifyFormState(missingSwitchExt);
  assertEqual(form.switchClosed, null, 'missing switch starts null');

  const blocked = computeVerificationStatus(missingSwitchExt, form);
  assertEqual(blocked.switchValid, false, 'null switch invalid');
  assertEqual(blocked.parsedSwitchClosed, null, 'null switch parsed as null');
  assertEqual(blocked.canProceed, false, 'null switch blocks proceed');

  const missingDisplay = getSwitchSourceDisplay({
    rawSource: 'missing',
    extractedValue: null,
    currentValue: null,
  });
  assertEqual(missingDisplay.label, 'Missing, select state', 'missing switch label');
  assertEqual(missingDisplay.tone, 'copper', 'missing switch tone');
  assertEqual(missingDisplay.rowHighlighted, true, 'missing switch highlighted');

  assertEqual(
    computeVerificationStatus(missingSwitchExt, { ...form, switchClosed: true }).canProceed,
    true,
    'selecting closed switch unblocks'
  );
  assertEqual(
    computeVerificationStatus(missingSwitchExt, { ...form, switchClosed: false }).canProceed,
    true,
    'selecting open switch unblocks'
  );

  const selectedFromMissing = getSwitchSourceDisplay({
    rawSource: 'missing',
    extractedValue: null,
    currentValue: true,
  });
  assertEqual(selectedFromMissing.label, 'Entered by student', 'selected missing switch label');
  assertEqual(selectedFromMissing.tone, 'ink', 'selected missing switch tone');
  assertEqual(selectedFromMissing.rowHighlighted, false, 'selected missing switch not highlighted');

  const readSame = getSwitchSourceDisplay({
    rawSource: 'read_from_diagram',
    extractedValue: false,
    currentValue: false,
  });
  assertEqual(readSame.label, 'Read from diagram', 'unchanged read switch label');
  assertEqual(readSame.tone, 'vector', 'unchanged read switch tone');
  assertEqual(readSame.rowHighlighted, false, 'unchanged read switch not highlighted');

  const readEdited = getSwitchSourceDisplay({
    rawSource: 'read_from_diagram',
    extractedValue: false,
    currentValue: true,
  });
  assertEqual(readEdited.label, 'Edited by student', 'edited read switch label');
  assertEqual(readEdited.tone, 'ink', 'edited read switch tone');
  assertEqual(readEdited.rowHighlighted, false, 'edited read switch not highlighted');

  const unclearNull = getSwitchSourceDisplay({
    rawSource: 'unclear',
    extractedValue: null,
    currentValue: null,
  });
  assertEqual(unclearNull.label, 'Unclear — please confirm', 'unclear null switch label');
  assertEqual(unclearNull.tone, 'copper', 'unclear null switch tone');
  assertEqual(unclearNull.rowHighlighted, true, 'unclear null switch highlighted');

  const unclearSame = getSwitchSourceDisplay({
    rawSource: 'unclear',
    extractedValue: true,
    currentValue: true,
  });
  assertEqual(unclearSame.label, 'Unclear — please confirm', 'unclear unchanged switch label');
  assertEqual(unclearSame.tone, 'copper', 'unclear unchanged switch tone');
  assertEqual(unclearSame.rowHighlighted, true, 'unclear unchanged switch highlighted');

  const unclearChanged = getSwitchSourceDisplay({
    rawSource: 'unclear',
    extractedValue: true,
    currentValue: false,
  });
  assertEqual(unclearChanged.label, 'Entered by student', 'unclear changed switch label');
  assertEqual(unclearChanged.tone, 'ink', 'unclear changed switch tone');
  assertEqual(unclearChanged.rowHighlighted, false, 'unclear changed switch not highlighted');

  pass('electric_circuit switch state and provenance');
}

// 9. Electric circuit voltage and resistance bounds
{
  const ext = makeExtraction(
    'electric_circuit',
    { battery_voltage_v: 9, total_resistance_ohm: 9, switch_closed: true },
    {
      battery_voltage_v: 'read_from_diagram',
      total_resistance_ohm: 'read_from_diagram',
      switch_closed: 'read_from_diagram',
    }
  );
  const base = createInitialVerifyFormState(ext);

  assertEqual(
    computeVerificationStatus(ext, { ...base, voltageInput: '0' }).voltageValid,
    false,
    'voltage 0 invalid'
  );
  assertEqual(
    computeVerificationStatus(ext, { ...base, voltageInput: '0.1' }).voltageValid,
    true,
    'voltage 0.1 valid'
  );
  assertEqual(
    computeVerificationStatus(ext, { ...base, voltageInput: '24' }).voltageValid,
    true,
    'voltage 24 valid'
  );
  assertEqual(
    computeVerificationStatus(ext, { ...base, voltageInput: '24.1' }).voltageValid,
    false,
    'voltage 24.1 invalid'
  );

  assertEqual(
    computeVerificationStatus(ext, { ...base, resistanceInput: '0.05' }).resistanceValid,
    false,
    'resistance 0.05 invalid'
  );
  assertEqual(
    computeVerificationStatus(ext, { ...base, resistanceInput: '0.1' }).resistanceValid,
    true,
    'resistance 0.1 valid'
  );
  assertEqual(
    computeVerificationStatus(ext, { ...base, resistanceInput: '1000' }).resistanceValid,
    true,
    'resistance 1000 valid'
  );
  assertEqual(
    computeVerificationStatus(ext, { ...base, resistanceInput: '1001' }).resistanceValid,
    false,
    'resistance 1001 invalid'
  );

  pass('electric_circuit voltage and resistance bounds');
}

// 10. Localization for getFieldSourceDisplay and getSwitchSourceDisplay
{
  for (const lang of ['hi', 'mr'] as const) {
    const p = VERIFY_COPY[lang].provenance;
    const missingField = getFieldSourceDisplay({
      rawSource: 'missing',
      extractedValue: null,
      inputValue: '',
      isValid: false,
      invalidMessage: 'invalid',
      lang,
    });
    assertEqual(missingField.label, p.missingEnterValue, `${lang} missing field label`);

    const readField = getFieldSourceDisplay({
      rawSource: 'read_from_diagram',
      extractedValue: 9,
      inputValue: '9',
      isValid: true,
      invalidMessage: 'invalid',
      lang,
    });
    assertEqual(readField.label, p.readFromDiagram, `${lang} read field label`);

    const editedField = getFieldSourceDisplay({
      rawSource: 'read_from_diagram',
      extractedValue: 9,
      inputValue: '12',
      isValid: true,
      invalidMessage: 'invalid',
      lang,
    });
    assertEqual(editedField.label, p.editedByStudent, `${lang} edited field label`);

    const missingSwitch = getSwitchSourceDisplay({
      rawSource: 'missing',
      extractedValue: null,
      currentValue: null,
      lang,
    });
    assertEqual(missingSwitch.label, p.missingSelectState, `${lang} missing switch label`);

    const unclearSwitch = getSwitchSourceDisplay({
      rawSource: 'unclear',
      extractedValue: null,
      currentValue: null,
      lang,
    });
    assertEqual(unclearSwitch.label, p.unclearConfirm, `${lang} unclear switch label`);

    const readSwitch = getSwitchSourceDisplay({
      rawSource: 'read_from_diagram',
      extractedValue: false,
      currentValue: false,
      lang,
    });
    assertEqual(readSwitch.label, p.readFromDiagram, `${lang} read switch label`);
  }

  pass('localized provenance strings for hi and mr');
}

// 11. Parallel electric circuit verification: 2-branch (12 V, R1=6 Ω, R2 missing, switch closed)
{
  const ext = makeExtraction(
    'electric_circuit',
    {
      circuit_topology: 'parallel',
      battery_voltage_v: 12,
      branch_resistances_ohm: [6, null],
      switch_closed: true,
    },
    {
      battery_voltage_v: 'read_from_diagram',
      branch_resistances_ohm: ['read_from_diagram', 'missing'],
      switch_closed: 'read_from_diagram',
    }
  );
  const initial = createInitialVerifyFormState(ext);
  assertEqual(initial.voltageInput, '12', 'parallel voltage read as "12"');
  assertEqual(initial.branchResistanceInputs.length, 2, '2-branch inputs length = 2');
  assertEqual(initial.branchResistanceInputs[0], '6', 'parallel R1 read as "6"');
  assertEqual(initial.branchResistanceInputs[1], '', 'parallel missing R2 starts empty');
  assertEqual(initial.switchClosed, true, 'parallel closed switch read as true');

  const blocked = computeVerificationStatus(ext, initial);
  assertEqual(blocked.supported, true, 'parallel circuit supported');
  assertEqual(blocked.voltageValid, true, 'parallel 12 V valid');
  assertEqual(blocked.branchResistancesValid[0], true, 'parallel R1=6 valid');
  assertEqual(blocked.parsedBranchResistances[0], 6, 'parsedBranchResistances[0] = 6');
  assertEqual(blocked.branchResistancesValid[1], false, 'parallel missing R2 invalid');
  assertEqual(blocked.switchValid, true, 'parallel switch valid');
  assertEqual(blocked.canProceed, false, 'parallel missing R2 blocks Confirm');

  const unblocked = computeVerificationStatus(ext, {
    ...initial,
    branchResistanceInputs: ['6', '12'],
  });
  assertEqual(unblocked.branchResistancesValid[1], true, 'parallel R2=12 valid');
  assertEqual(unblocked.parsedBranchResistances[1], 12, 'parsedBranchResistances[1] = 12');
  assertEqual(unblocked.canProceed, true, 'entering R2=12 unblocks Confirm');

  const nullSwitch = computeVerificationStatus(ext, {
    ...initial,
    branchResistanceInputs: ['6', '12'],
    switchClosed: null,
  });
  assertEqual(nullSwitch.switchValid, false, 'parallel null switch invalid');
  assertEqual(nullSwitch.canProceed, false, 'parallel null switch blocks Confirm');

  assertEqual(
    computeVerificationStatus(ext, { ...initial, branchResistanceInputs: ['6', '0.05'] })
      .branchResistancesValid[1],
    false,
    'parallel R2=0.05 invalid'
  );
  assertEqual(
    computeVerificationStatus(ext, { ...initial, branchResistanceInputs: ['6', '1001'] })
      .branchResistancesValid[1],
    false,
    'parallel R2=1001 invalid'
  );

  pass('parallel electric_circuit verification (2-branch missing R2, unblock, null switch)');
}

// 12. Parallel electric circuit verification: 3-branch, 5-branch valid, and 6-branch / 1-branch rejected
{
  // 3-branch with missing R3
  const ext3 = makeExtraction(
    'electric_circuit',
    {
      circuit_topology: 'parallel',
      battery_voltage_v: 12,
      branch_resistances_ohm: [6, 12, null],
      switch_closed: true,
    },
    {
      battery_voltage_v: 'read_from_diagram',
      branch_resistances_ohm: ['read_from_diagram', 'read_from_diagram', 'missing'],
      switch_closed: 'read_from_diagram',
    }
  );
  const initial3 = createInitialVerifyFormState(ext3);
  assertEqual(initial3.branchResistanceInputs.length, 3, '3-branch inputs length = 3');
  assertEqual(initial3.branchResistanceInputs[0], '6', '3-branch R1 = "6"');
  assertEqual(initial3.branchResistanceInputs[1], '12', '3-branch R2 = "12"');
  assertEqual(initial3.branchResistanceInputs[2], '', '3-branch missing R3 starts empty');

  const blocked3 = computeVerificationStatus(ext3, initial3);
  assertEqual(blocked3.branchResistancesValid[0], true, '3-branch R1 valid');
  assertEqual(blocked3.branchResistancesValid[1], true, '3-branch R2 valid');
  assertEqual(blocked3.branchResistancesValid[2], false, '3-branch missing R3 invalid');
  assertEqual(blocked3.canProceed, false, '3-branch missing R3 blocks Confirm');

  const unblocked3 = computeVerificationStatus(ext3, {
    ...initial3,
    branchResistanceInputs: ['6', '12', '12'],
  });
  assertEqual(unblocked3.branchResistancesValid[2], true, '3-branch R3=12 valid');
  assertEqual(unblocked3.parsedBranchResistances[2], 12, 'parsedBranchResistances[2] = 12');
  assertEqual(unblocked3.canProceed, true, 'entering R3=12 unblocks Confirm');

  // 5-branch valid
  const ext5 = makeExtraction(
    'electric_circuit',
    {
      circuit_topology: 'parallel',
      battery_voltage_v: 10,
      branch_resistances_ohm: [10, 10, 10, 10, 10],
      switch_closed: true,
    },
    {
      battery_voltage_v: 'read_from_diagram',
      branch_resistances_ohm: [
        'read_from_diagram',
        'read_from_diagram',
        'read_from_diagram',
        'read_from_diagram',
        'read_from_diagram',
      ],
      switch_closed: 'read_from_diagram',
    }
  );
  const initial5 = createInitialVerifyFormState(ext5);
  assertEqual(initial5.branchResistanceInputs.length, 5, '5-branch inputs length = 5');
  const status5 = computeVerificationStatus(ext5, initial5);
  assertEqual(status5.canProceed, true, '5-branch all valid allows Confirm');
  assertEqual(status5.parsedBranchResistances.length, 5, '5-branch parsed length = 5');

  // 6-branch rejected (exceeds MAX_PARALLEL_BRANCHES = 5)
  const ext6 = makeExtraction(
    'electric_circuit',
    {
      circuit_topology: 'parallel',
      battery_voltage_v: 10,
      branch_resistances_ohm: [10, 10, 10, 10, 10, 10],
      switch_closed: true,
    },
    {
      battery_voltage_v: 'read_from_diagram',
      branch_resistances_ohm: [
        'read_from_diagram',
        'read_from_diagram',
        'read_from_diagram',
        'read_from_diagram',
        'read_from_diagram',
        'read_from_diagram',
      ],
      switch_closed: 'read_from_diagram',
    }
  );
  const status6 = computeVerificationStatus(ext6, createInitialVerifyFormState(ext6));
  assertEqual(status6.branchResistancesValid.every(Boolean), true, '6-branch values individually valid');
  assertEqual(status6.canProceed, false, '6-branch parallel must be rejected (canProceed: false)');

  // 1-branch rejected (below minimum 2)
  const status1 = computeVerificationStatus(ext3, {
    ...initial3,
    branchResistanceInputs: ['6'],
  });
  assertEqual(status1.canProceed, false, '1-branch parallel must be rejected (canProceed: false)');

  pass('parallel electric_circuit verification (3-branch missing R3, 5-branch valid, 6-branch rejected)');
}

// 13. Parallel electric circuit with unlabeled bulb-only indicator branch (9 V, [null, 9], open switch)
{
  const ext = makeExtraction(
    'electric_circuit',
    {
      circuit_topology: 'parallel',
      battery_voltage_v: 9,
      branch_resistances_ohm: [null, 9],
      branch_kinds: ['bulb_only', 'resistor'],
      switch_closed: false,
    },
    {
      battery_voltage_v: 'read_from_diagram',
      branch_resistances_ohm: ['missing', 'read_from_diagram'],
      switch_closed: 'read_from_diagram',
    }
  );

  const initial = createInitialVerifyFormState(ext);
  assertEqual(initial.voltageInput, '9', 'user diagram voltage read as "9"');
  assertEqual(initial.branchResistanceInputs[0], '', 'unlabeled bulb branch starts empty');
  assertEqual(initial.branchResistanceInputs[1], '9', 'branch 2 resistor read as "9"');
  assertEqual(initial.switchClosed, false, 'open switch read as false');

  // Optional bulb-only indicator branch left blank does NOT block Confirm
  const initialStatus = computeVerificationStatus(ext, initial);
  assertEqual(initialStatus.branchIsOptionalIndicator[0], true, 'branch 1 is optional indicator');
  assertEqual(initialStatus.branchIsOptionalIndicator[1], false, 'branch 2 is not optional indicator');
  assertEqual(initialStatus.branchResistancesValid[0], true, 'blank bulb-only branch is valid');
  assertEqual(initialStatus.branchResistancesValid[1], true, 'branch 2 resistor valid');
  assertEqual(initialStatus.parsedBranchResistances[0], null, 'blank bulb-only branch parses as null');
  assertEqual(initialStatus.parsedBranchResistances[1], 9, 'branch 2 parses to 9 Ω');
  assertEqual(initialStatus.canProceed, true, 'blank bulb-only branch does not block Confirm');

  // getFieldSourceDisplay with optionalIndicator: true and '' returns indicatorBulbUnknownSource, unhighlighted
  for (const lang of ['en', 'hi', 'mr'] as const) {
    const unknownDisplay = getFieldSourceDisplay({
      rawSource: ext.field_sources.branch_resistances_ohm[0] ?? 'missing',
      extractedValue: ext.parameters.branch_resistances_ohm[0] ?? null,
      inputValue: '',
      isValid: initialStatus.branchResistancesValid[0] ?? false,
      invalidMessage: VERIFY_COPY[lang].invalidResistance,
      optionalIndicator: true,
      lang,
    });
    assertEqual(
      unknownDisplay.label,
      VERIFY_COPY[lang].indicatorBulbUnknownSource,
      `${lang} optional bulb blank source label`
    );
    assertEqual(unknownDisplay.tone, 'ink', `${lang} optional bulb blank tone is ink`);
    assertEqual(
      unknownDisplay.rowHighlighted,
      false,
      `${lang} optional bulb blank row is not highlighted`
    );
  }

  // Entering invalid values ('0', '-5', '2000') into optional bulb branch DOES block Confirm
  for (const badVal of ['0', '-5', '2000']) {
    const badForm = { ...initial, branchResistanceInputs: [badVal, '9'] };
    const badStatus = computeVerificationStatus(ext, badForm);
    assertEqual(
      badStatus.branchResistancesValid[0],
      false,
      `optional bulb invalid '${badVal}' marked invalid`
    );
    assertEqual(
      badStatus.parsedBranchResistances[0],
      null,
      `optional bulb invalid '${badVal}' parses as null`
    );
    assertEqual(
      badStatus.canProceed,
      false,
      `optional bulb invalid '${badVal}' blocks Confirm`
    );

    const badDisplay = getFieldSourceDisplay({
      rawSource: 'missing',
      extractedValue: null,
      inputValue: badVal,
      isValid: false,
      invalidMessage: VERIFY_COPY.en.invalidResistance,
      optionalIndicator: true,
    });
    assertEqual(
      badDisplay.label,
      VERIFY_COPY.en.invalidResistance,
      `optional bulb invalid '${badVal}' shows invalidMessage`
    );
    assertEqual(badDisplay.tone, 'copper', `optional bulb invalid '${badVal}' tone is copper`);
    assertEqual(
      badDisplay.rowHighlighted,
      true,
      `optional bulb invalid '${badVal}' row is highlighted`
    );
  }

  // Entering valid '12' into optional bulb branch parses [12, 9], allows Confirm, shows studentEnteredBulbSource
  const enteredForm = { ...initial, branchResistanceInputs: ['12', '9'] };
  const enteredStatus = computeVerificationStatus(ext, enteredForm);
  assertEqual(enteredStatus.branchResistancesValid[0], true, 'optional bulb valid 12 is valid');
  assertEqual(enteredStatus.parsedBranchResistances[0], 12, 'optional bulb valid 12 parses to 12');
  assertEqual(enteredStatus.parsedBranchResistances[1], 9, 'branch 2 stays 9');
  assertEqual(enteredStatus.canProceed, true, 'optional bulb valid 12 allows Confirm');

  for (const lang of ['en', 'hi', 'mr'] as const) {
    const enteredDisplay = getFieldSourceDisplay({
      rawSource: 'missing',
      extractedValue: null,
      inputValue: '12',
      isValid: true,
      invalidMessage: VERIFY_COPY[lang].invalidResistance,
      optionalIndicator: true,
      lang,
    });
    assertEqual(
      enteredDisplay.label,
      VERIFY_COPY[lang].studentEnteredBulbSource,
      `${lang} optional bulb entered source label`
    );
    assertEqual(enteredDisplay.tone, 'copper', `${lang} optional bulb entered tone is copper`);
    assertEqual(
      enteredDisplay.rowHighlighted,
      false,
      `${lang} optional bulb entered row is not highlighted`
    );
  }

  // If a bulb_only branch WAS read from diagram with matching value, optionalIndicator still shows readFromDiagram
  const readBulbDisplay = getFieldSourceDisplay({
    rawSource: 'read_from_diagram',
    extractedValue: 8,
    inputValue: '8',
    isValid: true,
    invalidMessage: VERIFY_COPY.en.invalidResistance,
    optionalIndicator: true,
  });
  assertEqual(
    readBulbDisplay.label,
    VERIFY_COPY.en.provenance.readFromDiagram,
    'optional bulb read from diagram keeps readFromDiagram label'
  );
  assertEqual(readBulbDisplay.tone, 'vector', 'optional bulb read from diagram tone is vector');
  assertEqual(readBulbDisplay.rowHighlighted, false, 'optional bulb read from diagram not highlighted');

  // Contrast checks: 'resistor' and 'resistor_and_bulb' branches with null STILL block Confirm
  for (const requiredKind of ['resistor', 'resistor_and_bulb'] as const) {
    const requiredExt = makeExtraction(
      'electric_circuit',
      {
        circuit_topology: 'parallel',
        battery_voltage_v: 9,
        branch_resistances_ohm: [null, 9],
        branch_kinds: [requiredKind, 'resistor'],
        switch_closed: false,
      },
      {
        battery_voltage_v: 'read_from_diagram',
        branch_resistances_ohm: ['missing', 'read_from_diagram'],
        switch_closed: 'read_from_diagram',
      }
    );
    const requiredForm = createInitialVerifyFormState(requiredExt);
    const requiredStatus = computeVerificationStatus(requiredExt, requiredForm);
    assertEqual(
      requiredStatus.branchIsOptionalIndicator[0],
      false,
      `${requiredKind} branch is not optional indicator`
    );
    assertEqual(
      requiredStatus.branchResistancesValid[0],
      false,
      `${requiredKind} branch with null is invalid`
    );
    assertEqual(
      requiredStatus.parsedBranchResistances[0],
      null,
      `${requiredKind} branch with null parses as null`
    );
    assertEqual(
      requiredStatus.canProceed,
      false,
      `${requiredKind} branch with null still blocks Confirm`
    );
  }

  pass('parallel electric_circuit optional indicator bulb branch (9 V, [null, 9], open switch)');
}

assert(checksPassed === 15, 'expected 15 check groups to pass');
console.log(`All ${checksPassed} verification check groups passed.`);
