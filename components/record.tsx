import { useState } from "react";
import { Camera, Check } from "lucide-react";
import { Button } from "./ui/button";
import { photo } from "@/lib/device";
import {
  type Batch,
  fmt,
  dateLabel,
  duration,
  span,
  quantities,
} from "@/lib/model";
const suggestions: Record<string, string> = {
  "Base pálida": "Teste mais 2 minutos de forno e confira a cor da base.",
  "Borda seca": "Reduza a cocção em 1 minuto para reter mais umidade.",
  "Massa densa": "Teste 20 minutos a mais de descanso antes da abertura.",
  "Muito salgada": "Reduza o sal em 0,2 ponto percentual.",
  "Pouco sabor": "Experimente mais 2 horas de fermentação na geladeira.",
  "Massa pegajosa": "Teste 2 pontos percentuais a menos de hidratação.",
  Crocante: "Repita a cocção para confirmar a crocância.",
  "No ponto": "Repita a fórmula para conferir o resultado.",
};
export function RecordBatch({
  b,
  save,
}: {
  b: Batch;
  save: (b: Batch) => void;
}) {
  const [entry, set] = useState(b),
    [busy, setBusy] = useState(false),
    [skip, discard] = useState("");
  const patch = (data: Partial<Batch>) => set((prev) => ({ ...prev, ...data }));
  const suggestion = suggestions[entry.tags[0]];
  return (
    <div className="panel narrow stack">
      <h2>{b.p.r.name}</h2>
      {entry.photo && (
        <>
          <img className="photo" alt="Resultado da fornada" src={entry.photo} />
          <button className="link" onClick={() => patch({ photo: "" })}>
            Remover foto
          </button>
        </>
      )}
      <label className="upload">
        <Camera />
        {busy ? "Lendo…" : "Adicionar foto"}
        <input
          type="file"
          disabled={busy}
          accept="image/*"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (f) {
              setBusy(true);
              try {
                patch({ photo: await photo(f) });
              } catch {
                alert("Não foi possível abrir a foto. Tente outro arquivo.");
              } finally {
                setBusy(false);
              }
            }
          }}
        />
      </label>
      <h3>Como ficou?</h3>
      <div className="flex flex-wrap gap-2">
        {Object.keys(suggestions).map((k) => (
          <button
            key={k}
            className="chip"
            aria-pressed={entry.tags.includes(k)}
            onClick={() =>
              patch({
                tags: entry.tags.includes(k)
                  ? entry.tags.filter((t) => t !== k)
                  : [k, ...entry.tags],
              })
            }
          >
            {k}
          </button>
        ))}
      </div>
      <label>
        Sabor, textura e forno
        <textarea
          maxLength={5000}
          value={entry.notes}
          placeholder="O que vale lembrar?"
          onChange={(e) => patch({ notes: e.target.value })}
        />
      </label>
      {suggestion && skip !== suggestion && (
        <div className="note">
          Para o resultado “{entry.tags[0]}”<p>{suggestion}</p>
          <button
            className="link"
            onClick={() => patch({ change: suggestion })}
          >
            Usar sugestão
          </button>{" "}
          · <button onClick={() => discard(suggestion)}>Descartar</button>
        </div>
      )}
      <label>
        Um ajuste para a próxima
        <textarea
          maxLength={1000}
          value={entry.change}
          onChange={(e) => patch({ change: e.target.value })}
        />
      </label>
      <Button
        disabled={busy}
        onClick={() => save({ ...entry, done: b.done || Date.now() })}
      >
        <Check />
        Salvar resultado
      </Button>
    </div>
  );
}
export function Compare({
  list,
  numbers,
}: {
  list: Batch[];
  numbers: number[];
}) {
  const [a, left] = useState(1),
    [b, right] = useState(0);
  const values = (item: Batch) => {
    const { p, notes, change, tags } = item,
      { r } = p;
    const q = quantities(r, p.count * p.grams);
    return new Map<string, string>([
      ["Receita", r.name],
      ["Método", r.method],
      ["Hidratação", fmt(r.water) + "%"],
      ["Sal", fmt(r.salt) + "%"],
      ["Fermento seco", fmt(r.yeast) + "%"],
      ["Azeite", fmt(r.oil) + "%"],
      [
        "Pré-fermento",
        r.method === "Direta"
          ? ""
          : r.prefer +
            "% de farinha · " +
            r.wet +
            "% de água · " +
            span(r.rest),
      ],
      ["Rendimento", p.count + " × " + fmt(p.grams) + " g"],
      ["Farinha", fmt(q.flour) + " g"],
      ["Forno", p.oven + " · " + p.heat + " °C"],
      ["Ambiente", p.temp === null ? "" : p.temp + " °C"],
      ["Tempo", span(duration(p))],
      ["Percepções", tags.join(", ")],
      ["Notas", notes],
      ["Ajuste", change],
      ...r.steps.map((s, i): [string, string] => [
        i + 1 + ". " + s.title,
        span(s.min),
      ]),
      ...r.extra.map((e): [string, string] => [e.name, fmt(e.pct) + "%"]),
    ]);
  };
  const x = values(list[a]),
    y = values(list[b]);
  return (
    <div className="panel stack">
      <div className="fields">
        {[a, b].map((i, n) => (
          <div key={n}>
            <select
              aria-label={"Fornada " + (n + 1)}
              value={i}
              onChange={(e) => (n ? right : left)(+e.target.value)}
            >
              {list.map((v, j) => (
                <option key={v.id} value={j} disabled={j === (n ? a : b)}>
                  #{numbers[j]} · {dateLabel(v.done)}
                </option>
              ))}
            </select>
            {list[i].photo && (
              <img src={list[i].photo} className="photo" alt="Resultado" />
            )}
          </div>
        ))}
      </div>
      <small>Diferenças em vermelho</small>
      {Array.from(new Set([...x.keys(), ...y.keys()])).map((k) => (
        <div
          className={"compare " + (x.get(k) !== y.get(k) ? "accent" : "")}
          key={k}
        >
          <small>{k}</small>
          <div className="fields">
            <b>{x.get(k) || "Sem registro"}</b>
            <b>{y.get(k) || "Sem registro"}</b>
          </div>
        </div>
      ))}
    </div>
  );
}
