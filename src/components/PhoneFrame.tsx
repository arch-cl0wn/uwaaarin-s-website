import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { playClick, playDing, playSlotSpin } from "@/lib/sfx";

import uwaaarinAsset from "@/assets/uwaaarin.png";

import s1 from "@/assets/stickers/sticker1.png";
import s2 from "@/assets/stickers/sticker2.png";
import s3 from "@/assets/stickers/sticker3.png";
import s4 from "@/assets/stickers/sticker4.png";
import s5 from "@/assets/stickers/sticker5.png";
import s6 from "@/assets/stickers/sticker6.png";
import s7 from "@/assets/stickers/sticker7.png";
import s8 from "@/assets/stickers/sticker8.png";

import {
  getLatestMessages,
  getOlderMessages,
  submitMessage,
  type GuestbookMessage,
} from "@/lib/guestbook";

// ✿ Swap stickers by replacing the .png.asset.json files in src/assets/stickers/
// (or add more imports + entries here). Each entry: { src, label }.
const STICKERS = [
  { src: s1, label: "star" },
  { src: s2, label: "winged heart" },
  { src: s3, label: "moon" },
  { src: s4, label: "strawberry" },
  { src: s5, label: "cloud" },
  { src: s6, label: "bow" },
  { src: s7, label: "paw" },
  { src: s8, label: "sakura" },
];

const TRACK_SRC = "/music/uwaaarin_mix.mp3";

