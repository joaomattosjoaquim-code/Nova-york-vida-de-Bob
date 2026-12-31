import {
  ControllerAction,
  ControllerConfig,
  ControllerSpeakerMode,
  InputMode,
} from './types';

export const PS4_BUTTON_LABELS: Record<number, string> = {
  0: '✕ (X)',
  1: '○ (Bola)',
  2: '□ (Quadrado)',
  3: '△ (Triângulo)',
  4: 'L1',
  5: 'R1',
  6: 'L2',
  7: 'R2',
  8: 'Share',
  9: 'Options',
  10: 'L3',
  11: 'R3',
  12: 'D-Pad ↑',
  13: 'D-Pad ↓',
  14: 'D-Pad ←',
  15: 'D-Pad →',
  16: 'Botão PS',
  17: 'Touchpad',
};

export function getButtonLabel(index: number): string {
  return PS4_BUTTON_LABELS[index] ?? `Botão ${index}`;
}

/**
 * Official GTA V DualShock 4 (PS4) layout mapped cleanly to Web Gamepad Standard indices.
 * L2/R2 double as analog Aim/Fire on foot and Brake/Accelerate in vehicles.
 */
export const DEFAULT_GTA5_PS4_BINDINGS: Record<ControllerAction, number> = {
  interact: 3, // Triangle: Enter/exit vehicle & interact
  sprint: 0, // Cross (X): Sprint on foot
  jump: 2, // Square: Jump on foot
  melee: 1, // Circle: Punch on foot / camera angle in car
  weaponToggle: 4, // L1: Draw/holster 9mm pistol
  aim: 6, // L2 (analog): Aim weapon
  fire: 7, // R2 (analog): Fire weapon
  accelerate: 7, // R2 (analog): Accelerate vehicle
  brake: 6, // L2 (analog): Brake / reverse vehicle
  handbrake: 5, // R1: Handbrake / drift
  horn: 10, // L3: Car horn
  surrender: 15, // D-Pad Right: Surrender to police
  garageOrRob: 12, // D-Pad Up: Save car / rob register
  talk: 13, // D-Pad Down: Talk to NPC
  map: 17, // Touchpad (D-Pad Left also bound as fallback)
  pause: 9, // Options: Pause / resume
  cameraToggle: 8, // Share: Cycle camera angle / free look
  lookBehind: 11, // R3: Snap camera behind player/car
};

export const DEFAULT_CONTROLLER_CONFIG: ControllerConfig = {
  mode: 'auto',
  deadzone: 0.14,
  lookSensitivity: 1.25,
  invertY: false,
  vibration: true,
  swapSticks: false,
  dpadMove: false,
  invertMoveY: false,
  speakerMode: 'both',
  speakerDeviceId: '',
  speakerVolume: 1.25,
  vibrationStrength: 0.8,
  bindings: { ...DEFAULT_GTA5_PS4_BINDINGS },
};

export interface ControllerActionMeta {
  id: ControllerAction;
  group: 'foot' | 'car' | 'menu';
  label: string;
  hint: string;
}

export const CONTROLLER_ACTION_META: ControllerActionMeta[] = [
  { id: 'interact', group: 'foot', label: 'Entrar no Carro / Interagir', hint: 'Padrão GTA V: △' },
  { id: 'sprint', group: 'foot', label: 'Correr', hint: 'Padrão GTA V: ✕' },
  { id: 'jump', group: 'foot', label: 'Pular / Jato de Água', hint: 'Padrão GTA V: □' },
  { id: 'melee', group: 'foot', label: 'Soco / Corpo a Corpo', hint: 'Padrão GTA V: ○' },
  { id: 'weaponToggle', group: 'foot', label: 'Sacar / Guardar Pistola 9mm', hint: 'Padrão GTA V: L1' },
  { id: 'aim', group: 'foot', label: 'Mirar Arma', hint: 'Padrão GTA V: L2' },
  { id: 'fire', group: 'foot', label: 'Atirar', hint: 'Padrão GTA V: R2' },
  { id: 'talk', group: 'foot', label: 'Conversar com NPC', hint: 'Padrão: D-Pad ↓' },
  { id: 'accelerate', group: 'car', label: 'Acelerar Carro (analógico)', hint: 'Padrão GTA V: R2' },
  { id: 'brake', group: 'car', label: 'Frear / Ré (analógico)', hint: 'Padrão GTA V: L2' },
  { id: 'handbrake', group: 'car', label: 'Freio de Mão / Drift', hint: 'Padrão GTA V: R1' },
  { id: 'horn', group: 'car', label: 'Buzina', hint: 'Padrão GTA V: L3' },
  { id: 'garageOrRob', group: 'car', label: 'Salvar Carro / Roubar Caixa', hint: 'Padrão: D-Pad ↑' },
  { id: 'surrender', group: 'menu', label: 'Render-se à Polícia', hint: 'Padrão: D-Pad →' },
  { id: 'map', group: 'menu', label: 'Abrir / Fechar Mapa', hint: 'Padrão GTA V: Touchpad' },
  { id: 'cameraToggle', group: 'menu', label: 'Mudar Ângulo da Câmera', hint: 'Padrão: Share' },
  { id: 'lookBehind', group: 'menu', label: 'Centralizar Câmera Atrás', hint: 'Padrão GTA V: R3' },
  { id: 'pause', group: 'menu', label: 'Pausar / Retomar', hint: 'Padrão GTA V: Options' },
];

