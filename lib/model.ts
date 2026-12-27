import { z } from "zod";
export const methods = ["Direta", "Poolish", "Biga", "Levain"] as const;
export const gear = ["Pedra refratária", "Forma redonda", "Assadeira"] as const;
export const techniques = [
  "Sova",
  "Dobras",
  "Boleamento",
  "Ponto de véu",
] as const;
const text = z.string().trim().min(1).max(200);
const minutes = z.int().min(1).max(10080);
const pct = z.number().min(0).max(100);
const step = z.object({
  title: text,
  body: z.string().trim().min(1).max(3000),
  min: minutes,
  tech: z.enum(techniques).optional(),
  kind: z.enum(["mix", "ball", "heat", "open", "bake"]).optional(),
});
export const recipe = z
  .object({
    id: z.union([z.uuid(), z.literal("napoli"), z.literal("romana")]),
    name: text,
    desc: z.string().max(500),
    url: z.union([z.literal(""), z.url({ protocol: /^https?$/ })]),
    image: z.enum(["0", "1"]),
    method: z.enum(methods),
    water: pct.min(25),
    salt: pct.max(10),
    oil: pct,
    yeast: pct.max(10),
    prefer: pct.min(1).max(95),
    wet: pct.min(20).max(200),
    rest: minutes,
    extra: z.array(z.object({ name: text, pct: pct.positive() })).max(30),
    steps: z
      .array(step)
      .min(1)
      .max(60)
      .refine((list) => list.filter((x) => x.kind === "bake").length <= 1),
  })
  .refine(
    (r) => r.method === "Direta" || (r.prefer * r.wet) / 100 <= r.water,
    "A água do pré-fermento ultrapassa a hidratação total.",
  )
  .refine(
    (r) => r.method !== "Levain" || r.yeast === 0,
    "Use apenas o levain como fermento neste método.",
  );
export type Recipe = z.infer<typeof recipe>;
export type Step = z.infer<typeof step>;
export const plan = z.object({
  r: recipe,
  count: z.int().min(1).max(50),
  grams: z.number().min(10).max(20000),
  oven: z.enum(gear),
  temp: z.number().min(-10).max(55).nullable(),
  serve: z.int().min(1).max(864000000000000),
  heat: z.int().min(100).max(500),
});
export type Plan = z.infer<typeof plan>;
const batch = z
  .object({
    id: z.uuid(),
    parent: z.uuid().optional(),
    p: plan,
    index: z.int().nonnegative(),
    end: z.int().nonnegative(),
    remaining: z.int().nonnegative(),
    dates: z.array(z.int()).max(120),
    started: z.int().nonnegative(),
    done: z.int().nonnegative(),
    photo: z
      .string()
      .max(5000000)
      .regex(/^(?:data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*)?$/),
    notes: z.string().max(5000),
    tags: z.array(text).max(30),
    change: z.string().max(1000),
    voice: z.array(z.int().nonnegative()).max(120),
  })
  .refine(
    (b) =>
      b.index < steps(b.p).length &&
      b.dates.length === steps(b.p).length &&
      b.dates.every(
        (v, i) => v > 0 && v < b.p.serve && (!i || v > b.dates[i - 1]),
      ),
  );
export const journal = z
  .object({
    version: z.literal(1),
    recipes: z.array(recipe.refine((r) => z.uuid().safeParse(r.id).success)),
    batches: z.array(batch),
    stars: z.array(text),
  })
  .refine(
    (j) =>
      new Set(j.batches.map((b) => b.id)).size === j.batches.length &&
      new Set(j.recipes.map((r) => r.id)).size === j.recipes.length,
  );
