import { test, expect } from "vitest";
import {
  house,
  fresh,
  quantities,
  methods,
  schedule,
  steps,
  recipe,
  journal,
} from "../lib/model";
test.each(methods)(
  "preserva o peso e desconta a farinha do pré-fermento em %s",
  (method) => {
    const r = {
      ...house[0],
      method,
      wet: method === "Biga" ? 45 : 100,
      yeast: method === "Levain" ? 0 : 0.1,
    };
    const q = quantities(r, 1080);
    expect(q.final.reduce((s, [, n]) => s + n, 0)).toBeCloseTo(1080);
    const total = (key: string) =>
      [...q.starter, ...q.final].reduce(
        (s, [k, v]) => s + (k === key ? v : 0),
        0,
      );
    expect(total("Farinha")).toBeCloseTo(q.flour);
    expect(total("Água")).toBeCloseTo(q.flour * 0.65);
  },
);
test("rejeita água insuficiente, links de script e backups inválidos", () => {
  expect(
    recipe.safeParse({ ...house[0], method: "Poolish", prefer: 90 }).success,
  ).toBe(false);
  expect(
    recipe.safeParse({ ...house[0], url: "javascript:alert(1)" }).success,
  ).toBe(false);
  expect(
    journal.safeParse({ version: 1, recipes: [], batches: [{}], stars: [] })
      .success,
  ).toBe(false);
});
test("reserva uma cocção por pizza e termina no jantar", () => {
  const p = fresh(house[0]);
  expect(schedule(p).at(-2)).toBe(p.serve - 20 * 60000);
  expect(steps(p).filter((s) => s.kind === "bake")).toHaveLength(2);
});
