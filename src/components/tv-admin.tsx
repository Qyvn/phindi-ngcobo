"use client";

import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Upload } from "tus-js-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type Video = {
  id: string;
  title: string;
  series: string;
  description: string;
  bunnyId: string;
  thumbnail: string;
  free: boolean;
  featured: boolean;
  order: number;
};
type MemberRow = {
  id: string;
  name: string;
  email: string;
  status: string;
  active: boolean;
  paidUntil: string | null;
  createdAt: string;
  hasToken: boolean;
  lastPayment: { at: string; status: string; amount: string } | null;
};
type Overview = { videos: Video[]; sample: boolean; members: MemberRow[]; demo: boolean; payments: string };

const fieldClass = "h-11 bg-card px-3 text-base md:text-base";
const blank: Video = { id: "", title: "", series: "", description: "", bunnyId: "", thumbnail: "", free: false, featured: false, order: 1 };

function day(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function TvAdmin({ password, section }: { password: string; section: "videos" | "members" }) {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");

  const call = useCallback(
    async (body?: unknown) => {
      const res = await fetch("/.netlify/functions/ops-tv", {
        method: body ? "POST" : "GET",
        headers: { "Content-Type": "application/json", "x-ops-password": password },
        body: body ? JSON.stringify(body) : undefined,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not save");
      return json;
    },
    [password],
  );

  const load = useCallback(async () => {
    try {
      setData(await call());
      setError("");
    } catch (e) {
      setError(String((e as Error).message));
    }
  }, [call]);

  useEffect(() => {
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
  }, [load]);

  if (!data) return <p className="mt-8 text-muted-foreground">{error || "Loading…"}</p>;

  return (
    <div className="mt-8">
      <p className="text-sm text-muted-foreground">
        Videos: {data.demo ? "preview mode (sample clips play until Bunny Stream is connected)" : "Bunny Stream connected"} · Payments:{" "}
        {data.payments === "live" ? "live PayFast" : "PayFast test mode (sandbox)"}
      </p>
      {error ? <p role="alert" className="mt-3 text-sm text-destructive">{error}</p> : null}
      {section === "videos" ? (
        <Videos data={data} call={call} reload={load} setError={setError} />
      ) : (
        <Members data={data} call={call} reload={load} setError={setError} />
      )}
    </div>
  );
}

type PanelProps = {
  data: Overview;
  call: (body?: unknown) => Promise<unknown>;
  reload: () => Promise<void>;
  setError: (s: string) => void;
};

function Videos({ data, call, reload, setError }: PanelProps) {
  const [editing, setEditing] = useState<Video | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [uploadNote, setUploadNote] = useState("");

  async function uploadFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !editing) return;
    const title = editing.title.trim() || file.name.replace(/\.[^.]+$/, "");
    setError("");
    setUploadNote("");
    setProgress(0);
    try {
      const up = (await call({ action: "createUpload", title })) as {
        videoId: string; libraryId: string; expire: number; signature: string; thumbnail: string;
      };
      await new Promise<void>((resolve, reject) => {
        const upload = new Upload(file, {
          endpoint: "https://video.bunnycdn.com/tusupload",
          retryDelays: [0, 3000, 5000, 10000, 20000],
          chunkSize: 50 * 1024 * 1024,
          headers: {
            AuthorizationSignature: up.signature,
            AuthorizationExpire: String(up.expire),
            VideoId: up.videoId,
            LibraryId: up.libraryId,
          },
          metadata: { filetype: file.type || "video/mp4", title },
          onError: (err) => reject(err),
          onProgress: (sent, total) => setProgress(total ? Math.round((sent / total) * 100) : 0),
          onSuccess: () => resolve(),
        });
        upload.start();
      });
      setEditing((v) => (v ? { ...v, title: v.title.trim() || title, bunnyId: up.videoId, thumbnail: v.thumbnail || up.thumbnail } : v));
      setUploadNote("Uploaded. Press Save video. Bunny needs a few minutes to process it before it plays.");
    } catch (err) {
      setError(`Upload failed: ${String((err as Error).message || err)}`);
    } finally {
      setProgress(null);
    }
  }

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editing) return;
    try {
      await call({ action: "saveVideo", video: editing });
      setEditing(null);
      await reload();
    } catch (err) {
      setError(String((err as Error).message));
    }
  }

  async function remove(v: Video) {
    if (!window.confirm(`Delete “${v.title}”?`)) return;
    try {
      await call({ action: "deleteVideo", id: v.id });
      await reload();
    } catch (err) {
      setError(String((err as Error).message));
    }
  }

  const set = (patch: Partial<Video>) => setEditing((v) => (v ? { ...v, ...patch } : v));
  const series = [...new Set(data.videos.map((v) => v.series))];

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-3xl text-night">Videos</h2>
        <Button type="button" onClick={() => setEditing({ ...blank })} className="h-11 bg-night px-5 text-primary-foreground hover:bg-night/90">
          Add a video
        </Button>
      </div>
      {data.sample ? (
        <p className="mt-4 border border-border bg-card px-5 py-4 text-muted-foreground">
          No videos yet. The channel shows sample episodes until you add your first video.
        </p>
      ) : null}

      {editing ? (
        <form onSubmit={save} className="mt-6 grid gap-4 border border-border border-t-4 border-t-gold-bright bg-card px-5 py-6 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="v-title">Title</Label>
            <Input id="v-title" required value={editing.title} onChange={(e) => set({ title: e.target.value })} className={fieldClass} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="v-series">Series (row on the channel)</Label>
            <Input id="v-series" list="series-list" value={editing.series} onChange={(e) => set({ series: e.target.value })} className={fieldClass} />
            <datalist id="series-list">{series.map((s) => <option key={s} value={s} />)}</datalist>
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="v-desc">Description</Label>
            <Textarea id="v-desc" rows={3} value={editing.description} onChange={(e) => set({ description: e.target.value })} className="bg-card px-3 py-2 text-base md:text-base" />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="v-file">Upload the video file</Label>
            <input
              id="v-file"
              type="file"
              accept="video/*"
              disabled={progress !== null || data.demo}
              onChange={uploadFile}
              className="block w-full text-base text-night file:mr-4 file:h-11 file:border-0 file:bg-night file:px-5 file:text-primary-foreground"
            />
            {data.demo ? <p className="text-sm text-muted-foreground">Uploads switch on once Bunny Stream is connected.</p> : null}
            {progress !== null ? (
              <div className="space-y-1">
                <div className="h-2 w-full bg-border"><div className="h-2 bg-gold-bright" style={{ width: `${progress}%` }} /></div>
                <p className="text-sm text-muted-foreground">Uploading… {progress}% (keep this page open)</p>
              </div>
            ) : null}
            {uploadNote ? <p className="text-sm text-night">{uploadNote}</p> : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="v-bunny">Bunny Stream video ID (fills in after upload)</Label>
            <Input id="v-bunny" placeholder="e.g. 32d140e2-e4f4-4eec-9d53-20371e9be607" value={editing.bunnyId} onChange={(e) => set({ bunnyId: e.target.value })} className={fieldClass} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="v-thumb">Thumbnail image link (https)</Label>
            <Input id="v-thumb" type="url" value={editing.thumbnail} onChange={(e) => set({ thumbnail: e.target.value })} className={fieldClass} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="v-order">Order in series</Label>
            <Input id="v-order" type="number" value={editing.order} onChange={(e) => set({ order: Number(e.target.value) })} className={fieldClass} />
          </div>
          <div className="flex flex-col justify-end gap-3">
            <label className="flex items-center gap-3 text-night">
              <input type="checkbox" checked={editing.free} onChange={(e) => set({ free: e.target.checked })} className="size-5" />
              Free trailer (anyone can watch)
            </label>
            <label className="flex items-center gap-3 text-night">
              <input type="checkbox" checked={editing.featured} onChange={(e) => set({ featured: e.target.checked })} className="size-5" />
              Feature at the top of the channel
            </label>
          </div>
          <div className="flex gap-3 md:col-span-2">
            <Button type="submit" className="h-11 bg-night px-5 text-primary-foreground hover:bg-night/90">Save video</Button>
            <Button type="button" onClick={() => setEditing(null)} className="h-11 border border-border bg-background px-5 text-night hover:bg-accent">Cancel</Button>
          </div>
        </form>
      ) : null}

      <div className="mt-6 space-y-3">
        {[...data.videos]
          .sort((a, b) => a.series.localeCompare(b.series) || a.order - b.order)
          .map((v) => (
            <article key={v.id} className="flex flex-wrap items-center justify-between gap-3 border border-border bg-card px-5 py-4">
              <div className="min-w-0">
                <p className="text-xs font-semibold tracking-[0.2em] text-gold uppercase">
                  {v.series} · #{v.order}
                  {v.free ? " · Free trailer" : ""}
                  {v.featured ? " · Featured" : ""}
                </p>
                <p className="mt-1 text-xl text-night">{v.title}</p>
                <p className="text-sm text-muted-foreground">{v.bunnyId ? `Bunny ID ${v.bunnyId}` : "No Bunny ID yet (plays a sample clip)"}</p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setEditing({ ...v })} className="border border-border px-4 py-2 text-sm text-night">Edit</button>
                <button type="button" onClick={() => void remove(v)} className="border border-border px-4 py-2 text-sm text-destructive">Delete</button>
              </div>
            </article>
          ))}
      </div>
    </div>
  );
}

