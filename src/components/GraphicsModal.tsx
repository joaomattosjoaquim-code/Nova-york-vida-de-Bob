import React, { useEffect, useState } from 'react';
import {
  Gamepad2,
  Keyboard,
  Radio,
  RotateCcw,
  SunMedium,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AudioOutputDeviceInfo, cityAudio } from '../game/audio';
import {
  CONTROLLER_ACTION_META,
  DEFAULT_CONTROLLER_CONFIG,
  DEFAULT_GTA5_PS4_BINDINGS,
  detectGamepadInfo,
  getButtonLabel,
  getConnectedGamepad,
  getGamepadDebugSnapshot,
  normalizeControllerConfig,
  triggerGamepadRumble,
} from '../game/gamepad';
import {
  ControllerAction,
  ControllerConfig,
  ControllerSpeakerMode,
  GraphicsSettings,
  GraphicsTier,
  InputMode,
  PerformanceMetrics,
  SubtitleSize,
} from '../game/types';

interface GraphicsModalProps {
  settings: GraphicsSettings;
  metrics: PerformanceMetrics;
  onChange: (next: GraphicsSettings) => void;
  onClose: () => void;
}

const TIERS: {
  id: GraphicsTier;
  title: string;
  target: string;
  details: string;
}[] = [
  {
    id: 'low',
    title: 'Baixo',
    target: 'Máximo FPS · Sem Partículas',
    details: 'Neblina mais próxima, texturas mínimas, zero partículas e menor distância de visão.',
  },
  {
    id: 'medium',
    title: 'Médio',
    target: 'Equilibrado · Era PS2',
    details: 'Visual clássico GTA com sombras circulares leves, neblina atmosférica e brilho suave nos postes.',
  },
  {
    id: 'high',
    title: 'Alto',
    target: 'Maior Visão · Fumaça e Faíscas',
    details: 'Distância de visão ampliada, mais tráfego e partículas completas de fumaça e faísca.',
  },
];

const SUBTITLE_SIZES: { id: SubtitleSize; label: string; sampleClass: string }[] = [
  { id: 'small', label: 'Pequena', sampleClass: 'text-xs' },
  { id: 'medium', label: 'Média', sampleClass: 'text-sm sm:text-base' },
  { id: 'large', label: 'Grande', sampleClass: 'text-base sm:text-lg' },
];

const FPS_OPTIONS: { value: number; label: string }[] = [
  { value: 30, label: '30' },
  { value: 60, label: '60' },
  { value: 90, label: '90' },
  { value: 120, label: '120' },
  { value: 144, label: '144' },
  { value: 0, label: 'Ilimitado' },
];

const INPUT_MODES: { id: InputMode; label: string; desc: string }[] = [
  { id: 'auto', label: 'Automático', desc: 'Aceita Teclado+Mouse e Controle PS4 ao mesmo tempo.' },
  { id: 'keyboard', label: 'Teclado e Mouse', desc: 'Ignora o controle conectado.' },
  { id: 'controller', label: 'Controle PS4', desc: 'Prioridade total ao DualShock 4 (padrão GTA V).' },
];

const ACTION_GROUPS: { id: 'foot' | 'car' | 'menu'; title: string }[] = [
  { id: 'foot', title: 'A Pé (Padrão GTA V PS4)' },
  { id: 'car', title: 'No Carro / Moto' },
  { id: 'menu', title: 'Menus & Câmera' },
];

const SPEAKER_MODES: { id: ControllerSpeakerMode; label: string; desc: string }[] = [
  { id: 'controller', label: 'Só no Controle', desc: 'Polícia/alertas saem no alto-falante do PS4.' },
  { id: 'headset', label: 'Só no Fone / PC', desc: 'Tudo sai no fone ou caixas do PC.' },
  { id: 'both', label: 'Controle + Fone', desc: 'Toca nos dois (se o PS4 USB for detectado).' },
];

