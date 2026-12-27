import { useEffect, useState, useRef } from "react";
import {
  Mic,
  MicOff,
  Volume2,
  Timer,
  ArrowLeft,
  ArrowRight,
  Pause,
  RotateCcw,
  Sun,
} from "lucide-react";
import {
  type Batch,
  steps,
  delay,
  dateLabel,
  quantities,
  fmt,
} from "@/lib/model";
import { beep } from "@/lib/device";
import { Button } from "./ui/button";
import { StepGuide } from "./guide";
import { Ingredients, Timeline } from "./forms";

type Recognition = {
  lang: string;
  continuous: boolean;
  start: () => void;
  abort: () => void;
  onresult: (e: {
    results: ArrayLike<ArrayLike<{ transcript: string }>>;
    resultIndex: number;
  }) => void;
  onend: () => void;
  onerror: (e: { error: string }) => void;
};
function useVoice(command: (s: string) => void) {
  const [listening, set] = useState(false),
    [message, say] = useState("");
  const current = useRef(command);
  current.current = command;
  useEffect(() => {
    if (!listening) return;
    const w = window as Window & {
      SpeechRecognition?: new () => Recognition;
      webkitSpeechRecognition?: new () => Recognition;
    };
    const Engine = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Engine) {
      say("Voz indisponível neste navegador.");
      set(false);
      return;
    }
    const engine = new Engine();
    engine.lang = "pt-BR";
    engine.continuous = true;
    let active = true,
      retry = 0;
    function start() {
      try {
        engine.start();
      } catch {
        set(false);
        say("Não foi possível ligar o microfone.");
      }
    }
    engine.onresult = (e) => {
      if (!active) return;
      const word = e.results[e.resultIndex][0].transcript
        .toLowerCase()
        .replace(/[.!?,]/g, "")
        .trim();
      say("Ouvi “" + word + "”");
      current.current(word);
    };
    engine.onend = () => {
      if (active) retry = window.setTimeout(start, 450);
    };
    engine.onerror = (e) => {
      if (active && e.error !== "no-speech") {
        active = false;
        set(false);
        say("Microfone interrompido. Verifique a permissão e a conexão.");
      }
    };
    start();
    return () => {
      active = false;
      clearTimeout(retry);
      engine.abort();
    };
  }, [listening]);
  return {
    listening,
    toggle: () => {
      say("");
      set(!listening);
    },
    message,
  };
}
function useWake() {
  const [awake, set] = useState(false);
  useEffect(() => {
    let lock: WakeLockSentinel | undefined,
      live = true;
    async function acquire() {
      if (document.hidden || !navigator.wakeLock) return;
      try {
        const l = await navigator.wakeLock.request("screen");
        if (!live) {
          void l.release();
          return;
        }
        lock = l;
        set(true);
        l.onrelease = () => {
          if (live) set(false);
        };
      } catch {
        set(false);
      }
    }
    void acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      live = false;
      document.removeEventListener("visibilitychange", acquire);
      void lock?.release();
    };
  }, []);
  return awake;
}
export function Bench({
  b,
  save,
  finish,
}: {
  b: Batch;
  save: (next: Batch) => void;
  finish: (next: Batch) => void;
}) {
  const [now, tick] = useState(Date.now),
    [slow, setSlow] = useState(false),
    [late, amount] = useState(15);
  const list = steps(b.p),
    i = b.index,
    s = list[i],
    last = i === list.length - 1;
  const awake = useWake();
  const seconds = Math.ceil(
    (b.end ? Math.max(0, b.end - now) : b.remaining || s.min * 60000) / 1000,
  );
  const elapsed = b.end > 0 && !seconds;
  const parts = [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ].map((x) => String(x).padStart(2, "0"));
  useEffect(() => {
    const id = setInterval(() => tick(Date.now()), 500);
    return () => {
      clearInterval(id);
      window.speechSynthesis?.cancel();
    };
  }, []);
  useEffect(() => {
    if (elapsed) {
      beep(2);
      navigator.vibrate?.([200, 90, 200]);
    }
  }, [elapsed]);
  function move(delta: number, spoken = false) {
    if (i + delta < 0) return;
    const next = {
      ...b,
      index: i + delta,
      end: 0,
      remaining: 0,
      voice: [
        ...b.voice.filter((n) => n !== i),
        ...(spoken && delta > 0 ? [i] : []),
      ],
    };
    if (last && delta > 0) {
      finish({ ...next, index: i });
      return;
    }
    save(next);
    window.scrollTo(0, 0);
  }
  function timer() {
    const time = Date.now();
    tick(time);
    beep();
    if (b.end > time) save({ ...b, end: 0, remaining: b.end - time });
    else
      save({ ...b, end: time + (b.remaining || s.min * 60000), remaining: 0 });
  }
  const q = quantities(b.p.r, b.p.count * b.p.grams);
  const items =
    s.kind === "mix"
      ? q.final
      : i === 0 && b.p.r.method !== "Direta"
        ? q.starter
        : [];
  const measures = items.map(([k, n]) => fmt(n) + " gramas de " + k).join(", ");
  function speak() {
    if (!window.speechSynthesis) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(
      [s.title, measures, s.body].join(". "),
    );
    u.lang = "pt-BR";
    speechSynthesis.speak(u);
  }
  const voice = useVoice((word) => {
    if (["próximo", "próxima", "avançar", "proximo"].includes(word))
      move(1, true);
    else if (word === "voltar") move(-1);
    else if (word === "repetir") speak();
    else if (
      [
        "iniciar timer",
        "iniciar temporizador",
        "iniciar",
        "iniciar time",
      ].includes(word) &&
      (!b.end || elapsed)
    )
      timer();
    else if (word === "pausar" && b.end && !elapsed) timer();
    else if (word === "câmera lenta") setSlow(true);
    else if (word === "velocidade normal") setSlow(false);
    else return;
    beep();
  });
  return (
    <article className="bench narrow stack">
      <div className="toolbar">
        <a href={"#fornada/" + b.id} className="link">
          <ArrowLeft /> Sair
        </a>
        <small>
          <Sun /> {awake ? "Tela ativa" : "Tela pode apagar"}
        </small>
        <button
          className="chip"
          aria-pressed={voice.listening}
          onClick={voice.toggle}
        >
          {voice.listening ? <Mic /> : <MicOff />}
          {voice.listening ? "Ouvindo" : "Ativar voz"}
        </button>
        <button onClick={speak} aria-label="Repetir">
          <Volume2 />
        </button>
      </div>
      {voice.message && <small role="status">{voice.message}</small>}
      <progress value={i + 1} max={list.length} />
      <div className="stepTop">
        <b>
          Etapa {i + 1} de {list.length}
        </b>
        <span>{b.p.r.name}</span>
      </div>
      <h1>{s.title}</h1>
      <StepGuide s={s} p={b.p} key={i} slow={slow} />
      <details>
        <summary>Comandos de voz</summary>
        <p>
          “Próximo”, “voltar”, “repetir”, “iniciar timer”, “pausar”, “câmera
          lenta” e “velocidade normal”. O navegador pode enviar áudio ao serviço
          de reconhecimento.
        </p>
      </details>
      <details>
        <summary>Ingredientes</summary>
        <Ingredients p={b.p} />
      </details>
      <details>
        <summary>Horários e atrasos · {dateLabel(b.dates[i])}</summary>
        <Timeline p={b.p} dates={b.dates} />
        <div className="row">
          <label>
            Atraso (min)
            <input
              type="number"
              min={1}
              max={10080}
              value={late}
              onChange={(e) => amount(+e.target.value)}
            />
          </label>
          <Button
            disabled={!Number.isInteger(late) || late < 1 || late > 10080}
            onClick={() => save(delay(b, late))}
          >
            Adiar etapas
          </Button>
        </div>
        <p>
          Novo jantar às {dateLabel(b.p.serve + late * 60000)}. O timer ativo
          mantém a contagem.
        </p>
      </details>
      <div className="dock">
        <div className="timer">
          <strong aria-live={elapsed ? "polite" : "off"}>
            {elapsed ? "Tempo esgotado" : parts.join(":")}
          </strong>
          <Button variant="outline" onClick={timer}>
            {b.end && !elapsed ? (
              <>
                <Pause />
                Pausar
              </>
            ) : (
              <>
                <Timer />
                {b.remaining
                  ? "Continuar"
                  : elapsed
                    ? "Reiniciar"
                    : "Iniciar timer"}
              </>
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Zerar"
            onClick={() => save({ ...b, end: 0, remaining: 0 })}
          >
            <RotateCcw />
          </Button>
        </div>
        <div className="row stickybar">
          <Button
            aria-label="Voltar etapa"
            variant="outline"
            disabled={!i}
            onClick={() => move(-1)}
          >
            <ArrowLeft />
          </Button>
          <Button className="grow" onClick={() => move(1)}>
            {last ? "Finalizar fornada" : "Próximo"}
            <ArrowRight />
          </Button>
        </div>
      </div>
    </article>
  );
}
