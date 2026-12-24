import { StringUtils } from "scenerystack/phetcommon";
import { PHASE_KEYBOARD_DRAG_SETTINGS, REFERENCE_MARKER_NODE_SETTINGS } from "../../StandingWavesConstants.js";
/**
 * ReferenceMarkerNode.ts
 *
 * A draggable marker on one point of the air column, carrying two arrows: the
 * particle's **displacement** from equilibrium (black/grey) and its **velocity**
 * (red).
 *
 * ── What it is for ───────────────────────────────────────────────────────────
 *
 * Both arrows point *along the pipe*, because both quantities are longitudinal.
 * Watching them at one point is what turns the abstract phase relationship into
 * something observed: the velocity arrow reaches its longest exactly as the
 * displacement arrow passes through zero, and — the actual lesson — whether the
 * velocity arrow points the same way as the pressure trace's peak depends on which
 * way the wave is going.
 *
 * Draggable by pointer and by keyboard, since a control that can only be reached
 * with a mouse is not a control for everyone.
 */

import { type NumberProperty, Property, type TReadOnlyProperty } from "scenerystack/axon";
import { Bounds2, type Range, toFixed, Vector2, Vector2Property } from "scenerystack/dot";
import { Shape } from "scenerystack/kite";
import { Circle, DragListener, KeyboardDragListener, Node, Path, Text } from "scenerystack/scenery";
import { ArrowNode, PhetFont } from "scenerystack/scenery-phet";
import StandingWavesColors from "../../StandingWavesColors.js";
import { PIPE_BORE_HEIGHT } from "../../StandingWavesConstants.js";

const LABEL_FONT = new PhetFont({ size: REFERENCE_MARKER_NODE_SETTINGS.LABEL_FONT_SIZE, weight: "bold" });

/** Radius of the dot marking the particle being followed. */
const DOT_RADIUS: number = REFERENCE_MARKER_NODE_SETTINGS.DOT_RADIUS;

/** Vertical offsets of the two arrows from the bore centreline, in view pixels. */
const DISPLACEMENT_ARROW_Y = -PIPE_BORE_HEIGHT * 0.28;
const VELOCITY_ARROW_Y = PIPE_BORE_HEIGHT * 0.28;

const ARROW_OPTIONS = {
  headHeight: REFERENCE_MARKER_NODE_SETTINGS.ARROW_OPTIONS_HEAD_HEIGHT,
  headWidth: REFERENCE_MARKER_NODE_SETTINGS.ARROW_OPTIONS_HEAD_WIDTH,
  tailWidth: REFERENCE_MARKER_NODE_SETTINGS.ARROW_OPTIONS_TAIL_WIDTH,
} as const;

export type ReferenceMarkerNodeOptions = {
  /** Drawn length of the bore, in view pixels. */
  viewLength: number;
  /** Model positions the marker may take (m). */
  positionRange: Range;
  /** Marker position along the pipe (m). */
  positionProperty: NumberProperty;
  /** Peak velocity-arrow length, in view pixels. */
  maxArrowLength: number;
  /**
   * Peak drawn displacement of the particles in the bore, in view pixels. The dot
   * and the displacement arrow use this, so they move exactly as far as the
   * particles around them.
   */
  particleAmplitude: number;
  /** Accessible name for the draggable marker. */
  accessibleName: TReadOnlyProperty<string>;
  /** Pattern announcing where a drag left the marker, with `{{value}}` in metres. */
  positionResponse: TReadOnlyProperty<string>;
  /** Caption drawn above the marker. */
  caption: TReadOnlyProperty<string>;
  /** Whether the marker is shown; hidden, it also drops out of the focus order. */
  visibleProperty: TReadOnlyProperty<boolean>;
};

export class ReferenceMarkerNode extends Node {
  private readonly displacementArrow: ArrowNode;
  private readonly velocityArrow: ArrowNode;
  private readonly dot: Circle;
  private readonly maxArrowLength: number;
  private readonly particleAmplitude: number;
  private readonly disposeReferenceMarkerNode: () => void;

