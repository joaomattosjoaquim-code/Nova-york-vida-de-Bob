import { Club, Difficulty, FormationId, MatchModeType, Mentality, Player } from '../types/game';
import { FORMATION_SLOTS } from '../data/leagues';
import { sound } from './sound';

export const PITCH_W = 1200;
export const PITCH_H = 760;
export const GOAL_Y_MIN = 310;
export const GOAL_Y_MAX = 450;
export const GOAL_HEIGHT = 140;

export interface SimPlayer {
  id: string;
  name: string;
  shirt: number;
  pos: Player['pos'];
  ovr: number;
  pac: number;
  sho: number;
  pas: number;
  dri: number;
  def: number;
  team: 'home' | 'away';
  slotIdx: number;
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  dirX: number;
  dirY: number;
  stamina: number; // 0..100
  tackleCd: number; // >0 while tackling or stunned
  tacklingTimer: number;
  skillTimer: number;
  diveTimer: number;
  diveDirY: number;
  isUserCareerPlayer?: boolean;
  skinTone: string;
  hairColor: string;
}

export interface Ball {
  x: number;
  y: number;
  z: number; // height
  vx: number;
  vy: number;
  vz: number;
  spin: number;
  ownerId: string | null;
  lastTouchTeam: 'home' | 'away' | null;
  lastTouchName: string | null;
  lastPasserName: string | null;
  pickupCd: number;
  trail: { x: number; y: number; z: number }[];
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface InputState {
  moveX: number;
  moveY: number;
  sprint: boolean;
  passQueued: boolean;
  throughQueued: boolean;
  shootHeld: boolean;
  shootReleasedPower: number | null; // 0..1
  skillQueued: boolean;
  callPassQueued: boolean;
}

export interface MatchEngineConfig {
  homeClub: Club;
  awayClub: Club;
  homeSquad: Player[];
  awaySquad: Player[];
  homeFormation: FormationId;
  awayFormation: FormationId;
  userSide: 'home' | 'away';
  difficulty: Difficulty;
  matchMode: MatchModeType;
  playerLockedId?: string; // For Carreira Jogador
  halfDurationSec?: number; // Default 75s per half (~2.5 min total)
  homeMentality?: Mentality;
  awayMentality?: Mentality;
}

export interface MatchHUDState {
  minute: number;
  half: 1 | 2;
  hs: number;
  as: number;
  homePossession: number;
  homeShots: number;
  awayShots: number;
  homeShotsOnTarget: number;
  awayShotsOnTarget: number;
  commentary: string;
  goalBanner: { team: 'home' | 'away'; scorer: string; minute: number; clubName: string; color: string } | null;
  phase: 'playing' | 'halftime' | 'goal_celebration' | 'fulltime' | 'moment_intro' | 'fast_sim';
  shotCharge: number; // 0..1
  controlledName: string;
  controlledOvr: number;
  controlledStamina: number;
  isAttacking: boolean;
  scorers: { name: string; minute: number; team: 'home' | 'away' }[];
  playerCareerStats: {
    goals: number;
    assists: number;
    shots: number;
    passesCompleted: number;
    tackles: number;
    rating: number;
  };
  activeMomentLabel?: string;
}

const SKIN_TONES = ['#F5CBA7', '#E0AC69', '#C68642', '#8D5524', '#F8D9C0'];
const HAIR_COLORS = ['#18181B', '#3E2723', '#6D4C41', '#D4AC0D', '#111111'];

export class MatchEngine {
  public config: MatchEngineConfig;
  public players: SimPlayer[] = [];
  public ball: Ball;
  public particles: Particle[] = [];
  public camX = PITCH_W / 2;
  public camY = PITCH_H / 2;
  public controlledId: string = '';

  public elapsedSec = 0;
  public halfDurationSec: number;
  public half: 1 | 2 = 1;
  public hs = 0;
  public as = 0;
  public homePossTicks = 1;
  public awayPossTicks = 1;
  public homeShots = 0;
  public awayShots = 0;
  public homeShotsOnTarget = 0;
  public awayShotsOnTarget = 0;
  public scorers: { name: string; minute: number; team: 'home' | 'away' }[] = [];

  public phase: MatchHUDState['phase'] = 'playing';
  public commentary = 'Bola rolando no estádio lotado!';
  public goalBanner: MatchHUDState['goalBanner'] = null;
  public goalTimer = 0;
  public netRippleLeft = 0;
  public netRippleRight = 0;
  public callPassTimer = 0;

  public homeMentality: Mentality = 'balanced';
  public awayMentality: Mentality = 'balanced';

  public shotCharge = 0;
  private wasShootHeld = false;

  // For 'moments' mode
  public momentTimer = 0;
  public simMinuteFloat = 0;
  public nextMomentMinute = 14;
  public activeMomentLabel = '';

  // Player Career tracking
  public careerStats = {
    goals: 0,
    assists: 0,
    shots: 0,
    passesCompleted: 0,
    tackles: 0,
    rating: 6.5,
  };

  private aiDecisionTimer = 0;
  private aiShootHold = 0;

  constructor(config: MatchEngineConfig) {
    this.config = config;
    this.halfDurationSec = config.halfDurationSec ?? 70;
    this.homeMentality = config.homeMentality ?? 'balanced';
    this.awayMentality = config.awayMentality ?? 'balanced';

    this.ball = {
      x: PITCH_W / 2,
      y: PITCH_H / 2,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      spin: 0,
      ownerId: null,
      lastTouchTeam: null,
      lastTouchName: null,
      lastPasserName: null,
      pickupCd: 0,
      trail: [],
    };

    this.spawnTeams();
    this.resetKickoff('home');

    if (config.matchMode === 'moments') {
      this.phase = 'fast_sim';
      this.commentary = 'Simulação tática iniciada — prepare-se para os momentos decisivos!';
    } else {
      sound.whistle('kickoff');
    }
  }

