/**
 * Keyboard dragging of the Phase screen's reference point and neighbour pair: one key
 * press moves a small fixed distance, and the end of a drag says where it stopped.
 */
import { BooleanProperty, NumberProperty, StringProperty } from "scenerystack/axon";
import { Range } from "scenerystack/dot";
import { KeyboardDragListener, type Node } from "scenerystack/scenery";
import { describe, expect, it, vi } from "vitest";
import { PhaseModel } from "../src/phase-relationships/model/PhaseModel.js";
import { NeighbourPairNode } from "../src/phase-relationships/view/NeighbourPairNode.js";
import { ReferenceMarkerNode } from "../src/phase-relationships/view/ReferenceMarkerNode.js";

/** The listener's private parts that a real key event would drive. */
type ListenerInternals = {
  rightKeyDownProperty: { value: boolean };
  callbackTimer: { fire(): void };
  dragEndAction: { execute(): void };
};

function keyboardListenerOf(node: Node): KeyboardDragListener {
  const listener = node.inputListeners.find((candidate) => candidate instanceof KeyboardDragListener);
  if (!(listener instanceof KeyboardDragListener)) {
    throw new Error("no KeyboardDragListener");
  }
  return listener;
}

/** Presses the right arrow for one step and releases it. */
function tapRight(node: Node): void {
  const internals = keyboardListenerOf(node) as unknown as ListenerInternals;
  internals.rightKeyDownProperty.value = true;
  internals.callbackTimer.fire();
  internals.rightKeyDownProperty.value = false;
  internals.dragEndAction.execute();
}

function expectFineSteps(node: Node, positionProperty: NumberProperty): void {
  const listener = keyboardListenerOf(node);
  expect(listener.dragSpeed).toBe(0);
  expect(listener.shiftDragSpeed).toBe(0);
  expect(listener.shiftDragDelta).toBeCloseTo(0.01, 12);

  const respond = vi.spyOn(node, "addAccessibleResponse").mockImplementation(() => undefined);
  positionProperty.value = 0.35;
  tapRight(node);
  expect(positionProperty.value).toBeCloseTo(0.4, 12);
  expect(respond).toHaveBeenCalledTimes(1);
  expect(respond).toHaveBeenCalledWith(expect.stringContaining("0.40"));
}

describe("one arrow-key press", () => {
  it("moves the reference point 5 cm and announces it", () => {
    const positionProperty = new NumberProperty(0.35, { range: new Range(0, 1) });
    const node = new ReferenceMarkerNode({
      viewLength: 700,
      positionRange: new Range(0, 1),
      positionProperty,
      maxArrowLength: 50,
      particleAmplitude: 17,
      accessibleName: new StringProperty("Reference point"),
      positionResponse: new StringProperty("{{value}} metres"),
      caption: new StringProperty("Reference point"),
      visibleProperty: new BooleanProperty(true),
    });
    expectFineSteps(node, positionProperty);
    node.dispose();
  });

  it("moves the neighbour pair 5 cm and announces it", () => {
    const model = new PhaseModel();
    const node = new NeighbourPairNode(model, { viewLength: 700, particleAmplitude: 17 });
    expectFineSteps(node, model.pairPositionProperty);
    node.dispose();
    model.dispose();
  });
});