export const GraphicsModal: React.FC<GraphicsModalProps> = ({
  settings,
  metrics,
  onChange,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'video' | 'controls'>('video');
  const [padInfo, setPadInfo] = useState(() => detectGamepadInfo());
  const [rebindingAction, setRebindingAction] = useState<ControllerAction | null>(null);
  const [audioOutputs, setAudioOutputs] = useState<AudioOutputDeviceInfo[]>([]);
  const [scanningAudio, setScanningAudio] = useState(false);
  const [speakerFeedback, setSpeakerFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [stickDebug, setStickDebug] = useState(() =>
    getGamepadDebugSnapshot(normalizeControllerConfig(settings.controller)),
  );

  const ctrlConfig: ControllerConfig = normalizeControllerConfig(settings.controller);
  const sinkSupported = cityAudio.isSinkIdSupported();

  const scanAudioOutputs = async (askPermission: boolean) => {
    setScanningAudio(true);
    try {
      const list = await cityAudio.listAudioOutputs(askPermission);
      setAudioOutputs(list);
      const foundCtrl = list.find((d) => d.isController);
      if (foundCtrl && !ctrlConfig.speakerDeviceId) {
        updateController({ speakerDeviceId: foundCtrl.deviceId });
      }
    } finally {
      setScanningAudio(false);
    }
  };

  const updateController = (patch: Partial<ControllerConfig>) => {
    onChange({
      ...settings,
      controller: normalizeControllerConfig({
        ...ctrlConfig,
        ...patch,
        bindings: patch.bindings
          ? { ...ctrlConfig.bindings, ...patch.bindings }
          : ctrlConfig.bindings,
      }),
    });
  };

  useEffect(() => {
    const refresh = () => setPadInfo(detectGamepadInfo());
    refresh();
    window.addEventListener('gamepadconnected', refresh);
    window.addEventListener('gamepaddisconnected', refresh);
    const id = window.setInterval(refresh, 500);
    return () => {
      window.removeEventListener('gamepadconnected', refresh);
      window.removeEventListener('gamepaddisconnected', refresh);
      window.clearInterval(id);
    };
  }, []);

  useEffect(() => {
    if (activeTab !== 'controls') return;
    void scanAudioOutputs(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  useEffect(() => {
    if (activeTab !== 'controls') return;
    let rafId = 0;
    let lastUpdate = 0;
    const loop = (now: number) => {
      if (now - lastUpdate > 45) {
        lastUpdate = now;
        setStickDebug(getGamepadDebugSnapshot(ctrlConfig));
      }
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [activeTab, ctrlConfig]);

  useEffect(() => {
    if (!rebindingAction) return;
    let rafId = 0;
    let armed = false;

    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setRebindingAction(null);
      }
    };
    window.addEventListener('keydown', onKey, true);

    const pollCapture = () => {
      const pad = getConnectedGamepad();
      if (pad) {
        const anyDown = pad.buttons.some((b) => b.pressed || b.value > 0.55);
        if (!armed) {
          if (!anyDown) armed = true;
        } else {
          for (let i = 0; i < pad.buttons.length; i++) {
            const b = pad.buttons[i];
            if (b && (b.pressed || b.value > 0.6)) {
              const nextBindings = {
                ...ctrlConfig.bindings,
                [rebindingAction]: i,
              };
              onChange({
                ...settings,
                controller: {
                  ...ctrlConfig,
                  bindings: nextBindings,
                },
              });
              triggerGamepadRumble(60, 0.25, 0.45, ctrlConfig.vibration);
              setRebindingAction(null);
              return;
            }
          }
        }
      }
      rafId = window.requestAnimationFrame(pollCapture);
    };
    rafId = window.requestAnimationFrame(pollCapture);

    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.cancelAnimationFrame(rafId);
    };
  }, [rebindingAction, ctrlConfig, onChange, settings]);

  const activeSubtitleSample =
    SUBTITLE_SIZES.find((s) => s.id === settings.subtitleSize)?.sampleClass ??
    'text-sm sm:text-base';
  const exposurePct = Math.round((settings.exposure ?? 1.0) * 100);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060607]/86 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="options-title"
    >
      <div className="ny-panel w-full max-w-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="ny-checker-bar shrink-0" aria-hidden="true" />
        <div className="flex items-center justify-between px-6 py-4 border-b-2 border-[#09090B] bg-[#191B1F]">
          <div>
            <h2
              id="options-title"
              className="font-display text-2xl font-extrabold text-[#F3EDE2] leading-tight"
            >
              Opções do Jogo
            </h2>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              Vídeo, áudio, legendas e configuração completa do Controle PS4 (padrão GTA V).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar opções"
            className="ny-btn-ink p-2 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 px-6 py-2.5 border-b-2 border-[#09090B] bg-[#121418] shrink-0">
          <button
            type="button"
            onClick={() => {
              setRebindingAction(null);
              setActiveTab('video');
            }}
            className={`px-4 py-2 text-xs sm:text-sm font-bold border-2 border-[#09090B] inline-flex items-center gap-2 cursor-pointer transition-colors ${
              activeTab === 'video'
                ? 'bg-[#FACC15] text-[#09090B]'
                : 'bg-[#1D1F24] text-[#D6D0C4] hover:bg-[#272A31]'
            }`}
          >
            <SunMedium className="w-4 h-4" aria-hidden="true" />
            <span>Vídeo &amp; Áudio</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('controls')}
            className={`px-4 py-2 text-xs sm:text-sm font-bold border-2 border-[#09090B] inline-flex items-center gap-2 cursor-pointer transition-colors ${
              activeTab === 'controls'
                ? 'bg-[#FACC15] text-[#09090B]'
                : 'bg-[#1D1F24] text-[#D6D0C4] hover:bg-[#272A31]'
            }`}
          >
            <Gamepad2 className="w-4 h-4" aria-hidden="true" />
            <span>Controles (PS4 / Teclado)</span>
            {padInfo.connected && (
              <span
                className={`w-2 h-2 rounded-full ${
                  activeTab === 'controls' ? 'bg-[#09090B]' : 'bg-emerald-400'
                }`}
                title="Controle conectado"
              />
            )}
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          {activeTab === 'video' ? (
            <>
          {/* Volume */}
          <div className="pb-4 border-b border-white/10 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#F3EDE2]">
                Volume (Sons da Cidade e Motor)
              </span>
              <div className="flex items-center gap-3">
                <span className="font-mono-nums text-xs font-bold text-[#FACC15]">
                  {settings.soundEnabled ? `${Math.round(settings.volume * 100)}%` : '0%'}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...settings,
                      soundEnabled: !settings.soundEnabled,
                    })
                  }
                  className="ny-btn-ink inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  {settings.soundEnabled ? (
                    <>
                      <Volume2 className="w-3.5 h-3.5 text-[#FACC15]" aria-hidden="true" />
                      <span>Ligado</span>
                    </>
                  ) : (
                    <>
                      <VolumeX className="w-3.5 h-3.5 text-[#A1A1AA]" aria-hidden="true" />
                      <span>Mudo</span>
                    </>
                  )}
                </button>
              </div>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              disabled={!settings.soundEnabled}
              value={settings.volume}
              onChange={(e) =>
                onChange({ ...settings, volume: parseFloat(e.target.value) })
              }
              className="w-full accent-[#FACC15] cursor-pointer disabled:opacity-40"
            />
          </div>

          {/* Subtitle Size */}
          <div className="pb-4 border-b border-white/10 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[#F3EDE2]">
                Tamanho das Legendas
              </span>
              <div className="inline-flex items-center gap-1">
                {SUBTITLE_SIZES.map((s) => {
                  const active = (settings.subtitleSize ?? 'medium') === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onChange({ ...settings, subtitleSize: s.id })}
                      className={`px-3 py-1.5 text-xs font-bold border-2 border-[#09090B] transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#FACC15] text-[#09090B]'
                          : 'bg-[#1D1F24] text-[#D6D0C4] hover:bg-[#272A31]'
                      }`}
                    >
                      {s.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="px-4 py-2.5 bg-[#0A0A0C] border-2 border-[#09090B] text-center">
              <span className={`font-display font-extrabold text-[#FACC15] mr-2 ${activeSubtitleSample}`}>
                Stella:
              </span>
              <span className={`text-[#F3EDE2] ${activeSubtitleSample}`}>
                “Bem-vindo a Nova York, Bob! Vamos nessa?”
              </span>
            </div>
          </div>

          {/* Light Exposure */}
          <div className="pb-4 border-b border-white/10 space-y-2">
            <div className="flex items-center justify-between text-sm">
              <label
                htmlFor="exposure-slider"
                className="inline-flex items-center gap-2 font-semibold text-[#F3EDE2]"
              >
                <SunMedium className="w-4 h-4 text-[#FACC15]" aria-hidden="true" />
                <span>Exposição da Luz (Brilho 3D)</span>
              </label>
              <span className="font-mono-nums font-bold text-[#FACC15]">
                {exposurePct}%
              </span>
            </div>
            <input
              id="exposure-slider"
              type="range"
              min={0.65}
              max={1.65}
              step={0.05}
              value={settings.exposure ?? 1.0}
              onChange={(e) =>
                onChange({
                  ...settings,
                  exposure: parseFloat(e.target.value),
                })
              }
              className="w-full accent-[#FACC15] cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-[#A1A1AA]">
              <span>Mais escura</span>
              <button
                type="button"
                onClick={() => onChange({ ...settings, exposure: 1.0 })}
                className="text-[#FACC15] hover:underline cursor-pointer"
              >
                Restaurar padrão (100%)
              </button>
              <span>Mais clara</span>
            </div>
          </div>

          {/* Video Quality */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2.5">
                <span className="text-sm font-semibold text-[#F3EDE2]">
                  Qualidade de Vídeo
                </span>
                <span className="text-xs text-[#A1A1AA]">
                  Atalho <kbd className="ny-keycap ml-1">F6</kbd>
                </span>
              </div>
              <span className="text-xs text-[#A1A1AA] font-mono-nums">
                {metrics.fps} FPS / {metrics.frameTimeMs}ms
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {TIERS.map((t) => {
                const active = settings.tier === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() =>
                      onChange({
                        ...settings,
                        tier: t.id,
                        resolutionScale: 1.0,
                      })
                    }
                    className={`text-left p-3.5 border-2 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#25200F] border-[#FACC15] text-[#F3EDE2] shadow-[3px_3px_0_#050506]'
                        : 'bg-[#17191D] border-[#09090B] hover:border-[#3F3F46] text-[#D6D0C4]'
                    }`}
                  >
                    <div className="font-display font-extrabold text-lg text-[#F3EDE2]">
                      {t.title}
                    </div>
                    <div className="text-[11px] font-semibold text-[#FACC15] mt-0.5 mb-1.5">
                      {t.target}
                    </div>
                    <p className="text-xs text-[#A1A1AA] leading-relaxed">
                      {t.details}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-xs sm:text-sm">
                <label htmlFor="scale-3d" className="font-medium text-[#E5DFD2]">
                  Escala de Resolução 3D
                </label>
                <span className="font-mono-nums font-bold text-[#FACC15]">
                  {Math.round(settings.resolutionScale * 100)}%
                </span>
              </div>
              <input
                id="scale-3d"
                type="range"
                min={0.7}
                max={1.4}
                step={0.05}
                value={settings.resolutionScale}
                onChange={(e) =>
                  onChange({
                    ...settings,
                    resolutionScale: parseFloat(e.target.value),
                  })
                }
                className="w-full accent-[#FACC15] cursor-pointer"
              />
            </div>

            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between text-xs sm:text-sm">
                <span className="font-medium text-[#E5DFD2]">Trava de FPS</span>
                <span className="font-mono-nums font-bold text-[#FACC15]">
                  {(settings.fpsLimit ?? 0) === 0
                    ? 'Ilimitado'
                    : `${settings.fpsLimit} FPS`}
                </span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {FPS_OPTIONS.map((opt) => {
                  const active = (settings.fpsLimit ?? 0) === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        onChange({ ...settings, fpsLimit: opt.value })
                      }
                      className={`py-2 px-2 text-xs font-bold border-2 border-[#09090B] transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#FACC15] text-[#09090B]'
                          : 'bg-[#17191D] hover:bg-[#24272D] text-[#D6D0C4]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/10">
            <label className="flex items-start gap-3 p-3 bg-[#17191D] border-2 border-[#09090B] cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showFps}
                onChange={(e) =>
                  onChange({ ...settings, showFps: e.target.checked })
                }
                className="mt-0.5 accent-[#FACC15] w-4 h-4"
              />
              <div>
                <div className="text-sm font-semibold text-[#F3EDE2]">
                  Mostrar FPS na Tela
                </div>
                <div className="text-xs text-[#A1A1AA] mt-0.5">
                  Contador no canto superior direito.
                </div>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3 bg-[#17191D] border-2 border-[#09090B] cursor-pointer">
              <input
                type="checkbox"
                checked={settings.freeLookCamera}
                onChange={(e) =>
                  onChange({ ...settings, freeLookCamera: e.target.checked })
                }
                className="mt-0.5 accent-[#FACC15] w-4 h-4"
              />
              <div>
                <div className="text-sm font-semibold text-[#F3EDE2]">
                  Câmera Livre [L]
                </div>
                <div className="text-xs text-[#A1A1AA] mt-0.5">
                  Olhe ao redor apenas movendo o mouse.
                </div>
              </div>
            </label>

            <label className="sm:col-span-2 flex items-start gap-3 p-3 bg-[#17191D] border-2 border-[#09090B] cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(settings.viewOnlyCulling)}
                onChange={(e) =>
                  onChange({ ...settings, viewOnlyCulling: e.target.checked })
                }
                className="mt-0.5 accent-[#FACC15] w-4 h-4"
              />
              <div>
                <div className="text-sm font-semibold text-[#F3EDE2]">
                  Só Renderizar Onde Olha
                </div>
                <div className="text-xs text-[#A1A1AA] mt-0.5">
                  Renderiza apenas a área na direção da câmera — prédios, carros, pessoas e bairros fora da sua visão ficam vazios (economiza FPS).
                </div>
              </div>
            </label>
          </div>
            </>
          ) : (
            <div className="space-y-5">
              {/* Live detection banner */}
              <div
                className={`p-3.5 border-2 border-[#09090B] flex flex-wrap items-center justify-between gap-3 ${
                  padInfo.connected ? 'bg-[#11241B]' : 'bg-[#17191D]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 border-2 border-[#09090B] flex items-center justify-center ${
                      padInfo.connected ? 'bg-emerald-500 text-[#09090B]' : 'bg-[#252830] text-[#A1A1AA]'
                    }`}
                  >
                    <Gamepad2 className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#F3EDE2]">
                      {padInfo.connected ? padInfo.name : 'Nenhum controle detectado ainda'}
                    </div>
                    <div className="text-xs text-[#A1A1AA] mt-0.5">
                      {padInfo.connected
                        ? 'Conectado e pronto! Analógicos, gatilhos L2/R2 e vibração ativos.'
                        : 'Conecte seu PS4 (DualShock 4) via cabo USB ou Bluetooth e aperte qualquer botão.'}
                    </div>
                  </div>
                </div>
                {padInfo.connected && (
                  <button
                    type="button"
                    onClick={() =>
                      triggerGamepadRumble(
                        200,
                        0.85,
                        0.95,
                        ctrlConfig.vibration,
                        ctrlConfig.vibrationStrength ?? 0.8,
                      )
                    }
                    className="ny-btn-ink px-3 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    Testar Vibração
                  </button>
                )}
              </div>

              {/* Input mode */}
              <div className="space-y-2 pb-4 border-b border-white/10">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#F3EDE2]">
                  <Keyboard className="w-4 h-4 text-[#FACC15]" aria-hidden="true" />
                  <span>Modo de Entrada</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {INPUT_MODES.map((m) => {
                    const active = ctrlConfig.mode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => updateController({ mode: m.id })}
                        className={`text-left p-3 border-2 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#25200F] border-[#FACC15] text-[#F3EDE2] shadow-[3px_3px_0_#050506]'
                            : 'bg-[#17191D] border-[#09090B] hover:border-[#3F3F46] text-[#D6D0C4]'
                        }`}
                      >
                        <div className="text-xs sm:text-sm font-bold text-[#F3EDE2]">{m.label}</div>
                        <div className="text-[11px] text-[#A1A1AA] mt-0.5 leading-snug">{m.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Live Analog Sticks Tester & Swap/D-Pad Controls */}
              <div className="p-3.5 bg-[#121418] border-2 border-[#09090B] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs sm:text-sm font-bold text-[#F3EDE2]">
                      Teste ao Vivo dos Analógicos
                    </div>
                    <div className="text-[11px] text-[#A1A1AA]">
                      Por padrão no GTA V: <strong className="text-[#FACC15]">Esquerdo (L)</strong> anda/dirige e{' '}
                      <strong className="text-[#60A5FA]">Direito (R)</strong> gira a câmera.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateController({ swapSticks: !ctrlConfig.swapSticks })}
                    className={`px-3 py-1.5 text-xs font-bold border-2 border-[#09090B] cursor-pointer whitespace-nowrap transition-colors ${
                      ctrlConfig.swapSticks
                        ? 'bg-[#FACC15] text-[#09090B]'
                        : 'bg-[#252830] hover:bg-[#313540] text-[#F3EDE2]'
                    }`}
                  >
                    {ctrlConfig.swapSticks ? 'Analógicos Trocados (R ↔ L)' : 'Trocar Analógicos (L ↔ R)'}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-center gap-3 p-2.5 bg-[#17191D] border-2 border-[#09090B]">
                    <div className="relative w-14 h-14 rounded-full bg-[#09090B] border-2 border-[#3F3F46] shrink-0">
                      <div className="absolute inset-x-0 top-1/2 h-px bg-white/15" />
                      <div className="absolute inset-y-0 left-1/2 w-px bg-white/15" />
                      <div
                        className="w-4 h-4 rounded-full bg-[#FACC15] border border-[#09090B] absolute -ml-2 -mt-2 transition-transform duration-75"
                        style={{
                          left: `${50 + stickDebug.moveX * 36}%`,
                          top: `${50 - stickDebug.moveY * 36}%`,
                        }}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-[#FACC15]">ANDAR / DIRIGIR</div>
                      <div className="text-[10px] text-[#A1A1AA]">
                        {ctrlConfig.swapSticks ? 'Analógico Direito (R)' : 'Analógico Esquerdo (L)'}
                      </div>
                      <div className="font-mono-nums text-[10px] text-[#E5DFD2] mt-0.5">
                        X {stickDebug.moveX.toFixed(2)} · Y {stickDebug.moveY.toFixed(2)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 p-2.5 bg-[#17191D] border-2 border-[#09090B]">
                    <div className="relative w-14 h-14 rounded-full bg-[#09090B] border-2 border-[#3F3F46] shrink-0">
                      <div className="absolute inset-x-0 top-1/2 h-px bg-white/15" />
                      <div className="absolute inset-y-0 left-1/2 w-px bg-white/15" />
                      <div
                        className="w-4 h-4 rounded-full bg-[#60A5FA] border border-[#09090B] absolute -ml-2 -mt-2 transition-transform duration-75"
                        style={{
                          left: `${50 + stickDebug.lookX * 36}%`,
                          top: `${50 + stickDebug.lookY * 36}%`,
                        }}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-[#60A5FA]">GIRAR CÂMERA</div>
                      <div className="text-[10px] text-[#A1A1AA]">
                        {ctrlConfig.swapSticks ? 'Analógico Esquerdo (L)' : 'Analógico Direito (R)'}
                      </div>
                      <div className="font-mono-nums text-[10px] text-[#E5DFD2] mt-0.5">
                        X {stickDebug.lookX.toFixed(2)} · Y {stickDebug.lookY.toFixed(2)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label className="flex items-start gap-2.5 p-2.5 bg-[#17191D] border-2 border-[#09090B] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(ctrlConfig.dpadMove)}
                      onChange={(e) => updateController({ dpadMove: e.target.checked })}
                      className="mt-0.5 accent-[#FACC15] w-4 h-4"
                    />
                    <div>
                      <div className="text-xs font-semibold text-[#F3EDE2]">
                        Andar com as Setinhas (D-Pad)
                      </div>
                      <div className="text-[10px] text-[#A1A1AA] mt-0.5">
                        Use ↑ ↓ ← → para andar e virar o carro.
                      </div>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 p-2.5 bg-[#17191D] border-2 border-[#09090B] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(ctrlConfig.invertMoveY)}
                      onChange={(e) => updateController({ invertMoveY: e.target.checked })}
                      className="mt-0.5 accent-[#FACC15] w-4 h-4"
                    />
                    <div>
                      <div className="text-xs font-semibold text-[#F3EDE2]">
                        Inverter Frente / Trás
                      </div>
                      <div className="text-[10px] text-[#A1A1AA] mt-0.5">
                        Ative se empurrar para cima fizer Bob andar para trás.
                      </div>
                    </div>
                  </label>
                </div>
              </div>

              {/* Som no Controle (Estilo GTA V PS4) */}
              <div className="p-3.5 bg-[#121418] border-2 border-[#09090B] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Radio className="w-4 h-4 text-[#60A5FA]" aria-hidden="true" />
                    <div>
                      <div className="text-xs sm:text-sm font-bold text-[#F3EDE2]">
                        Som no Controle (Polícia / Rádio / Alertas)
                      </div>
                      <div className="text-[11px] text-[#A1A1AA]">
                        Apenas sirene da polícia, rádio de perseguição, fuga/prisão e avisos vão para o controle. Motor, tiros e batidas continuam no fone/PC.
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {SPEAKER_MODES.map((m) => {
                    const active = (ctrlConfig.speakerMode ?? 'both') === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setSpeakerFeedback(null);
                          updateController({ speakerMode: m.id });
                        }}
                        className={`text-left p-2.5 border-2 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#172235] border-[#60A5FA] text-[#F3EDE2] shadow-[3px_3px_0_#050506]'
                            : 'bg-[#17191D] border-[#09090B] hover:border-[#3F3F46] text-[#D6D0C4]'
                        }`}
                      >
                        <div className="text-xs font-bold text-[#F3EDE2]">{m.label}</div>
                        <div className="text-[10px] text-[#A1A1AA] mt-0.5 leading-snug">{m.desc}</div>
                      </button>
                    );
                  })}
                </div>

                {/* Dedicated police / controller speaker volume */}
                <div className="space-y-1 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#E5DFD2]">
                      Volume da Sirene / Rádio / Alertas
                    </span>
                    <span className="font-mono-nums font-bold text-[#60A5FA]">
                      {Math.round((ctrlConfig.speakerVolume ?? 1.25) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={2}
                    step={0.05}
                    value={ctrlConfig.speakerVolume ?? 1.25}
                    onChange={(e) => {
                      const vol = parseFloat(e.target.value);
                      updateController({ speakerVolume: vol });
                      cityAudio.configureControllerSpeaker(
                        ctrlConfig.speakerMode ?? 'both',
                        ctrlConfig.speakerDeviceId ?? '',
                        vol,
                      );
                    }}
                    className="w-full accent-[#60A5FA] cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-[#A1A1AA]">
                    <span>Mais baixo</span>
                    <span>Padrão (125%)</span>
                    <span>Mais alto (200%)</span>
                  </div>
                </div>

                {ctrlConfig.speakerMode !== 'headset' ? (
                  <div className="space-y-2 pt-1">
                    {!sinkSupported ? (
                      <div className="text-[11px] text-[#FBBF24] bg-[#25200F] border border-[#09090B] px-3 py-2">
                        Seu navegador atual não permite escolher outra saída de áudio. Use <strong>Chrome ou Edge</strong> atualizado para mandar a sirene direto para o alto-falante do PS4 via USB.
                      </div>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={ctrlConfig.speakerDeviceId ?? ''}
                            onChange={(e) => {
                              setSpeakerFeedback(null);
                              updateController({ speakerDeviceId: e.target.value });
                            }}
                            className="flex-1 min-w-[180px] bg-[#17191D] border-2 border-[#09090B] text-xs text-[#F3EDE2] px-2.5 py-2"
                          >
                            <option value="">— Selecione a saída do Controle PS4 (Wireless Controller) —</option>
                            {audioOutputs.map((d) => (
                              <option key={d.deviceId} value={d.deviceId}>
                                {d.isController ? `🎮 ${d.label}` : d.label}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            disabled={scanningAudio}
                            onClick={() => void scanAudioOutputs(true)}
                            className="ny-btn-ink px-3 py-2 text-xs font-bold cursor-pointer whitespace-nowrap disabled:opacity-50"
                          >
                            {scanningAudio ? 'Buscando...' : 'Detectar Controle'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              cityAudio.unlock();
                              cityAudio.configureControllerSpeaker(
                                ctrlConfig.speakerMode ?? 'both',
                                ctrlConfig.speakerDeviceId ?? '',
                                ctrlConfig.speakerVolume ?? 1.25,
                              );
                              void cityAudio.playControllerTestSound().then((res) => {
                                setSpeakerFeedback({ ok: res.played, text: res.detail });
                              });
                            }}
                            className="ny-btn-cab px-3 py-2 text-xs font-bold cursor-pointer whitespace-nowrap"
                          >
                            Testar Polícia
                          </button>
                        </div>
                        {speakerFeedback && (
                          <div
                            className={`text-[11px] font-semibold px-3 py-1.5 border border-[#09090B] ${
                              speakerFeedback.ok
                                ? 'bg-[#11241B] text-emerald-300'
                                : 'bg-[#2C1515] text-red-300'
                            }`}
                          >
                            {speakerFeedback.text}
                          </div>
                        )}
                        <div className="text-[10px] text-[#A1A1AA] leading-relaxed">
                          Importante: no Windows, o alto-falante do PS4 só aparece como saída (<strong className="text-[#E5DFD2]">Wireless Controller</strong>) via <strong className="text-[#E5DFD2]">cabo USB</strong> (ou adaptador USB oficial). Pelo Bluetooth comum o Windows não libera a caixinha do controle — nesse caso escolha <strong className="text-[#E5DFD2]">Só no Fone / PC</strong>.
                        </div>
                      </>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="text-[10px] text-[#A1A1AA]">
                      Sirene NYPD e rádio policial sairão no seu fone / caixas do PC.
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        cityAudio.unlock();
                        cityAudio.configureControllerSpeaker(
                          'headset',
                          '',
                          ctrlConfig.speakerVolume ?? 1.25,
                        );
                        void cityAudio.playControllerTestSound().then((res) => {
                          setSpeakerFeedback({ ok: res.played, text: res.detail });
                        });
                      }}
                      className="ny-btn-cab px-3 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      Testar Polícia
                    </button>
                  </div>
                )}
              </div>

              {/* Sliders & toggles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-white/10">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-medium text-[#E5DFD2]">Zona Morta (Anti-Drift)</span>
                    <span className="font-mono-nums font-bold text-[#FACC15]">
                      {Math.round(ctrlConfig.deadzone * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.05}
                    max={0.35}
                    step={0.01}
                    value={ctrlConfig.deadzone}
                    onChange={(e) => updateController({ deadzone: parseFloat(e.target.value) })}
                    className="w-full accent-[#FACC15] cursor-pointer"
                  />
                  <div className="text-[11px] text-[#A1A1AA]">
                    Aumente se o analógico mexer sozinho.
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-medium text-[#E5DFD2]">Sensibilidade da Câmera (R3)</span>
                    <span className="font-mono-nums font-bold text-[#FACC15]">
                      {ctrlConfig.lookSensitivity.toFixed(2)}x
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={2.5}
                    step={0.05}
                    value={ctrlConfig.lookSensitivity}
                    onChange={(e) =>
                      updateController({ lookSensitivity: parseFloat(e.target.value) })
                    }
                    className="w-full accent-[#FACC15] cursor-pointer"
                  />
                  <div className="text-[11px] text-[#A1A1AA]">
                    Velocidade do analógico direito ao olhar/mirar.
                  </div>
                </div>

                <label className="flex items-start gap-3 p-3 bg-[#17191D] border-2 border-[#09090B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ctrlConfig.invertY}
                    onChange={(e) => updateController({ invertY: e.target.checked })}
                    className="mt-0.5 accent-[#FACC15] w-4 h-4"
                  />
                  <div>
                    <div className="text-sm font-semibold text-[#F3EDE2]">Inverter Eixo Y</div>
                    <div className="text-xs text-[#A1A1AA] mt-0.5">
                      Inverte cima/baixo da câmera no analógico direito.
                    </div>
                  </div>
                </label>

                <div className="p-3 bg-[#17191D] border-2 border-[#09090B] space-y-2.5">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={ctrlConfig.vibration}
                      onChange={(e) => updateController({ vibration: e.target.checked })}
                      className="mt-0.5 accent-[#FACC15] w-4 h-4"
                    />
                    <div>
                      <div className="text-sm font-semibold text-[#F3EDE2]">Vibração (Rumble)</div>
                      <div className="text-xs text-[#A1A1AA] mt-0.5">
                        Vibra nos tiros de 9mm e batidas de carro.
                      </div>
                    </div>
                  </label>
                  <div className="space-y-1 pt-1 border-t border-white/10">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#E5DFD2]">Força da Vibração</span>
                      <span className="font-mono-nums font-bold text-[#FACC15]">
                        {Math.round((ctrlConfig.vibrationStrength ?? 0.8) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      disabled={!ctrlConfig.vibration}
                      value={ctrlConfig.vibrationStrength ?? 0.8}
                      onChange={(e) =>
                        updateController({ vibrationStrength: parseFloat(e.target.value) })
                      }
                      className="w-full accent-[#FACC15] cursor-pointer disabled:opacity-40"
                    />
                    <div className="flex items-center justify-between text-[10px] text-[#A1A1AA]">
                      <span>Fraca (10%)</span>
                      <button
                        type="button"
                        disabled={!ctrlConfig.vibration || !padInfo.connected}
                        onClick={() =>
                          triggerGamepadRumble(
                            220,
                            0.9,
                            1.0,
                            ctrlConfig.vibration,
                            ctrlConfig.vibrationStrength ?? 0.8,
                          )
                        }
                        className="text-[#FACC15] font-bold hover:underline cursor-pointer disabled:opacity-40"
                      >
                        Sentir Agora
                      </button>
                      <span>Bem forte (100%)</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Remap buttons */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-[#F3EDE2]">
                      Botões do Controle PS4 (Padrão GTA V)
                    </div>
                    <div className="text-xs text-[#A1A1AA]">
                      Clique em qualquer botão para remapear apertando o botão desejado no controle.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setRebindingAction(null);
                      updateController({
                        ...DEFAULT_CONTROLLER_CONFIG,
                        mode: ctrlConfig.mode,
                        bindings: { ...DEFAULT_GTA5_PS4_BINDINGS },
                      });
                    }}
                    className="ny-btn-ink inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Restaurar Padrão GTA V (PS4)</span>
                  </button>
                </div>

                {rebindingAction && (
                  <div className="p-3 bg-[#25200F] border-2 border-[#FACC15] flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-bold text-[#FACC15]">
                      Aperte qualquer botão no controle PS4 agora...
                    </span>
                    <button
                      type="button"
                      onClick={() => setRebindingAction(null)}
                      className="ny-btn-ink px-2.5 py-1 text-xs font-bold cursor-pointer"
                    >
                      Cancelar [Esc]
                    </button>
                  </div>
                )}

                {ACTION_GROUPS.map((grp) => {
                  const items = CONTROLLER_ACTION_META.filter((m) => m.group === grp.id);
                  return (
                    <div key={grp.id} className="space-y-1.5">
                      <div className="text-xs font-extrabold uppercase tracking-wider text-[#FACC15]">
                        {grp.title}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {items.map((item) => {
                          const boundIdx =
                            ctrlConfig.bindings[item.id] ?? DEFAULT_GTA5_PS4_BINDINGS[item.id];
                          const isListening = rebindingAction === item.id;
                          return (
                            <div
                              key={item.id}
                              className={`flex items-center justify-between gap-2 px-3 py-2 border-2 border-[#09090B] ${
                                isListening ? 'bg-[#25200F]' : 'bg-[#17191D]'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-[#F3EDE2] truncate">
                                  {item.label}
                                </div>
                                <div className="text-[10px] text-[#A1A1AA] truncate">
                                  {item.hint}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setRebindingAction(isListening ? null : item.id)
                                }
                                className={`px-2.5 py-1 text-[11px] font-bold border-2 border-[#09090B] cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                                  isListening
                                    ? 'bg-[#FACC15] text-[#09090B] animate-pulse'
                                    : 'bg-[#252830] hover:bg-[#313540] text-[#F3EDE2]'
                                }`}
                              >
                                {isListening ? 'Aperte...' : getButtonLabel(boundIdx)}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
                <div className="text-[11px] text-[#A1A1AA] pt-1">
                  Dica: <strong className="text-[#F3EDE2]">Analógico Esquerdo</strong> anda/dirige ·{' '}
                  <strong className="text-[#F3EDE2]">Analógico Direito</strong> move a câmera ·{' '}
                  <strong className="text-[#F3EDE2]">D-Pad ←</strong> também abre o mapa caso o navegador não reconheça o Touchpad.
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t-2 border-[#09090B] bg-[#191B1F] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="ny-btn-cab px-6 py-2.5 min-h-[42px] font-display font-bold text-base tracking-wide cursor-pointer whitespace-nowrap"
          >
            Salvar e Voltar
          </button>
        </div>
      </div>
    </div>
  );
};
