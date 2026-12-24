# Standing Waves — Model

This document describes the physics for an educator. Its companion,
[implementation-notes.md](./implementation-notes.md), targets developers.

## Overview

The simulation is about **longitudinal** waves in a column of air, and specifically about three
things that a picture of "sound as a wiggly line" hides:

1. **Displacement, velocity and pressure are three different quantities** that peak in different
   places and at different times. Air moving fastest is not air most compressed — except in a
   forward-travelling wave, where it is; reverse the wave and the relationship inverts.
2. **An open pipe end and a closed pipe end reflect a pulse differently**, and in exactly
   complementary ways: a closed end flips the displacement and preserves the pressure; an open end
   flips the pressure and preserves the displacement.
3. **In a standing wave, a pressure antinode sits where the displacement has a node.** This is the
   single most-missed idea in introductory acoustics, and it is what makes a stopped pipe sound an
   octave low with only odd harmonics.

Everything the sim shows follows from two definitions and two boundary conditions. Nothing about
the harmonic series is entered as data.

| Screen | Model | What students do |
|---|---|---|
| **Reflection** | 80-mass spring chain, integrated | launch a pulse at a closed or open far end and compare it before and after reflection |
| **Phase** | closed-form travelling wave | reverse the wave and see velocity and pressure go from in phase to opposite |
| **Standing Waves** | driven bank of 12 damped modes | tune or sweep the drive, find resonances, read off nodes in ξ and p |
| **Instruments** | the same modal bank, 20 modes | compare flute/clarinet and open/stopped organ pipes, use the register key, hear the tone |

## Quantities and units

Every quantity in the model is a real SI value. There are no scaled or dimensionless stand-ins.

