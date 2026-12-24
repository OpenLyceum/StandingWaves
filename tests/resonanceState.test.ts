/**
 * resonanceState.test.ts
 *
 * What the Standing Waves screen *says* the pipe is doing. The badge and the screen
 * summary must follow the wave, not just the drive frequency: a resonance that is
 * still building, one that is full, one dying away and a silent pipe are four
 * different things at the same drive frequency.
 */
import { Color, colorProfileProperty, type Node, SceneryConstants, Text } from "scenerystack/scenery";
import { afterEach, describe, expect, it } from "vitest";
import { ResonanceState } from "../src/common/model/PipeModalModel.js";
import { StringManager } from "../src/i18n/StringManager.js";
import StandingWavesColors from "../src/StandingWavesColors.js";
import { StandingWavesModel } from "../src/standing-waves/model/StandingWavesModel.js";
import { OvertoneLadderNode } from "../src/standing-waves/view/OvertoneLadderNode.js";
import { StandingWavesControlPanel } from "../src/standing-waves/view/StandingWavesControlPanel.js";
import { StandingWavesScreenSummaryContent } from "../src/standing-waves/view/StandingWavesScreenSummaryContent.js";

const strings = StringManager.getInstance().getStandingWavesStrings();

/** Advances the pipe by a number of ring-down time constants, in frame-sized steps. */
function runTimeConstants(model: StandingWavesModel, count: number): void {
  const duration = count * model.pipe.buildUpTimeConstant(1);
  const steps = Math.ceil(duration * 200 * 60);
  for (let i = 0; i < steps; i++) {
    model.pipe.step(duration / steps);
  }
}

function findText(root: Node, match: (text: Text) => boolean): Text | null {
  if (root instanceof Text && match(root)) {
    return root;
  }
  for (const child of root.children) {
    const found = findText(child, match);
    if (found) {
      return found;
    }
  }
  return null;
}

function createScreen() {
  const model = new StandingWavesModel();
  const panel = new StandingWavesControlPanel(model);
  const summary = new StandingWavesScreenSummaryContent(model);
  // A fresh model is building up, which is how the badge is told from the other texts.
  const badge = findText(panel, (text) => text.string === strings.buildingUpStringProperty.value);
  if (!badge) {
    throw new Error("no badge");
  }
  return {
    model,
    badge,
    details: () => (summary as unknown as { currentDetailsProperty: { value: string } }).currentDetailsProperty.value,
    dispose: () => {
      summary.dispose();
      panel.dispose();
      model.dispose();
    },
  };
}

describe("the badge and screen summary follow the wave", () => {
  it("go from building up to at resonance, ringing down and silent", () => {
    const { model, badge, details, dispose } = createScreen();
    const pipe = model.pipe;

    expect(pipe.resonanceStateProperty.value).toBe(ResonanceState.BUILDING_UP);
    expect(details()).toContain("building up");
    expect(details()).not.toContain("fills the pipe");

    runTimeConstants(model, 1);
    expect(pipe.resonanceStateProperty.value).toBe(ResonanceState.AT_RESONANCE);
    expect(badge.string).toBe(strings.atResonanceStringProperty.value);
    expect(details()).toContain("resonance on harmonic 1");
    expect(details()).toContain("fills the pipe");

    pipe.isDrivingProperty.value = false;
    expect(badge.string).toBe(strings.ringingDownStringProperty.value);
    expect(details()).toContain("ringing down");

    // Past the node markers' disappearance (1.9 τ) the wave is still visibly there.
    runTimeConstants(model, 3);
    expect(pipe.standingModeProperty.value).toBe(0);
    expect(badge.string).toBe(strings.ringingDownStringProperty.value);

    runTimeConstants(model, 3);
    expect(badge.string).toBe(strings.silentStringProperty.value);
    expect(details()).toContain("silent");

    pipe.isDrivingProperty.value = true;
    expect(badge.string).toBe(strings.buildingUpStringProperty.value);
    dispose();
  });

  it("say off resonance between two harmonics, whatever is ringing", () => {
    const { model, badge, details, dispose } = createScreen();
    model.pipe.jumpToHarmonic(1);
    model.pipe.driveFrequencyProperty.value = 1.4 * model.pipe.getModeFrequency(1);
    expect(badge.string).toBe(strings.offResonanceStringProperty.value);
    expect(details()).toContain("off resonance");
    dispose();
  });
});

describe("the harmonic ladder", () => {
  afterEach(() => {
    colorProfileProperty.value = SceneryConstants.DEFAULT_COLOR_PROFILE;
  });

  type Rung = Node & { baseColor: Color };
  const rungsOf = (ladder: OvertoneLadderNode): Rung[] =>
    (ladder.children[0]?.children ?? []).filter((child): child is Rung => "baseColor" in child);
  const litCount = (ladder: OvertoneLadderNode): number =>
    rungsOf(ladder).filter((rung) =>
      Color.toColor(rung.baseColor).equals(StandingWavesColors.resonanceBadgeColorProperty.value),
    ).length;

  it("lights the tuned rung only while the driver runs", () => {
    const model = new StandingWavesModel();
    const ladder = new OvertoneLadderNode(model);
    expect(rungsOf(ladder)).toHaveLength(8);
    expect(litCount(ladder)).toBe(1);
    model.pipe.isDrivingProperty.value = false;
    expect(litCount(ladder)).toBe(0);
    ladder.dispose();
    model.dispose();
  });

  it("and the badge recolour with the colour profile", () => {
    const { model, badge, dispose } = createScreen();
    const ladder = new OvertoneLadderNode(model);
    model.pipe.jumpToHarmonic(1);
    const before = StandingWavesColors.resonanceBadgeColorProperty.value;
    colorProfileProperty.value = SceneryConstants.PROJECTOR_COLOR_PROFILE;
    const after = StandingWavesColors.resonanceBadgeColorProperty.value;
    expect(after.equals(before)).toBe(false);
    expect(litCount(ladder)).toBe(1);
    expect((badge.fill as unknown as { value: Color }).value.equals(after)).toBe(true);
    ladder.dispose();
    dispose();
  });
});
