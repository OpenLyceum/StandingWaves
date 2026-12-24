import { STEP_FORWARD_CYCLE_FRACTION, TIMER_OPTIONS } from "../../StandingWavesConstants.js";
/**
 * StandingWavesModel.ts
 *
 * The Standing Waves screen. Thin: the physics is the shared
 * {@link PipeModalModel}, which this composes rather than extends, and everything
 * added here is screen state — the clock, and whether the node markers and the
 * density shading show.
 */

import { BooleanProperty } from "scenerystack/axon";
import type { TModel } from "scenerystack/joist";
import { PipeModalModel } from "../../common/model/PipeModalModel.js";
import { TimeModel } from "../../common/TimeModel.js";
import { HARMONIC_TIME_SCALE, MAX_FRAME_DT_S } from "../../StandingWavesConstants.js";

export class StandingWavesModel implements TModel {
  public readonly timer = new TimeModel(TIMER_OPTIONS);

  /** The air column: mode ladder, drive, and the modal amplitudes. */
  public readonly pipe = new PipeModalModel();

  /** Whether node / antinode markers are drawn along the pipe. */
  public readonly showNodesProperty = new BooleanProperty(true);

  /** Whether the air in the bore is drawn as slabs tinted by their density. */
  public readonly showDensityProperty = new BooleanProperty(false);

  /**
   * @param dt - wall-clock seconds since the last frame
   */
  public step(dt: number): void {
    if (!this.timer.isPlayingProperty.value) {
      return;
    }
    const modelDt = this.toModelTime(dt);
    this.timer.advance(modelDt); // modelDt already carries the speed multiplier
    this.pipe.step(modelDt);
  }

  /** Advances a fixed fraction of the wave's cycle while paused, whatever the speed setting. */
  public stepForward(): void {
    const modelDt = STEP_FORWARD_CYCLE_FRACTION / this.pipe.oscillationFrequency;
    this.timer.advance(modelDt);
    this.pipe.step(modelDt);
  }

  public reset(): void {
    this.timer.reset();
    this.pipe.reset();
    this.showNodesProperty.reset();
    this.showDensityProperty.reset();
  }

  public dispose(): void {
    this.showDensityProperty.dispose();
    this.showNodesProperty.dispose();
    this.pipe.dispose();
    this.timer.dispose();
  }

  private toModelTime(dt: number): number {
    return Math.min(dt, MAX_FRAME_DT_S) * HARMONIC_TIME_SCALE * this.timer.speedMultiplier;
  }
}
