/**
 * World Editor's terrain fog in the shaders that light (see lighting.ts): a surface fades to the fog's colour by how far
 * it is from the camera's eye. Linear fog goes from none at `start` to all at `end`. The exponential styles thicken by
 * `density` over the distance past `start`, counted in stretches of `end - start`; how the game reads the density is not
 * measured.
 */
import type { MapFog } from "../../bridge/index.ts";
import { rgb } from "./color.ts";

/** The fog of one frame: the map's, and where the camera's eye is. */
export type FogAt = MapFog & { eye: ArrayLike<number> };

export const fogUniforms = ["fogStyle", "fogRange", "fogDensity", "fogColor", "fogEye"];

/** `vec3 fogged(vec3 rgb, vec3 world)`, and `float unfogged(vec3 world)`: how much of a surface the fog leaves. */
export const fogGlsl = `
uniform int fogStyle;
uniform vec2 fogRange;
uniform float fogDensity;
uniform vec3 fogColor;
uniform vec3 fogEye;
float unfogged(vec3 world) {
  if (fogStyle < 0) return 1.0;
  float past = (distance(world, fogEye) - fogRange.x) / max(fogRange.y - fogRange.x, 1.0);
  if (fogStyle == 0) return 1.0 - clamp(past, 0.0, 1.0);
  float thick = fogDensity * max(past, 0.0);
  return exp(-(fogStyle == 1 ? thick : thick * thick));
}
vec3 fogged(vec3 rgb, vec3 world) {
  return mix(fogColor, rgb, unfogged(world));
}`;

/** Sets `fogGlsl`'s uniforms on the program in use; null for no fog. */
export function setFogUniforms(
  gl: WebGL2RenderingContext,
  uniforms: Record<string, WebGLUniformLocation | null>,
  fog: FogAt | null,
): void {
  gl.uniform1i(uniforms.fogStyle ?? null, fog ? fog.style : -1);
  if (!fog) return;
  gl.uniform2f(uniforms.fogRange ?? null, fog.start, fog.end);
  gl.uniform1f(uniforms.fogDensity ?? null, fog.density);
  gl.uniform3fv(uniforms.fogColor ?? null, rgb(fog.color));
  gl.uniform3f(uniforms.fogEye ?? null, fog.eye[0] ?? 0, fog.eye[1] ?? 0, fog.eye[2] ?? 0);
}
