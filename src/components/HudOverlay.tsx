import React from 'react';
import {
  CheckCircle2,
  Circle,
  Compass,
  Crosshair,
  Moon,
  Shield,
  Star,
  Sun,
  Trophy,
} from 'lucide-react';
import {
  HudSnapshot,
  PerformanceMetrics,
  PrisonTaskId,
  SubtitleSize,
} from '../game/types';
import { Minimap } from './Minimap';

interface HudOverlayProps {
  hud: HudSnapshot;
  metrics: PerformanceMetrics;
  showFps: boolean;
  subtitleSize: SubtitleSize;
  onSurrender: () => void;
  onTogglePistol: () => void;
  onPayPrisonBail: () => void;
  onExpandMap: () => void;
  onStreetChatOption: (
    option: 'greet' | 'continue' | 'ask_beach' | 'ask_park' | 'ask_market' | 'close',
  ) => void;
  onSkipCutscene: () => void;
}

const PRISON_CHORES: { id: PrisonTaskId; label: string }[] = [
  { id: 'kitchen_meal', label: 'Cozinha: preparar refeições' },
  { id: 'clean_cafeteria', label: 'Refeitório: limpar mesas e chão' },
  { id: 'laundry_sort', label: 'Lavanderia: separar uniformes' },
  { id: 'gym_workout', label: 'Pátio: treino na academia' },
  { id: 'maintenance_panel', label: 'Manutenção: revisar painel' },
];

