/** The tone's voices: tuned to the note's true partials, bounded, and silent when paused. */
import { Node } from "scenerystack/scenery";
import { soundManager } from "scenerystack/tambo";
import { afterEach, describe, expect, it, vi } from "vitest";
import { InstrumentsModel } from "../src/instruments/model/InstrumentsModel.js";
import { InstrumentPreset } from "../src/instruments/model/instrumentPresets.js";
import { InstrumentToneGenerator } from "../src/instruments/view/InstrumentToneGenerator.js";

type Voice = { oscillator: OscillatorNode; gain: GainNode };

describe("InstrumentToneGenerator", () => {
  afterEach(() => vi.restoreAllMocks());

  it("sounds only the note's partials, and fades out when paused", () => {
    vi.spyOn(soundManager, "addSoundGenerator").mockImplementation(() => undefined);
    vi.spyOn(soundManager, "removeSoundGenerator").mockImplementation(() => undefined);
    const model = new InstrumentsModel();
    model.presetProperty.value = InstrumentPreset.CLARINET;
    const generator = new InstrumentToneGenerator(model, new Node());
    const internals = generator as unknown as {
      voices: Voice[] | null;
      shouldSoundProperty: { value: boolean; dependencies?: unknown };
      update(): void;
    };
    // No audio graph until a tone is wanted.
    expect(internals.voices).toBeNull();

    // The view node is not on a display here, so stand in for tambo's enabled state.
    const shouldSound = vi.spyOn(internals.shouldSoundProperty, "value", "get").mockReturnValue(true);
    internals.update();
    const voices = internals.voices ?? [];
    expect(voices).toHaveLength(20);

    const frequencies = voices.map((voice) => vi.spyOn(voice.oscillator.frequency, "setTargetAtTime"));
    const gains = voices.map((voice) => vi.spyOn(voice.gain.gain, "setTargetAtTime"));
    internals.update();
    // A 0.6 m stopped pipe: c/4L and its odd multiples, weighted 1, 1/3, 1/5, …
    const fundamental = 343 / (4 * 0.6);
    expect(frequencies[0]?.mock.lastCall?.[0]).toBeCloseTo(fundamental, 6);
    expect(frequencies[1]?.mock.lastCall?.[0]).toBeCloseTo(3 * fundamental, 6);
    const levels = gains.map((gain) => Number(gain.mock.lastCall?.[0]));
    expect((levels[1] ?? 0) / (levels[0] ?? 0)).toBeCloseTo(1 / 3, 6);
    expect(levels.reduce((sum, level) => sum + level, 0)).toBeCloseTo(0.3, 6);
    // Ten odd modes among twenty: the other ten voices are silent.
    expect(levels.filter((level) => level > 0)).toHaveLength(10);

    shouldSound.mockReturnValue(false);
    internals.update();
    expect(gains.every((gain) => gain.mock.lastCall?.[0] === 0)).toBe(true);

    generator.dispose();
    model.dispose();
  });
});