function fmt(s: number) {
  if (!Number.isFinite(s) || s < 0) return "00:00";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

const LORE = [
  {
    h: "ntr",
    t: `UWAA lived a double life. Two families, seven kids.

People called him a cheater, and they were right. But every morning, he stocked both kitchens. Every night, he checked seven sets of homework, told stories, and hugged every single child goodnight.

When the truth finally came out, UWAA didn't run. He stood before his two wives and said, "I failed as a partner. But I won't fail as a father."

Then, the web got more tangled.

He added a girlfriend to the mix.

The world judged him, and his wives shared a bitter silence. But UWAA didn't subtract from his children; he just worked harder.

He told the new girlfriend, "My heart is a mess, but my time belongs to my seven."

He still split his evenings between two dinner tables, never missing a school project.

He was a deeply flawed partner, but to seven kids, he was the dad who never left.

The Twist:

Then came the final thread: the Husband.

He was a secret kept for the quiet hours of the night.

Unlike the others, the Husband didn't care about the chaos or the crowded schedule. He just wanted one thing.

He wanted to be the one who finally made UWAA stop running and stay still.

One night, the secret finally collapsed.

The two wives, pushed to their limit, decided to track UWAA down to confront him and his new girlfriend together.

They followed his car to a quiet, upscale apartment downtown.

They burst through the door, ready for a screaming match.

Instead, they froze in absolute shock.

There was no girlfriend.

Sitting on the couch, waiting for UWAA with open arms, was the Husband.

The 'girlfriend' had never existed. She was just a cover story UWAA used because he was too terrified to admit the truth.

He wasn't just juggling women. He was living a completely double life in his own skin, desperately running from the one person who truly knew who he was.`,
  },
];

const MOODS = [
  "( ˶ˆᗜˆ˵ )",
  "(=^･ω･^=)",
  "( ｡• ◡ •｡)",
  "(*ﾉωﾉ)",
  "(づ｡◕‿‿◕｡)づ",
  "(⁄ ⁄•⁄ω⁄•⁄ ⁄)",
  "(´｡• ω •｡`)",
  "ฅ^•ﻌ•^ฅ",
  "( ´•̥̥̥ω•̥̥̥` )",
  "(✿◠‿◠)",
];

const HANGING = ["★", "♡", "☾", "✿", "✦", "♪"];

const FEED_FACES = [
  "(￣ω￣)", // 0 idle
  "(◕‿◕✿)", // 1
  "(灬º‿º灬)♡", // 2
  "(´｡• ω •｡`)", // 3
  "(*≧ω≦*)", // 4
  "ฅ(^•ﻌ•^ฅ)", // 5
  "(✿◠‿◠)づ♡", // 6
  "(҂◡_◡) zZ", // 7 full
  "(„• ֊ •„)", // back to hungry-ish loop
  "(=^･ω･^=)",
];

const FLOATERS = ["★", "♡", "♪", "☁", "✦", "ྀི", "☾"];


const DIARY = [
  {
    date: "06.02 ☂",
    text: "swatted delusional people in da cheeks [im looking at you channie].",
  },
  { date: "06.01 ☀", text: "couldn't talk to ji today. life is meaningless." },
  {
    date: "05.31 ☾",
    text: "these thirsty men won't leave me alone do i gotta wave my ring in front of their face????",
  },
];

export function PhoneFrame() {
  const [mood, setMood] = useState(MOODS[0]);
  const [battery, setBattery] = useState(87);
  const [fed, setFed] = useState(0);
  const [time, setTime] = useState("");
  const [playing, setPlaying] = useState(false);
  const [view, setView] = useState<"home" | "lore" | "messages">("home");
  const [stinky, setStinky] = useState(false);
  const [fastCharms, setFastCharms] = useState<Set<number>>(new Set());
  const [spinning, setSpinning] = useState(false);
  const [whisper, setWhisper] = useState<string | null>(null);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [loop, setLoop] = useState(true);
  const [loved, setLoved] = useState(false);
  const [titleClicks, setTitleClicks] = useState(0);
  const [secretMode, setSecretMode] = useState(false);
  const [secretMsg, setSecretMsg] = useState<string | null>(null);
  const [secretSparkle, setSecretSparkle] = useState(false);
  const [trackError, setTrackError] = useState(false);
  const diaryRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const spinTimers = useRef<number[]>([]);
    const secretTimers = useRef<number[]>([]);

    const togglePlay = () => {
  const audio = audioRef.current;

  if (!audio) return;

  if (audio.paused) {
    audio
      .play()
      .then(() => setPlaying(true))
      .catch(() => setPlaying(false));
  } else {
    audio.pause();
    setPlaying(false);
  }
};

    const seekBy = (seconds: number) => {
  const audio = audioRef.current;
  if (!audio) return;

  audio.currentTime = Math.max(
    0,
    Math.min(audio.duration || 0, audio.currentTime + seconds)
  );
};

    const rerollMood = useCallback(() => {
    if (spinning) return;
    const SPIN_MS = 1400;
    setSpinning(true);
    playSlotSpin(SPIN_MS);
    let tick = 0;
    let delay = 55;
    const step = () => {
      tick++;
      setMood(MOODS[Math.floor(Math.random() * MOODS.length)]);
      delay *= 1.12;
      if (tick * delay < SPIN_MS * 1.6) {
        spinTimers.current.push(window.setTimeout(step, delay));
      }
    };
    spinTimers.current.push(window.setTimeout(step, delay));
    spinTimers.current.push(
      window.setTimeout(() => {
        setSpinning(false);
        setMood(MOODS[Math.floor(Math.random() * MOODS.length)]);
        playDing();
      }, SPIN_MS)
    );
  }, [spinning]);

  useEffect(() => () => { spinTimers.current.forEach(clearTimeout); }, []);

  useEffect(() => {
  const onClick = (e: MouseEvent) => {
    const target = e.target as HTMLElement;

    if (target.closest("button")) {
      playClick();
    }
  };

  document.addEventListener("click", onClick);

  return () => {
    document.removeEventListener("click", onClick);
  };
}, []);

  const feedCandy = () => {
    setFed((f) => f + 1);
    // ~1 in 5 chance of stinky bug candy
    if (Math.random() < 0.2) {
      setStinky(true);
      window.setTimeout(() => setStinky(false), 2600);
    }
  };

  const goDiary = () => {
    setView("home");
    // wait for home view to mount before scrolling
    window.setTimeout(() => {
      diaryRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  };

  const titleText = secretMode ? "▸ UWAA//SECRET" : "▸ libwa.so";

  const handleTitleClick = () => {
    if (secretMode) return;
    secretTimers.current.forEach(clearTimeout);
    secretTimers.current = [];
    const next = titleClicks + 1;
    setTitleClicks(next);
    if (next === 1) {
      setSecretMsg("...why are you clicking me :hue:");
      secretTimers.current.push(window.setTimeout(() => setSecretMsg(null), 1800));
    } else if (next === 2) {
      setSecretMsg("stop >:3");
      secretTimers.current.push(window.setTimeout(() => setSecretMsg(null), 1800));
    } else {
      setSecretMode(true);
      setSecretSparkle(true);
      setSecretMsg("hmm im got secwet msg for you ♡");
      secretTimers.current.push(window.setTimeout(() => setSecretMsg(null), 1400));
      secretTimers.current.push(window.setTimeout(() => setSecretMsg("hehe you got me."), 2600));
      secretTimers.current.push(window.setTimeout(() => setSecretMsg("my fave thing abt uwa:"), 3700));
      secretTimers.current.push(window.setTimeout(() => setSecretMsg("♡ sorry im love everything abt him, there aint a part of him i don't adore ♡"), 5000));
      secretTimers.current.push(window.setTimeout(() => setSecretSparkle(false), 2200));
      secretTimers.current.push(window.setTimeout(() => {
        setSecretMode(false);
        setSecretMsg(null);
        setTitleClicks(0);
      }, 7000));
    }
  };


  useEffect(() => {
    setMood(MOODS[Math.floor(Math.random() * MOODS.length)]);
    const t = () => {
      const d = new Date();
      setTime(
        `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`,
      );
    };
    t();
    const i = setInterval(t, 30000);
    const b = setInterval(
      () => setBattery((p) => (p <= 5 ? 99 : p - 1)),
      12000,
    );
    return () => {
      clearInterval(i);
      clearInterval(b);
    };
  }, []);

  const floaters = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        id: i,
        char: FLOATERS[i % FLOATERS.length],
        left: Math.random() * 95,
        delay: Math.random() * 20,
        duration: 18 + Math.random() * 14,
        size: 12 + Math.random() * 18,
      })),
    [],
  );

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* floating background objects */}
      <div className="pointer-events-none fixed inset-0 z-0">
        {floaters.map((f) => (
          <span
            key={f.id}
            className="absolute text-[color:var(--color-primary)] opacity-60"
            style={{
              left: `${f.left}%`,
              fontSize: `${f.size}px`,
              animation: `float-up ${f.duration}s linear ${f.delay}s infinite`,
            }}
          >
            {f.char}
          </span>
        ))}
        {/* twinkling stars */}
        {Array.from({ length: 30 }).map((_, i) => (
          <span
            key={`s${i}`}
            className="absolute animate-twinkle"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 3}s`,
              color: "#fff7ff",
              fontSize: "10px",
              textShadow: "0 0 6px #c8a2ff",
            }}
          >
            ✦
          </span>
        ))}
      </div>

        <style>{`
        @keyframes phone-shake {
          0%, 100% { transform: translate(0, 0); }
          20% { transform: translate(-1px, 1px); }
          40% { transform: translate(1px, -1px); }
          60% { transform: translate(-1px, -1px); }
          80% { transform: translate(1px, 1px); }
        }
      `}</style>

      {/* dangling charms across top */}
      <div className="relative z-20 flex justify-around px-4 pt-0">
        {HANGING.map((c, i) => {
          const isFast = fastCharms.has(i);
          return (
            <div
              key={i}
              className="flex flex-col items-center"
              style={{ animationDelay: `${i * 0.3}s` }}
            >
              <div className="chain-link h-10 sm:h-16" />
              <button
                onClick={() => {
                  setFastCharms((prev) => {
                    const next = new Set(prev);
                    if (next.has(i)) next.delete(i);
                    else next.add(i);
                    return next;
                  });
                }}
                className={`flex h-10 w-10 sm:h-14 sm:w-14 items-center justify-center rounded-full text-xl sm:text-2xl glossy pixel-border cursor-pointer select-none ${isFast ? "animate-sway-fast" : i % 2 ? "animate-sway" : "animate-sway-slow"}`}
                style={{
                  background: "linear-gradient(180deg,#fff7ff,#ffd6f4)",
                }}
              >
                {c}
              </button>
            </div>
          );
        })}
      </div>

      {/* main container: phone */}
      <div
        className="relative z-10 mx-auto mt-8 mb-16 w-[min(94vw,420px)] rounded-[28px] p-3"
        style={{
  background: "linear-gradient(180deg,#c8a2ff,#e4d1ff)",
  boxShadow:
    "0 20px 0 -8px rgba(91,77,122,0.25), 0 30px 60px -10px rgba(91,77,122,0.4), inset 0 0 0 3px #fff7ff, inset 0 0 0 6px #c8a2ff",
  animation: secretMode
    ? "phone-shake 0.25s ease-in-out 8"
    : undefined,
}}
>
      
        {/* speaker */}
        <div
          className="mx-auto mb-2 h-1.5 w-16 rounded-full"
          style={{ background: "#5b4d7a", opacity: 0.4 }}
        />

        {/* screen */}
        <div
          className="rounded-[18px] p-3"
          style={{
            background: "#f4e8ff",
            boxShadow:
              "inset 0 0 0 2px #5b4d7a, inset 0 0 30px rgba(200,162,255,0.4)",
          }}
        >
          {/* status bar */}
          <StatusBar battery={battery} time={time} />

          {/* libwa.so header (click me ~) */}
          <div className="relative mt-2">
            <div
              onClick={handleTitleClick}
              className="flex cursor-pointer select-none items-center justify-between rounded-md px-2 py-1 font-pixel text-[10px]"
              style={{ background: "#5b4d7a", color: "#fff7ff" }}
            >
              <span>{titleText}</span>
              <span className="flex gap-1">
                {[
                  { bg: "#ffd6f4", delay: "0s" },
                  { bg: "#c8a2ff", delay: "0.1s" },
                  { bg: "#fff7ff", delay: "0.2s" },
                ].map((d, i) => (
                  <span
                    key={i}
                    className={`inline-block h-2 w-2 rounded-sm ${secretMode ? "animate-pulse" : ""}`}
                    style={{ background: d.bg, animationDelay: d.delay }}
                  />
                ))}
              </span>
            </div>

            {secretMsg && (
              <div
                className="absolute left-1/2 top-full z-30 mt-1 -translate-x-1/2 animate-pop-in whitespace-nowrap rounded-lg px-3 py-1.5 font-dot text-[11px]"
                style={{
                  background: "#fff7ff",
                  color: "#5b4d7a",
                  boxShadow: "0 0 0 2px #5b4d7a, 0 4px 0 #c8a2ff",
                }}
              >
                {secretMsg}
              </div>
            )}

            {secretSparkle && (
              <span
                className="pointer-events-none absolute -right-1 -top-2 z-30 animate-pop-in font-dot text-[14px]"
                style={{ color: "#ff8aa8", textShadow: "0 0 6px #c8a2ff" }}
              >
                ♡
              </span>
            )}
          </div>


          {/* marquee */}
          <div
            className="mt-2 overflow-hidden rounded-md py-1 font-dot text-[11px]"
            style={{ background: "#ffd6f4", color: "#5b4d7a" }}
          >
            <div className="flex w-[200%] animate-marquee whitespace-nowrap">
              <span className="px-4">
                ♡ welcome to uwaaarin's lil corner on da internet ♡ please don't
                peek at the diary ♡ feed me kandi ♡{" "}
              </span>
              <span className="px-4">
                ♡ welcome to uwaaarin's lil corner on da internet ♡ please don't
                peek at the diary ♡ feed me kandi ♡{" "}
              </span>
            </div>
          </div>

          {/* nav buttons */}
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {[
              { id: "home", label: "home" },
              { id: "diary", label: "diary" },
              { id: "lore", label: "lore" },
              {id: "messages", label:"messages"},
            ].map((b) => {
              const active =
                (b.id === "lore" && view === "lore") ||
                (b.id === "home" && view === "home") ||
                (b.id === "messages" && view === "messages");
              return (
                <button
                  key={b.id}
                  onClick={() => {
                    if (b.id === "lore") setView("lore");
                    else if (b.id === "home") setView("home");
                    else if (b.id === "diary") goDiary();
                    else if (b.id === "messages") setView("messages");
                  }}
                  className={`glossy pixel-border-pink rounded-md px-2.5 py-1 font-pixel text-[10px] text-[color:var(--color-ink)] transition-transform hover:-translate-y-0.5 active:translate-y-0 ${active ? "translate-y-0.5" : ""}`}
                  style={
                    active
                      ? {
                          background: "linear-gradient(180deg,#c8a2ff,#ffd6f4)",
                        }
                      : undefined
                  }
                >
                  [{b.label}]
                </button>
              );
            })}
          </div>

          {view === "lore" ? (
  <LoreView onBack={() => setView("home")} portrait={uwaaarinAsset} />
) : view === "messages" ? (
  <MessagesView />
) : (
  <>
              {/* PROFILE CARD */}
              <ProfileCard portrait={uwaaarinAsset} />

         {/* MOOD + FEED */}
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Widget title="mood.txt">
              <div className="text-center">
                <div
                  className="mx-auto flex h-[30px] items-center justify-center overflow-hidden rounded"
                  style={{ background: "#f4e8ff", boxShadow: "inset 0 0 0 2px #5b4d7a" }}
                >
                  <p className={`font-dot text-[20px] leading-none ${spinning ? "animate-reel" : "animate-pop-in"}`} key={mood}>
                    {mood}
                  </p>
                </div>
                <button
                  onClick={rerollMood}
                  disabled={spinning}
                  className="mt-2 glossy pixel-border-pink rounded px-2 py-0.5 font-pixel text-[9px] disabled:opacity-60"
                >{spinning ? "[spinning…]" : "[reroll]"}</button>
              </div>
            </Widget>

            <Widget title="feed.exe">
              <div className="relative text-center">
                <div className={`mt-3 font-dot text-[20px] leading-tight ${stinky ? "animate-wiggle" : ""}`}>
                  {stinky ? "(>﹏<;)" : FEED_FACES[fed % FEED_FACES.length]}
                </div>
                <button
                  onClick={feedCandy}
                  className="mt-2 glossy pixel-border-pink rounded px-2 py-0.5 font-pixel text-[9px]"
                >[gib candy] ×{fed}</button>

                {stinky && (
                  <div
                    className="absolute left-1/2 top-[-8px] z-30 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md px-2 py-1 font-dot text-[10px] animate-fade-in"
                    style={{
                      background: "#fff7ff",
                      color: "#5b4d7a",
                      boxShadow: "0 0 0 2px #5b4d7a, 0 4px 0 #c8a2ff",
                    }}
                  >
                    why you feed me stinky choco nyaaaaa??????
                    <span
                      className="absolute left-1/2 top-full -translate-x-1/2 block h-2 w-2 rotate-45"
                      style={{ background: "#fff7ff", boxShadow: "1px 1px 0 #5b4d7a" }}
                    />
                  </div>
                )}
              </div>
            </Widget>
          </div>

<audio
  ref={audioRef}
  src={TRACK_SRC}
  loop
  preload="metadata"
  onPlay={() => setPlaying(true)}
  onPause={() => setPlaying(false)}
  onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
  onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
/>

              {/* MUSIC */}
              <Widget className="mt-3" title="♪ uwaaarin_mix.mp3">
                <div className="flex items-center gap-2">
<button
  onClick={togglePlay}
  className={`glossy pixel-border-pink h-8 w-8 rounded font-pixel text-[11px] ${
    playing ? "animate-wiggle" : "hover:scale-110"
  }`}
>
  {playing ? "❚❚" : "▶"}
</button>
                  <div className="flex-1 overflow-hidden rounded-sm bg-[color:var(--color-pink)] p-1">
                    <div className="flex items-end gap-0.5 h-5 w-full">
                      {Array.from({ length: 40 }).map((_, i) => (
                        <span
                          key={i}
                          style={{
                            display: "inline-block",
                            flex: 1,
                            minWidth: 0.5,
                            height: playing
                              ? `${30 + ((i * 53) % 70)}%`
                              : "10%",
                            background: `linear-gradient(180deg,#c8a2ff,#5b4d7a)`,
                            animation: playing
                              ? `vu-bar ${0.5 + (i % 5) * 0.15}s ease-in-out ${i * 0.04}s infinite alternate`
                              : "none",
                            transition: "height 0.3s",
                          }}
                        />
                      ))}
                    </div>
                  </div>
                  <span className="font-pixel text-[9px]">02:14</span>
                </div>
            {/* seek bar */}
            <input
              type="range"
              min={0}
              max={duration || 0}
              step={0.1}
              value={Math.min(current, duration || 0)}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (audioRef.current) audioRef.current.currentTime = v;
                setCurrent(v);
              }}
              aria-label="seek"
              className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-full"
              style={{
                background: `linear-gradient(90deg,#c8a2ff ${duration ? (current / duration) * 100 : 0}%, rgba(91,77,122,0.2) 0%)`,
              }}
            />
            <div className="mt-0.5 flex justify-between font-pixel text-[8px] opacity-70">
              <span>{fmt(current)}</span>
              <span>{trackError ? "no song yet ✿" : fmt(duration)}</span>
            </div>

            <div className="mt-2 flex items-center gap-2">
              <div className={`relative h-6 w-6 shrink-0 rounded-full ${playing ? "animate-spin-slow" : ""}`}
                style={{background:"conic-gradient(#5b4d7a 0 25%,#c8a2ff 25% 50%,#5b4d7a 50% 75%,#c8a2ff 75% 100%)"}}>
                <span className="absolute inset-[35%] rounded-full" style={{background:"#ffd6f4"}}/>
              </div>
              <div className="flex-1 overflow-hidden">
                <div className="flex w-[200%] animate-marquee whitespace-nowrap font-dot text-[10px]" style={{color:"#5b4d7a"}}>
                  <span className="px-2">♪ now playing ✦ uwaaarin_mix ✦ on repeat forever ✦ </span>
                  <span className="px-2">♪ now playing ✦ uwaaarin_mix ✦ on repeat forever ✦ </span>
                </div>
              </div>
            </div>
            <div className="mt-2 flex justify-center gap-1.5 font-pixel text-[9px]">
              <button onClick={() => seekBy(-10)} className="glossy pixel-border-pink rounded px-1.5 py-0.5 transition-transform hover:-translate-y-0.5 active:translate-y-0">⏮</button>
              <button onClick={togglePlay} className="glossy pixel-border-pink rounded px-1.5 py-0.5 transition-transform hover:-translate-y-0.5 active:translate-y-0">⏯</button>
              <button onClick={() => seekBy(10)} className="glossy pixel-border-pink rounded px-1.5 py-0.5 transition-transform hover:-translate-y-0.5 active:translate-y-0">⏭</button>
              <button onClick={() => setLoved((l) => !l)} className="glossy pixel-border-pink rounded px-1.5 py-0.5 transition-transform hover:-translate-y-0.5 active:translate-y-0">{loved ? "♥" : "♡"}</button>
              <button onClick={() => setLoop((l) => !l)} className={`glossy pixel-border-pink rounded px-1.5 py-0.5 transition-transform hover:-translate-y-0.5 active:translate-y-0 ${loop ? "" : "opacity-50"}`}>꩜</button>
            </div>
            {trackError && (
              <p className="mt-1 text-center font-dot text-[10px]" style={{ color: "#5b4d7a" }}>
                put your song at public/music/uwaaarin_mix.mp3 ♡
              </p>
            )}

              </Widget>

              {/* DIARY */}
              <div ref={diaryRef} className="scroll-mt-4">
                <Widget className="mt-3" title="diary.txt" notebook>
                  <ul className="space-y-1.5">
                    {DIARY.map((d, i) => (
                      <li key={i} className="font-dot text-[12px] leading-snug">
                        <span className="font-pixel text-[9px] text-[color:var(--color-primary)]">
                          {d.date}
                        </span>{" "}
                        <span>{d.text}</span>
                      </li>
                    ))}
                  </ul>
                </Widget>
              </div>

              {/* STICKERS */}
              <Widget className="mt-3" title="stickers.png">
                <div className="flex flex-wrap justify-center gap-1.5">
                  {STICKERS.map((s, i) => (
                    <span
                      key={i}
                      className="glossy pixel-border-pink inline-flex h-9 w-9 items-center justify-center rounded-full animate-wiggle overflow-hidden"
                      style={{
                        animationDelay: `${i * 0.15}s`,
                        background: "#fff7ff",
                      }}
                      title={s.label}
                    >
                      <img
                        src={s.src}
                        alt={s.label}
                        width={32}
                        height={32}
                        loading="lazy"
                        className="h-7 w-7 object-contain"
                      />
                    </span>
                  ))}
                </div>
              </Widget>

              {/* footer */}
              <div className="mt-4 text-center font-pixel text-[9px] opacity-60">
                ⌬ uwaaarin.net © forever ⌬<br />✿ nya nya nya nya nya ✿
              </div>
            </>
          )}
        </div>

        {/* home button */}
        <div
          className="mx-auto mt-3 h-6 w-16 rounded-full"
          style={{
            background: "#5b4d7a",
            boxShadow: "inset 0 2px 4px rgba(255,255,255,0.3)",
          }}
        />
      </div>
    
    {whisper && (
  <div className="pointer-events-none fixed bottom-4 left-1/2 z-50 w-[min(90vw,340px)] -translate-x-1/2 animate-pop-in">
    <div
      className="rounded-lg px-3 py-2 text-center font-dot text-[12px]"
      style={{
        background: "#fff7ff",
        color: "#5b4d7a",
        boxShadow: "0 0 0 2px #5b4d7a, 0 4px 0 #c8a2ff",
      }}
    >
      <span className="font-pixel text-[9px] text-[color:var(--color-primary)]">
        ♡ uwaaarin:
      </span>{" "}
      {whisper}
    </div>
  </div>
)}

    </div>
  );
}

