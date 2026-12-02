"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { TvAdmin } from "@/components/tv-admin";
import { VerseAdmin } from "@/components/verse-admin";
import { cn } from "@/lib/utils";

type Crm = { status: string; notes: string; followUp: string };
type Item = {
  id: string;
  kind: "booking" | "enquiry";
  createdAt: string;
  data: Record<string, string>;
  crm: Crm;
};

const passwordKey = "phindi-ops-password";
const fieldClass = "h-11 bg-card px-3 text-base md:text-base";

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function whatsappNumber(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) return `27${digits.slice(1)}`;
  return digits;
}

function received(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function OpsBoard() {
  const [password, setPassword] = useState("");
  const [items, setItems] = useState<Item[] | null>(null);
  const [statuses, setStatuses] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState("Open");
  const [search, setSearch] = useState("");
  const [section, setSection] = useState<"clients" | "videos" | "members" | "verses">("clients");

  const load = useCallback(async (pass: string) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/.netlify/functions/ops", { headers: { "x-ops-password": pass } });
      const body = await res.json();
      if (!res.ok) {
        setError(res.status === 401 ? "That password is not right." : body.error ?? "Could not load.");
        if (res.status === 401) sessionStorage.removeItem(passwordKey);
        setItems(null);
        return;
      }
      sessionStorage.setItem(passwordKey, pass);
      setPassword(pass);
      setItems(body.items);
      setStatuses(body.statuses);
    } catch {
      setError("Could not reach the client book. Check your connection.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const saved = sessionStorage.getItem(passwordKey);
    if (!saved) return;
    const timer = setTimeout(() => void load(saved), 0);
    return () => clearTimeout(timer);
  }, [load]);

  async function save(id: string, crm: Crm) {
    const res = await fetch("/.netlify/functions/ops", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-ops-password": password },
      body: JSON.stringify({ id, ...crm }),
    });
    if (res.ok) {
      setItems((prev) => prev?.map((it) => (it.id === id ? { ...it, crm } : it)) ?? prev);
    }
    return res.ok;
  }

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const it of items ?? []) c[it.crm.status] = (c[it.crm.status] ?? 0) + 1;
    return c;
  }, [items]);

  const due = useMemo(
    () => (items ?? []).filter((it) => it.crm.followUp && it.crm.followUp <= today() && !["Done", "Archived"].includes(it.crm.status)),
    [items],
  );

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (items ?? []).filter((it) => {
      const inFilter =
        filter === "All"
          ? true
          : filter === "Open"
            ? !["Done", "Archived"].includes(it.crm.status)
            : filter === "Follow up"
              ? due.includes(it)
              : it.crm.status === filter;
      const text = Object.values(it.data).join(" ").toLowerCase();
      return inFilter && (!q || text.includes(q));
    });
  }, [items, filter, search, due]);

  if (!items) {
    return (
      <form
        onSubmit={(e: FormEvent<HTMLFormElement>) => {
          e.preventDefault();
          void load(String(new FormData(e.currentTarget).get("password") ?? ""));
        }}
        className="mx-auto max-w-md border border-border border-t-4 border-t-gold-bright bg-card px-6 py-8"
      >
        <p className="text-xs font-semibold tracking-[0.25em] text-gold uppercase">Private</p>
        <h1 className="mt-3 text-4xl text-night">Client book</h1>
        <p className="mt-3 leading-7 text-muted-foreground">Bookings and questions from the website.</p>
        <div className="mt-6 space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input id="password" name="password" type="password" autoComplete="current-password" className={fieldClass} />
        </div>
        {error ? <p role="alert" className="mt-4 text-sm text-destructive">{error}</p> : null}
        <Button type="submit" disabled={loading} className="mt-6 h-12 w-full bg-night text-base text-primary-foreground hover:bg-night/90">
          {loading ? "Opening…" : "Open"}
        </Button>
      </form>
    );
  }

  const tabs = ["Open", "Follow up", ...statuses, "All"];

  const sectionTabs = (
    <div className="mb-8 flex flex-wrap gap-2 border-b border-border pb-4" role="tablist" aria-label="Private area">
      {(
        [
          ["clients", "Client book"],
          ["videos", "TV videos"],
          ["members", "TV members"],
          ["verses", "Daily verses"],
        ] as const
      ).map(([key, label]) => (
        <button
          key={key}
          type="button"
          role="tab"
          aria-selected={section === key}
          onClick={() => setSection(key)}
          className={cn(
            "px-4 py-2 text-base",
            section === key ? "bg-gold-bright font-semibold text-deep" : "border border-border bg-card text-night",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );

  if (section === "verses") {
    return (
      <div>
        {sectionTabs}
        <p className="text-xs font-semibold tracking-[0.25em] text-gold uppercase">Private</p>
        <h1 className="mt-2 text-4xl text-night md:text-5xl">Daily verses</h1>
        <VerseAdmin password={password} />
      </div>
    );
  }

  if (section !== "clients") {
    return (
      <div>
        {sectionTabs}
        <p className="text-xs font-semibold tracking-[0.25em] text-gold uppercase">Private</p>
        <h1 className="mt-2 text-4xl text-night md:text-5xl">Phindi Ngcobo TV</h1>
        <TvAdmin password={password} section={section} />
      </div>
    );
  }

  return (
    <div>
      {sectionTabs}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.25em] text-gold uppercase">Private</p>
          <h1 className="mt-2 text-4xl text-night md:text-5xl">Client book</h1>
        </div>
        <Button type="button" onClick={() => void load(password)} className="h-11 border border-border bg-background px-5 text-night hover:bg-accent">
          {loading ? "Refreshing…" : "Refresh"}
        </Button>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-5">
        {[
          ["New", counts.New ?? 0],
          ["Follow up today", due.length],
          ["Contacted", counts.Contacted ?? 0],
          ["Booked", counts.Booked ?? 0],
          ["Done", counts.Done ?? 0],
        ].map(([label, n]) => (
          <div key={label} className="border border-border border-t-4 border-t-gold-bright bg-card px-4 py-4">
            <p className="text-3xl text-night">{n}</p>
            <p className="mt-1 text-sm text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setFilter(t)}
            className={cn(
              "border px-4 py-2 text-sm",
              filter === t ? "border-night bg-night text-primary-foreground" : "border-border bg-background text-night",
            )}
          >
            {t}
          </button>
        ))}
      </div>
      <Input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search by name, phone or words"
        className={cn(fieldClass, "mt-4")}
      />

      <div className="mt-6 space-y-4">
        {shown.length === 0 ? (
          <p className="border border-border bg-card px-6 py-8 text-muted-foreground">Nothing here yet.</p>
        ) : (
          shown.map((it) => <ClientCard key={it.id} item={it} statuses={statuses} onSave={save} isDue={due.includes(it)} />)
        )}
      </div>
    </div>
  );
}

function ClientCard({
  item,
  statuses,
  onSave,
  isDue,
}: {
  item: Item;
  statuses: string[];
  onSave: (id: string, crm: Crm) => Promise<boolean>;
  isDue: boolean;
}) {
  const [crm, setCrm] = useState<Crm>(item.crm);
  const [state, setState] = useState("");
  const d = item.data;
  const phone = d.Phone ?? "";
  const email = d.email ?? "";
  const firstName = (d.Name ?? "").split(" ")[0];
  const waText = encodeURIComponent(`Hi ${firstName}, this is Phindi Ngcobo. Thank you for reaching out.`);

  return (
    <article className={cn("border bg-card px-5 py-5 md:px-6", isDue ? "border-gold-bright" : "border-border")}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-gold uppercase">
            {item.kind === "booking" ? "Booking request" : "Question"} · {received(item.createdAt)}
          </p>
          <h2 className="mt-2 text-2xl text-night">{d.Name || "No name"}</h2>
          {item.kind === "booking" ? (
            <p className="mt-1 text-muted-foreground">
              {d.Session} · {d.Meeting} · {d.Date} at {d.Time}
            </p>
          ) : null}
        </div>
        {isDue ? <span className="bg-gold-bright px-3 py-1 text-sm text-night">Follow up due</span> : null}
      </div>

      <p className="mt-3 whitespace-pre-wrap leading-7 text-night">{d.Note || d.Message || ""}</p>

      <div className="mt-4 flex flex-wrap gap-2">
        {phone ? (
          <>
            <a className="border border-border px-4 py-2 text-sm text-night" href={`https://wa.me/${whatsappNumber(phone)}?text=${waText}`} target="_blank" rel="noopener noreferrer">
              WhatsApp
            </a>
            <a className="border border-border px-4 py-2 text-sm text-night" href={`tel:${phone.replace(/\s/g, "")}`}>
              Call {phone}
            </a>
          </>
        ) : null}
        {email ? (
          <a className="border border-border px-4 py-2 text-sm text-night" href={`mailto:${email}`}>
            Email {email}
          </a>
        ) : null}
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-[12rem_12rem_1fr]">
        <div className="space-y-2">
          <Label htmlFor={`s-${item.id}`}>Stage</Label>
          <select
            id={`s-${item.id}`}
            value={crm.status}
            onChange={(e) => setCrm({ ...crm, status: e.target.value })}
            className="h-11 w-full border border-input bg-card px-3 text-base"
          >
            {statuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor={`f-${item.id}`}>Follow up on</Label>
          <Input id={`f-${item.id}`} type="date" value={crm.followUp} onChange={(e) => setCrm({ ...crm, followUp: e.target.value })} className={fieldClass} />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`n-${item.id}`}>Notes and prayer points</Label>
          <Textarea id={`n-${item.id}`} rows={2} value={crm.notes} onChange={(e) => setCrm({ ...crm, notes: e.target.value })} className="bg-card px-3 py-2 text-base md:text-base" />
        </div>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <Button
          type="button"
          onClick={async () => {
            setState("Saving…");
            setState((await onSave(item.id, crm)) ? "Saved" : "Could not save");
          }}
          className="h-11 bg-night px-5 text-primary-foreground hover:bg-night/90"
        >
          Save
        </Button>
        <span className="text-sm text-muted-foreground" role="status">{state}</span>
      </div>
    </article>
  );
}
