import { Item } from "./guide";
import { useState } from "react";
import {
  ArrowRight,
  Plus,
  Trash2,
  ChevronDown,
  CalendarDays,
  ArrowUp,
} from "lucide-react";
import {
  recipe,
  plan,
  methods,
  gear,
  fmt,
  quantities,
  dateLabel,
  steps,
  schedule,
  techniques,
  type Recipe,
  type Plan,
  type Batch,
} from "@/lib/model";
import { Button } from "./ui/button";
function Num({
  label,
  value,
  set,
  min = 0,
  max = 100,
  step = "any",
}: {
  label: string;
  value: number;
  set: (n: number) => void;
  min?: number;
  max?: number;
  step?: number | string;
}) {
  return (
    <label>
      {label}
      <input
        required
        type="number"
        value={Number.isNaN(value) ? "" : value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => set(e.currentTarget.valueAsNumber)}
      />
    </label>
  );
}
function Formula({
  r,
  patch,
}: {
  r: Recipe;
  patch: (v: Partial<Recipe>) => void;
}) {
  return (
    <>
      <div className="fields">
        <label>
          Método
          <select
            value={r.method}
            onChange={(e) => {
              const method = e.target.value as Recipe["method"];
              patch({
                method,
                wet: method === "Biga" ? 45 : 100,
                prefer: method === "Levain" ? 10 : 25,
                yeast: method === "Levain" ? 0 : r.yeast || 0.12,
              });
            }}
          >
            {methods.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </label>
        <Num
          label="Hidratação (%)"
          value={r.water}
          min={25}
          set={(water) => patch({ water })}
        />
        <Num
          label="Sal (%)"
          value={r.salt}
          max={10}
          set={(salt) => patch({ salt })}
        />
        <Num label="Azeite (%)" value={r.oil} set={(oil) => patch({ oil })} />
        {r.method !== "Levain" && (
          <Num
            label="Fermento seco (%)"
            max={10}
            value={r.yeast}
            set={(yeast) => patch({ yeast })}
          />
        )}
        {r.method !== "Direta" && (
          <>
            <Num
              label="Farinha pré-fermentada (%)"
              min={1}
              max={95}
              value={r.prefer}
              set={(prefer) => patch({ prefer })}
            />
            <Num
              label="Hidratação do pré (%)"
              min={20}
              max={200}
              value={r.wet}
              set={(wet) => patch({ wet })}
            />
            <Num
              label="Maturação (min)"
              min={1}
              max={10080}
              step={1}
              value={r.rest}
              set={(rest) => patch({ rest })}
            />
          </>
        )}
      </div>
      <small>
        Percentuais sobre a farinha total. A hidratação do pré usa só a farinha
        dele.
      </small>
      {r.extra.map((e, i) => (
        <div className="row" key={i}>
          <label>
            Ingrediente
            <input
              required
              maxLength={200}
              value={e.name}
              onChange={(ev) =>
                patch({
                  extra: r.extra.map((x, j) =>
                    i === j ? { ...x, name: ev.target.value } : x,
                  ),
                })
              }
            />
          </label>
          <Num
            label="Proporção (%)"
            min={0.001}
            value={e.pct}
            set={(pct) =>
              patch({
                extra: r.extra.map((x, j) => (i === j ? { ...x, pct } : x)),
              })
            }
          />
          <button
            type="button"
            aria-label="Remover ingrediente"
            onClick={() => patch({ extra: r.extra.filter((_, j) => i !== j) })}
          >
            <Trash2 />
          </button>
        </div>
      ))}
      <Button
        type="button"
        size="sm"
        variant="link"
        onClick={() => patch({ extra: [...r.extra, { name: "", pct: 1 }] })}
      >
        <Plus />
        Ingrediente
      </Button>
    </>
  );
}
function Stages({
  r,
  patch,
}: {
  r: Recipe;
  patch: (v: Partial<Recipe>) => void;
}) {
  return (
    <>
      {r.steps.map((s, i) => {
        const change = (v: Partial<typeof s>) =>
          patch({
            steps: r.steps.map((x, j) => (i === j ? { ...x, ...v } : x)),
          });
        return (
          <fieldset key={i}>
            <div className="row">
              <strong>{i + 1}</strong>
              <label>
                Etapa
                <input
                  required
                  maxLength={200}
                  value={s.title}
                  onChange={(e) => change({ title: e.target.value })}
                />
              </label>
              <Num
                label="Minutos"
                value={s.min}
                min={1}
                max={10080}
                step={1}
                set={(min) => change({ min })}
              />
            </div>
            <textarea
              aria-label="Instruções"
              required
              value={s.body}
              maxLength={3000}
              onChange={(e) => change({ body: e.target.value })}
            />
            <div className="row">
              <select
                aria-label="Técnica"
                value={s.tech || ""}
                onChange={(e) =>
                  change({
                    tech: (e.target.value as typeof s.tech) || undefined,
                  })
                }
              >
                <option value="">Sem animação</option>
                {techniques.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
              <select
                aria-label="Função da etapa"
                value={s.kind || ""}
                onChange={(e) =>
                  change({
                    kind: (e.target.value as typeof s.kind) || undefined,
                  })
                }
              >
                <option value="">Livre</option>
                <option value="mix">Mistura</option>
                <option value="ball">Divisão</option>
                <option value="heat">Forno</option>
                <option value="open">Abertura</option>
                <option value="bake">Assar por pizza</option>
              </select>
              <button
                type="button"
                disabled={!i}
                aria-label="Mover para cima"
                onClick={() => {
                  const a = [...r.steps];
                  a.splice(i - 1, 0, ...a.splice(i, 1));
                  patch({ steps: a });
                }}
              >
                <ArrowUp />
              </button>
              <button
                type="button"
                disabled={r.steps.length === 1}
                aria-label="Excluir etapa"
                onClick={() =>
                  patch({ steps: r.steps.filter((_, j) => j !== i) })
                }
              >
                <Trash2 />
              </button>
            </div>
          </fieldset>
        );
      })}
      <Button
        type="button"
        variant="outline"
        onClick={() =>
          patch({ steps: [...r.steps, { title: "", body: "", min: 10 }] })
        }
      >
        <Plus />
        Etapa
      </Button>
    </>
  );
}
export function Editor({
  initial,
  save,
}: {
  initial: Recipe;
  save: (r: Recipe) => void;
}) {
  const [r, set] = useState(initial);
  const patch = (v: Partial<Recipe>) => set({ ...r, ...v });
  const valid = recipe.safeParse(r);
  return (
    <form
      className="panel stack narrow"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid.success) save(valid.data);
      }}
    >
      <label>
        Nome da receita
        <input
          required
          value={r.name}
          placeholder="Minha pizza de domingo"
          maxLength={200}
          onChange={(e) => patch({ name: e.target.value })}
        />
      </label>
      <label>
        Descrição
        <textarea
          value={r.desc}
          maxLength={500}
          onChange={(e) => patch({ desc: e.target.value })}
        />
      </label>
      <label>
        Fonte (opcional)
        <input
          value={r.url}
          type="url"
          placeholder="https://"
          onChange={(e) => patch({ url: e.target.value })}
        />
      </label>
      <label>
        Estilo de massa
        <select
          value={r.image}
          onChange={(e) => patch({ image: e.target.value as Recipe["image"] })}
        >
          <option value="0">Redonda</option>
          <option value="1">De assadeira</option>
        </select>
      </label>
      <h2>Fórmula</h2>
      <Formula {...{ r, patch }} />
      <h2>Etapas</h2>
      <small>
        Personalize a sequência abaixo. A cocção se repete para cada pizza.
      </small>
      <Stages {...{ r, patch }} />
      {!valid.success && (
        <p role="alert">
          Confira os campos, o endereço da fonte e a hidratação.
        </p>
      )}
      <Button disabled={!valid.success}>Salvar receita</Button>
    </form>
  );
}
export function Ingredients({ p }: { p: Plan }) {
  const q = quantities(p.r, p.count * p.grams);
  return (
    <div className="stack">
      {[q.starter, q.final].map(
        (g, i) =>
          g.length > 0 && (
            <div key={i}>
              <h3>
                {i
                  ? "Massa final"
                  : p.r.method === "Levain"
                    ? "Composição do levain"
                    : "Pré-fermento"}
              </h3>
              {g.map(([k, v], j) => (
                <div className="line" key={j}>
                  <span className="itemName">
                    <Item name={k} />
                    {k}
                  </span>
                  <b>{v < 0.01 ? "< 0,01" : fmt(v)} g</b>
                </div>
              ))}
            </div>
          ),
      )}
      <small>
        {fmt(p.count * p.grams)} g de massa · {fmt(q.flour)} g de farinha no
        total
      </small>
    </div>
  );
}
export function Timeline({
  p,
  dates = schedule(p),
}: {
  p: Plan;
  dates?: number[];
}) {
  return (
    <div>
      {steps(p).map((s, i) => (
        <div className="line" key={i}>
          <span>{s.title}</span>
          <b>{dateLabel(dates[i])}</b>
        </div>
      ))}
      <div className="line accent">
        <strong>Servir</strong>
        <b>{dateLabel(p.serve)}</b>
      </div>
    </div>
  );
}
const local = (ms: number) =>
  new Date(ms - new Date(ms).getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
export function Planner({
  initial,
  parent,
  save,
}: {
  initial: Plan;
  parent?: Batch;
  save: (p: Plan) => void;
}) {
  const [draft, set] = useState(initial),
    [by, setBy] = useState("Por pizza"),
    [amount, setAmount] = useState(1000);
  const r = draft.r;
  const update = (change: Partial<Plan>) => set({ ...draft, ...change });
  const patch = (change: Partial<Recipe>) => update({ r: { ...r, ...change } });
  const ratio = quantities(r, 1).flour * (by === "Água" ? r.water / 100 : 1);
  const calc = plan.safeParse({
    ...draft,
    grams: by === "Por pizza" ? draft.grams : amount / ratio / draft.count,
  });
  const p = calc.data;
  const start = p ? schedule(p)[0] : 0;
  const late = start < Date.now();
  return (
    <form
      className="columns"
      onSubmit={(e) => {
        e.preventDefault();
        if (p && !late) save(p);
      }}
    >
      <div className="panel stack">
        <h2>{r.name}</h2>
        {parent?.change && (
          <p className="note">
            Ajuste da fornada anterior: {parent.change}. Aplique nos campos
            abaixo.
          </p>
        )}
        <div className="fields">
          <label>
            Calcular por
            <select value={by} onChange={(e) => setBy(e.target.value)}>
              {["Por pizza", "Farinha", "Água"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <Num
            label="Pizzas"
            min={1}
            max={50}
            step={1}
            value={draft.count}
            set={(count) => update({ count })}
          />
          {by === "Por pizza" ? (
            <Num
              label="Massa por pizza (g)"
              value={draft.grams}
              min={10}
              max={20000}
              set={(grams) => update({ grams })}
            />
          ) : (
            <Num
              label={by + " disponível (g)"}
              value={amount}
              min={1}
              max={100000}
              set={setAmount}
            />
          )}
          <label>
            Equipamento
            <select
              value={draft.oven}
              onChange={(e) => update({ oven: e.target.value as Plan["oven"] })}
            >
              {gear.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </label>
          <Num
            label="Forno (°C)"
            min={100}
            max={500}
            step={1}
            value={draft.heat}
            set={(heat) => update({ heat })}
          />
          <label>
            Ambiente (°C)
            <input
              type="number"
              min="-10"
              max="55"
              step="any"
              placeholder="Opcional"
              value={draft.temp ?? ""}
              onChange={(e) =>
                update({ temp: e.target.value ? Number(e.target.value) : null })
              }
            />
          </label>
        </div>
        <label>
          Quando quer servir?
          <input
            required
            type="datetime-local"
            value={draft.serve ? local(draft.serve) : ""}
            onChange={(e) =>
              update({ serve: new Date(e.target.value).getTime() })
            }
          />
        </label>
        <details>
          <summary>
            Fórmula · {r.method} <ChevronDown />
          </summary>
          <Formula {...{ r, patch }} />
        </details>
        <details>
          <summary>
            Editar etapas e tempos <ChevronDown />
          </summary>
          <Stages {...{ r, patch }} />
        </details>
      </div>
      <div className="stack">
        {p ? (
          <>
            <section className="panel stack">
              <h2>
                {p.count} × {fmt(p.grams)} g
              </h2>
              <Ingredients p={p} />
            </section>
            <section className="panel stack">
              <h2>
                <CalendarDays /> Cronograma
              </h2>
              {late ? (
                <div className="note">
                  O início já passou.{" "}
                  <button
                    type="button"
                    className="link"
                    onClick={() =>
                      update({
                        serve:
                          Math.ceil((Date.now() + 120000) / 60000) * 60000 +
                          p.serve -
                          start,
                      })
                    }
                  >
                    Começar em 2 minutos
                  </button>
                </div>
              ) : (
                <p>
                  Comece em <strong>{dateLabel(start)}</strong>.
                </p>
              )}
              <Timeline p={p} />
              <Button disabled={late}>
                Salvar fornada <ArrowRight />
              </Button>
            </section>
          </>
        ) : (
          <p role="alert" className="note">
            Revise a fórmula, o rendimento, as datas e os tempos. A água do
            pré-fermento deve caber na hidratação total.
          </p>
        )}
      </div>
    </form>
  );
}