export const HudOverlay: React.FC<HudOverlayProps> = ({
  hud,
  metrics,
  showFps,
  subtitleSize,
  onSurrender,
  onTogglePistol,
  onPayPrisonBail,
  onExpandMap,
  onStreetChatOption,
  onSkipCutscene,
}) => {
  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const armorPct = Math.max(0, Math.min(100, hud.armor));
  const vehicleHpPct = Math.max(0, Math.min(100, hud.vehicleHp));

  const subtitleSpeakerColor =
    hud.subtitle?.tone === 'hostile'
      ? 'text-[#FF5B6B]'
      : hud.subtitle?.tone === 'police'
        ? 'text-[#60A5FA]'
        : hud.subtitle?.tone === 'friendly'
          ? 'text-[#4ADE80]'
          : 'text-[#FACC15]';

  const subtitleTextClass =
    subtitleSize === 'small'
      ? 'text-sm'
      : subtitleSize === 'large'
        ? 'text-lg sm:text-xl'
        : 'text-base sm:text-lg';

  const speedLinesOpacity = hud.inVehicle
    ? Math.max(0, Math.min(0.18, (hud.speedKmh - 82) / 95))
    : 0;

  if (hud.cutscene) {
    const cTone =
      hud.cutscene.tone === 'hostile'
        ? 'text-[#FF5B6B]'
        : hud.cutscene.tone === 'police'
          ? 'text-[#60A5FA]'
          : hud.cutscene.tone === 'friendly'
            ? 'text-[#4ADE80]'
            : 'text-[#FACC15]';
    const shotCount = hud.cutscene.shotCount ?? 1;
    const shotIndex = hud.cutscene.shotIndex ?? 0;
    const pct = Math.max(0, Math.min(100, (hud.cutscene.progress ?? 0) * 100));
    const diff = hud.cutscene.difficulty ?? 0;

    return (
      <div className="pointer-events-none fixed inset-0 z-25 flex flex-col justify-between overflow-hidden">
        {/* Top Letterbox Cinema Bar */}
        <div className="relative w-full h-[12vh] min-h-[68px] bg-[#060607] border-b-2 border-[#FACC15] flex items-end justify-between px-6 pb-3">
          <div className="flex flex-col gap-0.5 min-w-0">
            <div className="flex items-center gap-2.5 text-[11px] font-semibold text-[#FACC15]">
              <span>{hud.cutscene.chapterLabel ?? 'Cena de Missão'}</span>
              {diff > 0 && (
                <span className="inline-flex items-center gap-0.5" aria-label={`Dificuldade ${diff} de 5`}>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`w-2.5 h-2.5 ${
                        s <= diff ? 'text-[#FACC15] fill-[#FACC15]' : 'text-[#3F3F46]'
                      }`}
                    />
                  ))}
                </span>
              )}
              {hud.cutscene.reward ? (
                <span className="font-mono-nums font-bold text-[#4ADE80]">
                  +${hud.cutscene.reward.toLocaleString('pt-BR')}
                </span>
              ) : null}
            </div>
            <h2 className="font-display text-xl sm:text-3xl font-extrabold text-[#F3EDE2] leading-none truncate">
              {hud.cutscene.title}
            </h2>
          </div>

          <div className="hidden sm:flex flex-col items-end gap-1.5 shrink-0">
            {hud.cutscene.objectiveHint && (
              <span className="text-xs font-medium text-[#E5DFD2] max-w-[320px] truncate">
                {hud.cutscene.objectiveHint}
              </span>
            )}
            {shotCount > 1 && (
              <div className="flex items-center gap-1">
                {Array.from({ length: shotCount }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-1.5 transition-all duration-150 ${
                      idx === shotIndex
                        ? 'w-7 bg-[#FACC15]'
                        : idx < shotIndex
                          ? 'w-3 bg-[#A16207]'
                          : 'w-3 bg-[#27272A]'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
          <div className="absolute left-0 right-0 bottom-0 h-[3px] bg-[#1F2024]">
            <div
              className="h-full bg-[#FACC15] transition-[width] duration-75"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* Bottom Letterbox Cinema Bar */}
        <div className="w-full h-[13.5vh] min-h-[78px] bg-[#060607] border-t-2 border-[#27272A] flex items-center justify-between gap-4 px-5 sm:px-8">
          <div className="flex-1 min-w-0 text-center sm:text-left">
            <div className={`font-display text-sm font-bold tracking-wide ${cTone}`}>
              {hud.cutscene.speaker}
            </div>
            <p className={`${subtitleTextClass} text-[#F3EDE2] leading-snug mt-0.5`}>
              “{hud.cutscene.text}”
            </p>
          </div>

          <button
            type="button"
            onClick={onSkipCutscene}
            className="ny-btn-cab pointer-events-auto shrink-0 px-4 py-2 font-display text-sm font-bold tracking-wide cursor-pointer whitespace-nowrap"
          >
            Pular [Espaço / ✕]
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4 overflow-hidden">
      {/* Subtle non-blocking high-speed edge rush vignette when driving fast */}
      {speedLinesOpacity > 0.01 && (
        <div
          className="pointer-events-none fixed inset-0 -z-10 transition-opacity duration-150"
          style={{
            opacity: speedLinesOpacity,
            background:
              'radial-gradient(ellipse at center, transparent 62%, rgba(255,255,255,0.22) 100%)',
          }}
          aria-hidden="true"
        />
      )}

      {/* Smooth blur transition when reaching the far edge of an outer borough and returning to its entrance */}
      {(hud.borderBlurAlpha ?? 0) > 0.01 && (
        <div
          className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center transition-opacity duration-75"
          style={{
            opacity: Math.max(0, Math.min(1, hud.borderBlurAlpha ?? 0)),
            backdropFilter: `blur(${Math.round((hud.borderBlurAlpha ?? 0) * 14)}px)`,
            WebkitBackdropFilter: `blur(${Math.round((hud.borderBlurAlpha ?? 0) * 14)}px)`,
            background: `rgba(8, 10, 16, ${(hud.borderBlurAlpha ?? 0) * 0.42})`,
          }}
        >
          {hud.borderReturnLabel && (
            <div className="ny-panel-sm px-5 py-2.5 text-center border-2 border-[#FACC15]">
              <div className="font-display text-base sm:text-lg font-extrabold text-[#FACC15] tracking-wide">
                {hud.borderReturnLabel}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tactical Center Crosshair + Dot Sight ("Ponto de Mira") + Hitmarker */}
      {(hud.pistolEquipped || hud.isAiming) && !hud.currentInterior && !hud.inVehicle && (() => {
        const isAiming = Boolean(hud.isAiming);
        const onTarget = Boolean(hud.aimOnTarget);
        const spread = hud.aimSpread ?? 0;
        const hitAlpha = Math.max(0, Math.min(1, hud.aimHitmarker ?? 0));
        const gapPx = (isAiming ? 5 : 9) + spread * 14;
        const tickLen = isAiming ? 7 : 8;
        const colorClass = onTarget
          ? 'bg-red-500 shadow-[0_0_6px_rgba(239,68,68,0.9)]'
          : isAiming
            ? 'bg-[#FACC15] shadow-[0_0_4px_rgba(0,0,0,0.9)]'
            : 'bg-white/95 shadow-[0_0_3px_rgba(0,0,0,0.95)]';

        return (
          <div
            className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center"
            aria-hidden="true"
          >
            <div className="relative flex items-center justify-center w-0 h-0">
              {isAiming && (
                <div
                  className={`absolute rounded-full border transition-all duration-100 ${
                    onTarget
                      ? 'w-10 h-10 border-red-500/85'
                      : 'w-9 h-9 border-[#FACC15]/55'
                  }`}
                />
              )}

              <div
                className={`absolute rounded-full transition-colors duration-75 ${colorClass}`}
                style={{
                  width: onTarget ? 5 : isAiming ? 4.5 : 4,
                  height: onTarget ? 5 : isAiming ? 4.5 : 4,
                }}
              />

              <div
                className={`absolute w-[2px] transition-[transform,background-color] duration-75 ${colorClass}`}
                style={{ height: tickLen, transform: `translateY(${-(gapPx + tickLen / 2)}px)` }}
              />
              <div
                className={`absolute w-[2px] transition-[transform,background-color] duration-75 ${colorClass}`}
                style={{ height: tickLen, transform: `translateY(${gapPx + tickLen / 2}px)` }}
              />
              <div
                className={`absolute h-[2px] transition-[transform,background-color] duration-75 ${colorClass}`}
                style={{ width: tickLen, transform: `translateX(${-(gapPx + tickLen / 2)}px)` }}
              />
              <div
                className={`absolute h-[2px] transition-[transform,background-color] duration-75 ${colorClass}`}
                style={{ width: tickLen, transform: `translateX(${gapPx + tickLen / 2}px)` }}
              />

              {hitAlpha > 0.05 && (
                <div
                  className="absolute flex items-center justify-center"
                  style={{ opacity: hitAlpha, transform: `scale(${0.92 + hitAlpha * 0.25})` }}
                >
                  <div className="absolute w-[2.5px] h-3.5 bg-red-400 -rotate-45 -translate-x-2.5 -translate-y-2.5" />
                  <div className="absolute w-[2.5px] h-3.5 bg-red-400 rotate-45 translate-x-2.5 -translate-y-2.5" />
                  <div className="absolute w-[2.5px] h-3.5 bg-red-400 rotate-45 -translate-x-2.5 translate-y-2.5" />
                  <div className="absolute w-[2.5px] h-3.5 bg-red-400 -rotate-45 translate-x-2.5 translate-y-2.5" />
                </div>
              )}

              {onTarget && hud.aimDistanceM ? (
                <div className="absolute top-7 px-1.5 py-0.5 bg-[#09090B] border border-red-500 font-mono-nums text-[10px] font-bold text-red-300 whitespace-nowrap">
                  {hud.aimDistanceM}m
                </div>
              ) : (
                <div className="absolute top-8 text-[10px] font-semibold text-[#F3EDE2] ny-text-stroke whitespace-nowrap">
                  {isAiming ? 'Mirando · Esq. Atirar' : 'Dir. / [V] Mirar · Esq. Atirar'}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Top Row: Balanced Left (Vitals/Wanted/Weapon) & Right (Cash/Time/District/FPS) */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left: Health, Armor, Wanted Stars, Weapon & Prison Tasks */}
        <div className="space-y-2 max-w-[224px]">
          <div className="space-y-1.5">
            {/* Classic crisp outlined health bar */}
            <div className="flex items-center gap-2 max-w-[178px]">
              <div className="flex-1 h-2.5 bg-[#0A0A0C] border-2 border-[#09090B] shadow-[2px_2px_0_rgba(0,0,0,0.8)] overflow-hidden">
                <div
                  className={`h-full transition-[width] duration-150 ${
                    hpPct > 35 ? 'bg-[#E11D2E]' : 'bg-[#FACC15]'
                  }`}
                  style={{ width: `${hpPct}%` }}
                />
              </div>
              <span className="font-mono-nums text-[11px] font-bold text-[#F3EDE2] ny-text-stroke w-7 text-right leading-none">
                {hud.hp}
              </span>
            </div>

            {armorPct > 0 && (
              <div className="flex items-center gap-2 max-w-[178px]">
                <div className="flex-1 h-2 bg-[#0A0A0C] border-2 border-[#09090B] shadow-[2px_2px_0_rgba(0,0,0,0.8)] overflow-hidden">
                  <div
                    className="h-full bg-[#38BDF8] transition-[width] duration-150"
                    style={{ width: `${armorPct}%` }}
                  />
                </div>
                <span className="inline-flex items-center gap-0.5 font-mono-nums text-[10px] font-bold text-[#7DD3FC] ny-text-stroke w-7 justify-end leading-none">
                  <Shield className="w-2.5 h-2.5" aria-hidden="true" />
                  {hud.armor}
                </span>
              </div>
            )}

            {/* Wanted Stars right beneath bars */}
            {hud.wantedStars > 0 && (
              <div className="space-y-1 pt-0.5">
                <div
                  className="flex items-center gap-1"
                  aria-label={`Nível de procurado: ${hud.wantedStars} de 5`}
                >
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`w-4 h-4 drop-shadow-[2px_2px_0_#000] ${
                        s <= hud.wantedStars
                          ? 'text-[#FACC15] fill-[#FACC15]'
                          : 'text-[#1E1E24] fill-[#1E1E24]/70'
                      }`}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-2.5 text-[11px] font-semibold">
                  <span
                    className={`ny-text-stroke ${
                      hud.policeInSight ? 'text-[#FF6B7B]' : 'text-[#FACC15]'
                    }`}
                  >
                    {hud.policeDispatchEta > 0
                      ? `NYPD ${hud.policeDispatchEta}s`
                      : hud.policeInSight
                        ? 'NYPD à vista'
                        : `Fuga ${Math.round(hud.evadeProgress * 100)}%`}
                  </span>
                  <button
                    type="button"
                    onClick={onSurrender}
                    className="pointer-events-auto text-[#F3EDE2] hover:text-[#FACC15] bg-[#0A0A0C]/85 border border-[#3F3F46] px-1.5 py-0.5 text-[10px] font-mono-nums font-bold cursor-pointer whitespace-nowrap"
                  >
                    [R] Render-se
                  </button>
                </div>
              </div>
            )}
          </div>

          {hud.hasPistol && hud.currentInterior !== 'prison' && (
            <button
              type="button"
              onClick={onTogglePistol}
              className={`pointer-events-auto px-2.5 py-1 text-left transition-colors cursor-pointer flex items-center gap-2 text-[11px] font-semibold border-2 border-[#09090B] shadow-[2px_2px_0_#050506] ${
                hud.pistolEquipped
                  ? 'bg-[#FACC15] text-[#09090B]'
                  : 'bg-[#15161A]/92 text-[#E5DFD2] hover:bg-[#22242B]'
              }`}
            >
              <Crosshair className="w-3.5 h-3.5 shrink-0" />
              <span className="font-mono-nums">[X] 9mm</span>
              <span className={hud.pistolEquipped ? 'text-[#09090B]/80' : 'text-[#A1A1AA]'}>
                {hud.pistolEquipped ? 'Em mãos' : 'Coldre'}
              </span>
            </button>
          )}

          {hud.activeRobberLabel && (
            <div className="bg-[#991B1B] border-2 border-[#09090B] shadow-[3px_3px_0_#050506] px-2.5 py-1 text-[11px] font-semibold text-white truncate">
              Assalto: <strong>{hud.activeRobberLabel}</strong>
            </div>
          )}

          {hud.currentInterior === 'prison' && (
            <div className="pointer-events-auto ny-panel-sm overflow-hidden text-[11px]">
              <div className="bg-[#E11D2E] text-white px-2.5 py-1 flex items-center justify-between font-display font-bold text-xs tracking-wide">
                <span>Prisão Estadual NYC</span>
                <span className="font-mono-nums">{hud.prisonTasksDone.length}/5</span>
              </div>
              <div className="p-2.5 space-y-1.5">
                {PRISON_CHORES.map((task) => {
                  const done = hud.prisonTasksDone.includes(task.id);
                  return (
                    <div
                      key={task.id}
                      className={`flex items-center gap-1.5 text-[10px] ${
                        done ? 'text-[#4ADE80] line-through' : 'text-[#E5DFD2]'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="w-3 h-3 text-[#4ADE80] shrink-0" />
                      ) : (
                        <Circle className="w-3 h-3 text-[#71717A] shrink-0" />
                      )}
                      <span>{task.label}</span>
                    </div>
                  );
                })}
                <button
                  type="button"
                  disabled={hud.money < 1200}
                  onClick={onPayPrisonBail}
                  className={`w-full mt-1 py-1.5 px-2 font-display text-xs font-bold tracking-wide transition-colors whitespace-nowrap ${
                    hud.money >= 1200
                      ? 'ny-btn-cab cursor-pointer'
                      : 'bg-[#27272A] text-[#71717A] border-2 border-[#09090B] cursor-not-allowed'
                  }`}
                >
                  Pagar Fiança ($1.200)
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Top-Center: Handcrafted Printed Street-Ticker / Dispatch Notification + Active Enemy/Target HP */}
        <div className="flex-1 flex flex-col items-center gap-2 max-w-md mx-auto pt-0.5">
          {hud.profileBanner ? (
            <div
              className={`ny-dispatch-in border-2 border-[#09090B] shadow-[4px_4px_0_#050506] overflow-hidden max-w-full ${
                hud.profileBanner.kind === 'crime'
                  ? 'bg-[#171012] text-[#F3EDE2]'
                  : 'bg-[#0E1713] text-[#F3EDE2]'
              }`}
            >
              <div
                className={`h-1.5 w-full ${
                  hud.profileBanner.kind === 'crime' ? 'bg-[#E11D2E]' : 'bg-[#00933C]'
                }`}
                aria-hidden="true"
              />
              <div className="px-4 py-1.5 font-display text-base font-bold tracking-wide text-center leading-tight">
                {hud.profileBanner.title}
              </div>
            </div>
          ) : hud.toastMessage ? (
            <div className="ny-dispatch-in bg-[#121316]/96 border-2 border-[#09090B] shadow-[4px_4px_0_#050506] overflow-hidden max-w-full">
              <div className="ny-checker-bar !h-[3px]" aria-hidden="true" />
              <div className="px-4 py-1.5 text-xs sm:text-[13px] font-semibold text-[#F3EDE2] text-center leading-snug">
                {hud.toastMessage}
              </div>
            </div>
          ) : null}

          {hud.story.live?.targetHpPct !== undefined && hud.currentInterior !== 'prison' && (
            <div className="ny-panel-sm px-3 py-1.5 w-full max-w-[260px] border-2 border-[#09090B]">
              <div className="flex items-center justify-between gap-2 text-[11px] font-bold mb-1">
                <span className="text-[#FF8592] truncate">
                  {hud.story.live.targetLabel || hud.story.live.label}
                </span>
                <span className="font-mono-nums text-[#F3EDE2] shrink-0">
                  {Math.round(Math.max(0, Math.min(100, hud.story.live.targetHpPct)))}%
                </span>
              </div>
              <div className="h-2 bg-[#09090B] border border-[#27272A] overflow-hidden">
                <div
                  className="h-full bg-[#E11D2E] transition-[width] duration-150"
                  style={{ width: `${Math.max(0, Math.min(100, hud.story.live.targetHpPct))}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Top-Right: Money Counter + District Badge + Clock + FPS + Active Job & Mission Card */}
        <div className="flex flex-col items-end gap-1.5 max-w-[244px] w-full sm:w-[236px]">
          <div className="font-display text-3xl sm:text-[2.1rem] font-extrabold text-[#4ADE80] leading-none tracking-wide ny-text-stroke tabular-nums">
            ${hud.money.toLocaleString('pt-BR')}
          </div>

          <div className="ny-panel-sm inline-flex items-center gap-2 px-3 py-1 text-[#F3EDE2] text-xs font-bold whitespace-nowrap">
            {hud.isNight ? (
              <Moon className="w-3.5 h-3.5 text-[#93C5FD]" aria-hidden="true" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-[#FACC15]" aria-hidden="true" />
            )}
            <span className="font-mono-nums">{hud.timeOfDayLabel}</span>
            <span className="text-[#52525B]">·</span>
            <span className="text-[#FACC15] max-w-[140px] truncate">{hud.districtName}</span>
          </div>

          {showFps && (
            <div className="bg-[#0A0A0C]/90 border border-[#2D2F36] px-2 py-0.5 text-[10px] font-mono-nums text-[#D6D0C4]">
              <span className="text-[#4ADE80] font-bold">{metrics.fps} FPS</span>
              <span className="text-[#52525B] mx-1">/</span>
              <span>{metrics.frameTimeMs}ms</span>
            </div>
          )}

          {hud.activeJob && (
            <div className="ny-panel-sm overflow-hidden text-[11px] w-full mt-0.5">
              <div className="bg-[#00933C] text-white px-2.5 py-0.5 flex items-center justify-between gap-2 font-display font-bold text-xs">
                <span className="truncate">{hud.activeJob.title}</span>
                <span className="font-mono-nums shrink-0">{Math.ceil(hud.activeJob.timeLeft)}s</span>
              </div>
              <div className="px-2.5 py-1.5 text-[#E5DFD2] truncate text-[10px]">
                {hud.activeJob.stage === 'extinguish'
                  ? `Fogo ${Math.round(hud.activeJob.progress ?? 0)}% · ${hud.activeJob.targetLabel}`
                  : hud.activeJob.stage === 'intercept'
                    ? `Alvo: ${hud.activeJob.targetLabel}`
                    : `${hud.activeJob.targetLabel}`}
              </div>
            </div>
          )}

          {hud.currentInterior !== 'prison' && (
            hud.story.completed ? (
              <div className="ny-panel-sm px-2.5 py-1.5 flex items-center gap-1.5 text-xs font-display font-bold text-[#FACC15] mt-0.5">
                <Trophy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">História Completa · Mundo Livre</span>
              </div>
            ) : (
              <div className="ny-panel-sm overflow-hidden w-full mt-0.5">
                <div className="bg-[#FACC15] text-[#09090B] px-2.5 py-0.5 flex items-center justify-between gap-2 text-[10px] font-bold">
                  <span className="truncate font-display text-xs leading-tight tracking-wide">
                    Cap. {hud.story.chapterNumber} · Missão {hud.story.chapterMissionNumber}
                  </span>
                  <span className="font-mono-nums shrink-0">
                    +${hud.story.reward.toLocaleString('pt-BR')}
                  </span>
                </div>
                <div className="px-2.5 py-1.5 space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <div className="font-display text-xs font-bold text-[#F3EDE2] leading-tight truncate">
                      {hud.story.title}
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-2.5 h-2.5 ${
                            s <= hud.story.difficulty
                              ? 'text-[#FACC15] fill-[#FACC15]'
                              : 'text-[#3F3F46]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="text-[10px] text-[#D6D0C4] leading-snug line-clamp-2">
                    {hud.story.objective}
                  </div>
                  {hud.story.live && (
                    <div className="pt-1 space-y-1 border-t border-white/10">
                      <div className="flex items-center justify-between gap-1.5 text-[10px] font-semibold text-[#FDE047]">
                        <span className="truncate">{hud.story.live.label}</span>
                        {hud.story.live.timeLeft !== undefined && (
                          <span
                            className={`font-mono-nums shrink-0 ${
                              hud.story.live.timeLeft <= 15 ? 'text-[#FF5B6B]' : 'text-[#F3EDE2]'
                            }`}
                          >
                            {Math.ceil(hud.story.live.timeLeft)}s
                          </span>
                        )}
                        {hud.story.live.goal !== undefined && hud.story.live.current !== undefined && (
                          <span className="font-mono-nums text-[#4ADE80] shrink-0">
                            {hud.story.live.current}/{hud.story.live.goal}
                          </span>
                        )}
                        {hud.story.live.racePos !== undefined && (
                          <span className="font-mono-nums text-[#FACC15] shrink-0">
                            {hud.story.live.racePos}º/4
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-[10px] text-[#A1A1AA] font-mono-nums pt-0.5">
                    <span className="truncate">{hud.story.act}</span>
                    <span className="text-[#FACC15] font-semibold">{hud.story.distanceM}m</span>
                  </div>
                </div>
              </div>
            )
          )}
        </div>
      </div>

      {/* Bottom Row: Clean Minimap (Left) & Mission/Vehicle Stack (Right) */}
      <div className="flex items-end justify-between gap-3">
        {/* Bottom-Left: Clean Minimap */}
        <div className="flex flex-col items-start gap-2">
          <Minimap
            playerX={hud.playerX}
            playerZ={hud.playerZ}
            playerYaw={hud.playerYaw}
            blips={hud.blips}
            districtName={hud.districtName}
            onExpandMap={onExpandMap}
          />
        </div>

        <div className="flex-1 flex flex-col items-center gap-2 pb-1">
          {hud.streetChatTarget && (
            <div className="pointer-events-auto ny-panel overflow-hidden max-w-xl w-full">
              <div className="bg-[#1E2026] border-b border-black px-3.5 py-1.5 flex items-center justify-between">
                <span className="font-display text-sm font-bold text-[#FACC15] tracking-wide">
                  {hud.streetChatTarget.npcName}
                </span>
                <span className="text-[10px] font-mono-nums text-[#A1A1AA]">Teclas 1–5</span>
              </div>
              <div className="p-2.5 flex flex-wrap items-center justify-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onStreetChatOption(
                      hud.streetChatTarget!.turnCount > 0 ? 'continue' : 'greet',
                    )
                  }
                  className="ny-btn-cab px-2.5 py-1 text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  {hud.streetChatTarget.turnCount > 0
                    ? '[1] Continuar'
                    : '[1] Cumprimentar'}
                </button>
                <button
                  type="button"
                  onClick={() => onStreetChatOption('ask_beach')}
                  className="ny-btn-ink px-2.5 py-1 text-xs font-medium cursor-pointer whitespace-nowrap"
                >
                  [2] Praia?
                </button>
                <button
                  type="button"
                  onClick={() => onStreetChatOption('ask_park')}
                  className="ny-btn-ink px-2.5 py-1 text-xs font-medium cursor-pointer whitespace-nowrap"
                >
                  [3] Central Park?
                </button>
                <button
                  type="button"
                  onClick={() => onStreetChatOption('ask_market')}
                  className="ny-btn-ink px-2.5 py-1 text-xs font-medium cursor-pointer whitespace-nowrap"
                >
                  [4] Mercado?
                </button>
                <button
                  type="button"
                  onClick={() => onStreetChatOption('close')}
                  className="px-2.5 py-1 bg-[#0E0F12] hover:bg-[#1E2026] border-2 border-[#09090B] text-[#A1A1AA] hover:text-[#F3EDE2] text-xs font-medium cursor-pointer whitespace-nowrap"
                >
                  [5] Sair
                </button>
              </div>
            </div>
          )}

          {/* Classic open cinema-outlined subtitles (no bulky SaaS pill box!) */}
          {hud.subtitle && (
            <div className="max-w-3xl text-center px-3 py-1">
              <span className={`${subtitleTextClass} font-display font-extrabold mr-2 ny-text-stroke ${subtitleSpeakerColor}`}>
                {hud.subtitle.speaker}:
              </span>
              <span className={`${subtitleTextClass} font-semibold text-[#F3EDE2] leading-snug ny-text-stroke`}>
                “{hud.subtitle.text}”
              </span>
            </div>
          )}

          {/* Crisp yellow enamel street prompt */}
          {hud.nearbyPrompt && (
            <div className="bg-[#FACC15] text-[#09090B] border-2 border-[#09090B] shadow-[3px_3px_0_#050506] font-display font-extrabold text-sm sm:text-base tracking-wide px-4 py-1.5 whitespace-nowrap">
              {hud.nearbyPrompt}
            </div>
          )}
        </div>

        {/* Bottom-Right: GPS & Vehicle Speedometer/Health (clean — missions & enemy HP live at top!) */}
        <div className="flex flex-col items-end gap-2 max-w-[238px] w-full sm:w-[228px]">
          {hud.gpsTargetLabel && (
            <div className="ny-panel-sm px-2.5 py-1 text-[10px] flex items-center gap-1.5 text-[#FACC15] font-medium max-w-full">
              <Compass className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{hud.gpsTargetLabel}</span>
            </div>
          )}

          {hud.inVehicle && (
            <div className="ny-panel-sm px-3 py-1.5 w-[184px] space-y-1">
              <div className="flex items-baseline justify-between gap-1.5">
                <span className="font-display text-xs font-bold text-[#D6D0C4] truncate">
                  {hud.vehicleName}
                </span>
                <span className="font-display text-2xl font-extrabold text-[#FACC15] shrink-0 leading-none tabular-nums">
                  {hud.speedKmh}
                  <span className="font-mono-nums text-[9px] font-medium text-[#A1A1AA] ml-0.5">km/h</span>
                </span>
              </div>
              <div className="h-1.5 bg-[#09090B] border border-[#27272A] overflow-hidden">
                <div
                  className={`h-full transition-[width] duration-150 ${
                    vehicleHpPct > 55
                      ? 'bg-[#22C55E]'
                      : vehicleHpPct > 25
                        ? 'bg-[#FACC15]'
                        : 'bg-[#E11D2E]'
                  }`}
                  style={{ width: `${vehicleHpPct}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
