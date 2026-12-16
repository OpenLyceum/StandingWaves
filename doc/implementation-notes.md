# Implementation notes — Standing Waves

Developer companion to [model.md](./model.md), which explains the physics.

## The shape of the code

Four screens, three different kinds of model, one shared vocabulary.

```
src/common/
  TimeModel.ts               template-owned clock configured via TIMER_OPTIONS in StandingWavesConstants.ts
  model/
    acoustics.ts             the sign conventions — u = ∂ξ/∂t, p = −ρc²∂ξ/∂x, p = ±ρc·u
    PipeTermination.ts       the three end pairs, and every consequence: fₕ, kₕ, which harmonics exist
    modeShapes.ts            φₕ(x) and ψₕ(x), and the node positions of each
    PipeModalModel.ts        a driven damped oscillator per mode — Standing Waves + Instruments
src/reflection/model/        ReflectionModel.ts, SpringChainModel.ts (velocity-Verlet lattice)
src/phase-relationships/model/  PhaseModel.ts (closed-form travelling wave)
src/standing-waves/model/    StandingWavesModel.ts (composes PipeModalModel + TimeModel)
src/instruments/model/       InstrumentsModel.ts, instrumentPresets.ts (composes PipeModalModel + TimeModel)
src/preferences/             StandingWavesPreferencesModel.ts, StandingWavesPreferencesNode.ts,
                             standingWavesQueryParameters.ts (?showVelocityTrace)
```

There is deliberately **no shared screen model**. A lattice, a closed form and a modal bank have
almost no state in common, so what is shared are pure modules plus one model (`PipeModalModel`) that
two screens compose.

### `acoustics.ts` is the single source of the signs

Every screen goes through it. A sign slip on one screen and not another is exactly the bug that file
exists to prevent, and `tests/acoustics.test.ts` pins it against an analytic plane wave rather than
against the implementation.

### `PipeTermination.ts` indexes by the pipe's *own* fundamental

`modeFrequency(h, …)` is `h · f₁`, where f₁ is c/2L or c/4L depending on the pair. A stopped pipe
therefore has no mode at even `h` — which is what `isModeAllowed` reports and what the overtone
ladder greys out. Indexing against the open-pipe fundamental instead would put a stopped pipe's modes
at half-integers and lose the "odd harmonics" statement entirely.

`modeWavenumber` is derived from `modeFrequency` rather than written out per case, so the two can
never disagree about where a mode sits.

## Integrator choices

Two different integrators, for two different reasons — worth not "unifying".

**The lattice uses velocity Verlet.** It is undamped and conservative, and a pulse is watched over
many round trips; RK4 would bleed amplitude visibly over that span. Verlet is symplectic and holds
the energy to a bounded oscillation. Sub-stepped against the explicit limit
`dt < 2/ω_max = √(m/k)`, with `CHAIN_STABILITY_SAFETY` keeping the actual step below a fraction of
it.

**The modal bank uses RK4.** That system is *not* conservative — the whole point is that damping and
drive balance — so there is no energy to preserve. What matters instead is that the amplitude
converges to the right Lorentzian without phase creep over the thousands of cycles a build-up spans.
Sub-stepped so the fastest mode present takes steps of at most `MAX_PHASE_STEP` radians of its own
phase: the top of the ladder is two orders of magnitude faster than the fundamental, and a step sized
for the fundamental would integrate it into nonsense.

## Accumulated phase, not ωt

Both the modal bank and the Phase screen integrate `Θ += ω·dt` rather than computing `ωt`. Dragging
the frequency or wavelength slider then changes the *rate* of a continuous phase instead of
discontinuously relocating the wave. Same trick as `Resonance`'s `drivingPhaseProperty`.

## Slow motion lives in the screen models

Each screen model converts a frame's wall-clock `dt` into model seconds
(`REFLECTION_TIME_SCALE`, `PHASE_TIME_SCALE`, `HARMONIC_TIME_SCALE`, `INSTRUMENTS_TIME_SCALE`) and clamps it with `MAX_FRAME_DT_S` so a
backgrounded tab cannot hand over one enormous `dt`. **Do not** "fix" the animation speed by scaling
`c` or `fₕ` instead: every readout in the sim would start lying.

