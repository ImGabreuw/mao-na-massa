"use client";
import { useEffect, useState } from "react";
import {
  House,
  BookOpen,
  History,
  ChefHat,
  Settings,
  Plus,
  Clock3,
  Droplets,
  Bookmark,
  ArrowRight,
  ArrowLeft,
  ChevronRight,
  CalendarPlus,
  Download,
  Upload,
  Wheat,
  Scale,
  Flame,
  NotebookPen,
  Pizza,
  Check,
  Play,
  ExternalLink,
  Heart,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Ingredients, Timeline, Editor, Planner } from "@/components/forms";
import { Demo, tips } from "@/components/demo";
import { Bench } from "@/components/bench";
import { RecordBatch, Compare } from "@/components/record";
import {
  house,
  type Recipe,
  type Journal,
  type Batch,
  type Plan,
  techniques,
  journal,
  steps,
  schedule,
  fresh,
  span,
  duration,
  calendar,
  dateLabel,
  fmt,
} from "@/lib/model";
import { empty, load, persist, download } from "@/lib/device";
const tabs = [
  ["inicio", "Início", House],
  ["receitas", "Receitas", BookOpen],
  ["fornadas", "Fornadas", History],
  ["tecnicas", "Técnicas", ChefHat],
] as const;
function go(path: string) {
  location.hash = path;
  window.scrollTo(0, 0);
}
const titles: Record<string, string> = {
  receitas: "Livro de receitas",
  fornadas: "Minhas fornadas",
  tecnicas: "Técnicas",
  escolher: "Escolha uma receita",
  editar: "Editar receita",
  nova: "Nova receita",
  planejar: "Planejar fornada",
  config: "Configurações",
  resultado: "Registrar resultado",
  comparar: "Comparar fornadas",
};
export default function Page() {
  const [data, setData] = useState<Journal>(empty),
    [route, nav] = useState("inicio"),
    [ready, init] = useState(false),
    [error, warn] = useState(""),
    [filter, select] = useState("Todas"),
    [offline, cache] = useState(false);
  useEffect(() => {
    function routeChange() {
      nav(location.hash.slice(1) || "inicio");
      select("Todas");
      window.scrollTo(0, 0);
    }
    function sync() {
      void load()
        .then((v) => {
          setData(v);
          init(true);
          routeChange();
        })
        .catch(() =>
          warn(
            "Não foi possível abrir o caderno. Verifique o armazenamento do navegador e recarregue.",
          ),
        );
    }
    sync();
    window.addEventListener("hashchange", routeChange);
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator)
      void navigator.serviceWorker
        .register("/sw.js")
        .then(() => navigator.serviceWorker.ready)
        .then(() => cache(true))
        .catch(() => cache(false));
    return () => window.removeEventListener("hashchange", routeChange);
  }, []);
  async function write(change: (j: Journal) => Journal, path?: string) {
    try {
      const next = await persist(change);
      setData(next);
      warn("");
      if (path) go(path);
    } catch {
      warn(
        "Não foi possível salvar. Confira os campos e o espaço disponível no aparelho.",
      );
    }
  }
  const [page, id, origin] = route.split("/");
  const recipes = [...house, ...data.recipes],
    batches = data.batches,
    finished = batches.filter((v) => v.done),
    active = batches.filter((v) => !v.done);
  const b = batches.find((v) => v.id === id);
  const parent = batches.find((v) => v.id === origin);
  const r = parent?.p.r ?? recipes.find((v) => v.id === id) ?? house[0];
  const number = (v: Batch) =>
    batches.length - batches.findIndex((x) => x.id === v.id);
  const target =
    page === "inicio"
      ? "inicio"
      : ["tecnica", "tecnicas"].includes(page)
        ? "tecnicas"
        : ["fornadas", "fornada", "comparar", "resultado", "bancada"].includes(
              page,
            )
          ? "fornadas"
          : "receitas";
  const starred = (v: Recipe) => data.stars.includes(v.id);
  const star = (v: Recipe) =>
    write((j) => ({
      ...j,
      stars: j.stars.includes(v.id)
        ? j.stars.filter((k) => k !== v.id)
        : [...j.stars, v.id],
    }));
  const save = (v: Batch, path?: string) =>
    write(
      (j) => ({ ...j, batches: j.batches.map((o) => (o.id === v.id ? v : o)) }),
      path,
    );
  function create(p: Plan) {
    const item: Batch = {
      p,
      id: crypto.randomUUID(),
      parent: parent?.id,
      index: 0,
      end: 0,
      remaining: 0,
      dates: schedule(p),
      started: 0,
      done: 0,
      photo: "",
      notes: "",
      tags: [],
      change: "",
      voice: [],
    };
    void write(
      (j) => ({ ...j, batches: [item, ...j.batches] }),
      "fornada/" + item.id,
    );
  }
  const newRecipe = (
    <Button onClick={() => go("nova")}>
      <Plus />
      Nova receita
    </Button>
  );
  const plan = (
    <Button onClick={() => go("escolher")}>
      <Plus />
      Planejar fornada
    </Button>
  );
  function cards(list: Recipe[]) {
    return (
      <div className="cards">
        {list.map((v) => (
          <article className="recipe" key={v.id}>
            <button
              className="cardmain"
              onClick={() =>
                go((page === "escolher" ? "planejar/" : "receita/") + v.id)
              }
            >
              <img alt="" src={"/" + v.image + ".webp"} />
              <div className="cardinfo">
                <h3>{v.name}</h3>
                <p>{v.desc || v.method}</p>
                <div className="meta">
                  <span>
                    <Clock3 />
                    {span(duration(fresh(v)))}
                  </span>
                  <span>
                    <Droplets />
                    {fmt(v.water)}%
                  </span>
                </div>
              </div>
            </button>
            <button
              className="bookmark"
              aria-label={"Favoritar " + v.name}
              aria-pressed={starred(v)}
              onClick={() => star(v)}
            >
              <Bookmark fill={starred(v) ? "currentColor" : "none"} />
            </button>
          </article>
        ))}
      </div>
    );
  }
  function batchCard(v: Batch) {
    return (
      <button
        key={v.id}
        className="batch"
        onClick={() => go("fornada/" + v.id)}
      >
        <img src={v.photo || "/" + v.p.r.image + ".webp"} alt="" />
        <div>
          <strong>
            #{number(v)} · {v.p.r.name}
          </strong>
          <small>
            {v.done
              ? "Assada · " + dateLabel(v.done)
              : v.started
                ? "Etapa " + (v.index + 1) + " · " + steps(v.p)[v.index].title
                : "Começar em " + dateLabel(v.dates[0])}
          </small>
        </div>
        <ChevronRight />
      </button>
    );
  }
  const tech = Number(id) || 0;
  const home = page === "inicio";
  const recipePage = page === "receitas" || page === "escolher";
  const start = (v: Batch) =>
    save({ ...v, started: v.started || Date.now() }, "bancada/" + v.id);
  return (
    <>
      <header>
        <div className="wrap bar">
          <button className="brand" onClick={() => go("inicio")}>
            <img src="/192.png" alt="" />
            Mão na Massa
          </button>
          <nav>
            {tabs.map(([url, title, Icon]) => (
              <button
                key={url}
                aria-current={
                  target === url && page !== "config" ? "page" : undefined
                }
                onClick={() => go(url)}
              >
                <Icon />
                {title}
              </button>
            ))}
          </nav>
          <button
            className="settings"
            aria-label="Configurações"
            onClick={() => go("config")}
          >
            <Settings />
          </button>
        </div>
      </header>
      {error && (
        <div className="error" role="alert">
          {error} <button onClick={() => warn("")}>Fechar</button>
        </div>
      )}
      <main className="wrap" key={route}>
        {!home && (
          <div className="heading">
            {!tabs.some((t) => String(t[0]) === page) && (
              <button
                className="link"
                onClick={() =>
                  go(
                    b && page !== "fornada"
                      ? "fornada/" + id
                      : page === "config"
                        ? "inicio"
                        : target,
                  )
                }
              >
                <ArrowLeft /> Voltar
              </button>
            )}
            <div className="row spread">
              <h1>{titles[page]}</h1>
              {page === "receitas"
                ? newRecipe
                : page === "fornadas"
                  ? plan
                  : null}
            </div>
          </div>
        )}
        {home && (
          <>
            <section className="hero">
              <div className="intro">
                <div className="eyebrow">
                  <Wheat /> Caderno de pizza <i />
                </div>
                <h1>
                  Hoje é dia de <em>pizza!</em>
                </h1>
                <p>
                  Planeje sua fornada, siga o passo a passo e guarde os segredos
                  da sua massa.
                </p>
                <Button
                  className="cta"
                  onClick={() =>
                    active[0] ? start(active[0]) : go("escolher")
                  }
                >
                  {active[0] ? (
                    <>
                      <Play /> {active[0].started ? "Retomar" : "Iniciar"}{" "}
                      fornada #{number(active[0])}
                    </>
                  ) : (
                    <>
                      <Plus />
                      Planejar fornada
                    </>
                  )}
                </Button>
              </div>
              <img className="art" alt="" src="/pizza.webp" />
            </section>
            {active.length > 0 && (
              <section>
                <div className="sectiontitle">
                  <h2>Em preparo</h2>
                  {plan}
                </div>
                {active.map(batchCard)}
              </section>
            )}
            <section>
              <div className="sectiontitle">
                <h2>
                  <BookOpen />
                  Receitas da casa
                </h2>
                <button className="link" onClick={() => go("receitas")}>
                  Ver todas <ArrowRight />
                </button>
              </div>
              {cards(house)}
            </section>
            <section>
              <div className="sectiontitle">
                <h2>
                  <History />
                  Últimas fornadas
                </h2>
                <button className="link" onClick={() => go("fornadas")}>
                  Ver histórico <ArrowRight />
                </button>
              </div>
              {finished.length ? (
                finished.slice(0, 3).map(batchCard)
              ) : (
                <div className="empty">
                  <NotebookPen />
                  <span>Seu histórico começa com a primeira fornada.</span>
                </div>
              )}
            </section>
          </>
        )}
        {recipePage && (
          <>
            <div className="row filters">
              {["Todas", "Minhas", "Favoritas"].map((k) => (
                <button
                  key={k}
                  aria-pressed={filter === k}
                  className="chip"
                  onClick={() => select(k)}
                >
                  {k === "Favoritas" && <Heart />}
                  {k}
                </button>
              ))}
            </div>
            {cards(
              filter === "Todas"
                ? recipes
                : filter === "Minhas"
                  ? data.recipes
                  : recipes.filter(starred),
            )}
            {filter === "Favoritas" && !recipes.some(starred) && (
              <p>Use o marcador na receita para salvá-la aqui.</p>
            )}
            {(page === "escolher" ||
              (filter === "Minhas" && !data.recipes.length)) && (
              <div className="empty">Comece com a sua fórmula. {newRecipe}</div>
            )}
            <section>
              <h2>Vídeos de referência</h2>
              {[
                "https://youtu.be/9aagPanstZo?is=fdgOxDSjQBOqEHEP",
                "https://youtu.be/eY7RsmuDe_4?is=96al88pAMG4TZjt7",
              ].map((url, i) => (
                <a
                  className="batch"
                  key={url}
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Play />
                  Receita em vídeo {i + 1} · YouTube <ExternalLink />
                </a>
              ))}
            </section>
          </>
        )}
        {page === "receita" && (
          <div className="columns">
            <div className="panel stack">
              <img className="photo" src={"/" + r.image + ".webp"} alt="" />
              <h1>{r.name}</h1>
              <p>{r.desc}</p>
              {r.url && (
                <a
                  className="link"
                  href={r.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  Ver fonte <ExternalLink />
                </a>
              )}
              <p>
                {r.method} · {r.water}% de hidratação · 2 pizzas
              </p>
              <Ingredients p={fresh(r)} />
              <Button onClick={() => go("planejar/" + r.id)}>
                <CalendarPlus />
                Planejar fornada
              </Button>
              <Button
                variant="outline"
                onClick={() =>
                  go(
                    (house.some((v) => v.id === id) ? "nova/" : "editar/") +
                      r.id,
                  )
                }
              >
                {house.some((v) => v.id === id)
                  ? "Criar minha versão"
                  : "Editar receita"}
              </Button>
            </div>
            <div className="panel stack">
              <h2>Modo de preparo</h2>
              {r.steps.map((s, i) => (
                <details key={i}>
                  <summary>
                    {i + 1}. {s.title} · {span(s.min)}
                  </summary>
                  <p>{s.body}</p>
                </details>
              ))}
            </div>
          </div>
        )}
        {ready && (page === "editar" || page === "nova") && (
          <Editor
            initial={
              page === "nova"
                ? {
                    ...r,
                    id: crypto.randomUUID(),
                    name: id ? r.name + " (minha versão)" : "",
                    desc: id ? r.desc : "",
                  }
                : r
            }
            save={(v) =>
              write(
                (j) => ({
                  ...j,
                  recipes: [v, ...j.recipes.filter((x) => x.id !== v.id)],
                }),
                "receita/" + v.id,
              )
            }
          />
        )}
        {ready && page === "planejar" && (
          <Planner
            initial={parent ? { ...parent.p, serve: fresh(r).serve } : fresh(r)}
            parent={parent}
            save={create}
          />
        )}
        {page === "fornadas" && (
          <div className="stack">
            {finished.length >= 2 && (
              <Button variant="outline" onClick={() => go("comparar")}>
                <Scale />
                Comparar fornadas
              </Button>
            )}
            {batches.length ? (
              batches.map(batchCard)
            ) : (
              <div className="empty">
                <Pizza />
                Planeje a primeira fornada para começar o caderno.
              </div>
            )}
          </div>
        )}
        {page === "comparar" && finished.length >= 2 && (
          <Compare list={finished} numbers={finished.map(number)} />
        )}
        {page === "fornada" && b && (
          <div className="columns">
            <div className="panel stack">
              <small>
                Fornada #{number(b)}{" "}
                {b.parent && batches.some((o) => o.id === b.parent) && (
                  <button
                    className="link"
                    onClick={() => go("fornada/" + b.parent)}
                  >
                    Ver origem
                  </button>
                )}
              </small>
              <h1>{b.p.r.name}</h1>
              <p>
                {b.p.count} × {fmt(b.p.grams)} g · {b.p.r.method} ·{" "}
                {fmt(b.p.r.water)}% de hidratação
              </p>
              <p>
                {b.p.oven} · {b.p.heat} °C{" "}
                {b.p.temp !== null && "· Ambiente " + b.p.temp + " °C"}
              </p>
              {b.done ? (
                <>
                  {b.photo && (
                    <img className="photo" src={b.photo} alt="Pizza assada" />
                  )}
                  <p>{b.tags.join(" · ")}</p>
                  <p>{b.notes}</p>
                  {b.change && (
                    <p className="note">Na próxima fornada, {b.change}</p>
                  )}
                  <small>
                    {b.voice.length} de {steps(b.p).length} etapas concluídas
                    por voz
                  </small>
                  <Button
                    onClick={() => go("planejar/" + b.p.r.id + "/" + b.id)}
                  >
                    Repetir com ajustes <ArrowRight />
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => go("resultado/" + b.id)}
                  >
                    Editar resultado
                  </Button>
                </>
              ) : (
                <>
                  <Button onClick={() => start(b)}>
                    <ChefHat />
                    {b.started ? "Retomar preparo" : "Iniciar modo bancada"}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() =>
                      download(calendar(b), "fornada.ics", "text/calendar")
                    }
                  >
                    <CalendarPlus />
                    Exportar para agenda
                  </Button>
                  <small>
                    Importe o arquivo na agenda e confira os alertas. Com o
                    navegador fechado, o timer pode não tocar.
                  </small>
                  <button
                    className="link"
                    onClick={() => {
                      if (confirm("Excluir este planejamento e o progresso?"))
                        void write(
                          (j) => ({
                            ...j,
                            batches: j.batches.filter((x) => x.id !== id),
                          }),
                          "fornadas",
                        );
                    }}
                  >
                    Cancelar fornada
                  </button>
                </>
              )}
              <Ingredients p={b.p} />
            </div>
            <div className="panel stack">
              <h2>Cronograma</h2>
              <Timeline p={b.p} dates={b.dates} />
              <details>
                <summary>Instruções salvas</summary>
                {steps(b.p).map((s, i) => (
                  <p key={i}>
                    <strong>{s.title}</strong> {s.body}
                  </p>
                ))}
              </details>
            </div>
          </div>
        )}
        {page === "bancada" && b && !b.done && (
          <Bench b={b} save={save} finish={(v) => save(v, "resultado/" + id)} />
        )}
        {page === "resultado" && b && (
          <RecordBatch b={b} save={(v) => save(v, "fornada/" + id)} />
        )}
        {page === "tecnicas" && (
          <div className="cards">
            {techniques.map((t, i) => (
              <button
                className="panel stack text-left"
                key={t}
                onClick={() => go("tecnica/" + i)}
              >
                <video
                  className="thumb"
                  muted
                  playsInline
                  preload="metadata"
                  src={"/demo" + i + ".mp4#t=0.5"}
                />
                <h2>
                  {t} <ChevronRight />
                </h2>
                <p>{tips[i]}</p>
              </button>
            ))}
          </div>
        )}
        {page === "tecnica" && techniques[tech] && (
          <div className="panel stack narrow">
            <h1>{techniques[tech]}</h1>
            <p>{tips[tech]}</p>
            <Demo index={tech} />
          </div>
        )}
        {page === "config" && (
          <div className="panel stack narrow">
            <h2>Seu caderno</h2>
            <p>
              Suas receitas, fotos e fornadas ficam só neste navegador. Guarde
              um backup antes de limpar os dados ou trocar de celular.
            </p>
            <Button
              disabled={!ready}
              onClick={() =>
                download(
                  JSON.stringify(data),
                  "mao-na-massa.json",
                  "application/json",
                )
              }
            >
              <Download />
              Exportar backup
            </Button>
            <label className="upload">
              <Upload />
              Restaurar backup
              <input
                type="file"
                accept=".json"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  try {
                    const j = journal.parse(JSON.parse(await f.text()));
                    if (
                      confirm(
                        "Substituir os dados locais por " +
                          j.recipes.length +
                          " receitas pessoais e " +
                          j.batches.length +
                          " fornadas?",
                      )
                    )
                      await write(() => j, "fornadas");
                  } catch {
                    warn(
                      "Arquivo inválido. Os dados locais foram preservados.",
                    );
                  }
                }}
              />
            </label>
            <h3>
              {offline ? (
                <>
                  <Check /> Disponível offline
                </>
              ) : (
                "Aguardando cache offline"
              )}
            </h3>
            <p>
              Para instalar no Android, abra o menu do Chrome e escolha
              “Adicionar à tela inicial”. Os vídeos externos e a voz podem
              precisar de internet.
            </p>
            <h3>
              <Flame /> Seu uso
            </h3>
            <p>
              {finished.length} fornadas concluídas ·{" "}
              {
                finished.filter((x) => x.photo || x.notes || x.tags.length)
                  .length
              }{" "}
              com registro ·{" "}
              {batches.filter((v) => v.parent && v.started).length} iniciadas a
              partir de outra versão.
            </p>
          </div>
        )}
      </main>
    </>
  );
}
