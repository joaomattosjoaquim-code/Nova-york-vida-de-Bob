import React, { useEffect, useRef, useState } from 'react';
import {
  FastForward,
  Pause,
  Play,
  Shield,
  Swords,
  Volume2,
  VolumeX,
  LogOut,
  Scale,
} from 'lucide-react';
import {
  GOAL_Y_MAX,
  GOAL_Y_MIN,
  InputState,
  MatchEngine,
  MatchEngineConfig,
  MatchHUDState,
  PITCH_H,
  PITCH_W,
  SimPlayer,
} from '../engine/matchEngine';
import { MatchResultPayload, Mentality } from '../types/game';
import { sound } from '../engine/sound';
import { ClubCrest } from './ClubCrest';

interface MatchViewProps {
  config: MatchEngineConfig;
  onFinish: (result: MatchResultPayload) => void;
  onQuit: () => void;
}

export const MatchView: React.FC<MatchViewProps> = ({ config, onFinish, onQuit }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<MatchEngine | null>(null);
  const pausedRef = useRef(false);
  const keysRef = useRef<Record<string, boolean>>({});
  const virtualInputRef = useRef({
    joyX: 0,
    joyY: 0,
    sprint: false,
    shootHeld: false,
    passQueued: false,
    throughQueued: false,
    skillQueued: false,
    callPassQueued: false,
    shootReleasedPower: null as number | null,
  });

  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(sound.muted);
  const [mentality, setMentality] = useState<Mentality>(config.homeMentality ?? 'balanced');
  const [hud, setHud] = useState<MatchHUDState | null>(null);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0, active: false });
  const joyOriginRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const engine = new MatchEngine(config);
    engineRef.current = engine;
    setHud(engine.getHUDState());

    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
        e.preventDefault();
      }
      if (!keysRef.current[code]) {
        if (code === 'Space' || code === 'KeyK' || code === 'KeyX') {
          virtualInputRef.current.passQueued = true;
          if (config.playerLockedId) virtualInputRef.current.callPassQueued = true;
        }
        if (code === 'KeyE' || code === 'KeyL') {
          virtualInputRef.current.throughQueued = true;
        }
        if (code === 'KeyQ' || code === 'KeyC') {
          virtualInputRef.current.skillQueued = true;
        }
        if (code === 'Escape' || code === 'KeyP') {
          pausedRef.current = !pausedRef.current;
          setPaused(pausedRef.current);
        }
      }
      keysRef.current[code] = true;
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAccum = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!pausedRef.current && engineRef.current) {
        const k = keysRef.current;
        let mx = virtualInputRef.current.joyX;
        let my = virtualInputRef.current.joyY;
        if (k['KeyA'] || k['ArrowLeft']) mx -= 1;
        if (k['KeyD'] || k['ArrowRight']) mx += 1;
        if (k['KeyW'] || k['ArrowUp']) my -= 1;
        if (k['KeyS'] || k['ArrowDown']) my += 1;
        const mag = Math.hypot(mx, my);
        if (mag > 1) {
          mx /= mag;
          my /= mag;
        }

        const shootKeyHeld = Boolean(k['KeyJ'] || k['KeyZ'] || k['Enter']);
        const input: InputState = {
          moveX: mx,
          moveY: my,
          sprint: Boolean(k['ShiftLeft'] || k['ShiftRight'] || virtualInputRef.current.sprint),
          passQueued: virtualInputRef.current.passQueued,
          throughQueued: virtualInputRef.current.throughQueued,
          shootHeld: shootKeyHeld || virtualInputRef.current.shootHeld,
          shootReleasedPower: virtualInputRef.current.shootReleasedPower,
          skillQueued: virtualInputRef.current.skillQueued,
          callPassQueued: virtualInputRef.current.callPassQueued,
        };

        virtualInputRef.current.passQueued = false;
        virtualInputRef.current.throughQueued = false;
        virtualInputRef.current.skillQueued = false;
        virtualInputRef.current.callPassQueued = false;
        virtualInputRef.current.shootReleasedPower = null;

        engineRef.current.update(dt, input);
      }

      if (engineRef.current && canvasRef.current) {
        renderPitch(canvasRef.current, engineRef.current, now / 1000);
      }

      hudSyncAccum += dt;
      if (hudSyncAccum >= 0.08 && engineRef.current) {
        hudSyncAccum = 0;
        setHud(engineRef.current.getHUDState());
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [config]);

  const togglePause = () => {
    pausedRef.current = !pausedRef.current;
    setPaused(pausedRef.current);
    sound.click();
  };

  const toggleMute = () => {
    sound.muted = !sound.muted;
    setMuted(sound.muted);
  };

  const handleMentality = (m: Mentality) => {
    setMentality(m);
    engineRef.current?.setMentality(config.userSide, m);
    sound.click();
  };

  const handleContinueHalftime = () => {
    engineRef.current?.startSecondHalf();
    setHud(engineRef.current?.getHUDState() ?? null);
  };

  const handleSkipSimToResult = () => {
    if (!engineRef.current) return;
    const e = engineRef.current;
    e.simMinuteFloat = 90;
    e.phase = 'fulltime';
    setHud(e.getHUDState());
  };

  const handleFinishMatch = () => {
    if (!engineRef.current || !hud) return;
    const e = engineRef.current;
    const total = e.homePossTicks + e.awayPossTicks;
    onFinish({
      home: config.homeClub,
      away: config.awayClub,
      hs: e.hs,
      as: e.as,
      homePossession: Math.round((e.homePossTicks / total) * 100),
      homeShots: e.homeShots,
      awayShots: e.awayShots,
      homeShotsOnTarget: e.homeShotsOnTarget,
      awayShotsOnTarget: e.awayShotsOnTarget,
      scorers: e.scorers,
      playerMatchStats: config.playerLockedId ? e.careerStats : undefined,
    });
  };

  // Virtual Joystick pointer handlers
  const handleJoyStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    joyOriginRef.current = { x: cx, y: cy };
    updateJoy(e.clientX, e.clientY);
  };

  const updateJoy = (clientX: number, clientY: number) => {
    if (!joyOriginRef.current) return;
    const dx = clientX - joyOriginRef.current.x;
    const dy = clientY - joyOriginRef.current.y;
    const maxR = 40;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxR, dist);
    const ang = Math.atan2(dy, dx);
    const kx = Math.cos(ang) * clamped;
    const ky = Math.sin(ang) * clamped;
    setJoyKnob({ x: kx, y: ky, active: true });
    virtualInputRef.current.joyX = kx / maxR;
    virtualInputRef.current.joyY = ky / maxR;
  };

  const handleJoyEnd = () => {
    joyOriginRef.current = null;
    setJoyKnob({ x: 0, y: 0, active: false });
    virtualInputRef.current.joyX = 0;
    virtualInputRef.current.joyY = 0;
  };

  return (
    <div className="relative flex flex-col w-full h-full bg-[#06090E] overflow-hidden select-none">
      {/* Broadcast Top Scorebug Bar */}
      <header className="relative z-20 flex items-center justify-between gap-4 px-3 sm:px-5 py-2 bg-[#0C121C]/95 border-b border-white/10">
        {/* Scorebug */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div className="flex items-center gap-2 bg-[#141D2B] border border-white/10 rounded-lg px-2.5 py-1">
            <ClubCrest club={config.homeClub} size={24} />
            <span className="font-display font-bold text-sm sm:text-base tracking-wide text-white uppercase">
              {config.homeClub.code}
            </span>
            <span className="font-mono-num font-bold text-lg sm:text-xl text-[#00E676] px-1.5">
              {hud?.hs ?? 0}
            </span>
            <span className="text-slate-500 text-xs font-bold">×</span>
            <span className="font-mono-num font-bold text-lg sm:text-xl text-[#00E676] px-1.5">
              {hud?.as ?? 0}
            </span>
            <span className="font-display font-bold text-sm sm:text-base tracking-wide text-white uppercase">
              {config.awayClub.code}
            </span>
            <ClubCrest club={config.awayClub} size={24} />
          </div>

          <div className="flex items-center gap-2 px-2.5 py-1 bg-[#141D2B] border border-white/10 rounded-lg">
            <span className="font-mono-num font-bold text-sm sm:text-base text-[#F5B700]">
              {hud?.minute ?? 1}&apos;
            </span>
            <span className="text-[11px] text-slate-400 hidden sm:inline">
              {config.matchMode === 'moments' ? 'Momentos' : `${hud?.half ?? 1}ºT`}
            </span>
          </div>
        </div>

        {/* Live Commentary Ticker */}
        <div className="hidden lg:flex flex-1 justify-center min-w-0 px-4">
          <div className="truncate text-xs sm:text-sm text-slate-200 font-medium bg-[#121A27] border border-white/5 px-4 py-1.5 rounded-md max-w-xl">
            {hud?.commentary ?? 'Partida em andamento'}
          </div>
        </div>

        {/* Tactical & Utility Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="hidden md:flex items-center bg-[#141D2B] border border-white/10 rounded-lg p-0.5 mr-1">
            <button
              onClick={() => handleMentality('defensive')}
              title="Retranca"
              className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold transition-colors whitespace-nowrap ${
                mentality === 'defensive' ? 'bg-sky-500/25 text-sky-300' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Shield className="w-3 h-3" />
              Retranca
            </button>
            <button
              onClick={() => handleMentality('balanced')}
              title="Equilibrado"
              className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold transition-colors whitespace-nowrap ${
                mentality === 'balanced' ? 'bg-emerald-500/25 text-emerald-300' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Scale className="w-3 h-3" />
              Normal
            </button>
            <button
              onClick={() => handleMentality('attacking')}
              title="Ataque Total"
              className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold transition-colors whitespace-nowrap ${
                mentality === 'attacking' ? 'bg-rose-500/25 text-rose-300' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Swords className="w-3 h-3" />
              Ataque
            </button>
          </div>

          <button
            onClick={toggleMute}
            className="p-2 rounded-lg bg-[#141D2B] border border-white/10 text-slate-300 hover:text-white hover:border-white/25 transition-colors"
            aria-label={muted ? 'Ativar som' : 'Silenciar'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            onClick={togglePause}
            className="p-2 rounded-lg bg-[#141D2B] border border-white/10 text-slate-300 hover:text-white hover:border-white/25 transition-colors"
            aria-label={paused ? 'Retomar' : 'Pausar'}
          >
            {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>

          <button
            onClick={onQuit}
            className="flex items-center gap-1 px-2.5 py-2 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 hover:bg-rose-500/25 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sair</span>
          </button>
        </div>
      </header>

      {/* Main Pitch Canvas Area */}
      <div className="relative flex-1 flex items-center justify-center overflow-hidden bg-[#06090E]">
        <canvas ref={canvasRef} className="w-full h-full block touch-none" />

        {/* Active Moment Banner (Moments Mode) */}
        {config.matchMode === 'moments' && hud?.phase === 'playing' && hud.activeMomentLabel && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 px-4 py-1.5 rounded-md bg-[#0C121C]/90 border border-[#00E676]/50 text-[#00E676] font-display font-bold tracking-wider text-sm uppercase shadow-lg pointer-events-none">
            {hud.activeMomentLabel}
          </div>
        )}

        {/* Fast Sim Overlay */}
        {hud?.phase === 'fast_sim' && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#06090E]/55 backdrop-blur-[2px] p-4">
            <div className="bg-[#101722]/95 border border-white/15 rounded-xl p-5 max-w-md w-full text-center shadow-2xl">
              <div className="text-xs font-semibold tracking-widest uppercase text-[#00E676] mb-1">
                Simulação Tática Ao Vivo
              </div>
              <div className="font-display font-extrabold text-4xl text-white my-2 tabular-nums">
                {config.homeClub.code} {hud.hs} × {hud.as} {config.awayClub.code}
              </div>
              <div className="font-mono-num text-lg text-[#F5B700] mb-3">{hud.minute}&apos; / 90&apos;</div>
              <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden mb-3">
                <div
                  className="h-full bg-[#00E676] transition-all duration-150"
                  style={{ width: `${(hud.minute / 90) * 100}%` }}
                />
              </div>
              <p className="text-xs text-slate-300 mb-4 min-h-[2rem]">{hud.commentary}</p>
              <button
                onClick={handleSkipSimToResult}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition-colors"
              >
                <FastForward className="w-3.5 h-3.5" />
                Pular para o Final
              </button>
            </div>
          </div>
        )}

        {/* Active Player FIFA Card Corner */}
        {hud && hud.phase !== 'fast_sim' && (
          <div className="hidden sm:flex items-center gap-3 absolute top-3 left-3 z-10 bg-[#0C121C]/88 border border-white/10 rounded-lg px-3 py-2 pointer-events-none">
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-white">{hud.controlledName}</span>
                <span className="font-mono-num text-[11px] font-bold text-[#00E676]">
                  OVR {hud.controlledOvr}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-[10px] text-slate-400">Energia</span>
                <div className="w-24 h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      hud.controlledStamina > 35 ? 'bg-[#00E676]' : 'bg-amber-400'
                    }`}
                    style={{ width: `${hud.controlledStamina}%` }}
                  />
                </div>
              </div>
            </div>
            {config.playerLockedId && (
              <div className="pl-3 border-l border-white/10 text-right">
                <div className="text-[10px] text-slate-400">Nota</div>
                <div className="font-mono-num font-bold text-sm text-[#F5B700]">
                  {hud.playerCareerStats.rating.toFixed(1)}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Keyboard Controls Legend (Desktop) */}
        <div className="hidden xl:flex items-center gap-4 absolute top-3 right-3 z-10 bg-[#0C121C]/82 border border-white/10 rounded-lg px-3 py-1.5 text-[11px] text-slate-300 pointer-events-none">
          <span><strong className="text-white">WASD/Setas</strong> Mover</span>
          <span><strong className="text-white">Shift</strong> Correr</span>
          <span><strong className="text-white">Espaço/K</strong> {config.playerLockedId ? 'Passe / Pedir' : 'Passe / Trocar'}</span>
          <span><strong className="text-white">E</strong> Enfiada</span>
          <span><strong className="text-[#00E676]">J/Z</strong> Segure p/ Chutar · Bote</span>
          <span><strong className="text-[#F5B700]">Q</strong> Drible</span>
        </div>

        {/* GOAL CELEBRATION BANNER */}
        {hud?.goalBanner && (
          <div className="absolute inset-x-0 top-14 z-30 flex justify-center px-4 pointer-events-none animate-in fade-in zoom-in-95 duration-200">
            <div
              className="flex items-center gap-4 px-7 py-4 rounded-xl bg-[#090D14]/95 border-2 shadow-2xl"
              style={{ borderColor: hud.goalBanner.color }}
            >
              <div className="text-left">
                <div className="font-display font-extrabold text-4xl sm:text-5xl tracking-wider text-[#00E676] leading-none">
                  GOOOOOL!
                </div>
                <div className="text-sm sm:text-base font-bold text-white mt-1">
                  {hud.goalBanner.clubName} · {hud.goalBanner.scorer} ({hud.goalBanner.minute}&apos;)
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ON-SCREEN VIRTUAL GAMEPAD (Works with Touch & Mouse for Mobile/Tablet or Mouse-only players) */}
        {hud && (hud.phase === 'playing' || hud.phase === 'goal_celebration') && (
          <>
            {/* Left Virtual Stick */}
            <div
              onPointerDown={handleJoyStart}
              onPointerMove={(e) => joyOriginRef.current && updateJoy(e.clientX, e.clientY)}
              onPointerUp={handleJoyEnd}
              onPointerCancel={handleJoyEnd}
              className="absolute bottom-4 left-4 z-20 w-28 h-28 rounded-full bg-white/[0.06] border border-white/15 backdrop-blur-sm flex items-center justify-center touch-none cursor-grab active:cursor-grabbing md:opacity-75 hover:opacity-100 transition-opacity"
            >
              <div
                className="w-11 h-11 rounded-full bg-[#00E676]/80 border-2 border-white shadow-lg pointer-events-none"
                style={{
                  transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
                }}
              />
            </div>

            {/* Right Action Buttons */}
            <div className="absolute bottom-4 right-4 z-20 grid grid-cols-2 gap-2 touch-none md:opacity-80 hover:opacity-100 transition-opacity">
              <button
                onPointerDown={() => {
                  virtualInputRef.current.throughQueued = true;
                }}
                className="w-14 h-14 rounded-full bg-sky-500/25 border border-sky-400/60 text-white font-display font-bold text-xs tracking-wide active:scale-95 flex items-center justify-center"
              >
                ENFIADA
              </button>
              <button
                onPointerDown={() => {
                  virtualInputRef.current.sprint = true;
                }}
                onPointerUp={() => {
                  virtualInputRef.current.sprint = false;
                }}
                onPointerLeave={() => {
                  virtualInputRef.current.sprint = false;
                }}
                className="w-14 h-14 rounded-full bg-amber-500/25 border border-amber-400/60 text-white font-display font-bold text-xs tracking-wide active:scale-95 flex items-center justify-center"
              >
                CORRER
              </button>
              <button
                onPointerDown={() => {
                  virtualInputRef.current.passQueued = true;
                  if (config.playerLockedId) virtualInputRef.current.callPassQueued = true;
                }}
                className="w-14 h-14 rounded-full bg-[#00E676]/25 border border-[#00E676]/70 text-white font-display font-bold text-xs tracking-wide active:scale-95 flex items-center justify-center"
              >
                {hud.isAttacking ? 'PASSE' : 'TROCAR'}
              </button>
              <button
                onPointerDown={() => {
                  virtualInputRef.current.shootHeld = true;
                }}
                onPointerUp={() => {
                  virtualInputRef.current.shootHeld = false;
                }}
                onPointerLeave={() => {
                  virtualInputRef.current.shootHeld = false;
                }}
                className="w-14 h-14 rounded-full bg-rose-500/35 border-2 border-rose-400 text-white font-display font-bold text-xs tracking-wide active:scale-95 flex items-center justify-center"
              >
                {hud.isAttacking ? 'CHUTE' : 'BOTE'}
              </button>
            </div>
          </>
        )}

        {/* PAUSE OVERLAY */}
        {paused && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div className="bg-[#101722] border border-white/15 rounded-xl p-6 max-w-sm w-full text-center">
              <h3 className="font-display font-extrabold text-3xl text-white uppercase tracking-wide mb-1">
                Jogo Pausado
              </h3>
              <p className="text-xs text-slate-400 mb-5">
                {config.homeClub.name} {hud?.hs ?? 0} × {hud?.as ?? 0} {config.awayClub.name}
              </p>
              <div className="flex flex-col gap-2.5">
                <button
                  onClick={togglePause}
                  className="w-full py-2.5 rounded-lg bg-[#00E676] text-[#08120B] font-bold text-sm hover:brightness-110 transition"
                >
                  Continuar Partida
                </button>
                <button
                  onClick={onQuit}
                  className="w-full py-2.5 rounded-lg bg-white/5 border border-white/10 text-slate-300 font-semibold text-sm hover:bg-white/10 transition"
                >
                  Abandonar Partida
                </button>
              </div>
            </div>
          </div>
        )}

        {/* HALFTIME MODAL */}
        {hud?.phase === 'halftime' && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <div className="bg-[#101722] border border-white/15 rounded-xl p-6 max-w-md w-full">
              <div className="text-center mb-4">
                <span className="text-xs font-semibold uppercase tracking-widest text-[#F5B700]">
                  Intervalo · 45&apos;
                </span>
                <div className="font-display font-extrabold text-4xl text-white mt-1 tabular-nums">
                  {config.homeClub.code} {hud.hs} × {hud.as} {config.awayClub.code}
                </div>
              </div>

              <div className="space-y-2.5 text-xs border-y border-white/10 py-3 mb-5">
                <div className="flex justify-between text-slate-300">
                  <span className="font-mono-num font-bold">{hud.homePossession}%</span>
                  <span className="text-slate-400">Posse de Bola</span>
                  <span className="font-mono-num font-bold">{100 - hud.homePossession}%</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span className="font-mono-num font-bold">{hud.homeShots} ({hud.homeShotsOnTarget})</span>
                  <span className="text-slate-400">Finalizações (No Gol)</span>
                  <span className="font-mono-num font-bold">{hud.awayShots} ({hud.awayShotsOnTarget})</span>
                </div>
              </div>

              <div className="mb-5">
                <div className="text-xs font-semibold text-slate-400 mb-2">Postura Tática para o 2º Tempo</div>
                <div className="grid grid-cols-3 gap-2">
                  {(['defensive', 'balanced', 'attacking'] as Mentality[]).map((m) => (
                    <button
                      key={m}
                      onClick={() => handleMentality(m)}
                      className={`py-2 rounded-lg text-xs font-semibold border transition ${
                        mentality === m
                          ? 'bg-[#00E676]/15 border-[#00E676] text-[#00E676]'
                          : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {m === 'defensive' ? 'Retranca' : m === 'balanced' ? 'Normal' : 'Ataque Total'}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={handleContinueHalftime}
                className="w-full py-3 rounded-lg bg-[#00E676] text-[#08120B] font-bold text-sm hover:brightness-110 transition"
              >
                Iniciar 2º Tempo
              </button>
            </div>
          </div>
        )}

        {/* FULLTIME SUMMARY MODAL */}
        {hud?.phase === 'fulltime' && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4">
            <div className="bg-[#101722] border border-white/15 rounded-xl p-6 max-w-md w-full">
              <div className="text-center mb-4">
                <div className="text-xs font-semibold uppercase tracking-widest text-[#00E676]">
                  Fim de Jogo · 90&apos;
                </div>
                <div className="flex items-center justify-center gap-4 my-3">
                  <div className="flex flex-col items-center">
                    <ClubCrest club={config.homeClub} size={44} />
                    <span className="text-xs font-bold text-slate-200 mt-1">{config.homeClub.name}</span>
                  </div>
                  <div className="font-display font-extrabold text-5xl text-white tabular-nums">
                    {hud.hs} × {hud.as}
                  </div>
                  <div className="flex flex-col items-center">
                    <ClubCrest club={config.awayClub} size={44} />
                    <span className="text-xs font-bold text-slate-200 mt-1">{config.awayClub.name}</span>
                  </div>
                </div>
              </div>

              {hud.scorers.length > 0 && (
                <div className="bg-white/[0.03] border border-white/8 rounded-lg p-3 mb-4 max-h-28 overflow-y-auto text-xs space-y-1">
                  {hud.scorers.map((s, idx) => (
                    <div key={idx} className="flex justify-between text-slate-300">
                      <span>{s.team === 'home' ? config.homeClub.code : config.awayClub.code} · {s.name}</span>
                      <span className="font-mono-num text-[#00E676]">{s.minute}&apos;</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2 text-xs border-y border-white/10 py-3 mb-4">
                <div className="flex justify-between text-slate-300">
                  <span className="font-mono-num font-bold">{hud.homePossession}%</span>
                  <span className="text-slate-400">Posse</span>
                  <span className="font-mono-num font-bold">{100 - hud.homePossession}%</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span className="font-mono-num font-bold">{hud.homeShots} ({hud.homeShotsOnTarget})</span>
                  <span className="text-slate-400">Chutes (No Gol)</span>
                  <span className="font-mono-num font-bold">{hud.awayShots} ({hud.awayShotsOnTarget})</span>
                </div>
                {config.playerLockedId && (
                  <div className="flex justify-between text-[#F5B700] pt-1 border-t border-white/10">
                    <span>Sua Atuação</span>
                    <span className="font-mono-num font-bold">
                      {hud.playerCareerStats.goals}G · {hud.playerCareerStats.assists}A · Nota {hud.playerCareerStats.rating.toFixed(1)}
                    </span>
                  </div>
                )}
              </div>

              <button
                onClick={handleFinishMatch}
                className="w-full py-3 rounded-lg bg-[#00E676] text-[#08120B] font-bold text-sm hover:brightness-110 transition"
              >
                Continuar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// =====================================================================
// HIGH-CRAFT 60 FPS BROADCAST PITCH RENDERER
// =====================================================================
function renderPitch(canvas: HTMLCanvasElement, engine: MatchEngine, timeSec: number) {
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cw = Math.floor(rect.width * dpr);
  const ch = Math.floor(rect.height * dpr);
  if (canvas.width !== cw || canvas.height !== ch) {
    canvas.width = cw;
    canvas.height = ch;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const vw = rect.width;
  const vh = rect.height;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, vw, vh);

  // Camera scale to show ~820px of pitch width cleanly
  const desiredViewW = Math.min(PITCH_W + 60, Math.max(660, vw * 0.85));
  const scale = vw / desiredViewW;
  const viewW = vw / scale;
  const viewH = vh / scale;

  const camLeft = Math.max(-50, Math.min(PITCH_W + 50 - viewW, engine.camX - viewW / 2));
  const camTop = Math.max(-45, Math.min(PITCH_H + 45 - viewH, engine.camY - viewH / 2));

  // Stadium concrete perimeter
  ctx.fillStyle = '#0A1018';
  ctx.fillRect(0, 0, vw, vh);

  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(-camLeft, -camTop);

  // Stadium crowd stands border
  ctx.fillStyle = '#111A26';
  ctx.fillRect(-70, -60, PITCH_W + 140, PITCH_H + 120);

  // Digital perimeter ad boards
  ctx.fillStyle = '#0D1520';
  ctx.fillRect(-10, -14, PITCH_W + 20, 10);
  ctx.fillRect(-10, PITCH_H + 4, PITCH_W + 20, 10);
  ctx.fillStyle = 'rgba(0, 230, 118, 0.35)';
  for (let bx = 20; bx < PITCH_W; bx += 140) {
    ctx.fillRect(bx, -12, 85, 6);
    ctx.fillRect(bx + 30, PITCH_H + 6, 85, 6);
  }

  // Lush mowed turf stripes
  const stripeCount = 16;
  const stripeW = PITCH_W / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#16532F' : '#1A5E36';
    ctx.fillRect(i * stripeW, 0, stripeW + 0.5, PITCH_H);
  }

  // Crisp pitch lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(14, 14, PITCH_W - 28, PITCH_H - 28);

  // Halfway line & center circle
  ctx.beginPath();
  ctx.moveTo(PITCH_W / 2, 14);
  ctx.lineTo(PITCH_W / 2, PITCH_H - 14);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(PITCH_W / 2, PITCH_H / 2, 82, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(PITCH_W / 2, PITCH_H / 2, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  // Left & Right Penalty Boxes
  ctx.strokeRect(14, PITCH_H / 2 - 175, 165, 350);
  ctx.strokeRect(14, PITCH_H / 2 - 82, 58, 164);
  ctx.strokeRect(PITCH_W - 179, PITCH_H / 2 - 175, 165, 350);
  ctx.strokeRect(PITCH_W - 72, PITCH_H / 2 - 82, 58, 164);

  // Penalty spots & arcs
  ctx.beginPath();
  ctx.arc(124, PITCH_H / 2, 3.5, 0, Math.PI * 2);
  ctx.arc(PITCH_W - 124, PITCH_H / 2, 3.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(124, PITCH_H / 2, 74, -0.68, 0.68);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH_W - 124, PITCH_H / 2, 74, Math.PI - 0.68, Math.PI + 0.68);
  ctx.stroke();

  // Goals with nets & ripple
  drawGoal(ctx, 'left', engine.netRippleLeft);
  drawGoal(ctx, 'right', engine.netRippleRight);

  // Ball Trail
  if (engine.ball.trail.length > 1) {
    for (let i = 0; i < engine.ball.trail.length; i++) {
      const t = engine.ball.trail[i];
      const alpha = (i / engine.ball.trail.length) * 0.28;
      ctx.beginPath();
      ctx.arc(t.x, t.y - t.z * 0.55, 3.5 + (i / engine.ball.trail.length) * 3, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.fill();
    }
  }

  // Particles
  for (const pt of engine.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Sort players by Y for realistic 2.5D overlap
  const sortedPlayers = [...engine.players].sort((a, b) => a.y - b.y);
  for (const p of sortedPlayers) {
    const isControlled = p.id === engine.controlledId;
    drawFootballer(ctx, p, engine, isControlled, timeSec);
  }

  // Ball Shadow + Ball (with height scale)
  ctx.beginPath();
  ctx.ellipse(engine.ball.x, engine.ball.y + 4, 7, 3.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.fill();

  const ballScreenY = engine.ball.y - engine.ball.z * 0.65;
  const ballR = 6.2 + Math.min(4, engine.ball.z * 0.04);
  ctx.beginPath();
  ctx.arc(engine.ball.x, ballScreenY, ballR, 0, Math.PI * 2);
  ctx.fillStyle = '#F8FAFC';
  ctx.fill();
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Ball pentagon accent
  ctx.beginPath();
  ctx.arc(engine.ball.x + 1.5, ballScreenY - 1, ballR * 0.36, 0, Math.PI * 2);
  ctx.fillStyle = '#1E293B';
  ctx.fill();

  // Call-for-pass ring in Career Mode
  if (engine.callPassTimer > 0 && engine.config.playerLockedId) {
    const cp = engine.getControlledPlayer();
    if (cp) {
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, 24 + (1 - engine.callPassTimer) * 18, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(0, 230, 118, ${engine.callPassTimer})`;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  }

  ctx.restore();

  // Stadium floodlight subtle corner vignette
  const grad = ctx.createRadialGradient(vw / 2, vh / 2, vw * 0.3, vw / 2, vh / 2, vw * 0.72);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.38)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, vw, vh);

  // FIFA-Style Radar Minimap (Bottom-Center)
  drawRadar(ctx, vw, vh, engine);
}

function drawGoal(ctx: CanvasRenderingContext2D, side: 'left' | 'right', ripple: number) {
  const x = side === 'left' ? 14 : PITCH_W - 14;
  const depth = side === 'left' ? -26 : 26;
  const shift = ripple * Math.sin(ripple * 18) * 6;

  // Net mesh
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.beginPath();
  ctx.moveTo(x, GOAL_Y_MIN);
  ctx.lineTo(x + depth + shift, GOAL_Y_MIN + 4);
  ctx.lineTo(x + depth + shift, GOAL_Y_MAX - 4);
  ctx.lineTo(x, GOAL_Y_MAX);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1;
  for (let ny = GOAL_Y_MIN + 14; ny < GOAL_Y_MAX; ny += 14) {
    ctx.beginPath();
    ctx.moveTo(x, ny);
    ctx.lineTo(x + depth + shift, ny);
    ctx.stroke();
  }

  // White goal frame & posts
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(x, GOAL_Y_MIN);
  ctx.lineTo(x + depth + shift, GOAL_Y_MIN + 4);
  ctx.lineTo(x + depth + shift, GOAL_Y_MAX - 4);
  ctx.lineTo(x, GOAL_Y_MAX);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(x, GOAL_Y_MIN, 3.6, 0, Math.PI * 2);
  ctx.arc(x, GOAL_Y_MAX, 3.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawFootballer(
  ctx: CanvasRenderingContext2D,
  p: SimPlayer,
  engine: MatchEngine,
  isControlled: boolean,
  timeSec: number
) {
  const club = p.team === 'home' ? engine.config.homeClub : engine.config.awayClub;
  const kitPrimary = p.pos === 'GOL' ? (p.team === 'home' ? '#F59E0B' : '#38BDF8') : club.primary;
  const kitSecondary = p.pos === 'GOL' ? '#0F172A' : club.secondary;

  const speed = Math.hypot(p.vx, p.vy);
  const stride = speed > 20 ? Math.sin(timeSec * 14 + p.slotIdx) * 3.5 : 0;

  // Ground shadow
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 11, 10, 4.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.fill();

  // Controlled player FIFA ring & shot power bar
  if (isControlled) {
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 11, 15, 7, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#00E676';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Shot charge meter under ring
    if (engine.shotCharge > 0.02) {
      const barW = 34;
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(p.x - barW / 2, p.y + 20, barW, 5);
      const fillCol = engine.shotCharge > 0.85 ? '#EF4444' : engine.shotCharge > 0.5 ? '#F5B700' : '#00E676';
      ctx.fillStyle = fillCol;
      ctx.fillRect(p.x - barW / 2, p.y + 20, barW * engine.shotCharge, 5);
    }
  }

  // Skill burst aura
  if (p.skillTimer > 0) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 18, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(245, 183, 0, 0.75)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.tacklingTimer > 0) {
    ctx.rotate(Math.atan2(p.dirY, p.dirX) * 0.25);
  } else if (p.diveTimer > 0) {
    ctx.rotate(p.diveDirY * 0.65);
  }

  // Legs / Boots
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(-5, 5 + stride * 0.4, 3.5, 6);
  ctx.fillRect(1.5, 5 - stride * 0.4, 3.5, 6);

  // Shorts
  ctx.fillStyle = kitSecondary;
  ctx.fillRect(-6.5, 2, 13, 5);

  // Jersey Torso
  ctx.fillStyle = kitPrimary;
  ctx.beginPath();
  ctx.roundRect(-8, -8, 16, 12, 3);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Shirt Number
  const isLightKit =
    kitPrimary.toUpperCase() === '#FFFFFF' ||
    kitPrimary.toUpperCase() === '#F8FAFC' ||
    kitPrimary.toUpperCase() === '#F1F5F9' ||
    kitPrimary.toUpperCase() === '#FACC15';
  ctx.fillStyle = isLightKit ? '#0F172A' : '#FFFFFF';
  ctx.font = '700 8px JetBrains Mono, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.shirt), 0, -2);

  // Head + Hair
  ctx.beginPath();
  ctx.arc(0, -12, 5.2, 0, Math.PI * 2);
  ctx.fillStyle = p.skinTone;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -13.4, 5, Math.PI, Math.PI * 2);
  ctx.fillStyle = p.hairColor;
  ctx.fill();

  ctx.restore();

  // Overhead FIFA Indicator Triangle + Name
  if (isControlled) {
    ctx.fillStyle = p.isUserCareerPlayer ? '#F5B700' : '#00E676';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 21);
    ctx.lineTo(p.x - 5.5, p.y - 29);
    ctx.lineTo(p.x + 5.5, p.y - 29);
    ctx.closePath();
    ctx.fill();

    ctx.font = '700 9.5px Plus Jakarta Sans, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillText(p.name.split(' ').slice(-1)[0], p.x, p.y - 34);
  }
}

function drawRadar(ctx: CanvasRenderingContext2D, vw: number, vh: number, engine: MatchEngine) {
  const rw = Math.min(184, vw * 0.28);
  const rh = (rw * PITCH_H) / PITCH_W;
  const rx = vw / 2 - rw / 2;
  const ry = vh - rh - 12;

  ctx.save();
  ctx.fillStyle = 'rgba(8, 12, 18, 0.78)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(rx, ry, rw, rh, 6);
  ctx.fill();
  ctx.stroke();

  // Midfield line on radar
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.moveTo(rx + rw / 2, ry + 2);
  ctx.lineTo(rx + rw / 2, ry + rh - 2);
  ctx.stroke();

  // Players on radar
  for (const p of engine.players) {
    const px = rx + (p.x / PITCH_W) * rw;
    const py = ry + (p.y / PITCH_H) * rh;
    const isCtrl = p.id === engine.controlledId;
    ctx.beginPath();
    ctx.arc(px, py, isCtrl ? 3.2 : 2.2, 0, Math.PI * 2);
    ctx.fillStyle = isCtrl
      ? '#00E676'
      : p.team === 'home'
      ? engine.config.homeClub.primary
      : engine.config.awayClub.primary;
    ctx.fill();
    if (isCtrl) {
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  // Ball on radar
  ctx.beginPath();
  ctx.arc(rx + (engine.ball.x / PITCH_W) * rw, ry + (engine.ball.y / PITCH_H) * rh, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  ctx.restore();
}