  private spawnTeams() {
    this.players = [];
    const buildSide = (side: 'home' | 'away', squad: Player[], formation: FormationId) => {
      const slots = FORMATION_SLOTS[formation];
      for (let i = 0; i < 11; i++) {
        const slot = slots[i];
        const p = squad[i] || squad[0];
        const hx = side === 'home' ? slot.x * PITCH_W : (1 - slot.x) * PITCH_W;
        const hy = side === 'home' ? slot.y * PITCH_H : (1 - slot.y) * PITCH_H;
        const simP: SimPlayer = {
          id: `${side}_${p.id}_${i}`,
          name: p.name,
          shirt: p.shirt || i + 1,
          pos: slot.pos,
          ovr: p.ovr,
          pac: p.attrs.pac,
          sho: p.attrs.sho,
          pas: p.attrs.pas,
          dri: p.attrs.dri,
          def: p.attrs.def,
          team: side,
          slotIdx: i,
          homeX: hx,
          homeY: hy,
          x: hx,
          y: hy,
          vx: 0,
          vy: 0,
          dirX: side === 'home' ? 1 : -1,
          dirY: 0,
          stamina: 100,
          tackleCd: 0,
          tacklingTimer: 0,
          skillTimer: 0,
          diveTimer: 0,
          diveDirY: 0,
          isUserCareerPlayer: this.config.playerLockedId === p.id,
          skinTone: SKIN_TONES[(i * 7 + p.name.length) % SKIN_TONES.length],
          hairColor: HAIR_COLORS[(i * 3 + p.name.length) % HAIR_COLORS.length],
        };
        this.players.push(simP);
      }
    };

    buildSide('home', this.config.homeSquad, this.config.homeFormation);
    buildSide('away', this.config.awaySquad, this.config.awayFormation);

    this.selectInitialControlled();
  }

  private selectInitialControlled() {
    if (this.config.playerLockedId) {
      const locked = this.players.find((p) => p.isUserCareerPlayer);
      if (locked) {
        this.controlledId = locked.id;
        return;
      }
    }
    const userPlayers = this.players.filter((p) => p.team === this.config.userSide && p.pos !== 'GOL');
    const striker = userPlayers[userPlayers.length - 2] || userPlayers[0];
    this.controlledId = striker.id;
  }

  public resetKickoff(kickoffTeam: 'home' | 'away') {
    this.ball.x = PITCH_W / 2;
    this.ball.y = PITCH_H / 2;
    this.ball.z = 0;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.vz = 0;
    this.ball.spin = 0;
    this.ball.ownerId = null;
    this.ball.trail = [];
    this.ball.pickupCd = 0.25;

    for (const p of this.players) {
      p.vx = 0;
      p.vy = 0;
      p.tackleCd = 0;
      p.tacklingTimer = 0;
      p.skillTimer = 0;
      p.diveTimer = 0;
      // Pull into own half
      if (p.team === 'home') {
        p.x = Math.min(PITCH_W * 0.47, p.homeX);
        p.y = p.homeY;
        p.dirX = 1;
        p.dirY = 0;
      } else {
        p.x = Math.max(PITCH_W * 0.53, p.homeX);
        p.y = p.homeY;
        p.dirX = -1;
        p.dirY = 0;
      }
    }

    // Place kickoff taker at center
    const takers = this.players.filter((p) => p.team === kickoffTeam && p.pos !== 'GOL');
    const taker = takers.sort((a, b) => Math.abs(a.x - PITCH_W / 2) - Math.abs(b.x - PITCH_W / 2))[0];
    if (taker) {
      taker.x = PITCH_W / 2 + (kickoffTeam === 'home' ? -18 : 18);
      taker.y = PITCH_H / 2;
      if (kickoffTeam === this.config.userSide && !this.config.playerLockedId) {
        this.controlledId = taker.id;
      }
    }
  }

  public startSecondHalf() {
    this.half = 2;
    this.elapsedSec = 0;
    this.phase = 'playing';
    this.commentary = 'Começa o segundo tempo!';
    this.resetKickoff('away');
    sound.whistle('kickoff');
  }

  public setMentality(side: 'home' | 'away', m: Mentality) {
    if (side === 'home') this.homeMentality = m;
    else this.awayMentality = m;
  }

  public getMinute(): number {
    if (this.config.matchMode === 'moments') {
      return Math.min(90, Math.floor(this.simMinuteFloat));
    }
    const frac = Math.min(1, this.elapsedSec / this.halfDurationSec);
    return this.half === 1 ? Math.max(1, Math.floor(frac * 45)) : Math.min(90, 45 + Math.floor(frac * 45));
  }

  public getControlledPlayer(): SimPlayer | undefined {
    return this.players.find((p) => p.id === this.controlledId);
  }

