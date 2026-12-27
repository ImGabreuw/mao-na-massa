import dynamic from "next/dynamic";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play, Box, Images, RotateCcw, Video } from "lucide-react";
import { techniques } from "@/lib/model";
const Dough = dynamic(() => import("./dough"), {
  ssr: false,
  loading: () => <span>Carregando 3D…</span>,
});
export const tips = [
  "Massa lisa, elástica e sem rasgos.",
  "A massa ganha firmeza a cada volta.",
  "Bola lisa, com a emenda por baixo.",
  "A luz atravessa a película sem rasgar.",
];
const gestures = [
  [
    ["Empurre", "Use a base da palma para alongar a massa."],
    ["Dobre", "Traga a ponta de volta sobre a massa."],
    ["Gire", "Gire um quarto de volta e repita."],
  ],
  [
    ["Segure", "Molhe os dedos e pegue uma borda."],
    ["Estique", "Levante devagar, sem rasgar."],
    ["Dobre", "Leve a ponta ao centro. Repita nos quatro lados."],
  ],
  [
    ["Feche", "Junte as pontas e vire a emenda para baixo."],
    ["Puxe", "Com as mãos em concha, puxe a bola sobre a bancada."],
    ["Gire", "Gire e repita até a superfície ficar lisa."],
  ],
  [
    ["Separe", "Pegue um pedaço pequeno com as duas mãos."],
    ["Estique", "Afaste os dedos devagar, sem apertar o centro."],
    ["Observe", "Olhe contra a luz. Se rasgar, descanse e teste de novo."],
  ],
];
class Fallback extends Component<{ children: ReactNode; onFail: () => void }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
export const hand = (tech: number, frame = 0) =>
  "/hand" + (tech * 3 + frame) + ".webp";
export function Demo({
  index,
  slow = false,
}: {
  index: number;
  slow?: boolean;
}) {
  const [mode, show] = useState<"photo" | "model" | "clip">("photo");
  const [playing, play] = useState(false),
    [speed, setSpeed] = useState(1),
    [frame, seek] = useState(0),
    [reset, center] = useState(0),
    [unavailable, fail] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const stage = Math.min(2, Math.floor(frame * 3));
  const sequence = gestures[index];
  useEffect(() => {
    play(!matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  useEffect(() => setSpeed(slow ? 0.5 : 1), [slow]);
  useEffect(() => {
    if (!playing || mode === "clip") return;
    let id = 0,
      previous = performance.now();
    function tick(now: number) {
      const delta = now - previous;
      if (delta >= (mode === "photo" ? 75 : 32)) {
        previous = now;
        seek(
          (value) =>
            (value +
              (Math.min(delta, 150) * speed) /
                (mode === "photo" ? 10500 : 6000)) %
            1,
        );
      }
      id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [mode, playing, speed]);
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    v.playbackRate = speed;
    if (playing) void v.play().catch(() => play(false));
    else v.pause();
  }, [playing, mode, speed]);
  function jump(value: number) {
    play(false);
    seek(value);
    if (video.current) video.current.currentTime = value * 5.99;
  }
  return (
    <div className="lesson">
      <div className="visual">
        {mode === "photo" ? (
          sequence.map(([name], i) => (
            <img
              key={i}
              className={stage === i ? "selected" : ""}
              src={hand(index, i)}
              aria-hidden={stage !== i}
              alt={techniques[index] + " · " + name}
            />
          ))
        ) : mode === "model" ? (
          <Fallback
            onFail={() => {
              fail(true);
              show("clip");
            }}
          >
            <Dough key={reset} index={index} frame={frame} />
          </Fallback>
        ) : (
          <video
            ref={video}
            muted
            loop
            playsInline
            src={"/demo" + index + ".mp4"}
            onLoadedMetadata={(e) => {
              e.currentTarget.currentTime = frame * 5.99;
            }}
            onTimeUpdate={(e) => {
              if (!e.currentTarget.paused)
                seek(e.currentTarget.currentTime / 6);
            }}
            onError={() => show("photo")}
          />
        )}
        {mode === "model" && (
          <button
            className="recenter"
            aria-label="Centralizar modelo"
            onClick={() => center(reset + 1)}
          >
            <RotateCcw />
          </button>
        )}
        <div className="mediaModes">
          <button
            aria-label="Fotos"
            aria-pressed={mode === "photo"}
            onClick={() => show("photo")}
          >
            <Images />
          </button>
          <button
            aria-label="Ver vídeo"
            aria-pressed={mode === "clip"}
            onClick={() => show("clip")}
          >
            <Video />
          </button>
          {!unavailable && (
            <button
              aria-pressed={mode === "model"}
              onClick={() => {
                if (!window.WebGL2RenderingContext) {
                  fail(true);
                  show("clip");
                } else show("model");
              }}
            >
              <Box /> Ver em 3D
            </button>
          )}
        </div>
      </div>
      <div className="gestures">
        {sequence.map(([title], i) => (
          <button
            key={i}
            aria-pressed={i === stage}
            onClick={() => jump((i + 0.87) / 3)}
          >
            {i + 1}. {title}
          </button>
        ))}
      </div>
      <p className="action">{sequence[stage][1]}</p>
      <div className="scrub">
        <button
          aria-label={
            playing ? "Pausar demonstração" : "Reproduzir demonstração"
          }
          onClick={() => play(!playing)}
        >
          {playing ? <Pause /> : <Play />}
        </button>
        <input
          aria-label={
            index === 3
              ? "Do início ao ponto de véu"
              : "Posição da demonstração"
          }
          type="range"
          min={0}
          max={1000}
          value={Math.round(frame * 1000)}
          onChange={(e) => jump(+e.target.value / 1000)}
        />
        <button
          aria-label="Velocidade da demonstração"
          onClick={() => setSpeed(speed === 1 ? 0.5 : 1)}
        >
          {speed === 1 ? "1×" : "0,5×"}
        </button>
      </div>
      {mode === "model" && (
        <small>Arraste para girar. Aproxime com dois dedos.</small>
      )}
      {unavailable && <small>3D indisponível. Use as fotos ou o vídeo.</small>}
    </div>
  );
}