function Members({ data, call, reload, setError }: PanelProps) {
  const [busy, setBusy] = useState("");

  async function update(m: MemberRow, patch: { status?: string; paidUntil?: string }) {
    setBusy(m.id);
    try {
      await call({ action: "setMember", id: m.id, ...patch });
      await reload();
    } catch (err) {
      setError(String((err as Error).message));
    } finally {
      setBusy("");
    }
  }

  async function remove(m: MemberRow) {
    if (!window.confirm(`Remove ${m.name} (${m.email})? This does not cancel their PayFast subscription.`)) return;
    setBusy(m.id);
    try {
      await call({ action: "deleteMember", id: m.id });
      await reload();
    } finally {
      setBusy("");
    }
  }

  const activeCount = data.members.filter((m) => m.active).length;

  return (
    <div className="mt-6">
      <h2 className="text-3xl text-night">Members</h2>
      <p className="mt-1 text-muted-foreground">
        {activeCount} active of {data.members.length}
      </p>
      <div className="mt-6 space-y-3">
        {data.members.length === 0 ? (
          <p className="border border-border bg-card px-6 py-8 text-muted-foreground">No members yet.</p>
        ) : (
          data.members.map((m) => (
            <article key={m.id} className={cn("border bg-card px-5 py-4", m.active ? "border-gold-bright" : "border-border")}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xl text-night">{m.name}</p>
                  <p className="text-sm break-all text-muted-foreground">{m.email}</p>
                  <p className="mt-1 text-sm text-night">
                    <span className={cn("mr-2 px-2 py-0.5 text-xs uppercase", m.active ? "bg-gold-bright text-night" : "bg-muted text-muted-foreground")}>
                      {m.active ? "active" : m.status === "active" ? "expired" : m.status}
                    </span>
                    Paid until {day(m.paidUntil)} · Joined {day(m.createdAt)}
                    {m.lastPayment ? ` · Last PayFast: ${m.lastPayment.status} ${day(m.lastPayment.at)}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" disabled={busy === m.id} onClick={() => void update(m, { status: "active" })} className="border border-border px-4 py-2 text-sm text-night">
                    Mark active
                  </button>
                  <button type="button" disabled={busy === m.id} onClick={() => void update(m, { status: "cancelled" })} className="border border-border px-4 py-2 text-sm text-night">
                    Mark cancelled
                  </button>
                  <label className="flex items-center gap-2 text-sm text-night">
                    Paid until
                    <input
                      type="date"
                      defaultValue={m.paidUntil ? m.paidUntil.slice(0, 10) : ""}
                      onBlur={(e) => e.target.value && e.target.value !== (m.paidUntil ?? "").slice(0, 10) && void update(m, { paidUntil: e.target.value })}
                      className="h-10 border border-input bg-card px-2"
                    />
                  </label>
                  <button type="button" disabled={busy === m.id} onClick={() => void remove(m)} className="border border-border px-4 py-2 text-sm text-destructive">
                    Remove
                  </button>
                </div>
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
