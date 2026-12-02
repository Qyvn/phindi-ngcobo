"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ChevronLeft, ChevronRight, Info, Lock, LogOut, Play, X } from "lucide-react";
import { CrossMark } from "@/components/cross-mark";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

type Video = {
  id: string;
  title: string;
  series: string;
  description: string;
  thumbnail: string;
  free: boolean;
  featured: boolean;
  order: number;
};
type Member = { name: string; email: string; status: string; paidUntil: string | null; active: boolean };
type Catalogue = { videos: Video[]; sample: boolean; price: string; demo: boolean; payments: string; member: Member | null };
type PayFastForm = { action: string; fields: [string, string][] };
type Playing = { video: Video; kind: "embed" | "file"; url: string };

const api = (path: string, init?: RequestInit) =>
  fetch(`/api/tv/${path}`, { credentials: "same-origin", cache: "no-store", ...init });

function postJson(path: string, body: unknown) {
  return api(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
}

function goToPayFast(form: PayFastForm) {
  const el = document.createElement("form");
  el.method = "POST";
  el.action = form.action;
  for (const [name, value] of form.fields) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = value;
    el.appendChild(input);
  }
  document.body.appendChild(el);
  el.submit();
}

function rands(price: string) {
  return `R${Number(price).toFixed(0)}`;
}

const posterTones = [
  "from-[#2b1d5c] via-[#161228] to-[#0b0918]",
  "from-[#4a3412] via-[#1d1530] to-[#0b0918]",
  "from-[#1c2a4a] via-[#161228] to-[#0b0918]",
  "from-[#3b1f3f] via-[#161228] to-[#0b0918]",
];

function toneFor(text: string) {
  let n = 0;
  for (const c of text) n = (n + c.charCodeAt(0)) % 997;
  return posterTones[n % posterTones.length];
}

function Poster({ video, className }: { video: Video; className?: string }) {
  if (video.thumbnail) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={video.thumbnail} alt="" loading="lazy" className={cn("h-full w-full object-cover", className)} />
    );
  }
  return (
    <div className={cn("relative flex h-full w-full flex-col justify-end bg-gradient-to-br p-4", toneFor(video.series), className)}>
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_20%,rgba(198,163,90,0.28),transparent_60%)]" />
      <CrossMark className="absolute top-4 right-4 h-8 w-6 text-gold-bright/70" />
      <p className="relative text-[0.65rem] font-semibold tracking-[0.2em] text-gold-bright uppercase">{video.series}</p>
      <p className="relative mt-1 font-serif text-xl leading-tight text-[#f7f1e6]">{video.title}</p>
    </div>
  );
}