  private triggerKeyMoment() {
    const userSide = this.config.userSide;
    const isAttack = Math.random() < 0.62;
    this.phase = 'playing';
    this.momentTimer = 11.5; // 11.5s intense playable sequence

    const min = this.getMinute();
    if (isAttack) {
      this.activeMomentLabel = min > 75 ? 'PRESSÃO FINAL — CHANCE DE GOL!' : 'CONTRA-ATAQUE PERIGOSO!';
      this.commentary = `${min}' — Momento decisivo no ataque! Finalize!`;
    } else {
      this.activeMomentLabel = 'PERIGO NA ÁREA — DEFENDA!';
      this.commentary = `${min}' — Adversário chega com perigo! Desarme ou bloqueie!`;
    }

    // Position players cleanly for an exciting moment
    const attackSide = isAttack ? userSide : userSide === 'home' ? 'away' : 'home';
    const atkDir = attackSide === 'home' ? 1 : -1;
    const midX = attackSide === 'home' ? PITCH_W * 0.66 : PITCH_W * 0.34;

    for (const p of this.players) {
      p.vx = 0;
      p.vy = 0;
      p.tackleCd = 0;
      if (p.pos === 'GOL') {
        p.x = p.team === 'home' ? 42 : PITCH_W - 42;
        p.y = PITCH_H / 2;
      } else if (p.team === attackSide) {
        p.x = Math.max(120, Math.min(PITCH_W - 120, midX + (p.homeX - PITCH_W * 0.5) * 0.55));
        p.y = p.homeY;
        p.dirX = atkDir;
      } else {
        p.x = Math.max(110, Math.min(PITCH_W - 110, midX + atkDir * 145 + (p.homeX - PITCH_W * 0.5) * 0.35));
        p.y = p.homeY;
        p.dirX = -atkDir;
      }
    }

    // Give ball to attacking forward/midfielder
    const atkCandidates = this.players.filter((p) => p.team === attackSide && p.pos !== 'GOL');
    const carrier =
      atkCandidates.find((p) => p.isUserCareerPlayer) ||
      atkCandidates.sort((a, b) => Math.abs(a.y - PITCH_H / 2) - Math.abs(b.y - PITCH_H / 2))[0];

    carrier.x = midX;
    carrier.y = PITCH_H / 2 + (Math.random() - 0.5) * 140;
    this.ball.x = carrier.x + atkDir * 16;
    this.ball.y = carrier.y;
    this.ball.z = 0;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.vz = 0;
    this.ball.ownerId = carrier.id;
    this.ball.lastTouchTeam = attackSide;
    this.ball.lastTouchName = carrier.name;

    if (!this.config.playerLockedId) {
      if (isAttack) {
        this.controlledId = carrier.id;
      } else {
        const userDefs = this.players
          .filter((p) => p.team === userSide && p.pos !== 'GOL')
          .sort((a, b) => Math.hypot(a.x - this.ball.x, a.y - this.ball.y) - Math.hypot(b.x - this.ball.x, b.y - this.ball.y));
        if (userDefs[0]) this.controlledId = userDefs[0].id;
      }
    }
    this.camX = this.ball.x;
    this.camY = this.ball.y;
    sound.whistle('short');
  }

  public update(dt: number, input: InputState) {
    const clampedDt = Math.min(0.05, dt);

    // Update net ripples & particles
    this.netRippleLeft = Math.max(0, this.netRippleLeft - clampedDt * 2.2);
    this.netRippleRight = Math.max(0, this.netRippleRight - clampedDt * 2.2);
    this.callPassTimer = Math.max(0, this.callPassTimer - clampedDt);
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * clampedDt;
      pt.y += pt.vy * clampedDt;
      pt.vx *= 0.92;
      pt.vy *= 0.92;
      pt.life -= clampedDt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }

    if (this.phase === 'halftime' || this.phase === 'fulltime') return;

    if (this.phase === 'goal_celebration') {
      this.goalTimer -= clampedDt;
      this.updateBallPhysics(clampedDt);
      if (this.goalTimer <= 0) {
        this.goalBanner = null;
        if (this.config.matchMode === 'moments') {
          this.phase = 'fast_sim';
        } else {
          this.phase = 'playing';
          const concededTeam = this.ball.x > PITCH_W / 2 ? 'away' : 'home';
          this.resetKickoff(concededTeam);
          sound.whistle('short');
        }
      }
      return;
    }

    // Fast Simulation mode between key moments
    if (this.phase === 'fast_sim') {
      this.simMinuteFloat += clampedDt * 6.8;
      // Subtle AI midfield drift for radar
      this.ball.x = PITCH_W * 0.5 + Math.sin(this.simMinuteFloat * 0.7) * 260;
      this.ball.y = PITCH_H * 0.5 + Math.cos(this.simMinuteFloat * 1.1) * 140;
      this.camX += (this.ball.x - this.camX) * 4 * clampedDt;
      this.camY += (this.ball.y - this.camY) * 4 * clampedDt;

      // Occasional background goal when not in key moment (low probability)
      if (Math.random() < clampedDt * 0.085) {
        const diff = (this.config.homeClub.ovr - this.config.awayClub.ovr) / 100;
        const homeScores = Math.random() < 0.52 + diff * 0.4;
        if (homeScores) {
          this.hs++;
          this.homeShots++;
          this.homeShotsOnTarget++;
          const atk = this.players.filter((p) => p.team === 'home' && p.pos !== 'GOL');
          const sc = atk[Math.floor(Math.random() * atk.length)];
          this.scorers.push({ name: sc?.name || 'Atacante', minute: this.getMinute(), team: 'home' });
          this.commentary = `${this.getMinute()}' — GOL do ${this.config.homeClub.name}! (${sc?.name})`;
        } else {
          this.as++;
          this.awayShots++;
          this.awayShotsOnTarget++;
          const atk = this.players.filter((p) => p.team === 'away' && p.pos !== 'GOL');
          const sc = atk[Math.floor(Math.random() * atk.length)];
          this.scorers.push({ name: sc?.name || 'Atacante', minute: this.getMinute(), team: 'away' });
          this.commentary = `${this.getMinute()}' — GOL do ${this.config.awayClub.name}! (${sc?.name})`;
        }
      }

      if (this.simMinuteFloat >= this.nextMomentMinute && this.simMinuteFloat < 87) {
        this.nextMomentMinute = this.simMinuteFloat + 14 + Math.random() * 10;
        this.triggerKeyMoment();
        return;
      }

      if (this.simMinuteFloat >= 90) {
        this.phase = 'fulltime';
        this.commentary = 'Fim de jogo!';
        sound.whistle('fulltime');
      }
      return;
    }

