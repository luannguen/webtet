import type { DragonState, MasterPhase, MasterTimelineSnapshot, PhoenixState } from './types';

interface PhaseSpan {
  phase: MasterPhase;
  start: number;
  end: number;
  dragon: DragonState;
  phoenix: PhoenixState;
}

/**
 * Master 30-second "Long Phụng Sum Vầy" Choreography Timeline (Master Prompt §10)
 * 0–3s Awakening | 3–8s Dragon Rising | 8–13s Phoenix Dance | 13–17s Harmony
 * 17–22s Reunion | 22–25s Blessing | 25–30s Return -> seamless 30s loop
 */
const MASTER_PHASES: readonly PhaseSpan[] = [
  { phase: 'awakening', start: 0, end: 3, dragon: 'EmergingFromCloud', phoenix: 'Awakening' },
  { phase: 'dragon-rising', start: 3, end: 8, dragon: 'Rising', phoenix: 'WingOpening' },
  { phase: 'phoenix-dance', start: 8, end: 13, dragon: 'SerpentineFlight', phoenix: 'FeatherDance' },
  { phase: 'harmony', start: 13, end: 17, dragon: 'CirclingDrum', phoenix: 'Gliding' },
  { phase: 'reunion', start: 17, end: 22, dragon: 'ReunionDance', phoenix: 'ReunionDance' },
  { phase: 'blessing', start: 22, end: 25, dragon: 'Blessing', phoenix: 'Blessing' },
  { phase: 'return', start: 25, end: 30, dragon: 'Returning', phoenix: 'Returning' },
];

function smoothBell(t: number, center: number, halfWidth: number): number {
  const d = Math.abs(t - center) / halfWidth;
  if (d >= 1) return 0;
  const x = 1 - d * d;
  return x * x;
}

export class TimelineController {
  private cycleDuration: number;
  private currentTime = 0;

  constructor(cycleDuration = 30) {
    this.cycleDuration = Math.max(10, cycleDuration);
  }

  public advance(dtSec: number): MasterTimelineSnapshot {
    this.currentTime = (this.currentTime + dtSec) % this.cycleDuration;
    if (this.currentTime < 0) this.currentTime += this.cycleDuration;
    return this.evaluate(this.currentTime);
  }

  public seek(seconds: number): MasterTimelineSnapshot {
    this.currentTime = ((seconds % this.cycleDuration) + this.cycleDuration) % this.cycleDuration;
    return this.evaluate(this.currentTime);
  }

  public getTime(): number {
    return this.currentTime;
  }

  public evaluate(timeSec: number): MasterTimelineSnapshot {
    const scaledTime = ((timeSec % this.cycleDuration) / this.cycleDuration) * 30;
    let active = MASTER_PHASES[0];
    for (const span of MASTER_PHASES) {
      if (scaledTime >= span.start && scaledTime < span.end) {
        active = span;
        break;
      }
    }

    const spanLen = Math.max(0.001, active.end - active.start);
    const phaseProgress = Math.min(1, Math.max(0, (scaledTime - active.start) / spanLen));

    const reunionIntensity = smoothBell(scaledTime, 19.8, 3.8);
    const blessingIntensity = smoothBell(scaledTime, 23.5, 2.4);
    const windGust =
      0.22 * smoothBell(scaledTime, 10.5, 3.0) +
      0.55 * reunionIntensity +
      0.35 * blessingIntensity;

    return {
      cycleTime: scaledTime,
      normalized: scaledTime / 30,
      phase: active.phase,
      phaseProgress,
      dragonState: active.dragon,
      phoenixState: active.phoenix,
      reunionIntensity,
      blessingIntensity,
      windGust: Math.min(1, windGust),
    };
  }
}