export type Batch = z.infer<typeof batch>;
export type Journal = z.infer<typeof journal>;
const base: Recipe = {
  id: "napoli",
  name: "Napolitana",
  desc: "Borda alta e aerada, com centro fino e macio.",
  image: "0",
  url: "",
  method: "Direta",
  water: 65,
  salt: 2.6,
  oil: 0,
  yeast: 0.12,
  prefer: 25,
  wet: 100,
  rest: 720,
  extra: [],
  steps: [
    {
      title: "Misture os ingredientes",
      kind: "mix",
      body: "Dissolva o fermento ou pré-fermento na água. Junte a farinha e misture até não sobrar farinha seca. Incorpore o sal e os demais ingredientes da massa.",
      min: 10,
    },
    {
      title: "Sove a massa",
      body: "Empurre com a base da mão, dobre sobre si e gire um quarto de volta. Repita até ficar lisa e elástica. Se rasgar ao esticar, deixe descansar antes de continuar.",
      min: 10,
      tech: "Sova",
    },
    {
      title: "Descanse a massa",
      body: "Cubra a tigela e deixe descansar na bancada, longe do sol.",
      min: 30,
    },
    {
      title: "Faça as dobras",
      body: "Com a mão úmida, puxe uma borda sem rasgar e dobre até o centro. Gire a tigela e repita nos quatro lados.",
      min: 5,
      tech: "Dobras",
    },
    {
      title: "Fermente na geladeira",
      body: "Tampe o recipiente deixando espaço para crescer. Leve à geladeira. Observe o aumento de volume e as pequenas bolhas.",
      min: 1200,
    },
    {
      title: "Divida e boleie",
      kind: "ball",
      body: "Dobre as pontas para baixo e arraste cada porção sobre a bancada até a superfície ficar lisa. Deixe a emenda para baixo.",
      min: 10,
      tech: "Boleamento",
    },
    {
      title: "Deixe crescer",
      body: "Cubra as porções e deixe na bancada até a massa ficar fofa e relaxada. O tempo varia com a temperatura.",
      min: 105,
    },
    {
      title: "Preaqueça o forno",
      body: "Mantenha as porções cobertas enquanto o forno aquece.",
      min: 50,
      kind: "heat",
    },
    {
      title: "Abra e cubra",
      body: "Pressione do centro para fora, preservando a borda. Para cada disco, espalhe 70 g de tomate amassado e 80 g de muçarela escorrida.",
      min: 10,
      kind: "open",
    },
    {
      title: "Asse a pizza",
      body: "Retire quando o fundo estiver dourado e a borda corada. Finalize com manjericão e um fio de azeite.",
      min: 10,
      kind: "bake",
    },
  ],
};
export const house = [
  base,
  {
    ...base,
    id: "romana",
    image: "1",
    name: "Romana de assadeira",
    desc: "Massa leve por dentro, com base bem crocante.",
    water: 75,
    oil: 3,
    yeast: 0.2,
    steps: base.steps.map((s) =>
      s.kind === "open"
        ? {
            ...s,
            body: "Espalhe a massa na assadeira untada sem esmagar as bolhas. Para cada 500 g de massa, use 100 g de molho, 120 g de muçarela e 50 g de calabresa já refogada.",
          }
        : s.kind === "bake"
          ? {
              ...s,
              min: 20,
              body: "Asse na grade inferior e verifique o fundo. Retire quando estiver crocante e o queijo derretido.",
            }
          : s.title.startsWith("Fermente")
            ? { ...s, min: 600 }
            : s,
    ),
  },
] satisfies Recipe[];
export const fmt = (n: number) =>
  n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