export function TvChannel({ heroSrc }: { heroSrc: string }) {
  const [data, setData] = useState<Catalogue | null>(null);
  const [loadError, setLoadError] = useState("");
  const [authMode, setAuthMode] = useState<"subscribe" | "signin" | null>(null);
  const [playing, setPlaying] = useState<Playing | null>(null);
  const [detail, setDetail] = useState<Video | null>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api("catalogue");
      if (!res.ok) throw new Error();
      setData(await res.json());
      setLoadError("");
    } catch {
      setLoadError("The channel could not load. Check your connection and refresh.");
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);

  // Back from PayFast: wait for the payment notification to switch the membership on.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has("cancelled")) {
      setTimeout(() => setNotice("Payment was cancelled. You can subscribe whenever you are ready."), 0);
      window.history.replaceState(null, "", "/tv/");
    }
    if (!params.has("welcome")) return;
    window.history.replaceState(null, "", "/tv/");
    setTimeout(() => setNotice("Thank you! Your payment is being confirmed. This takes a few moments."), 0);
    let tries = 0;
    const check = async () => {
      tries += 1;
      const res = await api("me").catch(() => null);
      const body = res?.ok ? await res.json() : null;
      if (body?.member?.active) {
        clearInterval(timer);
        setNotice("Welcome to the channel. Your membership is active.");
        void load();
      } else if (tries >= 20) {
        clearInterval(timer);
        setNotice("Your payment is still being confirmed. Refresh this page in a minute or two.");
      }
    };
    const timer = setInterval(check, 4000);
    void check();
    return () => clearInterval(timer);
  }, [load]);

  const member = data?.member ?? null;
  const canWatchAll = !!member?.active;

  const rows = useMemo(() => {
    const groups = new Map<string, Video[]>();
    for (const v of data?.videos ?? []) {
      groups.set(v.series, [...(groups.get(v.series) ?? []), v]);
    }
    const list = [...groups.entries()].map(([series, videos]) => ({
      series,
      videos: videos.sort((a, b) => a.order - b.order),
    }));
    // Series that hold the free trailer go first.
    return list.sort((a, b) => Number(b.videos.some((v) => v.free)) - Number(a.videos.some((v) => v.free)));
  }, [data]);

  const featured = useMemo(() => {
    const v = data?.videos ?? [];
    return v.find((x) => x.featured) ?? v.find((x) => x.free) ?? v[0] ?? null;
  }, [data]);

  async function play(video: Video) {
    setDetail(null);
    if (!video.free && !canWatchAll) {
      setAuthMode(member ? null : "subscribe");
      if (member) setNotice("Your membership is not active yet. Finish your subscription to watch every episode.");
      return;
    }
    setBusy(true);
    try {
      const res = await api(`play?id=${encodeURIComponent(video.id)}`);
      const body = await res.json();
      if (!res.ok) {
        if (body.reason === "signin") setAuthMode("signin");
        else setNotice(body.error ?? "This video cannot play right now.");
        return;
      }
      setPlaying({ video, kind: body.kind, url: body.url });
    } finally {
      setBusy(false);
    }
  }

  async function finishPayment() {
    setBusy(true);
    try {
      const res = await postJson("pay", {});
      const body = await res.json();
      if (body.payfast) goToPayFast(body.payfast);
      else if (body.active) void load();
      else setNotice(body.error ?? "Could not start the payment.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    await postJson("logout", {});
    setNotice("");
    void load();
  }

  const price = data ? rands(data.price) : "R149";

  return (
    <div className="min-h-dvh bg-[#0b0918] text-[#f7f1e6]">
      <header className="fixed inset-x-0 top-0 z-30 bg-gradient-to-b from-black/80 to-transparent">
        <div className="mx-auto flex max-w-[110rem] items-center justify-between gap-4 px-4 py-4 md:px-10">
          <Link href="/tv/" className="flex items-center gap-3">
            <CrossMark className="h-7 w-5 text-gold-bright" />
            <span className="font-serif text-xl leading-none md:text-2xl">
              {site.name} <span className="text-gold-bright">TV</span>
            </span>
          </Link>
          <nav className="flex items-center gap-2 text-sm md:gap-4" aria-label="Channel">
            <Link href="/" className="hidden text-[#d9d0c2] hover:text-white sm:inline">
              Website
            </Link>
            {member ? (
              <>
                <span className="hidden max-w-40 truncate text-[#d9d0c2] md:inline">{member.name}</span>
                <button type="button" onClick={() => void signOut()} className="inline-flex h-10 items-center gap-2 border border-white/25 px-3 hover:bg-white/10">
                  <LogOut className="size-4" /> Sign out
                </button>
              </>
            ) : (
              <>
                <button type="button" onClick={() => setAuthMode("signin")} className="h-10 px-3 text-[#f7f1e6] hover:text-gold-bright">
                  Sign in
                </button>
                <button type="button" onClick={() => setAuthMode("subscribe")} className="h-10 bg-gold-bright px-4 font-semibold text-deep hover:bg-gold-bright/90">
                  Subscribe
                </button>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative flex min-h-[78dvh] items-end overflow-hidden md:min-h-[88dvh]">
        <div aria-hidden="true" className="absolute inset-0">
          {featured?.thumbnail ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={featured.thumbnail} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="hero-glow h-full w-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={heroSrc} alt="" className="absolute right-0 bottom-0 h-full w-full object-cover object-top opacity-60 md:w-[55%] md:opacity-90" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-[#0b0918] via-[#0b0918]/75 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-[#0b0918] to-transparent" />
        </div>
        <div className="relative mx-auto w-full max-w-[110rem] px-4 pt-28 pb-14 md:px-10 md:pb-20">
          <p className="ornament text-xs font-semibold tracking-[0.25em] uppercase">
            {featured?.free ? "Free to watch" : "Members' channel"}
          </p>
          <h1 className="mt-4 max-w-3xl text-5xl leading-[1.02] text-balance md:text-7xl lg:text-8xl">
            {featured?.title ?? "Phindi Ngcobo TV"}
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-gold-soft">
            {featured?.description ?? "Teaching, prayer and counselling conversations, to watch at home with family."}
          </p>
          {notice ? (
            <p role="status" className="mt-6 max-w-xl border-l-4 border-gold-bright bg-white/10 px-4 py-3 text-base">
              {notice}
            </p>
          ) : null}
          <div className="mt-8 flex flex-wrap gap-3">
            {featured ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void play(featured)}
                className="inline-flex h-14 items-center gap-3 bg-[#f7f1e6] px-7 text-lg font-semibold text-deep hover:bg-white disabled:opacity-60"
              >
                <Play className="size-6 fill-current" />
                {featured.free && !canWatchAll ? "Watch trailer" : "Play"}
              </button>
            ) : null}
            {!canWatchAll ? (
              member ? (
                <button type="button" disabled={busy} onClick={() => void finishPayment()} className="inline-flex h-14 items-center bg-gold-bright px-7 text-lg font-semibold text-deep hover:bg-gold-bright/90 disabled:opacity-60">
                  Finish subscribing · {price}/month
                </button>
              ) : (
                <button type="button" onClick={() => setAuthMode("subscribe")} className="inline-flex h-14 items-center bg-gold-bright px-7 text-lg font-semibold text-deep hover:bg-gold-bright/90">
                  Subscribe {price}/month
                </button>
              )
            ) : null}
            {featured ? (
              <button type="button" onClick={() => setDetail(featured)} className="inline-flex h-14 items-center gap-2 border border-white/30 bg-white/10 px-6 text-lg hover:bg-white/20">
                <Info className="size-5" /> More info
              </button>
            ) : null}
          </div>
          {canWatchAll && member?.paidUntil ? (
            <p className="mt-5 text-sm text-[#d9d0c2]">
              Member · access paid until {new Date(member.paidUntil).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
            </p>
          ) : null}
        </div>
      </section>

      {/* Rows */}
      <div className="relative z-10 -mt-6 space-y-10 pb-20 md:space-y-14">
        {loadError ? <p className="mx-auto max-w-[110rem] px-4 text-gold-soft md:px-10">{loadError}</p> : null}
        {!data && !loadError ? <p className="mx-auto max-w-[110rem] px-4 text-[#d9d0c2] md:px-10">Loading the channel…</p> : null}
        {rows.map((row) => (
          <Row key={row.series} title={row.series}>
            {row.videos.map((v, i) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setDetail(v)}
                className="group relative w-[72vw] shrink-0 snap-start text-left focus-visible:outline-none sm:w-[44vw] md:w-[30vw] lg:w-[22vw] 2xl:w-[18vw]"
              >
                <div className="relative aspect-video overflow-hidden bg-deep ring-gold-bright transition duration-200 group-hover:scale-[1.03] group-focus-visible:scale-[1.03] group-focus-visible:ring-4">
                  <Poster video={v} />
                  <div className="absolute inset-0 bg-black/0 transition group-hover:bg-black/30" />
                  <span className="absolute top-2 left-2 bg-black/60 px-2 py-0.5 text-xs">Ep {i + 1}</span>
                  {v.free ? (
                    <span className="absolute bottom-2 left-2 bg-gold-bright px-2 py-0.5 text-xs font-semibold text-deep">Free</span>
                  ) : !canWatchAll ? (
                    <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 bg-black/60 px-2 py-0.5 text-xs">
                      <Lock className="size-3" /> Members
                    </span>
                  ) : null}
                  <Play className="absolute top-1/2 left-1/2 size-12 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/50 p-3 opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100" />
                </div>
                <p className="mt-2 truncate text-base text-[#f7f1e6]">{v.title}</p>
              </button>
            ))}
          </Row>
        ))}

        {data && !canWatchAll ? (
          <section className="mx-auto max-w-[110rem] px-4 md:px-10">
            <div className="hero-glow border border-gold-bright/40 px-6 py-10 md:px-12 md:py-14">
              <p className="ornament text-xs font-semibold tracking-[0.25em] uppercase">Membership</p>
              <h2 className="mt-4 text-4xl md:text-5xl">Every episode, any screen</h2>
              <p className="mt-4 max-w-xl text-lg leading-8 text-gold-soft">
                Watch every series on your phone, laptop or TV browser. {price} a month, cancel any time.
              </p>
              <button
                type="button"
                onClick={() => (member ? void finishPayment() : setAuthMode("subscribe"))}
                className="mt-8 inline-flex h-14 items-center bg-gold-bright px-8 text-lg font-semibold text-deep hover:bg-gold-bright/90"
              >
                Subscribe {price}/month
              </button>
            </div>
          </section>
        ) : null}

        <footer className="mx-auto flex max-w-[110rem] flex-wrap items-center justify-between gap-3 px-4 text-sm text-[#a99fb8] md:px-10">
          <span>© {site.name}</span>
          <span>
            {data?.demo ? "Preview: sample clips play in place of episodes. " : ""}
            {data?.payments === "sandbox" ? "Payments in test mode." : ""}
          </span>
          <Link href="/" className="hover:text-white">Back to the website</Link>
        </footer>
      </div>

      {detail ? (
        <Overlay onClose={() => setDetail(null)} label={detail.title}>
          <div className="w-full max-w-3xl overflow-hidden bg-[#161228]">
            <div className="relative aspect-video">
              <Poster video={detail} />
              <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#161228] to-transparent" />
            </div>
            <div className="px-6 pt-2 pb-8 md:px-8">
              <p className="text-xs font-semibold tracking-[0.2em] text-gold-bright uppercase">{detail.series}</p>
              <h2 className="mt-2 text-4xl">{detail.title}</h2>
              <p className="mt-3 leading-7 text-gold-soft">{detail.description}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                {detail.free || canWatchAll ? (
                  <button type="button" disabled={busy} onClick={() => void play(detail)} className="inline-flex h-12 items-center gap-2 bg-[#f7f1e6] px-6 font-semibold text-deep hover:bg-white">
                    <Play className="size-5 fill-current" /> Play
                  </button>
                ) : member ? (
                  <button type="button" disabled={busy} onClick={() => void finishPayment()} className="inline-flex h-12 items-center bg-gold-bright px-6 font-semibold text-deep">
                    Finish subscribing · {price}/month
                  </button>
                ) : (
                  <button type="button" onClick={() => { setDetail(null); setAuthMode("subscribe"); }} className="inline-flex h-12 items-center gap-2 bg-gold-bright px-6 font-semibold text-deep">
                    <Lock className="size-4" /> Subscribe {price}/month to watch
                  </button>
                )}
              </div>
            </div>
          </div>
        </Overlay>
      ) : null}

      {authMode ? (
        <AuthDialog
          mode={authMode}
          price={price}
          setMode={setAuthMode}
          onSignedIn={(m) => {
            setAuthMode(null);
            setNotice(m.active ? `Welcome back, ${m.name.split(" ")[0]}.` : "You are signed in. Finish your subscription to watch every episode.");
            void load();
          }}
        />
      ) : null}

      {playing ? <Player playing={playing} onClose={() => setPlaying(null)} /> : null}
    </div>
  );
}

function Row({ title, children }: { title: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (dir: number) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.85, behavior: "smooth" });
  return (
    <section className="group/row">
      <h2 className="mx-auto max-w-[110rem] px-4 text-2xl md:px-10 md:text-3xl">{title}</h2>
      <div className="relative mt-3">
        <div ref={ref} className="flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pt-2 pb-4 [scrollbar-width:none] md:scroll-px-10 md:gap-4 md:px-10">
          {children}
        </div>
        <button type="button" aria-label="Scroll left" onClick={() => scroll(-1)} className="absolute top-0 bottom-10 left-0 hidden w-10 items-center justify-center bg-black/50 opacity-0 transition group-hover/row:opacity-100 md:flex">
          <ChevronLeft className="size-7" />
        </button>
        <button type="button" aria-label="Scroll right" onClick={() => scroll(1)} className="absolute top-0 right-0 bottom-10 hidden w-10 items-center justify-center bg-black/50 opacity-0 transition group-hover/row:opacity-100 md:flex">
          <ChevronRight className="size-7" />
        </button>
      </div>
    </section>
  );
}

