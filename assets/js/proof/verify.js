// Runs the MM0 verifier (mm0-c, compiled to WebAssembly) on a theorem and its proof.
import { specification, mmb } from './mm0.js';

let module_;
export async function verifier(bytes = null) {
  module_ ??= WebAssembly.compile(bytes ?? await (await fetch(new URL('../../wasm/mm0-c.wasm', import.meta.url))).arrayBuffer());
  return module_;
}
/** True if mm0-c accepts the .mmb as a proof of what the .mm0 says. */
export async function check(spec, proof, bytes = null) {
  const { exports: x } = await WebAssembly.instantiate(await verifier(bytes)); // a fresh one: the verifier keeps global state
  const text = new TextEncoder().encode(spec);
  if (text.length >= 1 << 20 || proof.length >= 1 << 20) return false;
  new Uint8Array(x.memory.buffer, x.spec_buffer(), text.length).set(text);
  new Uint8Array(x.memory.buffer, x.proof_buffer(), proof.length).set(proof);
  try { x.run(text.length, proof.length); return true; } catch { return false; }
}
export const verify = (thm, bytes = null) => check(specification(thm), mmb(thm), bytes);
