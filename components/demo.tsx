import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { Pause, Play, Box, Video } from "lucide-react";
import { techniques } from "@/lib/model";
const Dough = dynamic(() => import("./dough"), {
  ssr: false,
  loading: () => <p>Preparando a massa…</p>,
});
export const tips = [
  "Empurre com a base da mão, dobre e gire a massa. Evite rasgar a superfície.",
  "Puxe a beirada com as mãos úmidas e deite sobre o centro. Repita nos outros lados.",
  "Com as mãos em concha, puxe a massa para perto e gire. A emenda fica embaixo.",
  "Estique devagar um pedaço de massa. Quando uma película fina deixa passar luz sem rasgar, a rede de glúten já se desenvolveu.",
];
export function Demo({
  index,
  slow = false,
}: {
  index: number;
  slow?: boolean;
}) {
  const [mode, show] = useState(false),
    [paused, pause] = useState(false),
    [speed, setSpeed] = useState(1),
    [frame, seek] = useState<number | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    v.playbackRate = slow ? 0.5 : speed;
    if (frame !== null) {
      v.pause();
      v.currentTime = frame * 3.99;
    } else if (paused) v.pause();
    else void v.play().catch(() => pause(true));
  }, [mode, paused, speed, frame, slow, index]);
  return (
    <div className="stack">
      <div className="demo">
        {mode ? (
          <Dough
            index={index}
            speed={paused ? 0 : slow ? 0.5 : speed}
            frame={frame}
          />
        ) : (
          <video
            ref={video}
            muted
            loop
            playsInline
            autoPlay
            src={"/demo" + index + ".mp4"}
            aria-label={techniques[index]}
          />
        )}
      </div>
      <div className="row">
        <button
          className="chip"
          onClick={() => {
            pause(!paused && frame === null);
            seek(null);
          }}
        >
          {paused || frame !== null ? <Play /> : <Pause />}
          {paused || frame !== null ? "Reproduzir" : "Pausar"}
        </button>
        <button
          className="chip"
          onClick={() => setSpeed(speed === 1 ? 0.5 : 1)}
        >
          {slow || speed === 0.5 ? "0,5×" : "1×"}
        </button>
        <button className="chip" onClick={() => show(!mode)}>
          {mode ? (
            <>
              <Video />
              Vídeo
            </>
          ) : (
            <>
              <Box />
              Ver em 3D
            </>
          )}
        </button>
      </div>
      {mode && (
        <small>Arraste para girar. Use dois dedos para aproximar.</small>
      )}
      <label>
        {index === 3 ? "Do início ao ponto de véu" : "Rever o movimento"}
        <input
          type="range"
          min={0}
          max={index === 3 ? 50 : 100}
          value={(frame ?? 0) * 100}
          onChange={(e) => seek(+e.target.value / 100)}
        />
      </label>
    </div>
  );
}