function StatusBar({ battery, time }: { battery: number; time: string }) {
  const bars = battery > 75 ? 4 : battery > 50 ? 3 : battery > 25 ? 2 : 1;
  return (
    <div
      className="relative flex items-center justify-between font-pixel text-[9px]"
      style={{ color: "#5b4d7a" }}
    >
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((i) => (
          <span
            key={i}
            className="inline-block w-1"
            style={{
              height: 2 + i * 1.5,
              background: i <= bars + 1 ? "#5b4d7a" : "rgba(91,77,122,0.25)",
            }}
          />
        ))}
        <span className="ml-1">uwa-net</span>
      </div>
      <span className="absolute left-1/2 -translate-x-1/2">
        {time || "--:--"}
      </span>
      <div className="flex items-center gap-1">
        <span>{battery}%</span>
        <span
          className="relative inline-block h-2.5 w-5 rounded-[2px]"
          style={{ border: "1px solid #5b4d7a" }}
        >
          <span
            className="absolute left-0.5 top-0.5 bottom-0.5 rounded-[1px]"
            style={{
              width: `${(battery / 100) * 14}px`,
              background: battery > 20 ? "#c8a2ff" : "#ff8aa8",
            }}
          />
        </span>
      </div>
    </div>
  );
}

function ProfileCard({ portrait }: { portrait: string }) {
  return (
    <div
      className="mt-3 rounded-lg p-2"
      style={{
        background: "linear-gradient(180deg,#fff7ff,#ffd6f4)",
        boxShadow: "0 0 0 2px #5b4d7a, 0 0 0 4px #fff7ff, 0 0 0 6px #c8a2ff",
      }}
    >
      <div
        className="flex items-center justify-between font-pixel text-[9px]"
        style={{ color: "#5b4d7a" }}
      >
        <span>★ COLLECTIBLE CARD [LEGENDARY PULL]</span>
        <span>No. 0999</span>
      </div>
      <div className="mt-2 grid grid-cols-[110px_1fr] gap-2">
        <div
  className="relative overflow-hidden rounded-md"
  style={{ boxShadow: "inset 0 0 0 2px #5b4d7a" }}
>
  <img
    src={portrait}
    alt="uwaaarin portrait"
    className="block h-full w-full object-cover"
  />

  <div
    className="pointer-events-none absolute inset-0"
    style={{ background: "rgba(91,77,122,0.18)" }}
  />
</div>
        <div
          className="font-dot text-[11px] leading-tight"
          style={{ color: "#5b4d7a" }}
        >
          <div className="font-pixel text-[12px]">uwaaarin</div>
          <div>
            lv.<span className="text-[color:var(--color-primary)]">999</span>
          </div>
          <div>class: magical catgirl</div>
          <div>title: supreme evil nya</div>
          <div>status: sleepy ✿</div>
          <div className="mt-1 grid grid-cols-2 gap-x-1 gap-y-0.5 text-[10px]">
            <span>HP</span>
            <Bar pct={72} />
            <span>MP</span>
            <Bar pct={99} />
            <span>LUV</span>
            <Bar pct={88} />
            <span>NAP</span>
            <Bar pct={100} />
          </div>
        </div>
      </div>
      <div
        className="mt-2 grid grid-cols-2 gap-1.5 font-dot text-[11px]"
        style={{ color: "#5b4d7a" }}
      >
        <InfoBox
          label="♡ likes"
          items={[
            "torama",
            "ji",
            "ji [lovingly]",
            "ji [cutely]",
            "did i mention my fabulous, glorious husband ji-",
          ]}
        />
        <InfoBox
          label="✗ dislikes"
          items={[
            "wednesdays",
            "thirsty men :slipper:",
            "no torama",
            "no ji",
            "side chicks not leaving me alone [im married]",
          ]}
        />
      </div>
      <div
        className="mt-1.5 rounded px-2 py-1 font-dot text-[10px]"
        style={{ background: "#c8a2ff", color: "#fff7ff" }}
      >
        ✦ fav drink: strawberry lime soda float with ji on top
      </div>
    </div>
  );
}