`src/common/TimeModel.ts` is template-owned and configured via `TIMER_OPTIONS` in
`src/StandingWavesConstants.ts` (Normal = 1, Slow = 0.4, starting on Slow). Because each screen
model pre-scales `dt` by its screen time scale and `timer.speedMultiplier`, it advances the clock
with `timer.advance(modelDt)` rather than the speed-scaling `timer.step()`. Each screen's
`TimeControlNode` (built by `src/common/view/createTimeControl.ts`) exposes the Normal / Slow
radios. Phase uses `PHASE_TIME_SCALE` (half of `HARMONIC_TIME_SCALE`) because its default wave is
one wavelength long and would otherwise oscillate twice as fast as the other screens' fundamental.

## View layer

```
src/common/view/
  ChartFrame.ts               bamboo chrome — ported from WaveComposer, repointed at this sim
  TraceStripNode.ts           N curves of a quantity vs. position, one shared x axis
  ParticleRowNode.ts          CanvasNode row of longitudinally oscillating markers
  DensitySlabsNode.ts         bore density slabs shaded from pressure (Reflection, Phase, Standing Waves)
  PipeNode.ts                 walls, bore, and the two end treatments
  StandingWavesNumberControl.ts  themed slider; accessible name required, keyboard steps explicit
  createTimeControl.ts        shared TimeControlNode factory wired to TimeModel
src/reflection/view/
  ChainPipeNode.ts, ReflectionControlPanel.ts, ReflectionScreenView.ts, …
src/phase-relationships/view/
  NeighbourPairNode.ts, ReferenceMarkerNode.ts, PhaseControlPanel.ts, PhaseScreenView.ts, …
src/standing-waves/view/
  DriveFrequencyControl.ts    per-pipe frequency slider with a tick at each mode
  SweepButton.ts              chirp / stop toggle for the automatic frequency sweep
  NodeMarkersNode.ts          displacement/pressure node ticks and captions
  OvertoneLadderNode.ts       clickable harmonic rungs
src/instruments/view/
  HarmonicSpectrumNode.ts     clickable harmonic spectrum + partner overlay
  HarmonicSpectrumHotkeyData.ts  arrow + Home/End HotkeyData shared by listener and keyboard help
  InstrumentToneGenerator.ts  tambo SoundGenerator playing true SI partial frequencies
  PlayPanel.ts, PresetPanel.ts, InstrumentsScreenView.ts, …
```

### Everything is laid out at a common **origin**, never by bounds

This is the one layout rule to preserve. Both the pipe and the trace strips put *model x = 0* at
their own *local x = 0*, but their **bounds** start in different places — a closed end's cap juts out
to negative x, a tick label straddles the origin, a rotated axis title reaches left of its plot. A
`VBox` (which aligns bounds) therefore slides the traces a few pixels out of register with the pipe,
and worse, by a *different* few pixels when the learner changes the termination.

So the stacks are positioned by hand, by `.x`/`.y`, against a shared origin. The whole point of the
stack is that a feature in the pipe and the feature in the trace below it share a screen x.

### Why not ACPhasor's `WaveformNode`

It was the obvious candidate — a proven multi-trace scope with two independent y-axes on one time
base. But its traces are *analytic sinusoids* (`setTrace(i, amplitude, ω, φ)`), and two of these
screens plot things that are not sinusoids: a dispersing pulse on a lattice, and a sum of a dozen
modes with independent amplitudes. `TraceStripNode` takes a sampling callback instead, and it keeps
the rules from `WaveformNode` that matter: a footprint frozen at construction, a per-trace full
scale, and each caption drawn in its own trace colour so no separate legend is needed.

### `TraceStripNode` scales are functions, not numbers

`fullScale` is a `() => number` because the natural scale moves with the model. This is where the
Standing Waves screen earns its frequency slider:

