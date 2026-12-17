import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fx } from './video/gfx';
import { H, W, render } from './video/render';
import { Sound } from './video/sound';
import { CAPTIONS, DURATION, fmt } from './video/timeline';

const STAGE_W = 'min(100vw, calc((100vh - 120px) * 16 / 9))';

const btn =
  'rounded-sm border px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] transition-colors cursor-pointer';
const btnOff = 'border-white/15 text-white/55 hover:border-white/40 hover:text-white';
const btnOn = 'border-[#ff263a]/70 text-white shadow-[0_0_12px_rgba(255,38,58,0.25)]';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const scrubRef = useRef<HTMLInputElement>(null);
  const clockRef = useRef<HTMLSpanElement>(null);
  const capRef = useRef<HTMLDivElement>(null);

  const timeRef = useRef(0);
  const playingRef = useRef(false);
  const draggingRef = useRef(false);
  const capIdxRef = useRef(-2);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const offsetRef = useRef(22.7);
  const exportingRef = useRef(false);
  const sound = useMemo(() => new Sound(), []);

  const [ready, setReady] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [cc, setCc] = useState(true);
  const [fs, setFs] = useState(false);
  const [voName, setVoName] = useState<string | null>(null);
  const [offset, setOffset] = useState(22.7);

  /* ---------- fonts ---------- */
  useEffect(() => {
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      setReady(true);
      playingRef.current = true;
      setPlaying(true);
    };
    const loads = [600, 700, 800].map((w) => document.fonts.load(`${w} 40px Inter`));
    Promise.all(loads).then(go, go);
    const to = window.setTimeout(go, 1800);
    return () => window.clearTimeout(to);
  }, []);

  /* ---------- render loop ---------- */
  useEffect(() => {
    if (!ready) return;
    const ctx = canvasRef.current!.getContext('2d')!;
    let raf = 0;
    let last = performance.now();
    let ema = 4;
    let frames = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;

      if (playingRef.current) {
        const prev = timeRef.current;
        let nt = prev + dt;
        if (nt >= DURATION) {
          nt = DURATION;
          playingRef.current = false;
          setPlaying(false);
          setEnded(true);
        }
        timeRef.current = nt;
        sound.update(prev, nt);
      }
      const t = timeRef.current;

      const t0 = performance.now();
      render(ctx, t);
      ema = ema * 0.94 + (performance.now() - t0) * 0.06;
      if (++frames % 90 === 0) {
        if (ema > 20) fx.glow = 0;
        else if (ema > 12) fx.glow = Math.min(fx.glow, 0.55);
      }

      // voice-over sync (optional)
      const a = audioRef.current;
      if (a) {
        if (playingRef.current) {
          const want = offsetRef.current + t;
          if (a.paused) {
            a.currentTime = want;
            void a.play().catch(() => undefined);
          } else if (Math.abs(a.currentTime - want) > 0.25) {
            a.currentTime = want;
          }
        } else if (!a.paused) a.pause();
      }

      // light-weight UI updates without re-rendering React
      if (clockRef.current) clockRef.current.textContent = `${fmt(t)} / ${fmt(DURATION)}`;
      if (scrubRef.current) {
        if (!draggingRef.current) scrubRef.current.value = String(t);
        scrubRef.current.style.setProperty('--p', `${(t / DURATION) * 100}%`);
      }
      if (capRef.current) {
        const idx = CAPTIONS.findIndex((c) => t >= c.a && t < c.b);
        if (idx !== capIdxRef.current) {
          capIdxRef.current = idx;
          capRef.current.textContent = idx >= 0 ? CAPTIONS[idx].text : '';
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [ready, sound]);

  useEffect(() => {
    capIdxRef.current = -2;
  }, [cc]);

  /* ---------- controls ---------- */
  const restart = useCallback(() => {
    if (exportingRef.current) return;
    timeRef.current = 0;
    setEnded(false);
    playingRef.current = true;
    setPlaying(true);
  }, []);

  const togglePlay = useCallback(() => {
    if (!ready || exportingRef.current) return;
    if (timeRef.current >= DURATION - 0.001) return restart();
    playingRef.current = !playingRef.current;
    setPlaying(playingRef.current);
  }, [ready, restart]);

  const seek = useCallback((t: number) => {
    if (exportingRef.current) return;
    timeRef.current = Math.max(0, Math.min(DURATION, t));
    if (timeRef.current < DURATION) setEnded(false);
    const a = audioRef.current;
    if (a) a.currentTime = offsetRef.current + timeRef.current;
  }, []);

  const toggleSound = useCallback(() => {
    if (exportingRef.current) return;
    if (sound.enabled) {
      sound.disable();
      setSoundOn(false);
    } else {
      sound.enable();
      setSoundOn(true);
    }
  }, [sound]);

  const toggleFs = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void stageRef.current?.requestFullscreen?.();
  }, []);

  useEffect(() => {
    const onFs = () => setFs(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (exportingRef.current) return;
      if ((e.target as HTMLElement)?.tagName === 'INPUT' && (e.target as HTMLInputElement).type === 'number') return;
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowRight') seek(timeRef.current + 1);
      else if (e.key === 'ArrowLeft') seek(timeRef.current - 1);
      else if (e.key === 'r' || e.key === 'R') restart();
      else if (e.key === 'm' || e.key === 'M') toggleSound();
      else if (e.key === 'c' || e.key === 'C') setCc((v) => !v);
      else if (e.key === 'f' || e.key === 'F') toggleFs();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [togglePlay, seek, restart, toggleSound, toggleFs]);

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (audioRef.current) {
      audioRef.current.pause();
      URL.revokeObjectURL(audioRef.current.src);
    }
    const a = new Audio(URL.createObjectURL(f));
    a.preload = 'auto';
    audioRef.current = a;
    setVoName(f.name);
    e.target.value = '';
  };

  const clearVo = () => {
    audioRef.current?.pause();
    if (audioRef.current) URL.revokeObjectURL(audioRef.current.src);
    audioRef.current = null;
    setVoName(null);
  };

  const exportVideo = useCallback(() => {
    if (!ready || exportingRef.current) return;
    const source = canvasRef.current;
    const sourceCtx = source?.getContext('2d');
    if (!source || !sourceCtx || typeof source.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      window.alert('Video export is not supported in this browser. Try a recent version of Chrome, Edge, or Safari.');
      return;
    }

    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = W;
    exportCanvas.height = H;
    const exportCtx = exportCanvas.getContext('2d');
    if (!exportCtx) return;

    const stream = exportCanvas.captureStream(30);
    let soundCapture: ReturnType<Sound['createCaptureStream']> = null;
    let voiceStream: MediaStream | null = null;
    let mixContext: AudioContext | null = null;
    let mixDestination: MediaStreamAudioDestinationNode | null = null;
    let recorder: MediaRecorder | null = null;
    let exportRaf = 0;
    let stopTimer = 0;
    let failed = false;
    const chunks: Blob[] = [];

    const cleanup = () => {
      if (exportRaf) cancelAnimationFrame(exportRaf);
      if (stopTimer) window.clearTimeout(stopTimer);
      stream.getTracks().forEach((track) => track.stop());
      soundCapture?.release();
      voiceStream?.getTracks().forEach((track) => track.stop());
      mixDestination?.stream.getTracks().forEach((track) => track.stop());
      if (mixContext && mixContext.state !== 'closed') void mixContext.close();
    };

    try {
      const audioStreams: MediaStream[] = [];
      soundCapture = sound.createCaptureStream();
      if (soundCapture) audioStreams.push(soundCapture.stream);

      const voice = audioRef.current as (HTMLAudioElement & { captureStream?: () => MediaStream }) | null;
      if (voice?.captureStream) {
        try {
          voiceStream = voice.captureStream();
          if (voiceStream.getAudioTracks().length > 0) audioStreams.push(voiceStream);
        } catch {
          voiceStream = null;
        }
      }

      let audioTrack: MediaStreamTrack | null = null;
      if (audioStreams.length === 1) {
        audioTrack = audioStreams[0].getAudioTracks()[0] ?? null;
      } else if (audioStreams.length > 1) {
        try {
          mixContext = new AudioContext();
          mixDestination = mixContext.createMediaStreamDestination();
          audioStreams.forEach((audioStream) => {
            const tracks = audioStream.getAudioTracks();
            if (tracks.length > 0) {
              mixContext!.createMediaStreamSource(new MediaStream(tracks)).connect(mixDestination!);
            }
          });
          audioTrack = mixDestination.stream.getAudioTracks()[0] ?? null;
          void mixContext.resume().catch(() => undefined);
        } catch {
          audioTrack = audioStreams[0].getAudioTracks()[0] ?? null;
        }
      }
      if (audioTrack) stream.addTrack(audioTrack);

      const hasAudio = stream.getAudioTracks().length > 0;
      const candidates = hasAudio
        ? ['video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
        : ['video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
      const mimeType = candidates.find((type) => MediaRecorder.isTypeSupported(type));
      recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      const activeRecorder = recorder;

      activeRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };
      activeRecorder.onerror = () => {
        failed = true;
        if (activeRecorder.state !== 'inactive') activeRecorder.stop();
      };
      activeRecorder.onstop = () => {
        cleanup();
        exportingRef.current = false;
        setExporting(false);
        if (failed || chunks.length === 0) {
          window.alert('The video export failed. Please try again in a supported browser.');
          return;
        }

        const blob = new Blob(chunks, { type: activeRecorder.mimeType || mimeType || 'video/webm' });
        const extension = blob.type.includes('mp4') ? 'mp4' : 'webm';
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `minimalist-investigative-motion-graphics.${extension}`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      };

      const drawExportFrame = () => {
        exportCtx.clearRect(0, 0, W, H);
        exportCtx.drawImage(source, 0, 0, W, H);
        if (!cc) return;
        const t = timeRef.current;
        const caption = CAPTIONS.find((line) => t >= line.a && t < line.b)?.text;
        if (!caption) return;
        exportCtx.save();
        exportCtx.font = '600 32px Inter, sans-serif';
        exportCtx.textAlign = 'center';
        exportCtx.textBaseline = 'middle';
        exportCtx.lineJoin = 'round';
        exportCtx.lineWidth = 5;
        exportCtx.strokeStyle = 'rgba(0,0,0,0.92)';
        exportCtx.shadowColor = 'rgba(0,0,0,0.8)';
        exportCtx.shadowBlur = 9;
        exportCtx.strokeText(caption, W / 2, H - 66);
        exportCtx.fillStyle = 'rgba(246,246,248,0.92)';
        exportCtx.fillText(caption, W / 2, H - 66);
        exportCtx.restore();
      };

      exportingRef.current = true;
      setExporting(true);
      timeRef.current = 0;
      setEnded(false);
      capIdxRef.current = -2;
      playingRef.current = true;
      setPlaying(true);
      render(sourceCtx, 0);
      drawExportFrame();
      activeRecorder.start(250);

      if (audioRef.current) {
        audioRef.current.currentTime = offsetRef.current;
        void audioRef.current.play().catch(() => undefined);
      }

      const captureFrame = () => {
        drawExportFrame();
        if (timeRef.current >= DURATION) {
          stopTimer = window.setTimeout(() => {
            if (activeRecorder.state !== 'inactive') activeRecorder.stop();
          }, 200);
          return;
        }
        exportRaf = requestAnimationFrame(captureFrame);
      };
      exportRaf = requestAnimationFrame(captureFrame);
    } catch {
      if (recorder && recorder.state !== 'inactive') recorder.stop();
      cleanup();
      exportingRef.current = false;
      setExporting(false);
      window.alert('Could not start the video export. Please try again in a supported browser.');
    }
  }, [cc, ready, sound]);

  return (
    <div ref={stageRef} className="flex h-full w-full flex-col items-center justify-center bg-black select-none">
      <div className="relative" style={{ width: STAGE_W }}>
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onClick={togglePlay}
          className="block aspect-video w-full cursor-pointer bg-black"
        />
        {ended && (
          <button
            onClick={restart}
            aria-label="Replay"
            className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center gap-3 text-white/60 transition-colors hover:text-white"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-full border border-white/25 shadow-[0_0_24px_rgba(255,38,58,0.2)]">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 12a9 9 0 1 0 3-6.7" />
                <path d="M3 4v5h5" />
              </svg>
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.3em]">Replay</span>
          </button>
        )}
      </div>

      <div style={{ width: STAGE_W }} className="px-1 pt-3">
        <div className="flex items-center gap-4">
          <button
            onClick={togglePlay}
            disabled={exporting}
            aria-label={playing ? 'Pause' : 'Play'}
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/20 text-white/80 transition-colors hover:border-[#ff263a]/70 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {playing ? (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                <rect x="5" y="4" width="4.5" height="16" rx="1" />
                <rect x="14.5" y="4" width="4.5" height="16" rx="1" />
              </svg>
            ) : (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                <path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5Z" />
              </svg>
            )}
          </button>
          <span ref={clockRef} className="w-[150px] shrink-0 text-[11px] font-medium tabular-nums tracking-[0.12em] text-white/55">
            00:00.00 / 00:18.65
          </span>
          <input
            ref={scrubRef}
            className="scrub min-w-0 flex-1"
            type="range"
            min={0}
            max={DURATION}
            disabled={exporting}
            step={0.01}
            defaultValue={0}
            aria-label="Timeline"
            onPointerDown={() => (draggingRef.current = true)}
            onPointerUp={() => (draggingRef.current = false)}
            onChange={(e) => seek(parseFloat(e.target.value))}
          />
          <div className="flex shrink-0 items-center gap-2">
            <button onClick={() => setCc((v) => !v)} disabled={exporting} className={`${btn} ${cc ? btnOn : btnOff}`} title="Voice-over captions (C)">
              CC
            </button>
            <button onClick={toggleSound} disabled={exporting} className={`${btn} ${soundOn ? btnOn : btnOff}`} title="Subtle sound design (M)">
              Sound {soundOn ? 'on' : 'off'}
            </button>
            <button
              onClick={() => (voName ? clearVo() : fileRef.current?.click())}
              disabled={exporting}
              className={`${btn} ${voName ? btnOn : btnOff}`}
              title="Attach the original narration to play in sync"
            >
              {voName ? 'Voice ✕' : 'Voice-over'}
            </button>
            <button
              onClick={exportVideo}
              disabled={!ready || exporting}
              className={`${btn} ${exporting ? btnOn : btnOff} disabled:cursor-not-allowed disabled:opacity-60`}
              title={exporting ? 'Recording the animation; your download starts when it finishes' : 'Export and download the video'}
            >
              {exporting ? 'Exporting…' : 'Export'}
            </button>
            <button onClick={toggleFs} className={`${btn} ${btnOff}`} title="Fullscreen (F)">
              {fs ? 'Exit' : 'Full'}
            </button>
          </div>
        </div>

        <div className="mt-2 flex min-h-[22px] items-center justify-center gap-4">
          {cc && <div ref={capRef} className="text-center text-[13px] font-medium tracking-[0.04em] text-white/50" />}
          {voName && (
            <label className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.18em] text-white/40">
              audio starts at
              <input
                type="number"
                step={0.01}
                min={0}
                value={offset}
                onChange={(e) => {
                  const v = parseFloat(e.target.value) || 0;
                  setOffset(v);
                  offsetRef.current = v;
                  if (audioRef.current) audioRef.current.currentTime = v + timeRef.current;
                }}
                className="w-[72px] rounded-sm border border-white/15 bg-transparent px-2 py-0.5 text-center text-[11px] tabular-nums text-white/80 outline-none focus:border-[#ff263a]/70"
              />
              s
            </label>
          )}
        </div>
      </div>

      <input ref={fileRef} type="file" accept="audio/*" className="hidden" onChange={onFile} />
    </div>
  );
}
