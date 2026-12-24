/**
 * StandingWavesScreenSummaryContent.ts
 *
 * The accessible screen summary for the Standing Waves screen.
 *
 * The live paragraph answers the question the screen poses: is the pipe resonating,
 * and on what. Off resonance it says so explicitly — "very little standing wave
 * forms" — because the visual difference between a full-height wave and a sliver is
 * the whole feedback loop of the frequency slider, and a description that only ever
 * named the frequency would hide it. It follows the same `resonanceStateProperty` as the
 * badge, so a pipe that is still filling, dying away or silent is not called full.
 *
 * During an automatic sweep a sentence in front says so, since the frequency in
 * the rest of the paragraph is then changing on its own.
 *
 * With density shading on, a second sentence says where the density swings: at the
 * displacement nodes, not the antinodes — the place a learner least expects it.
 */
import { DerivedProperty, type TReadOnlyProperty } from "scenerystack/axon";
import { StringUtils } from "scenerystack/phetcommon";
import { ScreenSummaryContent } from "scenerystack/sim";
import { ResonanceState } from "../../common/model/PipeModalModel.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { StandingWavesModel } from "../model/StandingWavesModel.js";

export class StandingWavesScreenSummaryContent extends ScreenSummaryContent {
  private readonly currentDetailsProperty: TReadOnlyProperty<string>;

  public constructor(model: StandingWavesModel) {
    const a11y = StringManager.getInstance().getStandingWavesA11yStrings();
    const details = a11y.currentDetails;
    const pipe = model.pipe;

    const currentDetailsProperty = new DerivedProperty(
      [
        pipe.resonanceStateProperty,
        pipe.nearestHarmonicProperty,
        pipe.driveFrequencyProperty,
        pipe.isSweepingProperty,
        model.showDensityProperty,
        details.atResonanceStringProperty,
        details.offResonanceStringProperty,
        details.buildingUpStringProperty,
        details.ringingDownStringProperty,
        details.silentStringProperty,
        details.sweepingStringProperty,
        details.densityStringProperty,
      ],
      (
        resonanceState: ResonanceState,
        harmonic: number,
        frequency: number,
        isSweeping: boolean,
        showDensity: boolean,
        atPattern: string,
        offPattern: string,
        buildingPattern: string,
        ringingDown: string,
        silent: string,
        sweeping: string,
        density: string,
      ) => {
        const hertz = StringUtils.toFixedLTR(frequency, 0);
        const patterns: Record<ResonanceState, string> = {
          [ResonanceState.OFF_RESONANCE]: offPattern,
          [ResonanceState.BUILDING_UP]: buildingPattern,
          [ResonanceState.AT_RESONANCE]: atPattern,
          [ResonanceState.RINGING_DOWN]: ringingDown,
          [ResonanceState.SILENT]: silent,
        };
        const state = StringUtils.fillIn(patterns[resonanceState], { harmonic: `${harmonic}`, frequency: hertz });
        const sweepState = isSweeping ? `${sweeping} ${state}` : state;
        return showDensity ? `${sweepState} ${density}` : sweepState;
      },
    );

    super({
      playAreaContent: a11y.screenSummary.playAreaStringProperty,
      controlAreaContent: a11y.screenSummary.controlAreaStringProperty,
      currentDetailsContent: currentDetailsProperty,
      interactionHintContent: a11y.screenSummary.interactionHintStringProperty,
    });

    this.currentDetailsProperty = currentDetailsProperty;
  }

  public override dispose(): void {
    this.currentDetailsProperty.dispose();
    super.dispose();
  }
}