function Bar({ pct }: { pct: number }) {
  return (
    <span
      className="relative inline-block h-2 w-full rounded-sm"
      style={{ background: "rgba(91,77,122,0.2)" }}
    >
      <span
        className="absolute left-0 top-0 h-full rounded-sm"
        style={{
          width: `${pct}%`,
          background: "linear-gradient(90deg,#c8a2ff,#ffd6f4)",
        }}
      />
    </span>
  );
}

function InfoBox({ label, items }: { label: string; items: string[] }) {
  return (
    <div
      className="rounded p-1.5"
      style={{ background: "#fff7ff", boxShadow: "inset 0 0 0 1px #c8a2ff" }}
    >
      <div className="font-pixel text-[9px] text-[color:var(--color-primary)]">
        {label}
      </div>
      <ul className="mt-0.5 space-y-0">
        {items.map((it, i) => (
          <li key={i}>· {it}</li>
        ))}
      </ul>
    </div>
  );
}

function Widget({
  title,
  children,
  className,
  notebook,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
  notebook?: boolean;
}) {
  return (
    <div
      className={`rounded-md p-2 ${className ?? ""}`}
      style={{
        background: notebook
          ? "repeating-linear-gradient(180deg,#fff7ff 0 18px,#ffd6f4 18px 19px)"
          : "#fff7ff",
        boxShadow: "inset 0 0 0 2px #5b4d7a, 0 2px 0 #c8a2ff",
      }}
    >
      <div
        className="mb-1.5 flex items-center gap-1 font-pixel text-[9px]"
        style={{ color: "#5b4d7a" }}
      >
        <span
          className="inline-block h-2 w-2 rounded-full"
          style={{ background: "#c8a2ff" }}
        />
        {title}
      </div>
      {children}
    </div>
  );
}

