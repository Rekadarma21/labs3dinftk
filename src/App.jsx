import { useCallback, useEffect, useRef, useState } from 'react';
import { createLab } from './lab/engine.js';
import { TOPICS } from './lab/data.js';

const TOPIC_NOTE = {
  komputer: 'Modul 2 · Komputer dan Cara Kerjanya',
  jaringan: 'Modul 3 · Jaringan Komputer & Internet',
  bk: 'Modul 1 · Berpikir Komputasional',
};

function Icon({ name, className = 'size-5' }) {
  const p = {
    rotate: <path d="M20 12a8 8 0 1 1-2.34-5.66M20 4v4h-4" />,
    reset: <path d="M4 12a8 8 0 1 0 2.34-5.66M4 4v4h4" />,
    full: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
    prev: <path d="M15 5l-7 7 7 7" />,
    next: <path d="M9 5l7 7-7 7" />,
    cube: <path d="M12 3 20 7.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9" />,
  }[name];
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {p}
    </svg>
  );
}

function CtrlButton({ label, onClick, active, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={active}
      className={`grid size-11 place-items-center rounded-full border backdrop-blur-md transition
        ${active ? 'border-mint-400/60 bg-mint-400/15 text-mint-300' : 'border-white/10 bg-ink-900/70 text-steel-300 hover:border-white/25 hover:text-white'}
        focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint-400`}
    >
      {children}
    </button>
  );
}

