/**
 * The step button must make a change the eye can follow — 1/24 of a cycle, or 2% of
 * the pipe — and the same change whichever playback speed is selected.
 */
import { TimeSpeed } from "scenerystack/scenery-phet";
import { describe, expect, it } from "vitest";
import { InstrumentsModel } from "../src/instruments/model/InstrumentsModel.js";
import { PhaseModel } from "../src/phase-relationships/model/PhaseModel.js";
import { ReflectionModel } from "../src/reflection/model/ReflectionModel.js";
import { StandingWavesModel } from "../src/standing-waves/model/StandingWavesModel.js";

describe.each([TimeSpeed.NORMAL, TimeSpeed.SLOW])("step forward at $name speed", (speed) => {
  it("takes 24 steps per cycle on Standing Waves, at any harmonic, driven or ringing", () => {
    const model = new StandingWavesModel();
    model.timer.timeSpeedProperty.value = speed;
    for (const harmonic of [1, 5]) {
      model.pipe.jumpToHarmonic(harmonic);
      model.stepForward();
      expect(model.pipe.drivePhaseProperty.value).toBeCloseTo((2 * Math.PI) / 24, 10);
    }
    // Ringing freely, the period is the mode's own: h·c/2L, whatever the drive is set to.
    model.pipe.isDrivingProperty.value = false;
    model.pipe.driveFrequencyProperty.value = 200;
    const before = model.timer.timeProperty.value;
    model.stepForward();
    expect(model.timer.timeProperty.value - before).toBeCloseTo(1 / (24 * 5 * 171.5), 10);
    model.dispose();
  });

  it("takes 24 steps per cycle on Instruments and Phase", () => {
    const instruments = new InstrumentsModel();
    instruments.timer.timeSpeedProperty.value = speed;
    instruments.stepForward();
    expect(instruments.pipe.drivePhaseProperty.value).toBeCloseTo((2 * Math.PI) / 24, 10);
    instruments.dispose();

    const phase = new PhaseModel();
    phase.timer.timeSpeedProperty.value = speed;
    phase.wavelengthProperty.value = 0.4;
    phase.stepForward();
    expect(phase.phaseProperty.value).toBeCloseTo((2 * Math.PI) / 24, 10);
    phase.dispose();
  });

  it("moves the Reflection pulse 2% of the pipe", () => {
    const model = new ReflectionModel();
    model.timer.timeSpeedProperty.value = speed;
    model.launchPulse();
    model.stepForward();
    expect(343 * model.timeSinceLaunchProperty.value).toBeCloseTo(0.02 * model.pipeLength, 10);
    model.dispose();
  });
});