| Quantity | Symbol | Units | Range / value |
|---|---|---|---|
| Particle displacement | ξ | m | ~10⁻³ (derived) |
| Particle velocity | u = ∂ξ/∂t | m/s | derived |
| Acoustic (gauge) pressure | p | Pa | derived |
| Position along pipe | x | m | 0 … L |
| Pipe length | L | m | 0.50 – 2.00 (default 1.00; Instruments uses its presets' lengths) |
| Speed of sound | c | m/s | 343 (fixed) |
| Air density | ρ | kg/m³ | 1.204 (fixed) |
| Characteristic impedance | ρc | Pa·s/m | 413 |
| Bulk modulus | ρc² | Pa | 1.42 × 10⁵ |
| Drive frequency | f | Hz | ~21 – 2916 |
| Quality factor of the fundamental | Q₁ | — | 12; harmonic h has Qₕ = h·Q₁ |

`c` and `ρ` are held fixed deliberately. Making the sound speed adjustable would let a learner
change every frequency in the sim without changing anything they can see in the pipe.

## The two definitions

```
u = ∂ξ/∂t
p = −ρc² ∂ξ/∂x
```

The minus sign is the whole convention: where air is squeezed together the displacement gradient is
negative, so **a compression is a positive pressure**.

For a plane wave travelling in the ±x direction these combine into

```
p = ± ρc · u
```

so velocity and pressure are **in phase** in a forward-going wave and **180° out of phase** in a
backward-going one. That single sign is the content of the Phase screen.

### Density

Mass conservation for a thin slab of air gives the third name for the same quantity:

```
δρ/ρ = −∂ξ/∂x = p/(ρc²)
```

−∂ξ/∂x is how far two neighbouring particles have closed the gap between them, so **air is denser
only where neighbours move out of step**. Neighbours that move together carry their slab along
without squeezing it — which is why an open end (∂ξ/∂x = 0) has normal density and no pressure, and
why a rigid wall, where the neighbour on one side cannot move, has the most.

The Reflection, Phase and Standing Waves screens can draw this ("Show air density"): the bore is cut into slabs
whose walls ride with the air, each tinted pressure-blue by its density. On the Phase screen a
"neighbour pair" marks two particles Δx = L/12 apart. In a travelling wave they are out of step by
kΔx, and the slab between them is squeezed by the finite difference
−[ξ(x+Δx/2) − ξ(x−Δx/2)]/Δx, which tends to δρ/ρ as Δx → 0.

On the Standing Waves screen the shading makes the counter-intuitive half of a standing wave visible:
the density swings hardest at the **displacement nodes**, where the air on both sides converges and
then pulls apart, and barely changes at the displacement antinodes, where neighbours move together.
The full tint there is the selected harmonic's resonant pressure amplitude, so off resonance the
shading stays near its resting level, just as the traces stay a sliver.

## The two boundary conditions

| End | Physical constraint | Displacement | Pressure |
|---|---|---|---|
| **Closed** (rigid) | cannot move: ξ = 0 | node — reflects **inverted** | antinode — reflects **upright** |
| **Open** | held at room pressure: p = 0 | antinode — reflects **upright** | node — reflects **inverted** |

They are exact opposites, which is why one quantity inverts on reflection and the other does not.

## The harmonic series

Because the mode series depends on the *combination* of ends, the sim names the pair rather than
each end separately:

| Termination | Displacement shape φₕ(x) | Pressure shape ψₕ(x) | f₁ | Harmonics |
|---|---|---|---|---|
| Closed–Closed | sin(kₕx) | −cos(kₕx) | c/2L | 1, 2, 3, 4, … |
| Open–Open | cos(kₕx) | +sin(kₕx) | c/2L | 1, 2, 3, 4, … |
| Closed–Open | sin(kₕx) | −cos(kₕx) | c/4L | 1, 3, 5, 7, … |

with `fₕ = h·f₁` and `kₕ = 2πfₕ/c`, and ψₕ = −(1/kₕ)·dφₕ/dx.

Two consequences worth stating to a class:

- **A stopped pipe's fundamental is an octave below** an open pipe of the same length, which is why
  a stopped organ pipe can be built half as long as the note it sounds.
- **A stopped pipe sounds only the odd harmonics.** Closed–Open shares its *formulas* with
  Closed–Closed; only kₕ differs, and that alone deletes every even mode.

Note that ψₕ is the **derivative** of φₕ. Differentiating a sine gives a cosine, so the two shapes
are always a quarter wavelength apart in space — that is the whole reason a pressure antinode lands
on a displacement node. Note also that both carry the same cos(ωₕt): in a standing wave displacement
and pressure are in phase in *time* and offset in *space*, the exact opposite of the travelling wave
on the Phase screen.

## Screen by screen

### Reflection — a mass-spring chain

A chain of 80 point masses joined by springs, the mechanical analogue of an air column. Each mass
obeys the same law,

```
m·ξ̈ᵢ = k(ξᵢ₊₁ − 2ξᵢ + ξᵢ₋₁)
```

and an end differs only in which neighbours it has: a closed end is pinned (ξ = 0), an open end
simply has no spring beyond it, which is the discrete form of ∂ξ/∂x = 0. **The inversion is never
programmed in — it emerges.** That is why the screen integrates a lattice rather than drawing a
formula: with an image-source formula, the sign being demonstrated would be the sign we typed.

The chain is calibrated to the medium: with spacing a = L/(N−1), the stiffness ratio is set by
k/m = (c/a)², so the chain carries waves at the true speed of sound.

The far end starts closed; the near end is the source. The launched pulse is a Gaussian in
*displacement* of width 0.1 L, with velocities set to −c·∂ξ/∂x so that it
travels one way only. Its pressure signature is therefore the gradient of a Gaussian: a rarefaction
lobe and a compression lobe, compression leading. What reflection does to that ordering is the
comparison the screen draws.

**Lattice dispersion.** A discrete chain is dispersive:
ω = 2√(k/m)·|sin(qa/2)| rather than the continuum ω = cq. Short-wavelength components therefore
travel slower than long ones and a pulse slowly spreads over many round trips. This is a real
property of the model, not a defect, and it is why the pulse is launched several lattice cells wide —
wide enough that the spreading stays below the line width over the couple of round trips the screen
is meant to show.

### Phase — a travelling wave in closed form

ξ(x,t) = A·cos(ωt ∓ kx), with u and p taken as exact analytic derivatives. The wavelength slider
spans 0.25 L – 1.5 L (default one pipe length, so f = c/L = 343 Hz on the 1 m pipe). No integration, no
reflections, no transients: the screen makes a claim about an *ideal* plane wave, and anything else
on screen would only muddy it.

### Standing Waves — a driven modal bank

Each mode h carries its own amplitude obeying

```
äₕ + (ωₕ/Qₕ)·ȧₕ + ωₕ²·aₕ = F·cos(Θ),     Qₕ = h·Q₁
```

and the pipe is the sum Σ aₕ(t)·φₕ(x) over the first 12 modes the termination allows. The screen
starts with an open–open 1 m pipe driven at its fundamental. Summing two counter-propagating waves instead would produce a
perfect standing wave at *any* frequency, which is precisely the thing that is not true of a real
pipe. This way two behaviours come out for free rather than being animated by hand:

- the **steady-state response is a Lorentzian**, so resonance is something to hunt for;
- the **build-up takes the right time**, τ = 2Qₕ/ωₕ = Q₁/(πf₁) — the same for every mode, about
  11 s of wall clock at the default pipe on Slow, or about 4.5 s at Normal speed.

Q₁ = 12 is lower than a real organ pipe (30–50), chosen so the resonance is broad enough to find by
dragging a slider and the build-up is watchable rather than tens of seconds long.

**Why Qₕ rises with h.** Every mode is given the same damping *rate* ω₁/Q₁, so Qₕ ∝ fₕ. Real pipes
go the same way (viscous and thermal wall losses give Q ∝ √f); this is the simplest such law. It
matters for the *shape*: the drawn field sums every mode, the resonant one lags the drive by π/2
while the off-resonant ones move with it, and their share relative to the resonant mode scales as
1/Qₕ. With one Q for all modes that share reached about half the resonant amplitude at h = 3, and
the nodes visibly swam back and forth through each cycle. With Qₕ = h·Q₁ it is 16 % at h = 3 and
the nodes hold within about ±0.02 L while the mode is above half its peak. A lossy pipe is never a
*perfect* standing wave: at the instant the resonant mode passes through zero, only the small
off-resonant remainder is left, and its zeros are elsewhere. Two further consequences: every
resonance on a given pipe is the same f₁/Q₁ wide (≈ 14 Hz on the default pipe), and the resonant
displacement falls as 1/h.

The frequency slider covers 0.5 f₁ to 8.5 f₁ of the **current** pipe
(`PipeModalModel.driveFrequencyRangeProperty`), so harmonic h always sits at the same place on the
track and a tick marks each mode the pipe has: 1–8, or only the odd ones for a stopped pipe. The top
matches the eight rungs of the overtone ladder. Changing the length or termination leaves the drive
frequency where it is and moves the ladder past it, which is itself an experiment, unless the drive
would leave the new range, in which case it is clamped. The slider's fine (1 Hz) and coarse (10 Hz)
arrow buttons stay under the ~14 Hz width of a resonance. Crossing to a
different harmonic starts its modal build-up from rest so the old mode does not obscure the new
pattern on the higher harmonic's smaller display scale. With the driver off, moving the drive or the
length leaves the wave to ring down on its own.

**What the pipe is said to be doing** (`resonanceStateProperty`, shown by the badge and the screen
summary). Driven outside every resonance band: off resonance. Driven inside one: building up until
that harmonic is the standing mode (below), then at resonance. Not driven: ringing down until every
mode is below `RINGING_MIN_FRACTION` = 1 % of its resonant amplitude, about 4.6 τ after a full
resonance, then silent.

**Automatic sweep.** A toggle beside the slider (after the Resonance sim's) sweeps the drive from
0.5 f₁ to 8.5 f₁ linearly, advanced in `PipeModalModel.step` so it runs on model time and pauses and
slows with the clock. Its pace is stated against the pipe's own response: one resonance width f₁/Q₁
per 0.3 τ (`SWEEP_CROSSING_TIME_CONSTANTS`), i.e. a rate πf₁²/(0.3·Q₁²) Hz per model second. Every
mode then rises to the same ~0.6 of its steady-state amplitude as the drive passes — a clear peak,
not a settled one; sitting on a resonance is still the slider's and the ladder's job. The default
open pipe sweeps in about 128 s of wall clock at Normal (320 s on Slow); a stopped pipe of the same
length, with half the f₁, takes twice that. While sweeping, crossing to another harmonic does **not**
clear the modal state, so the mode just passed visibly rings down. The sweep ends at the top, when
the driver is switched off, or when the drive is retuned from the ladder.

**When there are nodes to mark.** Nodes belong to one mode's established pattern, not to the drive
frequency, so the node markers follow `standingModeProperty`, read off the modal state every step.
Mode h is the standing mode when (1) its envelope has reached `STANDING_MODE_MIN_FRACTION` = 0.25 of
its resonant amplitude, and (2) at each of h's displacement nodes the other modes together could move
ξ by at most `STANDING_MODE_MAX_IMPURITY` = 0.25 of h's antinode, and likewise p at each pressure
node (worst case, every envelope in phase). Once shown, both thresholds relax by
`STANDING_MODE_HYSTERESIS` = 0.6 before the mode is dropped. Consequences: from rest the markers
appear after τ·ln(4/3) ≈ 0.29 τ, not when the drive lands on the rung; they stay through a ring-down
until the envelope falls to 0.15, i.e. τ·ln(1/0.15) ≈ 1.9 τ after the driver stops; a drive between
two rungs, or a faint off-resonance response, has none; and a sweep lights each mode once, in order.

A driven mode's envelope is not √(aₕ² + (ȧₕ/ωₕ)²): it moves at the drive's ω in steady state and at its
own ωₕ in transient, and dividing by the wrong one inflates a low mode under a high drive by ω/ωₕ.
`modeEnvelope` splits off the closed-form steady part A·cos(Θ − δ) and treats the remainder as a free
oscillation at ωₕ, then sums the two phasors. Comparing envelopes over the whole pipe rather than at
the nodes was also wrong: at h = 4 on a sweep, the lower modes' combined displacement is 27 % of
mode 4's, yet almost none of it falls at mode 4's nodes.

The driver sits at the left end and is whatever kind of source that end admits: a pressure source (a
reed) against a closed end, a volume-velocity source (a jet) at an open one. Each couples to the
quantity its end has an antinode in, so both couple equally to every mode — which is *why* a reed at
the stopped end of a clarinet can excite the whole odd-harmonic ladder.

### Instruments — the same pipe, four ways

Four presets, each nothing more than a length and a termination:

| Preset | Length | Termination | f₁ |
|---|---|---|---|
| Flute (default) | 0.60 m | open–open | 286 Hz |
| Clarinet | 0.60 m | closed–open | 143 Hz |
| Open organ pipe | 1.22 m | open–open | 141 Hz |
| Stopped organ pipe | 1.22 m | closed–open | 70 Hz |

Each preset has a same-length partner with the other termination. The flute and the clarinet are
deliberately given the **same bore length**, so that the octave and the missing harmonics are visibly
attributable to the termination alone. The modal bank here carries 20 modes.

Bar heights in the spectrum are the pipe's own resonant response under an equal-per-mode excitation,
which falls as Qₕ/ωₕ² ∝ 1/h. That rolloff is derived, not a timbre curve drawn to look plausible.

**Choosing the mode.** The pipe sounds one of its own modes: the fundamental, any bar the learner
clicks, or the **register key**'s mode, which is simply the pipe's second rung — h = 2 (an octave) on
an open pipe, h = 3 (a twelfth, 3:1) on a stopped one, because a stopped pipe has no h = 2. A held
register key stays held across presets, so flute → clarinet compares the two jumps. The even slots of
a stopped pipe are drawn as empty sockets and answer "no mode here" when clicked.

**Compare.** The same-length partner's bars are overlaid as dashed outlines, normalised the same way.
An open pipe's bars land exactly in its stopped partner's empty sockets (2·c/4L = c/2L).

**The tone.** "Play sound" plays the sounding mode h at its true SI frequency, together with every
mode the pipe has at a whole multiple of it, each weighted by its bar height (h/m relative to the
sounding mode). A tone at f can only contain multiples of f, and the pipe only reinforces those it
has modes at. On the fundamental this gives the textbook series: 1, 1/3, 1/5, … for a stopped pipe (a
square wave) and 1, 1/2, 1/3, … for an open one (a sawtooth). It sounds only while the clock runs.


## Slow motion

Audible sound is far too fast to animate: the default 1 m pipe's 171.5 Hz fundamental has a 5.8 ms
period, and a pulse crosses the pipe in 2.9 ms. Both would alias into meaningless flicker.

So the **clock** is slowed and the physics is left alone. Every frequency, length and speed in the
model is a true SI value. Two things set how fast the screen looks:

- **A long pipe.** The pipe is drawn at a fixed pixel length whatever its metres, so a longer pipe
  means sound takes longer to cross the same pixels. The default is 1 m (range 0.5–2 m), which puts
  the fundamental at 171.5 Hz rather than the 343 Hz of a 0.5 m pipe, and caps how fast the top of
  the overtone ladder can look.
- **A per-screen clock rate.** Normal speed advances model time at 1/1500 of wall time on
  Reflection (a crossing takes ~4.4 s), 1/400 on Phase, 1/200 on Standing Waves (the fundamental
  appears to oscillate at 0.86 Hz) and 1/300 on Instruments. Phase is slower because its default
  wave is one wavelength long (f = c/L = 343 Hz); the extra factor of two puts that wave at the same
  apparent rate as the Standing Waves fundamental. Instruments keeps its real instrument lengths, so
  its clock is slowed instead; the default flute appears at 0.95 Hz.

Slow, selected by default on the playback radios, multiplies those rates by 0.4: a Reflection
crossing takes about 11 s, and the default fundamental appears to oscillate at 0.34 Hz. The readouts
still report the true frequencies; the default pipe says 171.5 Hz in either speed mode.

## Simplifications and assumptions

- **One-dimensional, linear, lossless air.** Plane waves only, small amplitudes, no viscous or
  thermal losses in the travelling-wave and lattice screens. c = 343 m/s and ρ = 1.204 kg/m³
  (air at 20 °C) are fixed.
- **Ideal ends.** A closed end is perfectly rigid and an open end holds p = 0 exactly; there are no
  end corrections, so real pipes sound a few percent flatter than c/2L or c/4L.
- **Lattice dispersion** on Reflection (see above): the chain is a discretization, kept wide enough
  that the spreading is invisible over a couple of round trips.
- **Damping is a modelling choice.** Q₁ = 12 (real organ pipes: 30–50) and Qₕ = h·Q₁ rather than
  the √f of wall losses, chosen for a findable resonance and a watchable build-up.
- **Instruments are bores, not instruments.** A real clarinet is not a cylinder with a rigid cap, a
  real flute has an embouchure hole rather than a plain open end, tone holes are absent, and neither
  the reed's nor the jet's own harmonic envelope is modelled. What survives — *which* harmonics a
  pipe supports and *where* its fundamental sits — is what the screen is about.
- **Drawn displacements are exaggerated** so the crowding is visible; the system is linear, so this
  changes no physics.
- **Time is slowed** (see *Slow motion*); every frequency and readout is the true SI value.

## Where the numbers come from

Assertions in `tests/` are anchored to textbook and published values rather than to the
implementation, so a wrong constant fails instead of being locked in:

- c/2L and c/4L, and the exact 2:1 octave between them;
- the odd-harmonic series of a stopped pipe;
- ρc ≈ 413 rayl and ρc² ≈ 1.42 × 10⁵ Pa for air at 20 °C;
- the half-power points at fₕ ± f₁/2Q₁ and the build-up constant Q₁/(πf₁), the same for every mode;
- energy conservation and the measured wave speed on the lattice;
- and, most importantly, the reflection signs at each kind of end.

## References

- D. A. Russell, *Acoustics and Vibration Animations* (Penn State) — the displacement / velocity /
  pressure animations whose colour palette the sim follows.
- L. E. Kinsler, A. R. Frey, A. B. Coppens and J. V. Sanders, *Fundamentals of Acoustics* — plane
  waves, specific acoustic impedance ρc, pipe resonances.
- N. H. Fletcher and T. D. Rossing, *The Physics of Musical Instruments* — open and stopped pipes,
  registers, flute and clarinet bores.