  public constructor(options: ReferenceMarkerNodeOptions) {
    super({
      // A plain Node needs these to be reachable at all; without them the keyboard
      // listener below would never receive a key.
      tagName: "div",
      focusable: true,
      accessibleName: options.accessibleName,
      visibleProperty: options.visibleProperty,
    });

    this.maxArrowLength = options.maxArrowLength;
    this.particleAmplitude = options.particleAmplitude;

    // A full-height guide line, so the marker's position can be read against the
    // traces stacked below the pipe.
    const guide = new Path(Shape.lineSegment(0, -PIPE_BORE_HEIGHT / 2, 0, PIPE_BORE_HEIGHT / 2), {
      stroke: StandingWavesColors.nodeMarkerColorProperty,
      lineWidth: 1,
      lineDash: [
        REFERENCE_MARKER_NODE_SETTINGS.GUIDE_LINE_DASH_DASH,
        REFERENCE_MARKER_NODE_SETTINGS.GUIDE_LINE_DASH_DASH,
      ],
    });
    this.addChild(guide);

    this.displacementArrow = new ArrowNode(0, DISPLACEMENT_ARROW_Y, 1, DISPLACEMENT_ARROW_Y, {
      ...ARROW_OPTIONS,
      fill: StandingWavesColors.displacementColorProperty,
      stroke: null,
    });
    this.velocityArrow = new ArrowNode(0, VELOCITY_ARROW_Y, 1, VELOCITY_ARROW_Y, {
      ...ARROW_OPTIONS,
      fill: StandingWavesColors.velocityColorProperty,
      stroke: null,
    });
    this.addChild(this.displacementArrow);
    this.addChild(this.velocityArrow);

    this.dot = new Circle(DOT_RADIUS, {
      fill: StandingWavesColors.nodeMarkerColorProperty,
    });
    this.addChild(this.dot);

    const caption = new Text(options.caption, {
      font: LABEL_FONT,
      fill: StandingWavesColors.nodeMarkerColorProperty,
      centerX: 0,
      bottom: -PIPE_BORE_HEIGHT / 2 - REFERENCE_MARKER_NODE_SETTINGS.CAPTION_BOTTOM_OFFSET,
      maxWidth: REFERENCE_MARKER_NODE_SETTINGS.CAPTION_MAX_WIDTH,
    });
    this.addChild(caption);

    // ── Position ──────────────────────────────────────────────────────────────
    const modelToViewX = (position: number): number => (position / options.positionRange.max) * options.viewLength;
    const viewToModelX = (viewX: number): number =>
      options.positionRange.constrainValue((viewX / options.viewLength) * options.positionRange.max);

    const onPosition = (position: number): void => {
      this.x = modelToViewX(position);
    };
    options.positionProperty.link(onPosition);

    // Pointer drag: horizontal only — the marker follows a point *in the pipe*, and
    // the pipe has one dimension. The grab offset is captured on start so the marker
    // does not jump to centre itself under the pointer.
    // Spoken once per drag, when it ends: where the point was left along the pipe.
    const announcePosition = (): void => {
      this.addAccessibleResponse(
        StringUtils.fillIn(options.positionResponse, { value: toFixed(options.positionProperty.value, 2) }),
      );
    };

    let grabOffsetX = 0;
    const dragListener = new DragListener({
      start: (event) => {
        grabOffsetX = this.globalToParentPoint(event.pointer.point).x - this.x;
      },
      drag: (event) => {
        const parentX = this.globalToParentPoint(event.pointer.point).x;
        options.positionProperty.value = viewToModelX(parentX - grabOffsetX);
      },
      end: announcePosition,
    });
    this.addInputListener(dragListener);

    // Drive position through a Vector2Property so KeyboardDragListener never needs
    // a drag: callback (under fuzzBoard, stepTimer can fire after the pointer is
    // cleared and drag: would assert "pointer must be assigned"). Left/right only —
    // the pipe has one dimension, so up/down are not bound.
    const positionRange = options.positionRange;
    const keyboardPositionProperty = new Vector2Property(new Vector2(options.positionProperty.value, 0));
    const keyboardDragBoundsProperty = new Property(new Bounds2(positionRange.min, 0, positionRange.max, 0));
    const syncMarkerFromKeyboard = (position: Vector2) => {
      options.positionProperty.value = positionRange.constrainValue(position.x);
    };
    const syncKeyboardFromMarker = (position: number) => {
      if (keyboardPositionProperty.value.x !== position) {
        keyboardPositionProperty.value = new Vector2(position, 0);
      }
    };
    keyboardPositionProperty.lazyLink(syncMarkerFromKeyboard);
    options.positionProperty.lazyLink(syncKeyboardFromMarker);
    const keyboardDragListener = new KeyboardDragListener({
      positionProperty: keyboardPositionProperty,
      dragBoundsProperty: keyboardDragBoundsProperty,
      keyboardDragDirection: "leftRight",
      dragDelta: PHASE_KEYBOARD_DRAG_SETTINGS.DRAG_DELTA_M,
      shiftDragDelta: PHASE_KEYBOARD_DRAG_SETTINGS.SHIFT_DRAG_DELTA_M,
      moveOnHoldDelay: PHASE_KEYBOARD_DRAG_SETTINGS.MOVE_ON_HOLD_DELAY_MS,
      moveOnHoldInterval: PHASE_KEYBOARD_DRAG_SETTINGS.MOVE_ON_HOLD_INTERVAL_MS,
      end: announcePosition,
    });
    this.addInputListener(keyboardDragListener);

    this.disposeReferenceMarkerNode = () => {
      options.positionProperty.unlink(onPosition);
      keyboardPositionProperty.unlink(syncMarkerFromKeyboard);
      options.positionProperty.unlink(syncKeyboardFromMarker);
      dragListener.dispose();
      keyboardDragListener.dispose();
      keyboardPositionProperty.dispose();
      keyboardDragBoundsProperty.dispose();
    };
  }

  /**
   * Redraws the two arrows.
   *
   * @param displacementFraction - ξ as a fraction of the wave's peak, −1 … 1
   * @param velocityFraction - u as a fraction of the wave's peak, −1 … 1
   */
  public update(displacementFraction: number, velocityFraction: number): void {
    // The displacement arrow is drawn on the particles' scale, so its tip sits level
    // with the dot: it shows how far the followed particle actually is from rest.
    setArrow(this.displacementArrow, displacementFraction * this.particleAmplitude, DISPLACEMENT_ARROW_Y);
    setArrow(this.velocityArrow, velocityFraction * this.maxArrowLength, VELOCITY_ARROW_Y);
    // The dot rides with the particle it is following, on the particles' own scale,
    // so the marker's dot and the surrounding particles move together.
    this.dot.centerX = displacementFraction * this.particleAmplitude;
  }

  public override dispose(): void {
    this.disposeReferenceMarkerNode();
    super.dispose();
  }
}

/**
 * Points an arrow along the pipe with the given signed length.
 *
 * ArrowNode collapses to nothing when its tail and tip coincide, which is exactly
 * what should happen at a zero crossing, so a near-zero length is left as a
 * degenerate arrow rather than being given a minimum.
 */
function setArrow(arrow: ArrowNode, signedLength: number, y: number): void {
  arrow.setTailAndTip(0, y, signedLength, y);
}