export function quantities(r: Recipe, mass: number) {
  const flour =
    (mass * 100) /
    (100 +
      r.water +
      r.salt +
      r.oil +
      r.yeast +
      r.extra.reduce((s, e) => s + e.pct, 0));
  const pre = r.method === "Direta" ? 0 : (flour * r.prefer) / 100;
  const water = (pre * r.wet) / 100;
  const yeast = (flour * r.yeast) / 100;
  const group = (items: [string, number][]) =>
    items.filter(([, g]) => g > 1e-8);
  return {
    flour,
    starter: group([
      ["Farinha", pre],
      ["Água", water],
      ["Fermento seco instantâneo", pre ? yeast : 0],
    ]),
    final: group([
      [r.method, pre + water + (pre ? yeast : 0)],
      ["Farinha", flour - pre],
      ["Água", (flour * r.water) / 100 - water],
      ["Fermento seco instantâneo", pre ? 0 : yeast],
      ["Sal", (flour * r.salt) / 100],
      ["Azeite", (flour * r.oil) / 100],
      ...r.extra.map(
        (e) => [e.name, (flour * e.pct) / 100] as [string, number],
      ),
    ]),
  };
}
export function steps(p: Plan) {
  const { r, count, grams, oven, heat } = p;
  const list: Step[] = [];
  if (r.method !== "Direta")
    list.push({
      title: "Prepare o " + r.method,
      body:
        r.method === "Levain"
          ? "Separe o peso indicado de levain ativo na hidratação escolhida. Reserve este tempo para a maturação da sua alimentação habitual. Use no pico, com bolhas e volume aumentado."
          : "Misture apenas os ingredientes do pré-fermento. " +
            (r.method === "Biga"
              ? "Deixe em grumos, sem sovar. "
              : "Misture até ficar uniforme. ") +
            "Cubra e deixe em ambiente fresco até ficar aerado. Confira antes se a cozinha estiver quente.",
      min: r.rest,
    });
  for (const s of r.steps) {
    let prefix = "";
    if (s.kind === "ball")
      prefix = "Faça " + count + " porção(ões) de " + fmt(grams) + " g. ";
    if (s.kind === "heat")
      prefix =
        "Aqueça a " +
        heat +
        " °C. " +
        (oven === gear[0]
          ? "Coloque a pedra no forno ainda frio. "
          : "Unte a " + oven.toLowerCase() + " e reserve fora do forno. ");
    if (s.kind === "open")
      prefix =
        oven === gear[0]
          ? "Abra na pá enfarinhada. "
          : "Abra na " + oven.toLowerCase() + " untada. ";
    if (s.kind === "bake")
      prefix =
        oven === gear[0]
          ? "Deslize a pizza sobre a pedra quente. "
          : "Leve a " + oven.toLowerCase() + " ao forno. ";
    for (let i = 0; i < (s.kind === "bake" ? count : 1); i++)
      list.push({
        ...s,
        title:
          s.title +
          (s.kind === "bake" && count > 1
            ? " (" + (i + 1) + "/" + count + ")"
            : ""),
        body: prefix + s.body,
      });
  }
  return list;
}
export const duration = (p: Plan) => steps(p).reduce((a, s) => a + s.min, 0);
export function schedule(p: Plan) {
  let time = p.serve;
  return steps(p)
    .reverse()
    .map((s) => (time -= s.min * 60000))
    .reverse();
}
export function delay(b: Batch, min: number) {
  const ms = min * 60000;
  return {
    ...b,
    p: { ...b.p, serve: b.p.serve + ms },
    dates: b.dates.map((d, i) => (i < b.index ? d : d + ms)),
  };
}
export function fresh(r: Recipe): Plan {
  const date = new Date();
  date.setDate(date.getDate() + 2);
  date.setHours(20, 0, 0, 0);
  return {
    r,
    count: 2,
    grams: r.image === "0" ? 270 : 500,
    oven: r.image === "0" ? gear[0] : gear[2],
    temp: null,
    heat: 250,
    serve: date.getTime(),
  };
}
export const dateLabel = (ms: number) =>
  new Date(ms).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
export const span = (m: number) =>
  [m >= 60 ? Math.floor(m / 60) + " h" : "", m % 60 ? (m % 60) + " min" : ""]
    .join(" ")
    .trim();
export function calendar(b: Batch) {
  const iso = (n: number) =>
    new Date(n).toISOString().replace(/[-:]|\.\d{3}/g, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Mao na Massa//PT",
  ];
  steps(b.p).forEach((s, i) =>
    lines.push(
      "BEGIN:VEVENT",
      "UID:" + b.id + "-" + i + "@mao-na-massa",
      "DTSTAMP:" + iso(Date.now()),
      "DTSTART:" + iso(b.dates[i]),
      "DTEND:" + iso(b.dates[i] + s.min * 60000),
      "SUMMARY:" + s.title.replace(/[\\,;]/g, "\\$&").replace(/[\r\n]+/g, " "),
      "BEGIN:VALARM",
      "TRIGGER:PT0S",
      "ACTION:DISPLAY",
      "DESCRIPTION:Hora de preparar a pizza",
      "END:VALARM",
      "END:VEVENT",
    ),
  );
  return [...lines, "END:VCALENDAR", ""].join("\r\n");
}