    // Active Real-Time Play!
    if (this.config.matchMode === 'moments') {
      this.momentTimer -= clampedDt;
      this.simMinuteFloat += clampedDt * 0.45;
      if (this.momentTimer <= 0) {
        this.phase = 'fast_sim';
        this.commentary = 'Lance encerrado. Voltando à simulação tática...';
        return;
      }
    } else {
      this.elapsedSec += clampedDt;
      if (this.half === 1 && this.elapsedSec >= this.halfDurationSec) {
        this.phase = 'halftime';
        this.commentary = 'Fim do 1º tempo!';
        sound.whistle('short');
        return;
      }
      if (this.half === 2 && this.elapsedSec >= this.halfDurationSec) {
        this.phase = 'fulltime';
        this.commentary = 'Apita o árbitro! Fim de jogo!';
        sound.whistle('fulltime');
        return;
      }
    }

    // Possession tracking
    if (this.ball.ownerId) {
      const owner = this.players.find((p) => p.id === this.ball.ownerId);
      if (owner?.team === 'home') this.homePossTicks++;
      else if (owner?.team === 'away') this.awayPossTicks++;
    } else if (this.ball.lastTouchTeam === 'home') {
      this.homePossTicks++;
    } else if (this.ball.lastTouchTeam === 'away') {
      this.awayPossTicks++;
    }

    this.handleUserInput(clampedDt, input);
    this.updateAI(clampedDt);
    this.updatePlayersPhysics(clampedDt);
    this.updateBallPhysics(clampedDt);
    this.checkGoalsAndBounds();

    // Smooth broadcast camera following ball with slight lead
    const targetCamX = Math.max(260, Math.min(PITCH_W - 260, this.ball.x + this.ball.vx * 0.14));
    const targetCamY = Math.max(180, Math.min(PITCH_H - 180, this.ball.y + this.ball.vy * 0.14));
    this.camX += (targetCamX - this.camX) * Math.min(1, clampedDt * 5.8);
    this.camY += (targetCamY - this.camY) * Math.min(1, clampedDt * 5.8);
  }

  private handleUserInput(dt: number, input: InputState) {
    const ctrl = this.getControlledPlayer();
    if (!ctrl) return;

    const hasBall = this.ball.ownerId === ctrl.id;

    // Movement
    const mag = Math.hypot(input.moveX, input.moveY);
    const paceFactor = 0.85 + (ctrl.pac / 100) * 0.42;
    const isSprinting = input.sprint && ctrl.stamina > 8;
    const sprintMult = isSprinting ? 1.36 : 1.0;
    const dribblePenalty = hasBall ? 0.93 : 1.0;
    const skillBoost = ctrl.skillTimer > 0 ? 1.38 : 1.0;
    const maxSpeed = 205 * paceFactor * sprintMult * dribblePenalty * skillBoost;

    if (ctrl.tacklingTimer <= 0 && ctrl.tackleCd <= 0.15) {
      if (mag > 0.08) {
        const nx = input.moveX / mag;
        const ny = input.moveY / mag;
        ctrl.vx = nx * maxSpeed * Math.min(1, mag);
        ctrl.vy = ny * maxSpeed * Math.min(1, mag);
        ctrl.dirX = nx;
        ctrl.dirY = ny;
        if (isSprinting) ctrl.stamina = Math.max(0, ctrl.stamina - dt * 15);
      } else {
        ctrl.vx *= 0.72;
        ctrl.vy *= 0.72;
        ctrl.stamina = Math.min(100, ctrl.stamina + dt * 9);
      }
    }

    // Skill move burst
    if (input.skillQueued && hasBall && ctrl.skillTimer <= 0) {
      ctrl.skillTimer = 0.28;
      ctrl.stamina = Math.max(0, ctrl.stamina - 6);
      this.spawnDust(ctrl.x, ctrl.y, '#00E676', 6);
      sound.click();
    }

    // Call for pass in Player Career
    if (input.callPassQueued && this.config.playerLockedId && !hasBall) {
      this.callPassTimer = 0.8;
      const owner = this.players.find((p) => p.id === this.ball.ownerId);
      if (owner && owner.team === ctrl.team) {
        this.executePass(owner, ctrl, false);
      }
    }

    // Pass / Switch Player
    if (input.passQueued) {
      if (hasBall) {
        this.executeDirectionalPass(ctrl, input.moveX, input.moveY, false);
      } else if (!this.config.playerLockedId) {
        this.switchToNearestUserPlayer();
      }
    }

    // Through ball
    if (input.throughQueued && hasBall) {
      this.executeDirectionalPass(ctrl, input.moveX, input.moveY, true);
    }

    // Shot charge / Tackle
    if (hasBall) {
      if (input.shootHeld) {
        this.shotCharge = Math.min(1, this.shotCharge + dt * 1.45);
        this.wasShootHeld = true;
      } else if (this.wasShootHeld || input.shootReleasedPower !== null) {
        const power = input.shootReleasedPower ?? this.shotCharge;
        this.executeShot(ctrl, Math.max(0.25, power), input.moveY);
        this.shotCharge = 0;
        this.wasShootHeld = false;
      }
    } else {
      this.shotCharge = 0;
      this.wasShootHeld = false;
      if ((input.shootHeld || input.shootReleasedPower !== null) && ctrl.tackleCd <= 0) {
        this.executeTackle(ctrl);
      }
    }
  }

  private switchToNearestUserPlayer() {
    const candidates = this.players.filter((p) => p.team === this.config.userSide && p.pos !== 'GOL' && p.id !== this.controlledId);
    let best: SimPlayer | null = null;
    let bestScore = Infinity;
    for (const c of candidates) {
      const dist = Math.hypot(c.x - this.ball.x, c.y - this.ball.y);
      if (dist < bestScore) {
        bestScore = dist;
        best = c;
      }
    }
    if (best) {
      this.controlledId = best.id;
      sound.click();
    }
  }

