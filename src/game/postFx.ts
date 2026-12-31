import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { VisualFilter } from './types';

export interface FilterPreset {
  id: VisualFilter;
  label: string;
  description: string;
  contrast: number; // gentle sRGB contrast (1.0 = neutral)
  saturation: number; // gentle saturation (1.0 = neutral)
  brightness: number; // gentle multiplier (1.0 = neutral)
  vignette: number; // subtle corner darkening (0..0.3)
  grain: number; // subtle film grain (0..0.02)
  warmth: number; // -0.35 (cool) .. +0.35 (warm)
  shadowTint: [number, number, number];
  highlightTint: [number, number, number];
  bloomBoost: number;
}

export const VISUAL_FILTER_PRESETS: Record<VisualFilter, FilterPreset> = {
  off: {
    id: 'off',
    label: 'Desligado',
    description: 'Visual puro do jogo, sem nenhum filtro aplicado.',
    contrast: 1.0,
    saturation: 1.0,
    brightness: 1.0,
    vignette: 0.0,
    grain: 0.0,
    warmth: 0.0,
    shadowTint: [1.0, 1.0, 1.0],
    highlightTint: [1.0, 1.0, 1.0],
    bloomBoost: 0.0,
  },
  cinema: {
    id: 'cinema',
    label: 'Cinematográfico',
    description: 'Sombras mais profundas e cores equilibradas sem estourar brilho.',
    contrast: 1.06,
    saturation: 1.04,
    brightness: 0.98,
    vignette: 0.14,
    grain: 0.0,
    warmth: 0.06,
    shadowTint: [0.96, 0.98, 1.02],
    highlightTint: [1.02, 1.0, 0.98],
    bloomBoost: 0.85,
  },
  golden: {
    id: 'golden',
    label: 'NY Dourado',
    description: 'Toque quente suave de fim de tarde estilo capa do jogo.',
    contrast: 1.05,
    saturation: 1.08,
    brightness: 0.98,
    vignette: 0.16,
    grain: 0.0,
    warmth: 0.22,
    shadowTint: [0.98, 0.96, 0.97],
    highlightTint: [1.04, 1.0, 0.93],
    bloomBoost: 0.9,
  },
  natural: {
    id: 'natural',
    label: 'Natural Real',
    description: 'Cores limpas, contraste leve e nitidez realista.',
    contrast: 1.03,
    saturation: 1.0,
    brightness: 0.99,
    vignette: 0.06,
    grain: 0.0,
    warmth: 0.0,
    shadowTint: [1.0, 1.0, 1.0],
    highlightTint: [1.0, 1.0, 1.0],
    bloomBoost: 0.6,
  },
  neon: {
    id: 'neon',
    label: 'Noite Urbana',
    description: 'Contraste mais escuro com destaque limpo nas luzes noturnas.',
    contrast: 1.1,
    saturation: 1.12,
    brightness: 0.95,
    vignette: 0.2,
    grain: 0.0,
    warmth: -0.06,
    shadowTint: [0.94, 0.96, 1.04],
    highlightTint: [1.02, 0.99, 1.03],
    bloomBoost: 1.15,
  },
  cold: {
    id: 'cold',
    label: 'Filme Frio',
    description: 'Tom azulado discreto de filme policial de Nova York.',
    contrast: 1.08,
    saturation: 0.9,
    brightness: 0.96,
    vignette: 0.18,
    grain: 0.0,
    warmth: -0.2,
    shadowTint: [0.93, 0.97, 1.03],
    highlightTint: [0.97, 1.0, 1.02],
    bloomBoost: 0.7,
  },
  vintage: {
    id: 'vintage',
    label: 'Retrô NY',
    description: 'Tom nostálgico leve com saturação suave e granulado fino.',
    contrast: 1.04,
    saturation: 0.86,
    brightness: 0.97,
    vignette: 0.22,
    grain: 0.014,
    warmth: 0.24,
    shadowTint: [0.98, 0.95, 0.91],
    highlightTint: [1.03, 1.0, 0.95],
    bloomBoost: 0.6,
  },
};

export const VISUAL_FILTER_ORDER: VisualFilter[] = [
  'off',
  'cinema',
  'golden',
  'natural',
  'neon',
  'cold',
  'vintage',
];

/**
 * Runs AFTER OutputPass (on clean tone-mapped sRGB 0..1 values),
 * so contrast/saturation/tint NEVER blow out into blinding HDR glow.
 */
const FilmGradeShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uExposure: { value: 1.0 },
    uContrast: { value: 1.0 },
    uSaturation: { value: 1.0 },
    uBrightness: { value: 1.0 },
    uVignette: { value: 0.0 },
    uGrain: { value: 0.0 },
    uWarmth: { value: 0.0 },
    uShadowTint: { value: new THREE.Vector3(1.0, 1.0, 1.0) },
    uHighlightTint: { value: new THREE.Vector3(1.0, 1.0, 1.0) },
    uTime: { value: 0.0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uExposure;
    uniform float uContrast;
    uniform float uSaturation;
    uniform float uBrightness;
    uniform float uVignette;
    uniform float uGrain;
    uniform float uWarmth;
    uniform vec3 uShadowTint;
    uniform vec3 uHighlightTint;
    uniform float uTime;
    varying vec2 vUv;

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    vec3 acesToneMap(vec3 x) {
      x *= max(0.05, uExposure);
      const float a = 2.51;
      const float b = 0.03;
      const float c = 2.43;
      const float d = 0.59;
      const float e = 0.14;
      return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
    }

    void main() {
      // Fused ACES Filmic tone-mapping + sRGB encode (eliminates separate OutputPass!)
      vec3 lin = max(texture2D(tDiffuse, vUv).rgb, vec3(0.0));
      vec3 mapped = acesToneMap(lin);
      vec3 col = pow(mapped, vec3(1.0 / 2.2));

      // Gentle filmic lift / S-curve contrast around perceptual mid-grey
      vec3 curved = col * col * (3.0 - 2.0 * col);
      col = mix(col, curved, clamp((uContrast - 1.0) * 1.45, 0.0, 0.42));
      col = clamp((col - 0.5) * uContrast + 0.5, 0.0, 1.0) * uBrightness;

      // Split-tone color grade (cool/teal shadows, warm golden highlights)
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      float shadowMask = 1.0 - smoothstep(0.0, 0.52, luma);
      float highMask = smoothstep(0.42, 1.0, luma);
      col *= mix(vec3(1.0), uShadowTint, shadowMask * 0.82);
      col *= mix(vec3(1.0), uHighlightTint, highMask * 0.82);

      // Subtle temperature balance
      col.r *= 1.0 + uWarmth * 0.085;
      col.g *= 1.0 + uWarmth * 0.015;
      col.b *= 1.0 - uWarmth * 0.09;

      // Clean vibrance-style saturation
      float finalLuma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(finalLuma), col, uSaturation);

      // Soft optical corner occlusion vignette
      if (uVignette > 0.001) {
        vec2 centered = vUv - 0.5;
        float r = length(centered) * 1.38;
        float vig = 1.0 - smoothstep(0.26, 0.88, r) * uVignette;
        col *= vig;
      }

      // Optional subtle grain (vintage)
      if (uGrain > 0.001) {
        float g = (hash12(vUv * 880.0 + fract(uTime * 5.1) * 100.0) - 0.5) * uGrain;
        col += g;
      }

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `,
};

export class PostFxPipeline {
  private composer: EffectComposer;
  private renderPass: RenderPass;
  private bloomPass: UnrealBloomPass;
  private gradePass: ShaderPass;
  private activePreset: FilterPreset = VISUAL_FILTER_PRESETS.cinema;
  private bloomEnabled = false;
  private filterEnabled = true;
  public readonly useHalfFloat: boolean;

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
    width: number,
    height: number,
    useHalfFloat = true,
  ) {
    this.useHalfFloat = useHalfFloat;
    const rt = new THREE.WebGLRenderTarget(
      Math.max(1, width),
      Math.max(1, height),
      {
        type: useHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
        samples: 0,
      },
    );
    this.composer = new EffectComposer(renderer, rt);
    this.renderPass = new RenderPass(scene, camera);

    // Quarter-res selective bloom (4x faster than half-res, softer glow on bright night lights)
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, width * 0.25), Math.max(1, height * 0.25)),
      0.06,
      0.24,
      1.45,
    );
    // FilmGradeShader now includes fused ACES tone-mapping + sRGB output (1 fewer full-screen pass!)
    this.gradePass = new ShaderPass(FilmGradeShader);

    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.gradePass);
    this.setFilter('cinema', false);
  }

  public isActive(): boolean {
    return this.filterEnabled || this.bloomEnabled;
  }

  public setFilter(filterId: VisualFilter, bloomEnabled: boolean): void {
    const preset = VISUAL_FILTER_PRESETS[filterId] ?? VISUAL_FILTER_PRESETS.cinema;
    this.activePreset = preset;
    this.filterEnabled = filterId !== 'off';
    this.bloomEnabled = bloomEnabled && filterId !== 'off';
    this.bloomPass.enabled = this.bloomEnabled;
    this.gradePass.enabled = this.filterEnabled;

    const u = this.gradePass.uniforms;
    u.uContrast.value = preset.contrast;
    u.uSaturation.value = preset.saturation;
    u.uBrightness.value = preset.brightness;
    u.uVignette.value = preset.vignette;
    u.uGrain.value = preset.grain;
    u.uWarmth.value = preset.warmth;
    (u.uShadowTint.value as THREE.Vector3).set(
      preset.shadowTint[0],
      preset.shadowTint[1],
      preset.shadowTint[2],
    );
    (u.uHighlightTint.value as THREE.Vector3).set(
      preset.highlightTint[0],
      preset.highlightTint[1],
      preset.highlightTint[2],
    );
  }

  public updateFrame(
    elapsed: number,
    isNight: boolean,
    twilight: number,
    exposure = 1.0,
  ): void {
    const u = this.gradePass.uniforms;
    u.uTime.value = elapsed;
    u.uExposure.value = exposure;

    // Skip ~10 full-screen Gaussian blur passes completely during broad daylight
    const needBloom = this.bloomEnabled && (isNight || twilight > 0.12);
    this.bloomPass.enabled = needBloom;
    if (needBloom) {
      const baseStrength = isNight ? 0.16 : 0.04 + twilight * 0.06;
      this.bloomPass.strength = baseStrength * this.activePreset.bloomBoost;
      this.bloomPass.threshold = isNight ? 1.12 : 1.5;
      this.bloomPass.radius = isNight ? 0.34 : 0.2;
    }

    if (this.filterEnabled) {
      const dynWarmth = this.activePreset.warmth + twilight * 0.1 - (isNight ? 0.04 : 0);
      u.uWarmth.value = Math.max(-0.35, Math.min(0.4, dynWarmth));
    }
  }

  public resize(width: number, height: number, pixelRatio: number): void {
    this.composer.setPixelRatio(pixelRatio);
    this.composer.setSize(Math.max(1, width), Math.max(1, height));
    this.bloomPass.resolution.set(
      Math.max(1, width * pixelRatio * 0.25),
      Math.max(1, height * pixelRatio * 0.25),
    );
  }

  public render(): void {
    this.composer.render();
  }

  public dispose(): void {
    this.bloomPass.dispose();
    this.composer.renderTarget1.dispose();
    this.composer.renderTarget2.dispose();
  }
}
