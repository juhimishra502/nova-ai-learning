/**
 * Cheap, side-effect-free WebGL capability probe. Returns false when WebGL is
 * unavailable. Automation is intentionally allowed to use WebGL when the
 * browser supports it so the actual 3D experience can be visually tested.
 */
export function detectWebGL(): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (
      !("WebGLRenderingContext" in window) &&
      !("WebGL2RenderingContext" in window)
    ) {
      return false;
    }
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2") ||
      canvas.getContext("webgl") ||
      canvas.getContext("experimental-webgl");
    return Boolean(gl);
  } catch {
    return false;
  }
}