export function normalizeControllerConfig(raw?: Partial<ControllerConfig>): ControllerConfig {
  const mode: InputMode =
    raw?.mode === 'keyboard' || raw?.mode === 'controller' || raw?.mode === 'auto'
      ? raw.mode
      : 'auto';
  const deadzone =
    typeof raw?.deadzone === 'number' && Number.isFinite(raw.deadzone)
      ? Math.max(0.05, Math.min(0.35, raw.deadzone))
      : DEFAULT_CONTROLLER_CONFIG.deadzone;
  const lookSensitivity =
    typeof raw?.lookSensitivity === 'number' && Number.isFinite(raw.lookSensitivity)
      ? Math.max(0.5, Math.min(2.5, raw.lookSensitivity))
      : DEFAULT_CONTROLLER_CONFIG.lookSensitivity;
  const speakerMode: ControllerSpeakerMode =
    raw?.speakerMode === 'controller' ||
    raw?.speakerMode === 'headset' ||
    raw?.speakerMode === 'both'
      ? raw.speakerMode
      : 'both';
  const speakerDeviceId =
    typeof raw?.speakerDeviceId === 'string' ? raw.speakerDeviceId : '';
  const speakerVolume =
    typeof raw?.speakerVolume === 'number' && Number.isFinite(raw.speakerVolume)
      ? Math.max(0, Math.min(2, raw.speakerVolume))
      : 1.25;
  const vibrationStrength =
    typeof raw?.vibrationStrength === 'number' && Number.isFinite(raw.vibrationStrength)
      ? Math.max(0.1, Math.min(1, raw.vibrationStrength))
      : 0.8;
  return {
    mode,
    deadzone,
    lookSensitivity,
    invertY: Boolean(raw?.invertY),
    vibration: raw?.vibration !== undefined ? Boolean(raw.vibration) : true,
    swapSticks: Boolean(raw?.swapSticks),
    dpadMove: Boolean(raw?.dpadMove),
    invertMoveY: Boolean(raw?.invertMoveY),
    speakerMode,
    speakerDeviceId,
    speakerVolume,
    vibrationStrength,
    bindings: {
      ...DEFAULT_GTA5_PS4_BINDINGS,
      ...(raw?.bindings ?? {}),
    },
  };
}

/**
 * Resolves physical analog stick axes for both Standard Gamepad API mapping
 * and raw/non-standard DualShock 4 drivers on Windows/Linux (where right Y is often axis 5
 * and triggers rest at -1 on axes 3/4).
 */
export function readRawSticks(pad: Gamepad): {
  lx: number;
  ly: number;
  rx: number;
  ry: number;
  nonStandard: boolean;
} {
  const isStandard = pad.mapping === 'standard';
  const lx = pad.axes[0] ?? 0;
  const ly = pad.axes[1] ?? 0;
  if (isStandard || pad.axes.length < 6) {
    return {
      lx,
      ly,
      rx: pad.axes[2] ?? 0,
      ry: pad.axes[3] ?? 0,
      nonStandard: !isStandard,
    };
  }
  // Non-standard DS4/HID layout: right stick is typically axes[2] (X) & axes[5] (Y)
  return {
    lx,
    ly,
    rx: pad.axes[2] ?? 0,
    ry: pad.axes[5] ?? 0,
    nonStandard: true,
  };
}