  private executeDirectionalPass(passer: SimPlayer, aimX: number, aimY: number, isThrough: boolean) {
    const mates = this.players.filter((p) => p.team === passer.team && p.id !== passer.id);
    const hasAim = Math.hypot(aimX, aimY) > 0.2;
    const ax = hasAim ? aimX : passer.dirX;
    const ay = hasAim ? aimY : passer.dirY;
    const alen = Math.hypot(ax, ay) || 1;
    const nax = ax / alen;
    const nay = ay / alen;

    let bestMate: SimPlayer | null = null;
    let bestScore = -Infinity;

    for (const m of mates) {
      const dx = m.x - passer.x;
      const dy = m.y - passer.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 20 || dist > 620) continue;
      const dot = (dx / dist) * nax + (dy / dist) * nay;
      // Favor forward direction in through balls
      const forwardBonus = isThrough ? ((m.team === 'home' ? dx : -dx) > 0 ? 0.35 : -0.3) : 0;
      const score = dot * 2.2 - dist / 520 + forwardBonus;
      if (score > bestScore) {
        bestScore = score;
        bestMate = m;
      }
    }

    if (bestMate) {
      this.executePass(passer, bestMate, isThrough);
    } else {
      // Clear forward
      this.ball.ownerId = null;
      this.ball.pickupCd = 0.18;
      this.ball.vx = nax * 520;
      this.ball.vy = nay * 520;
      this.ball.vz = isThrough ? 120 : 20;
      sound.kick(0.45);
    }
  }

  private executePass(passer: SimPlayer, target: SimPlayer, isThrough: boolean) {
    const leadTime = isThrough ? 0.42 : 0.22;
    const atkDir = passer.team === 'home' ? 1 : -1;
    const tx = target.x + target.vx * leadTime + (isThrough ? atkDir * 68 : 0);
    const ty = target.y + target.vy * leadTime;

    const dx = tx - passer.x;
    const dy = ty - passer.y;
    const dist = Math.hypot(dx, dy) || 1;
    const speed = Math.min(680, Math.max(360, dist * 1.65 + (passer.pas - 65) * 2.5));

    this.ball.ownerId = null;
    this.ball.pickupCd = 0.16;
    this.ball.lastTouchTeam = passer.team;
    this.ball.lastPasserName = passer.name;
    this.ball.lastTouchName = passer.name;
    this.ball.vx = (dx / dist) * speed;
    this.ball.vy = (dy / dist) * speed;
    this.ball.vz = isThrough ? Math.min(180, dist * 0.25) : 14;
    this.ball.spin = 0;

    if (passer.isUserCareerPlayer) {
      this.careerStats.passesCompleted++;
      this.careerStats.rating = Math.min(10, Number((this.careerStats.rating + 0.08).toFixed(1)));
    }

    if (passer.team === this.config.userSide && !this.config.playerLockedId && target.pos !== 'GOL') {
      this.controlledId = target.id;
    }

    sound.kick(0.42);
  }

  private executeShot(shooter: SimPlayer, power: number, aimY: number) {
    const goalX = shooter.team === 'home' ? PITCH_W : 0;
    // Aim inside goal posts with subtle vertical steering
    const targetY = PITCH_H / 2 + aimY * 58 + (Math.random() - 0.5) * (100 - shooter.sho) * 0.45;
    const dx = goalX - shooter.x;
    const dy = targetY - shooter.y;
    const dist = Math.hypot(dx, dy) || 1;

    const baseSpeed = 540 + power * 430 + (shooter.sho - 70) * 3.2;
    this.ball.ownerId = null;
    this.ball.pickupCd = 0.22;
    this.ball.lastTouchTeam = shooter.team;
    this.ball.lastTouchName = shooter.name;
    this.ball.vx = (dx / dist) * baseSpeed;
    this.ball.vy = (dy / dist) * baseSpeed;
    this.ball.vz = 55 + power * 185;
    this.ball.spin = -aimY * 95;

    if (shooter.team === 'home') this.homeShots++;
    else this.awayShots++;

    if (shooter.isUserCareerPlayer) {
      this.careerStats.shots++;
    }

    this.spawnDust(this.ball.x, this.ball.y, '#FFFFFF', 8);
    sound.kick(0.7 + power * 0.3);
  }

  private executeTackle(p: SimPlayer) {
    const dx = this.ball.x - p.x;
    const dy = this.ball.y - p.y;
    const dist = Math.hypot(dx, dy) || 1;
    const dirX = dist < 120 ? dx / dist : p.dirX;
    const dirY = dist < 120 ? dy / dist : p.dirY;
    p.dirX = dirX;
    p.dirY = dirY;
    p.vx = dirX * 420;
    p.vy = dirY * 420;
    p.tacklingTimer = 0.26;
    p.tackleCd = 0.65;
    this.spawnDust(p.x, p.y, '#A7F3D0', 7);
    sound.kick(0.35);
  }

  private updateAI(dt: number) {
    this.aiDecisionTimer -= dt;
    const runAiDecision = this.aiDecisionTimer <= 0;
    if (runAiDecision) this.aiDecisionTimer = 0.22;

    const diffMult = this.config.difficulty === 'amador' ? 0.78 : this.config.difficulty === 'profissional' ? 0.96 : 1.12;
    const owner = this.ball.ownerId ? this.players.find((p) => p.id === this.ball.ownerId) : null;

    // Identify nearest defender per team to press the ball
    const findClosest = (side: 'home' | 'away') => {
      let best: SimPlayer | null = null;
      let bestD = Infinity;
      for (const p of this.players) {
        if (p.team !== side || p.pos === 'GOL' || p.id === this.controlledId) continue;
        const d = Math.hypot(p.x - this.ball.x, p.y - this.ball.y);
        if (d < bestD) {
          bestD = d;
          best = p;
        }
      }
      return best;
    };

    const homePresser = findClosest('home');
    const awayPresser = findClosest('away');

    for (const p of this.players) {
      if (p.id === this.controlledId) continue;

      if (p.tacklingTimer > 0) continue;

      // Goalkeeper AI
      if (p.pos === 'GOL') {
        const goalLineX = p.team === 'home' ? 32 : PITCH_W - 32;
        const ballApproaching =
          (p.team === 'home' && this.ball.vx < -140 && this.ball.x < 380) ||
          (p.team === 'away' && this.ball.vx > 140 && this.ball.x > PITCH_W - 380);

        if (this.ball.ownerId === p.id) {
          // GK distributes quickly to a teammate
          if (runAiDecision) {
            const mates = this.players.filter((m) => m.team === p.team && m.pos !== 'GOL');
            const open = mates[Math.floor(Math.random() * Math.min(5, mates.length))];
            if (open) this.executePass(p, open, false);
          }
          continue;
        }

        if (ballApproaching && p.diveTimer <= 0 && Math.abs(this.ball.x - goalLineX) < 155) {
          // Dive toward projected Y
          const timeToGoal = Math.abs((goalLineX - this.ball.x) / (this.ball.vx || 1));
          const projY = Math.max(GOAL_Y_MIN + 10, Math.min(GOAL_Y_MAX - 10, this.ball.y + this.ball.vy * timeToGoal));
          p.diveDirY = Math.sign(projY - p.y);
          p.diveTimer = 0.42;
          p.vy = p.diveDirY * (240 + (p.ovr - 70) * 4) * (p.team === this.config.userSide ? 1 : diffMult);
        } else if (p.diveTimer <= 0) {
          const targetY = Math.max(GOAL_Y_MIN + 18, Math.min(GOAL_Y_MAX - 18, this.ball.y * 0.55 + (PITCH_H / 2) * 0.45));
          const targetX = p.team === 'home' ? Math.min(72, Math.max(26, 26 + this.ball.x * 0.08)) : Math.max(PITCH_W - 72, Math.min(PITCH_W - 26, PITCH_W - 26 - (PITCH_W - this.ball.x) * 0.08));
          const dx = targetX - p.x;
          const dy = targetY - p.y;
          p.vx = dx * 3.5;
          p.vy = dy * 4.5;
          p.dirX = p.team === 'home' ? 1 : -1;
        }
        continue;
      }

      const isBallCarrier = this.ball.ownerId === p.id;
      const myTeamHasBall = owner?.team === p.team;
      const atkDir = p.team === 'home' ? 1 : -1;
      const goalX = p.team === 'home' ? PITCH_W : 0;

      // AI Ball Carrier Behavior
      if (isBallCarrier) {
        const distToGoal = Math.hypot(goalX - p.x, PITCH_H / 2 - p.y);

        // Shoot if in good range!
        if (runAiDecision && distToGoal < 290 && Math.random() < (distToGoal < 190 ? 0.58 : 0.25)) {
          const aimY = (Math.random() - 0.5) * 1.3;
          this.executeShot(p, 0.55 + Math.random() * 0.3, aimY);
          continue;
        }

        // Check if pressured closely -> pass to open teammate
        const nearestOpp = this.players
          .filter((o) => o.team !== p.team)
          .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];

        const underPressure = nearestOpp && Math.hypot(nearestOpp.x - p.x, nearestOpp.y - p.y) < 75;

        if (runAiDecision && (underPressure || Math.random() < 0.22)) {
          const forwardMates = this.players.filter(
            (m) => m.team === p.team && m.id !== p.id && m.pos !== 'GOL' && (m.x - p.x) * atkDir > -30
          );
          if (forwardMates.length > 0) {
            const target =
              forwardMates.find((m) => m.isUserCareerPlayer && this.callPassTimer > 0) ||
              forwardMates[Math.floor(Math.random() * forwardMates.length)];
            this.executePass(p, target, Math.random() < 0.28);
            continue;
          }
        }

        // Dribble toward goal
        const targetY = PITCH_H / 2 + Math.sin(this.elapsedSec * 1.3 + p.slotIdx) * 85;
        const dx = goalX - p.x;
        const dy = targetY - p.y;
        const d = Math.hypot(dx, dy) || 1;
        const spd = (175 + p.pac * 0.7) * (p.team === this.config.userSide ? 1 : diffMult);
        p.vx = (dx / d) * spd;
        p.vy = (dy / d) * spd;
        p.dirX = dx / d;
        p.dirY = dy / d;
        continue;
      }

      // Off-ball AI Positioning
      const mentality = p.team === 'home' ? this.homeMentality : this.awayMentality;
      const mentShift = mentality === 'attacking' ? 95 : mentality === 'defensive' ? -85 : 0;

      const isPresser = (p.team === 'home' ? homePresser : awayPresser)?.id === p.id;
      const shouldChaseBall =
        isPresser && (!myTeamHasBall || !this.ball.ownerId);

      let tx = p.homeX;
      let ty = p.homeY;

      if (shouldChaseBall) {
        tx = this.ball.x;
        ty = this.ball.y;
        // AI attempt tackle if close to opponent carrier
        if (
          owner &&
          owner.team !== p.team &&
          p.tackleCd <= 0 &&
          Math.hypot(owner.x - p.x, owner.y - p.y) < 38 &&
          Math.random() < 0.06 * diffMult
        ) {
          this.executeTackle(p);
        }
      } else {
        // Dynamic tactical shape shifting with ball position
        const ballShiftX = (this.ball.x - PITCH_W / 2) * 0.45;
        const ballShiftY = (this.ball.y - PITCH_H / 2) * 0.25;
        const atkPush = myTeamHasBall ? atkDir * 110 : -atkDir * 60;
        tx = Math.max(85, Math.min(PITCH_W - 85, p.homeX + ballShiftX + atkPush + atkDir * mentShift));
        ty = Math.max(55, Math.min(PITCH_H - 55, p.homeY + ballShiftY));

        // Strikers & wingers make forward runs when team has ball
        if (myTeamHasBall && (p.pos === 'ATA' || p.pos === 'PD' || p.pos === 'PE' || p.pos === 'MEI')) {
          tx = Math.max(90, Math.min(PITCH_W - 90, tx + atkDir * 95));
        }
      }

      const dx = tx - p.x;
      const dy = ty - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 8) {
        const spd = Math.min(220, (165 + p.pac * 0.65) * (shouldChaseBall ? 1.08 : 0.92));
        p.vx = (dx / dist) * spd;
        p.vy = (dy / dist) * spd;
        p.dirX = dx / dist;
        p.dirY = dy / dist;
      } else {
        p.vx *= 0.8;
        p.vy *= 0.8;
      }
    }
  }

  private updatePlayersPhysics(dt: number) {
    for (const p of this.players) {
      p.tackleCd = Math.max(0, p.tackleCd - dt);
      p.tacklingTimer = Math.max(0, p.tacklingTimer - dt);
      p.skillTimer = Math.max(0, p.skillTimer - dt);
      p.diveTimer = Math.max(0, p.diveTimer - dt);

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Keep inside pitch area
      p.x = Math.max(18, Math.min(PITCH_W - 18, p.x));
      p.y = Math.max(22, Math.min(PITCH_H - 22, p.y));

      // Check tackle steals on ball carrier
      if (p.tacklingTimer > 0 && this.ball.ownerId && this.ball.ownerId !== p.id) {
        const carrier = this.players.find((c) => c.id === this.ball.ownerId);
        if (carrier && carrier.team !== p.team && carrier.skillTimer <= 0) {
          const d = Math.hypot(carrier.x - p.x, carrier.y - p.y);
          if (d < 26) {
            carrier.tackleCd = 0.55;
            this.ball.ownerId = p.id;
            this.ball.lastTouchTeam = p.team;
            this.ball.lastTouchName = p.name;
            this.ball.pickupCd = 0.12;
            if (p.isUserCareerPlayer) {
              this.careerStats.tackles++;
              this.careerStats.rating = Math.min(10, Number((this.careerStats.rating + 0.25).toFixed(1)));
            }
            this.commentary = `Belo desarme de ${p.name}!`;
            sound.kick(0.45);
          }
        }
      }
    }

    // Soft separation between players so they don't stack
    for (let i = 0; i < this.players.length; i++) {
      for (let j = i + 1; j < this.players.length; j++) {
        const a = this.players[i];
        const b = this.players[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.1 && dist < 24) {
          const push = (24 - dist) * 0.35;
          const nx = dx / dist;
          const ny = dy / dist;
          a.x -= nx * push;
          a.y -= ny * push;
          b.x += nx * push;
          b.y += ny * push;
        }
      }
    }
  }

  private updateBallPhysics(dt: number) {
    this.ball.pickupCd = Math.max(0, this.ball.pickupCd - dt);

    if (this.ball.ownerId) {
      const owner = this.players.find((p) => p.id === this.ball.ownerId);
      if (owner) {
        this.ball.x = owner.x + owner.dirX * 14;
        this.ball.y = owner.y + owner.dirY * 14;
        this.ball.z = 0;
        this.ball.vx = owner.vx;
        this.ball.vy = owner.vy;
        this.ball.vz = 0;
        this.ball.trail = [];
        return;
      } else {
        this.ball.ownerId = null;
      }
    }

    // Free ball motion with height, gravity, and spin
    this.ball.trail.push({ x: this.ball.x, y: this.ball.y, z: this.ball.z });
    if (this.ball.trail.length > 10) this.ball.trail.shift();

    this.ball.vy += this.ball.spin * dt;
    this.ball.x += this.ball.vx * dt;
    this.ball.y += this.ball.vy * dt;
    this.ball.z += this.ball.vz * dt;

    if (this.ball.z > 0) {
      this.ball.vz -= 440 * dt; // Gravity
      if (this.ball.z <= 0) {
        this.ball.z = 0;
        if (Math.abs(this.ball.vz) > 45) {
          this.ball.vz = -this.ball.vz * 0.48; // Turf bounce
        } else {
          this.ball.vz = 0;
        }
      }
    }

    const friction = this.ball.z > 2 ? 0.992 : 0.968;
    const fStep = Math.pow(friction, dt * 60);
    this.ball.vx *= fStep;
    this.ball.vy *= fStep;
    this.ball.spin *= fStep;

    // Check pickup / goalkeeper save!
    if (this.ball.pickupCd <= 0 && this.ball.z < 28) {
      for (const p of this.players) {
        if (p.tackleCd > 0.25) continue;
        const reach = p.pos === 'GOL' ? (p.diveTimer > 0 ? 28 : 22) : 17;
        const dist = Math.hypot(p.x - this.ball.x, p.y - this.ball.y);
        if (dist < reach) {
          const ballSpeed = Math.hypot(this.ball.vx, this.ball.vy);

          // Goalkeeper save / parry!
          if (p.pos === 'GOL' && ballSpeed > 420 && Math.random() < 0.55) {
            this.ball.vx = (p.team === 'home' ? 1 : -1) * (160 + Math.random() * 140);
            this.ball.vy = (Math.random() - 0.5) * 260;
            this.ball.pickupCd = 0.22;
            this.ball.lastTouchTeam = p.team;
            this.ball.lastTouchName = p.name;
            this.commentary = `DEFESA ESPETACULAR de ${p.name}!`;
            sound.kick(0.6);
            return;
          }

          this.ball.ownerId = p.id;
          this.ball.lastTouchTeam = p.team;
          this.ball.lastTouchName = p.name;
          if (p.team === this.config.userSide && !this.config.playerLockedId && p.pos !== 'GOL') {
            this.controlledId = p.id;
          }
          return;
        }
      }
    }
  }

  private checkGoalsAndBounds() {
    if (this.phase !== 'playing') return;

    const inGoalMouthY = this.ball.y >= GOAL_Y_MIN && this.ball.y <= GOAL_Y_MAX;

    // Post collision
    const posts = [
      { x: 14, y: GOAL_Y_MIN },
      { x: 14, y: GOAL_Y_MAX },
      { x: PITCH_W - 14, y: GOAL_Y_MIN },
      { x: PITCH_W - 14, y: GOAL_Y_MAX },
    ];
    for (const post of posts) {
      if (Math.hypot(this.ball.x - post.x, this.ball.y - post.y) < 10) {
        this.ball.vx = -this.ball.vx * 0.72;
        this.ball.vy = (this.ball.y - post.y) * 18;
        this.commentary = 'NA TRAVE! Que susto!';
        sound.postHit();
        return;
      }
    }

    // Goal Right (Home scores!)
    if (this.ball.x >= PITCH_W - 10 && inGoalMouthY && this.ball.z < 52) {
      this.netRippleRight = 1;
      this.registerGoal('home');
      return;
    }

    // Goal Left (Away scores!)
    if (this.ball.x <= 10 && inGoalMouthY && this.ball.z < 52) {
      this.netRippleLeft = 1;
      this.registerGoal('away');
      return;
    }

    // Sidelines & Endlines -> smooth bounce/quick restart so play never stalls
    if (this.ball.y < 16) {
      this.ball.y = 16;
      this.ball.vy = Math.abs(this.ball.vy) * 0.55 + 40;
    } else if (this.ball.y > PITCH_H - 16) {
      this.ball.y = PITCH_H - 16;
      this.ball.vy = -Math.abs(this.ball.vy) * 0.55 - 40;
    }

    if (this.ball.x < 14 && !inGoalMouthY) {
      // Goal kick or corner bounce back to play smoothly
      this.ball.x = 18;
      this.ball.vx = Math.abs(this.ball.vx) * 0.5 + 80;
    } else if (this.ball.x > PITCH_W - 14 && !inGoalMouthY) {
      this.ball.x = PITCH_W - 18;
      this.ball.vx = -Math.abs(this.ball.vx) * 0.5 - 80;
    }
  }

  private registerGoal(scoringSide: 'home' | 'away') {
    if (scoringSide === 'home') {
      this.hs++;
      this.homeShotsOnTarget++;
    } else {
      this.as++;
      this.awayShotsOnTarget++;
    }

    const club = scoringSide === 'home' ? this.config.homeClub : this.config.awayClub;
    const scorerName =
      this.ball.lastTouchTeam === scoringSide && this.ball.lastTouchName
        ? this.ball.lastTouchName
        : this.players.find((p) => p.team === scoringSide && p.pos === 'ATA')?.name || 'Atacante';

    const min = this.getMinute();
    this.scorers.push({ name: scorerName, minute: min, team: scoringSide });

    // Player Career stats credit
    if (this.config.playerLockedId) {
      const careerP = this.players.find((p) => p.isUserCareerPlayer);
      if (careerP && careerP.team === scoringSide) {
        if (scorerName === careerP.name) {
          this.careerStats.goals++;
          this.careerStats.rating = Math.min(10, Number((this.careerStats.rating + 1.1).toFixed(1)));
        } else if (this.ball.lastPasserName === careerP.name) {
          this.careerStats.assists++;
          this.careerStats.rating = Math.min(10, Number((this.careerStats.rating + 0.7).toFixed(1)));
        }
      }
    }

    this.ball.ownerId = null;
    this.ball.vx *= 0.18;
    this.ball.vy *= 0.18;
    this.phase = 'goal_celebration';
    this.goalTimer = 2.6;
    this.goalBanner = {
      team: scoringSide,
      scorer: scorerName,
      minute: min,
      clubName: club.name,
      color: club.primary,
    };
    this.commentary = `GOOOOOL DO ${club.name.toUpperCase()}! ${scorerName} (${min}')`;
    this.spawnDust(this.ball.x, this.ball.y, '#00E676', 22);
    this.spawnDust(this.ball.x, this.ball.y, '#F5B700', 16);
    sound.crowdGoal();
    sound.whistle('short');
  }

  private spawnDust(x: number, y: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 160;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        color,
        size: 2.5 + Math.random() * 3.5,
      });
    }
  }

  public getHUDState(): MatchHUDState {
    const totalTicks = this.homePossTicks + this.awayPossTicks;
    const ctrl = this.getControlledPlayer();
    const owner = this.ball.ownerId ? this.players.find((p) => p.id === this.ball.ownerId) : null;
    return {
      minute: this.getMinute(),
      half: this.half,
      hs: this.hs,
      as: this.as,
      homePossession: Math.round((this.homePossTicks / totalTicks) * 100),
      homeShots: this.homeShots,
      awayShots: this.awayShots,
      homeShotsOnTarget: this.homeShotsOnTarget,
      awayShotsOnTarget: this.awayShotsOnTarget,
      commentary: this.commentary,
      goalBanner: this.goalBanner,
      phase: this.phase,
      shotCharge: this.shotCharge,
      controlledName: ctrl?.name || '',
      controlledOvr: ctrl?.ovr || 75,
      controlledStamina: Math.round(ctrl?.stamina ?? 100),
      isAttacking: owner ? owner.team === this.config.userSide : true,
      scorers: this.scorers,
      playerCareerStats: this.careerStats,
      activeMomentLabel: this.activeMomentLabel,
    };
  }
}
