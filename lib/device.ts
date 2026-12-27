import { get, update } from "idb-keyval";
import { journal, type Journal } from "./model";
const key = "caderno-v1";
export const empty: Journal = {
  version: 1,
  recipes: [],
  batches: [],
  stars: [],
};
export async function load() {
  return journal.parse((await get(key)) ?? empty);
}
export async function persist(change: (j: Journal) => Journal) {
  let next: Journal = empty;
  await update<Journal>(key, (current) => {
    next = journal.parse(change(current ?? empty));
    return next;
  });
  return next;
}
export function download(content: string, name: string, type: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
export async function photo(file: File) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}
let audio: AudioContext | undefined;
export function beep(length = 0.09) {
  try {
    audio ??= new AudioContext();
    void audio.resume();
    const o = audio.createOscillator(),
      g = audio.createGain();
    o.frequency.value = 740;
    g.gain.value = 0.24;
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + length);
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + length);
  } catch {
    /* visual feedback remains available */
  }
}