function LoreView({
  portrait,
  onBack,
}: {
  portrait: string;
  onBack: () => void;
}) {
  return (
    <div className="mt-3">
      <Widget title="lore.txt" notebook>
        <div className="flex items-start gap-2">
          <div
  className="relative shrink-0 overflow-hidden rounded-md"
  style={{
    boxShadow: "inset 0 0 0 2px #5b4d7a",
    width: 70,
    height: 70,
  }}
>

  <div
    className="pointer-events-none absolute inset-0"
    style={{ background: "rgba(91,77,122,0.18)" }}
  />
  <img
    src={portrait}
    alt="uwaaarin"
    className="h-full w-full object-cover"
  />

  
</div>
          <div
            className="font-dot text-[11px] leading-tight"
            style={{ color: "#5b4d7a" }}
          >
            <div className="font-pixel text-[12px]">★ uwaaarin ★</div>
            <div className="opacity-80">
              a tiny and petite magical cat girl nya :3
            </div>
            <div className="mt-1 font-pixel text-[8px] opacity-60">
              ▸ scroll to read all entries
            </div>
          </div>
        </div>
      </Widget>

      <div className="mt-2 space-y-2 whitespace-pre-line">
        {LORE.map((entry, i) => (
          <Widget key={i} title={`▸ ${entry.h}.dat`}>
            <p
              className="font-dot text-[12px] leading-snug"
              style={{ color: "#5b4d7a" }}
            >
              {entry.t}
            </p>
          </Widget>
        ))}
      </div>

      <Widget className="mt-2" title="✦ secrets.enc">
        <ul
          className="font-dot text-[11px] leading-snug space-y-0.5"
          style={{ color: "#5b4d7a" }}
        >
          <li>· is a tsun tsun</li>
          <li>· likes making his husband[ji] ntr</li>
          <li>· secretly likes ji the most</li>
        </ul>
      </Widget>

      <div className="mt-3 flex justify-center">
        <button
          onClick={onBack}
          className="glossy pixel-border-pink rounded-md px-3 py-1 font-pixel text-[10px] text-[color:var(--color-ink)] transition-transform hover:-translate-y-0.5 active:translate-y-0"
        >
          [← back to home]
        </button>
      </div>
    </div>
  );

  
  
}

