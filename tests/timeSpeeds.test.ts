/**
 * timeSpeeds.test.ts
 *
 * StandingWaves runs TimeModel with its own options (TIMER_OPTIONS: starts at Slow).
 * The generic TimeModel behaviour is covered by the template-owned TimeModel.test.ts.
 */

import { TimeSpeed } from "scenerystack/scenery-phet";
import { describe, expect, it } from "vitest";
import { TimeModel } from "../src/common/TimeModel.js";
import { TIMER_OPTIONS } from "../src/StandingWavesConstants.js";

describe("StandingWaves time speeds", () => {
  it("starts at Slow speed and restores it on reset", () => {
    const model = new TimeModel(TIMER_OPTIONS);
    expect(model.timeSpeedProperty.value).toBe(TimeSpeed.SLOW);
    expect(model.speedMultiplier).toBe(0.4);
    model.timeSpeedProperty.value = TimeSpeed.NORMAL;
    expect(model.speedMultiplier).toBe(1);
    model.reset();
    expect(model.timeSpeedProperty.value).toBe(TimeSpeed.SLOW);
    model.dispose();
  });
});