export function getGamepadDebugSnapshot(config: ControllerConfig): {
  connected: boolean;
  mapping: string;
  moveX: number;
  moveY: number;
  lookX: number;
  lookY: number;
  axes: number[];
} {
  const pad = getConnectedGamepad();
  if (!pad) {
    return { connected: false, mapping: '', moveX: 0, moveY: 0, lookX: 0, lookY: 0, axes: [] };
  }
  const raw = readRawSticks(pad);
  const leftRaw = config.swapSticks
    ? { x: raw.rx, y: raw.ry }
    : { x: raw.lx, y: raw.ly };
  const rightRaw = config.swapSticks
    ? { x: raw.lx, y: raw.ly }
    : { x: raw.rx, y: raw.ry };
  const left = applyRadialDeadzone(leftRaw.x, leftRaw.y, config.deadzone);
  const right = applyRadialDeadzone(rightRaw.x, rightRaw.y, config.deadzone);
  return {
    connected: true,
    mapping: pad.mapping || 'raw',
    moveX: left.x,
    moveY: config.invertMoveY ? left.y : -left.y,
    lookX: right.x,
    lookY: config.invertY ? -right.y : right.y,
    axes: pad.axes.slice(0, 6).map((a) => Math.round(a * 100) / 100),
  };
}

export function getConnectedGamepad(): Gamepad | null {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
    return null;
  }
  const pads = navigator.getGamepads();
  let fallback: Gamepad | null = null;
  for (const pad of pads) {
    if (!pad || !pad.connected) continue;
    const idLower = pad.id.toLowerCase();
    if (
      idLower.includes('dualshock') ||
      idLower.includes('dualsense') ||
      idLower.includes('wireless controller') ||
      idLower.includes('054c') ||
      idLower.includes('ps4') ||
      idLower.includes('playstation')
    ) {
      return pad;
    }
    if (!fallback) fallback = pad;
  }
  return fallback;
}

export function detectGamepadInfo(): { connected: boolean; name: string; isPs4: boolean } {
  const pad = getConnectedGamepad();
  if (!pad) return { connected: false, name: '', isPs4: false };
  const idLower = pad.id.toLowerCase();
  const isPs4 =
    idLower.includes('dualshock') ||
    idLower.includes('dualsense') ||
    idLower.includes('wireless controller') ||
    idLower.includes('054c') ||
    idLower.includes('ps4') ||
    idLower.includes('playstation');
  return {
    connected: true,
    name: isPs4 ? 'DualShock 4 / Controle PlayStation' : pad.id.slice(0, 42),
    isPs4,
  };
}

export function triggerGamepadRumble(
  durationMs: number,
  strong: number,
  weak: number,
  enabled: boolean,
  strength = 1.0,
): void {
  if (!enabled) return;
  const pad = getConnectedGamepad();
  if (!pad) return;
  const scale = Math.max(0.1, Math.min(1.0, strength));
  const actuator = (pad as Gamepad & {
    vibrationActuator?: {
      playEffect?: (
        type: string,
        params: {
          startDelay?: number;
          duration: number;
          strongMagnitude: number;
          weakMagnitude: number;
        },
      ) => Promise<unknown>;
    };
  }).vibrationActuator;
  if (actuator && typeof actuator.playEffect === 'function') {
    actuator
      .playEffect('dual-rumble', {
        startDelay: 0,
        duration: durationMs,
        strongMagnitude: Math.max(0, Math.min(1, strong * scale)),
        weakMagnitude: Math.max(0, Math.min(1, weak * scale)),
      })
      .catch(() => {});
  }
}

export function applyRadialDeadzone(x: number, y: number, deadzone: number): { x: number; y: number } {
  const mag = Math.hypot(x, y);
  if (mag <= deadzone) return { x: 0, y: 0 };
  const scaled = Math.min(1, (mag - deadzone) / (1 - deadzone));
  const factor = scaled / mag;
  return { x: x * factor, y: y * factor };
}

export interface GamepadSample {
  connected: boolean;
  moveX: number;
  moveY: number; // +1 up/forward, -1 down/back
  lookX: number;
  lookY: number; // +1 right/up (raw stick downward inverted when appropriate)
  held: Record<ControllerAction, boolean>;
  pressed: Record<ControllerAction, boolean>;
  value: Record<ControllerAction, number>;
  nextPrevButtons: boolean[];
  mapFallbackPressed: boolean;
}