export default function App() {
  const canvasRef = useRef(null);
  const viewRef = useRef(null);
  const labRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [topicId, setTopicId] = useState(TOPICS[0].id);
  const [itemId, setItemId] = useState(TOPICS[0].items[0].id);
  const [auto, setAuto] = useState(() => !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches));
  const [reveal, setReveal] = useState(false);

  const topic = TOPICS.find(t => t.id === topicId);
  const idx = topic.items.findIndex(i => i.id === itemId);
  const item = topic.items[idx];

  useEffect(() => {
    let lab;
    try {
      lab = createLab(canvasRef.current, viewRef.current, { onReady: () => setReady(true) });
      labRef.current = lab;
    } catch (e) {
      console.error(e);
      setFailed(true);
    }
    return () => { if (lab) lab.dispose(); labRef.current = null; };
  }, []);

  useEffect(() => { labRef.current?.show(itemId); setReveal(false); }, [itemId]);
  useEffect(() => { labRef.current?.setAuto(auto); }, [auto]);

  const pickTopic = t => { setTopicId(t.id); setItemId(t.items[0].id); };
  const step = useCallback(d => {
    const n = topic.items.length;
    setItemId(topic.items[(idx + d + n) % n].id);
  }, [topic, idx]);

  useEffect(() => {
    const onKey = e => {
      if (e.target.closest('input,textarea')) return;
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step]);

  const fullscreen = () => {
    const v = viewRef.current;
    if (document.fullscreenElement) document.exitFullscreen?.();
    else v.requestFullscreen?.().catch(() => {});
  };

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(60%_60%_at_70%_0%,rgba(63,214,176,.14),transparent_70%),radial-gradient(50%_50%_at_10%_10%,rgba(47,127,216,.12),transparent_70%)]" />

      <header className="relative mx-auto flex max-w-[1320px] items-center gap-3 px-4 pt-5 sm:px-6">
        <span className="grid size-10 place-items-center rounded-xl bg-ink-800 text-mint-400 ring-1 ring-white/10"><Icon name="cube" /></span>
        <div className="leading-tight">
          <p className="font-display text-[17px] font-bold">Lab 3D Informatika</p>
          <p className="text-[13px] text-steel-400">Kelas VII · SMP Labschool Jakarta</p>
        </div>
      </header>

      <section className="relative mx-auto max-w-[1320px] px-4 pb-6 pt-8 sm:px-6 sm:pt-10">
        <h1 className="max-w-3xl font-display text-[34px] font-extrabold leading-[1.05] tracking-tight text-balance sm:text-[48px]">
          Lihat dari dekat, putar sendiri, pahami cara kerjanya.
        </h1>
        <p className="mt-3 max-w-2xl text-[16px] text-steel-400">
          Model 3D komponen komputer, perangkat dan topologi jaringan, serta empat pilar berpikir komputasional.
        </p>

        <nav role="tablist" aria-label="Topik" className="no-scrollbar mt-7 flex gap-2 overflow-x-auto rounded-2xl bg-ink-900/80 p-1.5 ring-1 ring-white/5 sm:inline-flex">
          {TOPICS.map(t => {
            const on = t.id === topicId;
            return (
              <button
                key={t.id}
                role="tab"
                aria-selected={on}
                onClick={() => pickTopic(t)}
                className={`flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-4 text-[15px] font-medium transition
                  ${on ? 'bg-white text-ink-950 shadow-lg shadow-black/30' : 'text-steel-300 hover:bg-white/5 hover:text-white'}
                  focus-visible:outline-2 focus-visible:outline-mint-400`}
              >
                {t.name}
                <span className={`rounded-full px-2 py-0.5 text-[12px] ${on ? 'bg-ink-950/10' : 'bg-white/5'}`}>{t.items.length}</span>
              </button>
            );
          })}
        </nav>
      </section>

      <main className="relative mx-auto grid max-w-[1320px] gap-5 px-4 pb-12 sm:px-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="grid min-w-0 gap-3">
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {topic.items.map(it => {
              const on = it.id === itemId;
              return (
                <button
                  key={it.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setItemId(it.id)}
                  className={`min-h-11 shrink-0 rounded-full border px-4 text-[14px] font-medium transition
                    ${on ? 'border-mint-400 bg-mint-400/10 text-mint-300' : 'border-white/10 bg-ink-900 text-steel-300 hover:border-white/25 hover:text-white'}
                    focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint-400`}
                >
                  {it.name}
                </button>
              );
            })}
          </div>

          <div ref={viewRef} className="relative h-[58vh] min-h-[340px] overflow-hidden rounded-3xl bg-[#0e1012] ring-1 ring-white/10 sm:h-[min(68vh,660px)]">
            <canvas ref={canvasRef} className="absolute inset-0 size-full cursor-grab touch-none active:cursor-grabbing" aria-label={`Model 3D ${item.name}`} />
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_40%,transparent_55%,rgba(0,0,0,.45))]" />

            <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2">
              <span className="rounded-full bg-ink-900/75 px-3 py-1.5 text-[13px] text-steel-300 ring-1 ring-white/10 backdrop-blur-md">
                {idx + 1} / {topic.items.length}
              </span>
              <span className="hidden rounded-full bg-ink-900/75 px-3 py-1.5 text-[13px] font-medium text-white ring-1 ring-white/10 backdrop-blur-md sm:inline">
                {item.name}
              </span>
            </div>

            {!ready && (
              <div className="absolute inset-0 grid place-items-center bg-[#0e1012] text-center">
                <div className="grid justify-items-center gap-3 px-6">
                  {failed
                    ? <p className="text-steel-300">Perangkat ini belum mendukung WebGL. Coba buka di Chrome atau Edge versi terbaru.</p>
                    : <>
                        <span className="size-9 animate-spin rounded-full border-2 border-white/15 border-t-mint-400" />
                        <p className="text-[14px] text-steel-400">Menyiapkan studio 3D…</p>
                      </>}
                </div>
              </div>
            )}

            <p className="pointer-events-none absolute bottom-4 left-4 hidden text-[13px] text-steel-400 md:block">
              Seret untuk memutar · gulir atau cubit untuk zoom · ← → ganti model
            </p>
            <div className="absolute bottom-3 right-3 flex gap-2">
              <CtrlButton label="Model sebelumnya" onClick={() => step(-1)}><Icon name="prev" /></CtrlButton>
              <CtrlButton label="Model berikutnya" onClick={() => step(1)}><Icon name="next" /></CtrlButton>
              <CtrlButton label="Putar otomatis" active={auto} onClick={() => setAuto(a => !a)}><Icon name="rotate" /></CtrlButton>
              <CtrlButton label="Atur ulang sudut" onClick={() => labRef.current?.reset()}><Icon name="reset" /></CtrlButton>
              <CtrlButton label="Layar penuh" onClick={fullscreen}><Icon name="full" /></CtrlButton>
            </div>
          </div>
        </div>

        <aside className="grid content-start gap-4" aria-live="polite">
          <article className="rounded-3xl bg-ink-900 p-6 ring-1 ring-white/10">
            <p className="text-[13px] font-semibold text-mint-400">{TOPIC_NOTE[topic.id]}</p>
            <h2 className="mt-2 font-display text-[28px] font-bold leading-tight">{item.name}</h2>
            <p className="mt-3 text-[16px] leading-relaxed text-slate-200">{item.d}</p>
            <ul className="mt-5 grid gap-3">
              {item.f.map(f => (
                <li key={f} className="flex gap-3 text-[15px] leading-snug text-steel-300">
                  <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-mint-400" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </article>

          <article className="rounded-3xl bg-gradient-to-br from-ink-800 to-ink-900 p-6 ring-1 ring-white/10">
            <p className="text-[13px] font-semibold text-steel-400">Cek pemahaman</p>
            <p className="mt-2 text-[16px] font-medium leading-snug">{item.q}</p>
            {reveal
              ? <p className="mt-4 rounded-2xl bg-mint-400/10 px-4 py-3 text-[15px] text-mint-300 ring-1 ring-mint-400/30">{item.a}</p>
              : <button
                  type="button"
                  onClick={() => setReveal(true)}
                  className="mt-4 min-h-11 rounded-full bg-white px-5 text-[14px] font-semibold text-ink-950 transition hover:bg-mint-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint-400"
                >
                  Lihat jawaban
                </button>}
          </article>
        </aside>
      </main>

      <footer className="relative mx-auto max-w-[1320px] px-4 pb-8 text-[13px] text-steel-400 sm:px-6">
        Informatika Fase D · SMP Labschool Jakarta
      </footer>
    </div>
  );
}