function Overlay({ children, onClose, label }: { children: React.ReactNode; onClose: () => void; label: string }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label={label} className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-3 md:p-8" onClick={onClose}>
      <div className="relative w-full max-w-3xl" onClick={(e) => e.stopPropagation()}>
        <button type="button" autoFocus onClick={onClose} aria-label="Close" className="absolute top-3 right-3 z-10 inline-flex size-11 items-center justify-center rounded-full bg-black/70 hover:bg-black">
          <X className="size-6" />
        </button>
        {children}
      </div>
    </div>
  );
}

function AuthDialog({
  mode,
  price,
  setMode,
  onSignedIn,
}: {
  mode: "subscribe" | "signin";
  price: string;
  setMode: (m: "subscribe" | "signin" | null) => void;
  onSignedIn: (m: Member) => void;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const field = "mt-1 h-12 w-full border border-white/20 bg-[#0b0918] px-3 text-base text-[#f7f1e6] outline-none focus:border-gold-bright";

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget).entries());
    setBusy(true);
    setError("");
    try {
      const res = await postJson(mode === "subscribe" ? "signup" : "login", form);
      const body = await res.json();
      if (!res.ok) {
        setError(body.error ?? "Something went wrong.");
        return;
      }
      if (body.payfast) {
        goToPayFast(body.payfast);
        return;
      }
      if (body.member) onSignedIn(body.member);
    } catch {
      setError("Could not connect. Check your internet and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Overlay onClose={() => setMode(null)} label={mode === "subscribe" ? "Subscribe" : "Sign in"}>
      <form onSubmit={submit} className="mx-auto w-full max-w-md border-t-4 border-gold-bright bg-[#161228] px-6 py-8 md:px-8">
        <p className="text-xs font-semibold tracking-[0.25em] text-gold-bright uppercase">{site.name} TV</p>
        <h2 className="mt-3 text-4xl">{mode === "subscribe" ? `Join for ${price}/month` : "Welcome back"}</h2>
        <p className="mt-2 text-[#d9d0c2]">
          {mode === "subscribe"
            ? "Create your login, then pay securely with PayFast. Cancel any time."
            : "Sign in with the email and password you chose."}
        </p>
        {mode === "subscribe" ? (
          <label className="mt-6 block text-sm">
            Full name
            <input name="name" required autoComplete="name" className={field} />
          </label>
        ) : null}
        <label className={cn("block text-sm", mode === "subscribe" ? "mt-4" : "mt-6")}>
          Email
          <input name="email" type="email" required autoComplete="email" className={field} />
        </label>
        <label className="mt-4 block text-sm">
          Password
          <input
            name="password"
            type="password"
            required
            minLength={mode === "subscribe" ? 8 : undefined}
            autoComplete={mode === "subscribe" ? "new-password" : "current-password"}
            className={field}
          />
        </label>
        {error ? <p role="alert" className="mt-4 text-sm text-[#f3a7b2]">{error}</p> : null}
        <button type="submit" disabled={busy} className="mt-6 h-12 w-full bg-gold-bright text-base font-semibold text-deep hover:bg-gold-bright/90 disabled:opacity-60">
          {busy ? "One moment…" : mode === "subscribe" ? "Continue to payment" : "Sign in"}
        </button>
        <p className="mt-5 text-center text-sm text-[#d9d0c2]">
          {mode === "subscribe" ? "Already a member? " : "New here? "}
          <button type="button" onClick={() => setMode(mode === "subscribe" ? "signin" : "subscribe")} className="text-gold-bright underline underline-offset-4">
            {mode === "subscribe" ? "Sign in" : `Subscribe ${price}/month`}
          </button>
        </p>
      </form>
    </Overlay>
  );
}

function Player({ playing, onClose }: { playing: Playing; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && document.fullscreenEnabled && window.matchMedia("(pointer: coarse)").matches === false) {
      el.requestFullscreen?.().catch(() => undefined);
    }
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !document.fullscreenElement && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    };
  }, [onClose]);

  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-label={playing.video.title} className="fixed inset-0 z-[60] flex flex-col bg-black">
      <div className="flex items-center justify-between gap-4 px-4 py-3">
        <p className="truncate font-serif text-xl">{playing.video.title}</p>
        <button type="button" autoFocus onClick={onClose} className="inline-flex h-11 items-center gap-2 border border-white/30 px-4 hover:bg-white/10">
          <X className="size-5" /> Close
        </button>
      </div>
      <div className="flex flex-1 items-center justify-center">
        {playing.kind === "embed" ? (
          <iframe
            src={playing.url}
            title={playing.video.title}
            className="aspect-video max-h-full w-full border-0"
            allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        ) : (
          <video src={playing.url} controls autoPlay playsInline className="max-h-full w-full" />
        )}
      </div>
    </div>
  );
}