export function sampleGamepad(
  config: ControllerConfig,
  prevButtons: boolean[],
): GamepadSample {
  const emptyBool = (): Record<ControllerAction, boolean> => ({
    interact: false,
    sprint: false,
    jump: false,
    melee: false,
    weaponToggle: false,
    aim: false,
    fire: false,
    accelerate: false,
    brake: false,
    handbrake: false,
    horn: false,
    surrender: false,
    garageOrRob: false,
    talk: false,
    map: false,
    pause: false,
    cameraToggle: false,
    lookBehind: false,
  });
  const emptyVal = (): Record<ControllerAction, number> => ({
    interact: 0,
    sprint: 0,
    jump: 0,
    melee: 0,
    weaponToggle: 0,
    aim: 0,
    fire: 0,
    accelerate: 0,
    brake: 0,
    handbrake: 0,
    horn: 0,
    surrender: 0,
    garageOrRob: 0,
    talk: 0,
    map: 0,
    pause: 0,
    cameraToggle: 0,
    lookBehind: 0,
  });

  if (config.mode === 'keyboard') {
    return {
      connected: false,
      moveX: 0,
      moveY: 0,
      lookX: 0,
      lookY: 0,
      held: emptyBool(),
      pressed: emptyBool(),
      value: emptyVal(),
      nextPrevButtons: [],
      mapFallbackPressed: false,
    };
  }

  const pad = getConnectedGamepad();
  if (!pad) {
    return {
      connected: false,
      moveX: 0,
      moveY: 0,
      lookX: 0,
      lookY: 0,
      held: emptyBool(),
      pressed: emptyBool(),
      value: emptyVal(),
      nextPrevButtons: [],
      mapFallbackPressed: false,
    };
  }

  const rawSticks = readRawSticks(pad);
  const moveStickRaw = config.swapSticks
    ? { x: rawSticks.rx, y: rawSticks.ry }
    : { x: rawSticks.lx, y: rawSticks.ly };
  const lookStickRaw = config.swapSticks
    ? { x: rawSticks.lx, y: rawSticks.ly }
    : { x: rawSticks.rx, y: rawSticks.ry };

  const left = applyRadialDeadzone(moveStickRaw.x, moveStickRaw.y, config.deadzone);
  const right = applyRadialDeadzone(lookStickRaw.x, lookStickRaw.y, config.deadzone);

  const curButtons = pad.buttons.map((b) => Boolean(b.pressed || b.value > 0.45));
  const curValues = pad.buttons.map((b) => (typeof b.value === 'number' ? b.value : b.pressed ? 1 : 0));

  const held = emptyBool();
  const pressed = emptyBool();
  const value = emptyVal();
  const actions = Object.keys(DEFAULT_GTA5_PS4_BINDINGS) as ControllerAction[];

  for (const act of actions) {
    const idx = config.bindings[act] ?? DEFAULT_GTA5_PS4_BINDINGS[act];
    // Avoid conflict when D-Pad is repurposed for walking/steering
    if (config.dpadMove && idx >= 12 && idx <= 15) {
      continue;
    }
    const v = curValues[idx] ?? 0;
    const isTrigger = idx === 6 || idx === 7;
    const isDown = isTrigger ? v > 0.12 : Boolean(curButtons[idx]);
    const wasDown = Boolean(prevButtons[idx]);
    held[act] = isDown;
    pressed[act] = isDown && !wasDown;
    value[act] = isTrigger ? (v > 0.06 ? v : 0) : isDown ? 1 : 0;
  }

  let moveX = left.x;
  let moveY = config.invertMoveY ? left.y : -left.y; // push stick up -> positive forward

  if (config.dpadMove) {
    const dUp = curButtons[12] ? 1 : 0;
    const dDown = curButtons[13] ? 1 : 0;
    const dLeft = curButtons[14] ? 1 : 0;
    const dRight = curButtons[15] ? 1 : 0;
    const dx = dRight - dLeft;
    const dy = dUp - dDown;
    if (dx !== 0) moveX = dx;
    if (dy !== 0) moveY = dy;
  }

  // Helpful DS4 fallback: D-Pad Left also opens map (unless D-Pad movement is enabled)
  const dpadLeftDown = Boolean(curButtons[14]);
  const mapFallbackPressed = !config.dpadMove && dpadLeftDown && !Boolean(prevButtons[14]);

  return {
    connected: true,
    moveX,
    moveY,
    lookX: right.x,
    lookY: config.invertY ? -right.y : right.y,
    held,
    pressed,
    value,
    nextPrevButtons: curButtons,
    mapFallbackPressed,
  };
}
