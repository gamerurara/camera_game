/**
 * ESM shim for @mediapipe/pose.
 * @tensorflow-models/pose-detection imports named `Pose` from @mediapipe/pose
 * for BlazePose MediaPipe runtime, but @mediapipe/pose ships a UMD script
 * without ESM exports. This app exclusively runs MoveNet (WebGL).
 */
export class Pose {
  setOptions(): void {}
  onResults(): void {}
  async send(): Promise<void> {}
  async close(): Promise<void> {}
  reset(): void {}
}

export default { Pose };
