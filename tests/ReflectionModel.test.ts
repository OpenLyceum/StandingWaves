import { describe, expect, it } from "vitest";
import { EndCondition } from "../src/common/model/PipeTermination.js";
import { PulseStage, ReflectionModel } from "../src/reflection/model/ReflectionModel.js";
import { LAUNCH_POSITION_FRACTION, type SpringChainModel } from "../src/reflection/model/SpringChainModel.js";
import { ReflectionScreenSummaryContent } from "../src/reflection/view/ReflectionScreenSummaryContent.js";
import { SOUND_SPEED_MPS } from "../src/StandingWavesConstants.js";

describe("Reflection pulse narration", () => {
  it("tracks the far and near reflections over multiple round trips", () => {
    const model = new ReflectionModel();
    const length = model.pipeLength;
    const firstFarEnd = (1 - LAUNCH_POSITION_FRACTION) * length;
    const setTravelled = (distance: number): void => {
      model.timeSinceLaunchProperty.value = distance / SOUND_SPEED_MPS;
    };

    expect(model.pulseStageProperty.value).toBe(PulseStage.AT_REST);
    model.launchPulse();
    expect(model.pulseStageProperty.value).toBe(PulseStage.OUTBOUND);
    setTravelled(firstFarEnd);
    expect(model.pulseStageProperty.value).toBe(PulseStage.REFLECTING);
    setTravelled(firstFarEnd + 0.5 * length);
    expect(model.pulseStageProperty.value).toBe(PulseStage.RETURNING);
    setTravelled(firstFarEnd + length);
    expect(model.pulseStageProperty.value).toBe(PulseStage.NEAR_REFLECTING);
    setTravelled(firstFarEnd + 1.5 * length);
    expect(model.pulseStageProperty.value).toBe(PulseStage.OUTBOUND);
    setTravelled(firstFarEnd + 2 * length);
    expect(model.pulseStageProperty.value).toBe(PulseStage.REFLECTING);
    model.dispose();
  });
});

describe("the described reflection matches the chains", () => {
  /** Sign of the displacement pulse: that of its largest excursion. */
  function displacementSign(chain: SpringChainModel): number {
    let peak = 0;
    for (let i = 0; i < chain.massCount; i++) {
      const value = chain.displacementAt(i);
      peak = Math.abs(value) > Math.abs(peak) ? value : peak;
    }
    return Math.sign(peak);
  }

  /** Sign of the pressure lobe that leads the pulse in its direction of travel. */
  function leadingPressureSign(chain: SpringChainModel, travel: 1 | -1): number {
    let high = 0;
    let low = 0;
    for (let i = 0; i < chain.massCount - 1; i++) {
      high = chain.pressureAt(i) > chain.pressureAt(high) ? i : high;
      low = chain.pressureAt(i) < chain.pressureAt(low) ? i : low;
    }
    return Math.sign((high - low) * travel);
  }

  it("on every return over three round trips", () => {
    const model = new ReflectionModel();
    const summary = new ReflectionScreenSummaryContent(model);
    const details = (summary as unknown as { currentDetailsProperty: { value: string } }).currentDetailsProperty;
    const length = model.pipeLength;
    let travelled = 0;
    /** Runs the pulse on to a total distance travelled (m). */
    const runTo = (distance: number): void => {
      const steps = 200;
      const dt = (distance - travelled) / SOUND_SPEED_MPS / steps;
      for (let i = 0; i < steps; i++) {
        model.closedChain.step(dt);
        model.openChain.step(dt);
      }
      travelled = distance;
      model.timeSinceLaunchProperty.value = distance / SOUND_SPEED_MPS;
    };

    model.launchPulse();
    const firstFarEnd = (1 - LAUNCH_POSITION_FRACTION) * length;
    const openReturnSigns: number[] = [];
    for (let trip = 0; trip < 3; trip++) {
      const farEnd = firstFarEnd + 2 * trip * length;
      runTo(farEnd - 0.4 * length);
      const before = [model.openChain, model.closedChain].map((chain) => [
        displacementSign(chain),
        leadingPressureSign(chain, 1),
      ]);
      runTo(farEnd + 0.5 * length);
      expect(model.pulseStageProperty.value).toBe(PulseStage.RETURNING);
      const after = [model.openChain, model.closedChain].map((chain) => [
        displacementSign(chain),
        leadingPressureSign(chain, -1),
      ]);
      openReturnSigns.push(after[0]?.[0] ?? 0);

      // Open end: displacement kept, pressure flipped.
      expect(after[0]).toEqual([before[0]?.[0], -(before[0]?.[1] ?? 0)]);
      model.farEndProperty.value = EndCondition.OPEN;
      expect(details.value).toContain("did not flip the displacement pulse, but it flipped the pressure pulse");

      // Closed end: displacement flipped, pressure kept.
      expect(after[1]).toEqual([-(before[1]?.[0] ?? 0), before[1]?.[1]]);
      model.farEndProperty.value = EndCondition.CLOSED;
      expect(details.value).toContain("displacement pulse has flipped upside down while the pressure pulse has not");
    }
    // Why the open end's sentence must not name an orientation: it alternates.
    expect(openReturnSigns).toEqual([1, -1, 1]);
    summary.dispose();
    model.dispose();
  });
});
