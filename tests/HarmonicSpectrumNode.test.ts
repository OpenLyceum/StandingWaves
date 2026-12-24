/** The spectrum's "no mode here" message, and its bars' colour. */
import type { BarPlot } from "scenerystack/bamboo";
import type { Node, Rectangle } from "scenerystack/scenery";
import { describe, expect, it } from "vitest";
import { InstrumentsModel } from "../src/instruments/model/InstrumentsModel.js";
import { InstrumentPreset } from "../src/instruments/model/instrumentPresets.js";
import { HarmonicSpectrumNode } from "../src/instruments/view/HarmonicSpectrumNode.js";
import StandingWavesColors from "../src/StandingWavesColors.js";

type Internals = {
  message: Node;
  soundingBars: BarPlot;
  choose(harmonic: number, responder: Node): void;
};

function createOnClarinet() {
  const model = new InstrumentsModel();
  model.presetProperty.value = InstrumentPreset.CLARINET;
  const node = new HarmonicSpectrumNode(model, { viewWidth: 420, viewHeight: 150 });
  return { model, node, internals: node as unknown as Internals };
}

describe("the no-mode message", () => {
  it.each<[string, (model: InstrumentsModel) => void]>([
    [
      "another instrument",
      (model) => {
        model.presetProperty.value = InstrumentPreset.FLUTE;
      },
    ],
    [
      "the stopped organ pipe",
      (model) => {
        model.presetProperty.value = InstrumentPreset.STOPPED_ORGAN_PIPE;
      },
    ],
    [
      "the register key",
      (model) => {
        model.registerKeyProperty.value = true;
      },
    ],
    ["another harmonic", (model) => model.selectHarmonic(5)],
    ["Reset All", (model) => model.reset()],
  ])("goes away on choosing %s", (_name, change) => {
    const { model, node, internals } = createOnClarinet();
    expect(internals.message.visible).toBe(false);
    internals.choose(2, node);
    expect(internals.message.visible).toBe(true);
    change(model);
    expect(internals.message.visible).toBe(false);
    node.dispose();
    model.dispose();
  });
});

it("fills its bars with the pressure colour Property, so they follow the colour profile", () => {
  const { model, node, internals } = createOnClarinet();
  const bars = internals.soundingBars.children as Rectangle[];
  expect(bars.length).toBeGreaterThan(0);
  for (const bar of bars) {
    expect(bar.fill).toBe(StandingWavesColors.pressureColorProperty);
  }
  node.dispose();
  model.dispose();
});