> Both traces are drawn against **the amplitude the selected harmonic would reach at resonance**, not
> against their own current peak. That is what makes three states legible on one fixed scale — off
> resonance a visible sliver, building up a growth from nothing to full height, at resonance a filled
> strip. Normalising to the instantaneous peak would make all three look identical and destroy the
> point of having a slider at all.

The frequency slider is `DriveFrequencyControl`, not a `NumberControl`: NumberControl takes a
fixed `Range`, and a range covering every pipe (~21 Hz – 2.9 kHz) left a resonance about one pixel
wide. Sun's `Slider` accepts a range *Property*, so the track spans 0.5 f₁ – 8.5 f₁ of the current
pipe. Because that span scales with f₁, harmonic h sits at a fixed fraction of the track, so the
tick marks are placed once and only toggled visible (even ones hidden on a stopped pipe); Slider's
own ticks are pinned to values and can be neither moved nor removed. Single arrows step 1 Hz,
double arrows 10 Hz — under the ~14 Hz width of a resonance, so neither steps over a peak.

The sweep toggle (`SweepButton`, a `BooleanRectangularToggleButton` on
`PipeModalModel.isSweepingProperty`) sits on the control's title row. As in Resonance, the slider
and arrows are disabled while it runs. The sweep itself lives in the model, not in a twixt
`Animation` as in Resonance, so pause, step and the Slow speed apply to it with no extra wiring.

Two Slider quirks the control works around, both caught by the listener-count leak test: given a
range Property and no `enabledRangeProperty`, Slider adopts the range as its enabled range and
**disposes it**; and `SliderTrack` never disposes the `DerivedProperty` it hangs on the range. So
the slider gets a local proxy of the model's range, which the control owns and disposes. When the frequency crosses into another harmonic's region, `PipeModalModel` clears the old modal
state and lets the new mode build from rest; otherwise a low harmonic can clip a high harmonic's
trace for several seconds.

Pressure needs its own scale, not a multiple of the displacement one: p carries a factor of kₕ, so
the resonant displacement falls as 1/h (Qₕ/ωₕ² with Qₕ = h·Q₁) while the resonant pressure is the
same at every harmonic. Hence
`PipeModalModel.resonantPressureAmplitude`.

### Drawn amplitudes are exaggerated, and that is a view decision

Real acoustic displacements are a tiny fraction of any drawn particle spacing. `PARTICLE_AMPLITUDE_SPACINGS`
is greater than 1 because what the eye reads is not the displacement but its *gradient* — the
crowding — which for a pulse this wide is about a tenth of the displacement. It stays well below the
value at which neighbouring particles would cross and the row would read as passing through itself.
The system is linear, so none of this touches the physics.

## Colour is a contract

`displacement = grey/black`, `velocity = red`, `pressure = blue`, on every screen, in every trace,
arrow, envelope and legend. This is the palette on Dan Russell's acoustics demos, where many learners
will have met these curves first.

Russell's own mass-spring page uses a *different* pair of colours from his phase pages. The sim
deliberately does **not** reproduce that: a palette that changes between screens teaches that colour
carries no meaning. Never colour one of the three quantities by anything else — not by screen, not by
mode number, not by termination.

## Accessibility

Each screen has a live `currentDetails` paragraph that states **the conclusion**, not just the state.
On Reflection it says which quantity flipped; on Phase, whether velocity and pressure are in phase;
on Instruments, that a stopped pipe sounds an octave below an open one of the same length. Those are
things a sighted learner reads off two aligned curves in an instant, and a description that only
named the numbers would omit the entire lesson.

The node markers carry **both** names of each point — `ξ = 0, p max` — for the same reason: labelling
a node with one of its two names is what produces the misconception that a node is a place where
nothing is happening.

The markers appear only while the pipe actually holds a mode (`PipeModalModel.standingModeProperty`,
criterion in `doc/model.md`). They are absent while a resonance is still building, off resonance,
between rungs and after a ring-down. They rebuild only when that Property (or the termination /
length) changes, not per frame, and `NodeMarkersNode` calls `child.disposeSubtree()` on each old
marker before rebuilding so caption `Text` nodes bound to string Properties do not leak.

