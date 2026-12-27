import { useState } from "react";
import {
  Check,
  Clock3,
  CalendarPlus,
  Minus,
  Plus,
  Droplets,
  Utensils,
  ArrowLeft,
  ArrowRight,
  Eye,
  ChefHat,
  ExternalLink,
  Wheat,
  Scale,
  Flame,
} from "lucide-react";
import { Demo, hand, tips } from "./demo";
import {
  type Plan,
  type Recipe,
  type Step,
  house,
  techniques,
  fresh,
  fmt,
  steps,
  quantities,
  span,
  duration,
} from "@/lib/model";
import { Button } from "./ui/button";
const pantry: Record<string, number> = {
  Farinha: 0,
  Água: 1,
  "Fermento seco instantâneo": 2,
  Sal: 3,
  Azeite: 4,
  Biga: 5,
  Levain: 5,
  Poolish: 5,
  Tomate: 6,
  Molho: 6,
  Muçarela: 7,
  Manjericão: 8,
};
type Measure = [string, number];
export function Item({ name }: { name: string }) {
  return pantry[name] !== undefined ? (
    <img className="foodIcon" src={"/item" + pantry[name] + ".webp"} alt="" />
  ) : (
    <Utensils />
  );
}
export function Measures({ items }: { items: Measure[] }) {
  const [checked, set] = useState<number[]>([]);
  return (
    <div className="measures">
      {items.map(([name, n], i) => (
        <button
          type="button"
          key={i}
          aria-pressed={checked.includes(i)}
          onClick={() =>
            set((old) =>
              old.includes(i) ? old.filter((v) => v !== i) : [...old, i],
            )
          }
        >
          <Item name={name} />
          <span>
            <b>{n < 0.01 ? "< 0,01" : fmt(n)} g</b>
            <small>{name}</small>
          </span>
          {checked.includes(i) && <Check />}
        </button>
      ))}
    </div>
  );
}
const photos: Record<string, number> = {
  "Descanse a massa": 1,
  "Fermente na geladeira": 2,
  "Deixe crescer": 3,
};
function photo(s: Step, p: Plan) {
  if (s.tech) return hand(techniques.indexOf(s.tech), 1);
  const pan = p.r.image === "1";
  if (s.kind === "ball") return hand(2, 2);
  if (s.kind === "heat" && p.oven !== "Pedra refratária") return null;
  const n = s.kind
    ? { mix: 0, open: pan ? 6 : 5, heat: 4, bake: pan ? 8 : 7 }[s.kind]
    : photos[s.title];
  return n === undefined ? null : "/step" + n + ".webp";
}
function toppings(p: Plan): Measure[] {
  const open = p.r.steps.find((s) => s.kind === "open");
  if (
    !open ||
    !house.some((r) =>
      r.steps.some((s) => s.kind === "open" && s.body === open.body),
    )
  )
    return [];
  return open.body.includes("calabresa")
    ? [
        ["Molho", p.grams * 0.2],
        ["Muçarela", p.grams * 0.24],
        ["Calabresa refogada", p.grams * 0.1],
      ]
    : [
        ["Tomate", 70],
        ["Muçarela", 80],
      ];
}
const checks: Record<string, string> = {
  "Misture os ingredientes": "Não deve sobrar farinha seca no fundo.",
  "Descanse a massa": "A superfície continua úmida.",
  "Fermente na geladeira": "Procure bolhas e aumento de volume.",
  "Deixe crescer": "As porções estão fofas e relaxadas.",
  "Preaqueça o forno": "Confira a temperatura antes de abrir a massa.",
  "Abra e cubra": "Preserve o ar nas bordas.",
};
export function StepGuide({
  s,
  p,
  slow = false,
}: {
  s: Step;
  p: Plan;
  slow?: boolean;
}) {
  const [testOpen, setTestOpen] = useState(false);
  const tech = s.tech ? techniques.indexOf(s.tech) : -1;
  const src = photo(s, p);
  const q = quantities(p.r, p.count * p.grams);
  const pre = s.title === "Prepare o " + p.r.method && p.r.method !== "Direta";
  const items =
    s.kind === "mix"
      ? q.final
      : pre
        ? q.starter
        : s.kind === "open"
          ? toppings(p)
          : [];
  const original = house.some((r) =>
    r.steps.some((v) => s.title.startsWith(v.title) && s.body.endsWith(v.body)),
  );
  const tip =
    tech >= 0
      ? tips[tech]
      : original
        ? s.kind === "bake"
          ? "Fundo dourado e bordas coradas."
          : checks[s.title]
        : null;
  let copy = s.body;
  if (original) {
    if (s.kind === "mix")
      copy =
        (p.r.method === "Direta"
          ? p.r.yeast
            ? "Dissolva o fermento na água. "
            : "Coloque a água na tigela. "
          : "Misture o pré-fermento à água restante. ") +
        "Junte a farinha. Acrescente o sal" +
        (p.r.oil ? " e o azeite" : "") +
        (p.r.extra.length ? " e os demais ingredientes" : "") +
        ".";
    if (s.kind === "open")
      copy =
        s.body.split(" Para cada")[0] + " Distribua o molho e a cobertura.";
    if (s.kind === "heat")
      copy = s.body
        .replace(
          "Aqueça a " + p.heat + " °C. ",
          p.oven === "Pedra refratária" ? "Aqueça a " + p.heat + " °C. " : "",
        )
        .replace(
          "Mantenha as porções cobertas enquanto o forno aquece.",
          "Deixe a massa coberta.",
        );
    if (s.kind === "bake")
      copy = s.body.replace(
        "Retire quando o fundo estiver dourado e a borda corada. ",
        "",
      );
    if (s.title === "Fermente na geladeira")
      copy =
        "Tampe o recipiente e leve à geladeira. Deixe espaço para a massa crescer.";
    if (s.title === "Deixe crescer")
      copy =
        "Cubra as porções e deixe na bancada. O tempo varia com a temperatura.";
  }
  return (
    <div className="stepGuide">
      {tech >= 0 ? (
        <Demo index={tech} slow={slow} />
      ) : src ? (
        <img className="stepPhoto" src={src} alt={s.title} />
      ) : (
        <div className="stepObject">
          {pre ? (
            <Item name={p.r.method} />
          ) : s.kind === "heat" ? (
            <div className="oven">
              <Flame /> {p.heat} °C
            </div>
          ) : (
            <ChefHat />
          )}
        </div>
      )}
      {s.kind === "ball" && original && (
        <b className="weight">
          <Scale /> {p.count} × {fmt(p.grams)} g
        </b>
      )}
      {(tech < 0 || !original) && <p className="action">{copy}</p>}
      {items.length > 0 && (
        <div>
          {s.kind === "open" && <b>Para cada pizza</b>}
          <Measures items={items} />
        </div>
      )}
      {tip && (
        <div className="point">
          <Eye />
          {tip}
        </div>
      )}
      {original && s.tech === "Sova" && (
        <details onToggle={(e) => setTestOpen(e.currentTarget.open)}>
          <summary>Como testar o ponto de véu</summary>
          {testOpen && <Demo index={3} slow={slow} />}
        </details>
      )}
    </div>
  );
}
export function RecipeView({
  r,
  go,
}: {
  r: Recipe;
  go: (path: string) => void;
}) {
  const [count, setCount] = useState(2);
  const p = { ...fresh(r), count };
  const list = steps(p).filter(
    (s, i, a) =>
      s.kind !== "bake" || i === a.findIndex((x) => x.kind === "bake"),
  );
  const [i, select] = useState(0);
  const step = list[i];
  const q = quantities(r, p.grams * count);
  const top = toppings(p);
  const home = house.some((v) => v.id === r.id);
  function focus(n: number) {
    select(n);
    requestAnimationFrame(() => {
      document
        .querySelector(".stepStrip [aria-current]")
        ?.scrollIntoView({ block: "nearest", inline: "center" });
      document.querySelector(".walk")?.scrollIntoView({ block: "start" });
    });
  }
  return (
    <div className="book">
      <aside className="recipeSide">
        <div className="recipeCover">
          <img src={"/" + r.image + ".webp"} alt="" />
          <div>
            <small>{r.method === "Direta" ? "Massa direta" : r.method}</small>
            <h1>{r.name}</h1>
            <p>{r.desc}</p>
          </div>
        </div>
        <div className="facts">
          <span>
            <Clock3 /> {span(duration(p))}
          </span>
          <span>
            <Droplets /> {fmt(r.water)}%
          </span>
          <span>
            <Flame /> {p.heat} °C
          </span>
        </div>
        <div className="yield">
          <span>
            {count} {count === 1 ? "pizza" : "pizzas"} de {p.grams} g
          </span>
          <div>
            <button
              disabled={count === 1}
              aria-label="Uma pizza a menos"
              onClick={() => setCount(count - 1)}
            >
              <Minus />
            </button>
            <button
              disabled={count === 50}
              aria-label="Uma pizza a mais"
              onClick={() => setCount(count + 1)}
            >
              <Plus />
            </button>
          </div>
        </div>
        <Button
          className="planRecipe"
          onClick={() => go("planejar/" + r.id + "//" + count)}
        >
          <CalendarPlus />
          Planejar fornada
        </Button>
        <details className="pantry">
          <summary>
            <strong>
              <Wheat /> Ingredientes
            </strong>
            <span>{fmt(p.grams * count)} g de massa</span>
          </summary>
          <div key={count} className="stock">
            {q.starter.length > 0 && (
              <>
                <h3>{r.method}</h3>
                <Measures items={q.starter} />
              </>
            )}
            <h3>Massa final</h3>
            <Measures items={q.final} />
            {top.length > 0 && (
              <>
                <h3>Cobertura</h3>
                <Measures items={top.map(([name, n]) => [name, n * count])} />
              </>
            )}
          </div>
        </details>
        <div className="sources">
          <button
            className="link"
            onClick={() => go((home ? "nova/" : "editar/") + r.id)}
          >
            {home ? "Criar minha versão" : "Editar receita"}
          </button>
          {r.url && (
            <a className="link" href={r.url} target="_blank" rel="noreferrer">
              Ver fonte <ExternalLink />
            </a>
          )}
        </div>
      </aside>
      <section className="walk">
        <div className="stepStrip">
          {list.map((x, n) => {
            const url = photo(x, p);
            return (
              <button
                aria-label={"Etapa " + (n + 1) + " · " + x.title}
                aria-current={i === n ? "step" : undefined}
                key={n}
                onClick={() => focus(n)}
              >
                {url ? (
                  <img src={url} alt="" />
                ) : x.kind === "heat" ? (
                  <Flame />
                ) : (
                  <ChefHat />
                )}
                <span>{n + 1}</span>
              </button>
            );
          })}
        </div>
        <div className="stepTop">
          <b>
            Passo {i + 1} de {list.length}
          </b>
          <span>
            <Clock3 /> {span(step.min)}
            {step.kind === "bake" ? " por pizza" : ""}
          </span>
        </div>
        <h2>{step.title.replace(/ \(1\/\d+\)$/, "")}</h2>
        <StepGuide s={step} p={p} key={i + "-" + count} />
        <div className="row spread">
          <Button
            variant="outline"
            disabled={!i}
            onClick={() => focus(i - 1)}
            aria-label="Passo anterior"
          >
            <ArrowLeft />
          </Button>
          {i + 1 < list.length ? (
            <Button onClick={() => focus(i + 1)}>
              Próximo passo <ArrowRight />
            </Button>
          ) : (
            <Button onClick={() => focus(0)}>Rever preparo</Button>
          )}
        </div>
      </section>
    </div>
  );
}