function MessagesView() {
  const [messages, setMessages] = useState<GuestbookMessage[]>([]);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [sending, setSending] = useState(false);

  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [expandedMessages, setExpandedMessages] = useState<Set<string>>(
  new Set()
);

const pinnedMessage = `I hope you know that you are appreciated, even on the days when you don't hear it.

I have watched you put so much of yourself into this guild and into making things special for everyone here. This event alone is an enormous undertaking, and I know just how much thought, time and effort has gone into making it happen. Every little detail, every plan, every spreadsheet, every activity and every reward. There is so much work that people might never even realise goes into something like this.

I know you sometimes wish there were another you to help carry all of it. I wish there were, too. Not because I think you aren't capable, but because I wish you didn't have to carry quite so much by yourself.

You spend so much time trying to make everyone else's experience memorable. I hope you remember that you deserve to have wonderful experiences yourself, too. You deserve to be celebrated, to be appreciated, and to have people show up for you just as enthusiastically as you show up for them.

I hope you never measure your worth by how much you can do for other people. You are so much more than what you organise, what you manage, or what you give. Even when there's no event to plan, no rewards to distribute, no responsibilities waiting for you, you are still someone worth appreciating.

Thank you for putting so much heart into this little corner of the world. I hope, for once, you get to sit back and enjoy something you've made instead of worrying about whether everyone else is enjoying it.

You are loved. More than you probably know, and certainly more than any number of messages could ever properly express.

Please remember to take care of yourself, too. You deserve that much, and so much more. I love you ♡`;
const pinnedExpanded = expandedMessages.has("pinned-message");

  // Load the newest five messages
  useEffect(() => {
    let cancelled = false;

    async function loadMessages() {
      try {
        const page = await getLatestMessages();

        if (cancelled) return;

        setMessages(page.messages);
        setHasMore(page.hasMore);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "couldn't load messages."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadMessages();

    return () => {
      cancelled = true;
    };
  }, []);

  // Load five older messages
  const loadMore = async () => {
    const oldest = messages[messages.length - 1];

    if (!oldest || loadingMore) return;

    setLoadingMore(true);
    setError(null);

    try {
      const page = await getOlderMessages(oldest);

      setMessages((previous) => [
        ...previous,
        ...page.messages,
      ]);

      setHasMore(page.hasMore);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "couldn't load older messages."
      );
    } finally {
      setLoadingMore(false);
    }
  };

  // Submit a new message
const handleSubmit = async (
  event: React.FormEvent<HTMLFormElement>
) => {
  event.preventDefault();

  if (sending) return;

  setError(null);
  setFeedback(null);

  const cleanMessage = message.trim();

  if (!cleanMessage) {
    setError("write something first ♡");
    return;
  }

  const originalName = name;
  const originalMessage = message;
  const cleanName = name.trim() || "anonymous";

  // Create a temporary message immediately
  const optimisticId = `pending-${Date.now()}`;

  const optimisticMessage: GuestbookMessage = {
    id: optimisticId,
    name: cleanName,
    message: cleanMessage,
    created_at: new Date().toISOString(),
  };

  // Show it immediately
  setMessages((previous) => [
    optimisticMessage,
    ...previous,
  ]);

  // Clear the form immediately
  setName("");
  setMessage("");
  setFeedback("sending... ♡");
  setSending(true);

  try {
    // Save to Supabase in the background
    const saved = await submitMessage(cleanName, cleanMessage);

    // Replace temporary message with confirmed database record
    setMessages((previous) =>
      previous.map((item) =>
        item.id === optimisticId ? saved : item
      )
    );

    setFeedback("message sent ♡");

  } catch (err) {
    // Remove temporary message if saving failed
    setMessages((previous) =>
      previous.filter((item) => item.id !== optimisticId)
    );

    // Restore the visitor's text
    setName(originalName);
    setMessage(originalMessage);
    setFeedback(null);

    setError(
      err instanceof Error
        ? err.message
        : "couldn't send your message."
    );

  } finally {
    setSending(false);
  }
};

  return (
    <div className="mt-3">

      {/* MESSAGE FORM */}
      <Widget title="messages.txt" notebook>

        <p className="mb-2 font-dot text-[11px]">
          leave a little message for uwa ♡
        </p>

        <form onSubmit={handleSubmit} className="space-y-2">

          <div>
            <div className="mb-1 font-pixel text-[9px] text-[color:var(--color-primary)]">
              nickname
            </div>

            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={24}
              placeholder="anonymous..."
              className="w-full rounded p-2 font-dot text-[11px] outline-none"
              style={{
                background: "#f4e8ff",
                color: "#5b4d7a",
                boxShadow: "inset 0 0 0 1px #c8a2ff",
              }}
            />
          </div>

          <div>
            <div className="mb-1 font-pixel text-[9px] text-[color:var(--color-primary)]">
              your message
            </div>

            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={10000}
              required
              rows={4}
              placeholder="write something here..."
              className="w-full resize-y rounded p-2 font-dot text-[11px] outline-none"
              style={{
                background: "#f4e8ff",
                color: "#5b4d7a",
                boxShadow: "inset 0 0 0 1px #c8a2ff",
              }}
            />

            <div className="mt-0.5 text-right font-pixel text-[8px] opacity-60">
              {message.length}/10000
            </div>
          </div>

          <div className="flex items-center justify-between">

            <span className="font-dot text-[10px]">
              {feedback || ""}
            </span>

            <button
              type="submit"
              disabled={sending}
              className="glossy pixel-border-pink rounded-md px-3 py-1 font-pixel text-[10px] text-[color:var(--color-ink)] disabled:opacity-60"
            >
              {sending ? "[sending...]" : "[send ♡]"}
            </button>

          </div>

          {error && (
            <p className="font-dot text-[10px]">
              {error}
            </p>
          )}

        </form>
      </Widget>


            {/* PERMANENT MESSAGE */}
      <Widget className="mt-3" title="pinned.txt" notebook>

        <div
          className="rounded p-1.5"
          style={{
            background: "#fff7ff",
            boxShadow: "inset 0 0 0 1px #c8a2ff",
          }}
        >
          <div className="flex items-center justify-between gap-2">

            <span className="font-pixel text-[9px] text-[color:var(--color-primary)]">
              ♡ for my beloved 
            </span>

            <span className="font-pixel text-[8px] opacity-60">
              always ♡
            </span>

          </div>

          <p className="mt-1 whitespace-pre-wrap break-words font-dot text-[11px] leading-snug">
  {pinnedExpanded || pinnedMessage.length <= 200
    ? pinnedMessage
    : `${pinnedMessage.slice(0, 200).trimEnd()}…`}
</p>

{pinnedMessage.length > 200 && (
  <button
    type="button"
    onClick={() =>
      setExpandedMessages((previous) => {
        const next = new Set(previous);

        if (next.has("pinned-message")) {
          next.delete("pinned-message");
        } else {
          next.add("pinned-message");
        }

        return next;
      })
    }
    className="mt-1 font-pixel text-[9px] text-[color:var(--color-primary)] hover:underline"
  >
    {pinnedExpanded ? "[view less]" : "[view more]"}
  </button>
)}

        </div>

      </Widget>

      {/* PUBLIC GUESTBOOK */}
      <Widget className="mt-3" title="guestbook.log" notebook>

        {loading ? (
          <p className="text-center font-dot text-[11px]">
            loading messages...
          </p>
        ) : messages.length === 0 ? (
          <p className="text-center font-dot text-[11px]">
            no messages yet. be the first! ♡
          </p>
        ) : (
          <div className="space-y-2">

            {messages.map((item) => {
  const isLong = item.message.length > 200;
  const isExpanded = expandedMessages.has(item.id);

  const displayedMessage =
    isLong && !isExpanded
      ? `${item.message.slice(0, 200).trimEnd()}…`
      : item.message;

  return (
    <div
      key={item.id}
      className="rounded p-1.5"
      style={{
        background: "#fff7ff",
        boxShadow: "inset 0 0 0 1px #c8a2ff",
      }}
    >
      <div className="flex items-center justify-between gap-2">

        <span className="font-pixel text-[9px] text-[color:var(--color-primary)]">
          ♡ {item.name}
        </span>

        <span className="shrink-0 font-pixel text-[8px] opacity-60">
          {formatGuestbookDate(item.created_at)}
        </span>

      </div>

      <p className="mt-1 whitespace-pre-wrap break-words font-dot text-[11px] leading-snug">
        {displayedMessage}
      </p>

      {isLong && (
        <button
          type="button"
          onClick={() =>
            setExpandedMessages((previous) => {
              const next = new Set(previous);

              if (next.has(item.id)) {
                next.delete(item.id);
              } else {
                next.add(item.id);
              }

              return next;
            })
          }
          className="mt-1 font-pixel text-[9px] text-[color:var(--color-primary)] hover:underline"
        >
          {isExpanded ? "[view less]" : "[view more]"}
        </button>
      )}

    </div>
  );
})}

          </div>
        )}

        {hasMore && (
          <div className="mt-3 flex justify-center">
            <button
              onClick={loadMore}
              disabled={loadingMore}
              className="glossy pixel-border-pink rounded-md px-3 py-1 font-pixel text-[9px] text-[color:var(--color-ink)] disabled:opacity-60"
            >
              {loadingMore
                ? "[loading...]"
                : "[load more messages]"}
            </button>
          </div>
        )}

        {error && loadingMore && (
          <p className="mt-2 text-center font-dot text-[10px]">
            {error}
          </p>
        )}

      </Widget>

      <div className="mt-3 flex justify-center">
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="glossy pixel-border-pink rounded-md px-3 py-1 font-pixel text-[9px] text-[color:var(--color-ink)]"
        >
          [↑ back to top]
        </button>
      </div>

    </div>
  );
}


// Format date like the existing diary entries: MM.DD
function formatGuestbookDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${month}.${day}`;
}