On the Instruments screen, `HarmonicSpectrumNode` supports keyboard navigation via arrows to step
through supported modes and `Home`/`End` to jump to the lowest/highest visible mode. Both shortcuts
are declared once in `src/instruments/view/HarmonicSpectrumHotkeyData.ts` (`STEP`, `JUMP_TO_END`)
and rendered in `InstrumentsKeyboardHelpContent` via `fromHotkeyData` so the listener and help dialog
cannot drift.

## Testing

Vitest unit suite (`npm test`, requires Node ≥ 26 — see `.nvmrc`); `happy-dom`, template
`tests/setup.ts`:

| Path | Covers |
|---|---|
| `tests/acoustics.test.ts` | sign conventions against an analytic plane wave; p = ±ρc·u both ways |
| `tests/PipeTermination.test.ts` | c/2L, c/4L, the 2:1 octave, the odd series |
| `tests/modeShapes.test.ts` | boundary conditions, ψ = −(1/k)dφ/dx numerically, the quarter-wave offset |
| `tests/SpringChainModel.test.ts` | energy conservation, wave speed, **the reflection signs**, free-end convergence |
| `tests/ReflectionModel.test.ts` | Reflection screen model integration and reset |
| `tests/PhaseModel.test.ts` | δρ/ρ = −∂ξ/∂x, peak kA, neighbour-pair lag and finite-difference squeeze |
| `tests/PipeModalModel.test.ts` | Lorentzian, half-power points, Qₕ = h·Q₁, shared τ, ring-down, nodes held through the cycle, odd-only enforcement, per-pipe drive range, the automatic sweep, when the pipe holds a standing mode |
| `tests/DriveFrequencyControl.test.ts` | mode ticks under the thumb, odd-only ticks on a stopped pipe, tuning locked while sweeping |
| `tests/instrumentPresets.test.ts` | the flute/clarinet octave and their harmonic sets; same-length partners; the register key (octave on an open pipe, twelfth on a stopped one); the tone's square-wave / sawtooth partials |
| `tests/TimeModel.test.ts`, `tests/SpeedMode.test.ts` | template `TimeModel` options API and Slow-by-default speed multiplier across all four screens |
| `tests/memory-leak.test.ts` | model collection after dispose; view nodes releasing linked Properties |

Additional verification harnesses (template-owned):

- Architecture & dead-code checks: `npm run check:architecture` (dependency-cruiser),
  `npm run test:architecture` (`tests/architecture.node-test.ts`, `tests/biome-plugins.node-test.ts`),
  `npm run check:unused` (knip).
- Leak soaks (run by hand, not in CI): `npm run test:soak` runs both
  `npm run test:soak:headless` (`tests/soak/headless.soak.ts` + `tests/helpers/headlessSoak.ts`) and
  `npm run test:soak:browser` (`tests/soak/browser.spec.ts`).
- Playwright fuzzing: `npm run test:fuzz` (`test:fuzz:quick`, `test:fuzz:long` via `tests/fuzz/fuzz.spec.ts`).

Two habits worth keeping:

- **Anchor to published or textbook values**, never to the implementation's own output.
- **View-node leaks are asserted by listener count against a baseline**, not by `hasListeners()`.
  `PipeModalModel` puts its own `DerivedProperty`s on its geometry Properties, so those always carry
  listeners and `hasListeners()` can never fall to false however clean the node is.

### A trap worth knowing when writing tests

On resonance a mode lags the drive by π/2, so immediately after `settleToSteadyState()` (which leaves
Θ = 0) the resonant mode is at its **zero crossing** and an instantaneous snapshot of the pipe is
dominated by the small, nearly in-phase off-resonant modes. Shape assertions must first advance to
the mode's extremum — see `settleAtPeak()` in `tests/PipeModalModel.test.ts`. Two tests failed this way
before the helper existed.

## Commands

```bash
npm run lint && npm run check && npm run check:architecture && npm run build && npm test
```

Use `?screens=1` … `?screens=4` to open one screen directly. `?showVelocityTrace=true` adds the
velocity curve on the screens where it is optional.
