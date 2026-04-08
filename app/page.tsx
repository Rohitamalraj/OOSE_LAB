"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type Role = "user" | "admin";

type Toilet = {
  id: string;
  name: string;
  area: string;
  address: string;
  lat: number;
  lng: number;
  baseRating: number;
  lastCleaned: string;
};

type Issue = {
  id: string;
  toiletId: string;
  toiletName: string;
  category: string;
  description: string;
  status: "Open" | "Resolved";
  reportedAt: string;
};

type Maintenance = {
  id: string;
  toiletId: string;
  toiletName: string;
  date: string;
  staff: string;
  notes: string;
};

const TOILETS: Toilet[] = [
  {
    id: "T1",
    name: "Marina Beach Public Toilet",
    area: "Triplicane",
    address: "Near Marina Lighthouse, Chennai",
    lat: 13.0524,
    lng: 80.2824,
    baseRating: 3.9,
    lastCleaned: "2026-04-08 06:30",
  },
  {
    id: "T2",
    name: "Chennai Central Metro Toilet",
    area: "Park Town",
    address: "Chennai Central Metro Entrance B",
    lat: 13.0827,
    lng: 80.2707,
    baseRating: 4.2,
    lastCleaned: "2026-04-08 07:15",
  },
  {
    id: "T3",
    name: "T Nagar Bus Stand Toilet",
    area: "T Nagar",
    address: "Usman Road Bus Stop, Chennai",
    lat: 13.0418,
    lng: 80.2337,
    baseRating: 3.5,
    lastCleaned: "2026-04-08 05:50",
  },
  {
    id: "T4",
    name: "Velachery Railway Station Toilet",
    area: "Velachery",
    address: "Velachery MRTS Station, Chennai",
    lat: 12.9815,
    lng: 80.218,
    baseRating: 3.7,
    lastCleaned: "2026-04-08 06:10",
  },
  {
    id: "T5",
    name: "Anna Nagar Tower Park Toilet",
    area: "Anna Nagar",
    address: "Tower Park Main Gate, Chennai",
    lat: 13.085,
    lng: 80.2101,
    baseRating: 4,
    lastCleaned: "2026-04-08 08:00",
  },
];

const USERS = {
  user: { username: "user", password: "user123", role: "user" as Role },
  admin: { username: "admin", password: "admin123", role: "admin" as Role },
};

const FIREBASE_DB_URL =
  process.env.NEXT_PUBLIC_FIREBASE_DB_URL ??
  "https://oose-847b7-default-rtdb.firebaseio.com";

async function dbGet<T>(path: string): Promise<T | null> {
  const response = await fetch(`${FIREBASE_DB_URL}/${path}.json`);
  if (!response.ok) {
    throw new Error(`GET ${path} failed`);
  }
  return (await response.json()) as T | null;
}

async function dbSet(path: string, payload: unknown): Promise<void> {
  const response = await fetch(`${FIREBASE_DB_URL}/${path}.json`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`PUT ${path} failed`);
  }
}

const ui = {
  page: "min-h-screen bg-[#f6f3ee] p-4 text-neutral-900 md:p-6",
  panel:
    "rounded-2xl border-2 border-neutral-900 bg-white p-4 shadow-[6px_6px_0_0_#111] md:p-5",
  panelSoft:
    "rounded-2xl border-2 border-neutral-900 bg-[#fffdf9] p-4 shadow-[4px_4px_0_0_#111] md:p-5",
  input:
    "w-full rounded-xl border-2 border-neutral-900 bg-white px-3 py-2 outline-none transition focus:-translate-y-0.5 focus:shadow-[3px_3px_0_0_#111]",
  buttonPrimary:
    "rounded-xl border-2 border-neutral-900 bg-[#0f766e] px-4 py-2 font-medium text-white shadow-[3px_3px_0_0_#111] transition hover:-translate-y-0.5 hover:bg-[#115e59]",
  buttonDark:
    "rounded-xl border-2 border-neutral-900 bg-neutral-900 px-4 py-2 text-sm font-medium text-white shadow-[3px_3px_0_0_#111] transition hover:-translate-y-0.5",
  chip:
    "rounded-full border-2 border-neutral-900 px-2 py-0.5 text-xs font-semibold",
};

export default function Home() {
  const [role, setRole] = useState<Role | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  const [ratings, setRatings] = useState<Record<string, number[]>>({});
  const [issues, setIssues] = useState<Issue[]>([]);
  const [maintenance, setMaintenance] = useState<Maintenance[]>([]);

  const [search, setSearch] = useState("");
  const [selectedToiletId, setSelectedToiletId] = useState(TOILETS[0].id);

  const [issueToiletId, setIssueToiletId] = useState(TOILETS[0].id);
  const [issueCategory, setIssueCategory] = useState("Dirty floor");
  const [issueDescription, setIssueDescription] = useState("");

  const [scheduleToiletId, setScheduleToiletId] = useState(TOILETS[0].id);
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleStaff, setScheduleStaff] = useState("");
  const [scheduleNotes, setScheduleNotes] = useState("");

  const [isHydrated, setIsHydrated] = useState(false);
  const [cloudStatus, setCloudStatus] = useState<"syncing" | "ready" | "error">(
    "syncing",
  );
  const [cloudError, setCloudError] = useState("");

  useEffect(() => {
    const load = async () => {
      setCloudStatus("syncing");
      try {
        const [remoteRatings, remoteIssues, remoteMaintenance] =
          await Promise.all([
            dbGet<Record<string, number[]>>("ratings"),
            dbGet<Issue[]>("issues"),
            dbGet<Maintenance[]>("maintenance"),
          ]);

        if (remoteRatings && typeof remoteRatings === "object") {
          setRatings(remoteRatings);
        }

        if (Array.isArray(remoteIssues)) {
          setIssues(remoteIssues);
        }

        if (Array.isArray(remoteMaintenance)) {
          setMaintenance(remoteMaintenance);
        }

        setCloudStatus("ready");
        setCloudError("");
      } catch {
        setCloudStatus("error");
        setCloudError("Realtime sync unavailable. Check Firebase URL/rules.");
      } finally {
        setIsHydrated(true);
      }
    };

    void load();
  }, []);

  const syncPath = async (path: string, payload: unknown) => {
    setCloudStatus("syncing");
    try {
      await dbSet(path, payload);
      setCloudStatus("ready");
      setCloudError("");
    } catch {
      setCloudStatus("error");
      setCloudError("Realtime sync unavailable. Check Firebase URL/rules.");
    }
  };

  useEffect(() => {
    if (!isHydrated) return;
    void syncPath("ratings", ratings);
  }, [ratings, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    void syncPath("issues", issues);
  }, [issues, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    void syncPath("maintenance", maintenance);
  }, [maintenance, isHydrated]);

  const filteredToilets = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return TOILETS;
    return TOILETS.filter((t) =>
      [t.name, t.area, t.address].join(" ").toLowerCase().includes(q),
    );
  }, [search]);

  const selectedToilet =
    TOILETS.find((toilet) => toilet.id === selectedToiletId) ?? TOILETS[0];

  const currentMapUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${selectedToilet.lng - 0.02}%2C${selectedToilet.lat - 0.015}%2C${selectedToilet.lng + 0.02}%2C${selectedToilet.lat + 0.015}&layer=mapnik&marker=${selectedToilet.lat}%2C${selectedToilet.lng}`;

  const averageRating = (toilet: Toilet) => {
    const userRatings = ratings[toilet.id] ?? [];
    if (userRatings.length === 0) return toilet.baseRating;
    const total = userRatings.reduce((sum, item) => sum + item, 0);
    return (toilet.baseRating + total) / (userRatings.length + 1);
  };

  const handleLogin = (event: FormEvent) => {
    event.preventDefault();
    setLoginError("");

    if (
      username === USERS.user.username &&
      password === USERS.user.password
    ) {
      setRole("user");
      return;
    }

    if (
      username === USERS.admin.username &&
      password === USERS.admin.password
    ) {
      setRole("admin");
      return;
    }

    setLoginError("Invalid login. Use user/user123 or admin/admin123.");
  };

  const submitRating = (toiletId: string, value: number) => {
    setRatings((prev) => ({
      ...prev,
      [toiletId]: [...(prev[toiletId] ?? []), value],
    }));
  };

  const submitIssue = (event: FormEvent) => {
    event.preventDefault();
    const toilet = TOILETS.find((item) => item.id === issueToiletId);
    if (!toilet || !issueDescription.trim()) return;

    const newIssue: Issue = {
      id: crypto.randomUUID(),
      toiletId: toilet.id,
      toiletName: toilet.name,
      category: issueCategory,
      description: issueDescription.trim(),
      status: "Open",
      reportedAt: new Date().toLocaleString(),
    };

    setIssues((prev) => [newIssue, ...prev]);
    setIssueDescription("");
  };

  const markResolved = (issueId: string) => {
    setIssues((prev) =>
      prev.map((issue) =>
        issue.id === issueId ? { ...issue, status: "Resolved" } : issue,
      ),
    );
  };

  const createSchedule = (event: FormEvent) => {
    event.preventDefault();
    const toilet = TOILETS.find((item) => item.id === scheduleToiletId);
    if (!toilet || !scheduleDate || !scheduleStaff.trim()) return;

    const item: Maintenance = {
      id: crypto.randomUUID(),
      toiletId: toilet.id,
      toiletName: toilet.name,
      date: scheduleDate,
      staff: scheduleStaff.trim(),
      notes: scheduleNotes.trim(),
    };

    setMaintenance((prev) => [item, ...prev]);
    setScheduleDate("");
    setScheduleStaff("");
    setScheduleNotes("");
  };

  if (!role) {
    return (
      <div className="min-h-screen bg-[#f6f3ee] p-6 text-neutral-900">
        <main className="mx-auto mt-10 max-w-md rounded-2xl border-2 border-neutral-900 bg-white p-6 shadow-[8px_8px_0_0_#111]">
          <h1 className="text-2xl font-extrabold tracking-tight">Chennai Community Toilet App</h1>
          <p className="mt-2 text-sm text-neutral-600">
            Login as user or admin (hardcoded)
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="text-sm font-semibold">Username</label>
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="mt-1 w-full rounded-xl border-2 border-neutral-900 px-3 py-2 outline-none focus:shadow-[3px_3px_0_0_#111]"
                placeholder="user or admin"
              />
            </div>
            <div>
              <label className="text-sm font-semibold">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-xl border-2 border-neutral-900 px-3 py-2 outline-none focus:shadow-[3px_3px_0_0_#111]"
                placeholder="user123 or admin123"
              />
            </div>

            {loginError && (
              <p className="text-sm text-red-600" role="alert">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              className="w-full rounded-xl border-2 border-neutral-900 bg-[#0f766e] px-4 py-2 font-semibold text-white shadow-[3px_3px_0_0_#111] transition hover:-translate-y-0.5 hover:bg-[#115e59]"
            >
              Login
            </button>
          </form>
        </main>
      </div>
    );
  }

  return (
    <div className={ui.page}>
      <main className="mx-auto max-w-7xl space-y-6">
        <header className="rounded-2xl border-2 border-neutral-900 bg-white p-5 shadow-[6px_6px_0_0_#111]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight">Chennai Community Toilet Locator</h1>
              <p className="text-sm text-neutral-600">
                Role: <span className="font-bold uppercase">{role}</span>
              </p>
              <p className="mt-1 text-xs text-neutral-600">
                Firebase sync: {" "}
                <span className="font-semibold">
                  {cloudStatus === "syncing"
                    ? "Syncing..."
                    : cloudStatus === "ready"
                      ? "Connected"
                      : "Error"}
                </span>
              </p>
              {cloudError && <p className="text-xs text-rose-700">{cloudError}</p>}
            </div>
            <button
              onClick={() => {
                setRole(null);
                setUsername("");
                setPassword("");
              }}
              className={ui.buttonDark}
            >
              Logout
            </button>
          </div>
        </header>

        <section className="grid gap-6 lg:grid-cols-[1.05fr_1fr]">
          <div className={ui.panel}>
            <h2 className="text-lg font-extrabold tracking-tight">Map-based Chennai Search</h2>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by area, name or address"
              className={`mt-3 ${ui.input}`}
            />

            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {filteredToilets.map((toilet) => (
                <article
                  key={toilet.id}
                  className="rounded-xl border-2 border-neutral-900 bg-[#fffdf9] p-3 shadow-[3px_3px_0_0_#111]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold">{toilet.name}</h3>
                      <p className="text-sm text-neutral-600">{toilet.area}</p>
                    </div>
                    <button
                      onClick={() => setSelectedToiletId(toilet.id)}
                      className="rounded-lg border-2 border-neutral-900 bg-[#fde68a] px-2 py-1 text-xs font-semibold text-neutral-900 shadow-[2px_2px_0_0_#111] transition hover:-translate-y-0.5"
                    >
                      Show Map
                    </button>
                  </div>
                  <p className="mt-1 text-sm text-neutral-600">{toilet.address}</p>
                  <p className="mt-2 text-sm">
                    Rating: <strong>{averageRating(toilet).toFixed(1)} / 5</strong>
                  </p>
                  <p className="text-xs text-neutral-500">
                    Last cleaned: {toilet.lastCleaned}
                  </p>
                  <a
                    className="mt-2 inline-block text-xs font-semibold text-[#0f766e] hover:underline"
                    href={`https://www.openstreetmap.org/?mlat=${toilet.lat}&mlon=${toilet.lng}#map=16/${toilet.lat}/${toilet.lng}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open in full map
                  </a>
                </article>
              ))}
            </div>
          </div>

          <div className={ui.panelSoft}>
            <h2 className="text-lg font-extrabold tracking-tight">Live Location View</h2>
            <p className="mt-1 text-sm text-neutral-600">
              Current: {selectedToilet.name}, {selectedToilet.area}
            </p>
            <iframe
              title="Chennai toilet map"
              src={currentMapUrl}
              className="mt-3 h-[420px] w-full rounded-xl border-2 border-neutral-900"
            />
          </div>
        </section>

        {role === "user" && (
          <section className="grid gap-6 lg:grid-cols-2">
            <div className={ui.panel}>
              <h2 className="text-lg font-extrabold tracking-tight">Cleanliness Rating</h2>
              <div className="mt-4 space-y-3">
                {TOILETS.map((toilet) => (
                  <div
                    key={toilet.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-neutral-900 bg-[#fffdf9] p-3"
                  >
                    <div>
                      <p className="font-medium">{toilet.name}</p>
                      <p className="text-sm text-neutral-600">
                        Avg: {averageRating(toilet).toFixed(1)} / 5
                      </p>
                    </div>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((value) => (
                        <button
                          key={value}
                          onClick={() => submitRating(toilet.id, value)}
                          className="rounded-lg border-2 border-neutral-900 bg-[#d1fae5] px-2 py-1 text-sm font-semibold text-neutral-900 shadow-[2px_2px_0_0_#111] transition hover:-translate-y-0.5"
                        >
                          {value}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className={ui.panelSoft}>
              <h2 className="text-lg font-extrabold tracking-tight">Report an Issue</h2>
              <form onSubmit={submitIssue} className="mt-4 space-y-3">
                <select
                  value={issueToiletId}
                  onChange={(e) => setIssueToiletId(e.target.value)}
                  className={ui.input}
                >
                  {TOILETS.map((toilet) => (
                    <option key={toilet.id} value={toilet.id}>
                      {toilet.name}
                    </option>
                  ))}
                </select>
                <select
                  value={issueCategory}
                  onChange={(e) => setIssueCategory(e.target.value)}
                  className={ui.input}
                >
                  <option>Dirty floor</option>
                  <option>No water</option>
                  <option>Broken door</option>
                  <option>Bad smell</option>
                  <option>Lighting issue</option>
                </select>
                <textarea
                  value={issueDescription}
                  onChange={(e) => setIssueDescription(e.target.value)}
                  placeholder="Describe the issue"
                  className="min-h-24 w-full rounded-xl border-2 border-neutral-900 bg-white px-3 py-2 outline-none focus:shadow-[3px_3px_0_0_#111]"
                />
                <button
                  type="submit"
                  className="rounded-xl border-2 border-neutral-900 bg-[#be123c] px-4 py-2 font-semibold text-white shadow-[3px_3px_0_0_#111] transition hover:-translate-y-0.5 hover:bg-[#9f1239]"
                >
                  Submit Issue
                </button>
              </form>
            </div>
          </section>
        )}

        {role === "admin" && (
          <section className="grid gap-6 lg:grid-cols-2">
            <div className={ui.panel}>
              <h2 className="text-lg font-extrabold tracking-tight">Reported Issues</h2>
              <div className="mt-4 space-y-3">
                {issues.length === 0 && (
                  <p className="rounded-xl border-2 border-neutral-900 bg-[#fafafa] p-3 text-sm text-neutral-600">
                    No reported issues yet.
                  </p>
                )}
                {issues.map((issue) => (
                  <article
                    key={issue.id}
                    className="rounded-xl border-2 border-neutral-900 bg-[#fffdf9] p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-semibold">{issue.toiletName}</h3>
                      <span
                        className={`${ui.chip} ${
                          issue.status === "Open"
                            ? "bg-[#fde68a] text-neutral-900"
                            : "bg-[#bbf7d0] text-neutral-900"
                        }`}
                      >
                        {issue.status}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-neutral-700">{issue.category}</p>
                    <p className="text-sm text-neutral-600">{issue.description}</p>
                    <p className="mt-1 text-xs text-neutral-500">
                      Reported: {issue.reportedAt}
                    </p>
                    {issue.status === "Open" && (
                      <button
                        onClick={() => markResolved(issue.id)}
                        className="mt-2 rounded-xl border-2 border-neutral-900 bg-[#16a34a] px-3 py-1.5 text-sm font-semibold text-white shadow-[3px_3px_0_0_#111] transition hover:-translate-y-0.5"
                      >
                        Mark Resolved
                      </button>
                    )}
                  </article>
                ))}
              </div>
            </div>

            <div className={ui.panelSoft}>
              <h2 className="text-lg font-extrabold tracking-tight">Maintenance Scheduling</h2>
              <form onSubmit={createSchedule} className="mt-4 space-y-3">
                <select
                  value={scheduleToiletId}
                  onChange={(e) => setScheduleToiletId(e.target.value)}
                  className={ui.input}
                >
                  {TOILETS.map((toilet) => (
                    <option key={toilet.id} value={toilet.id}>
                      {toilet.name}
                    </option>
                  ))}
                </select>
                <input
                  type="datetime-local"
                  value={scheduleDate}
                  onChange={(e) => setScheduleDate(e.target.value)}
                  className={ui.input}
                />
                <input
                  value={scheduleStaff}
                  onChange={(e) => setScheduleStaff(e.target.value)}
                  placeholder="Assigned staff"
                  className={ui.input}
                />
                <textarea
                  value={scheduleNotes}
                  onChange={(e) => setScheduleNotes(e.target.value)}
                  placeholder="Notes"
                  className="min-h-24 w-full rounded-xl border-2 border-neutral-900 bg-white px-3 py-2 outline-none focus:shadow-[3px_3px_0_0_#111]"
                />
                <button
                  type="submit"
                  className="rounded-xl border-2 border-neutral-900 bg-[#1d4ed8] px-4 py-2 font-semibold text-white shadow-[3px_3px_0_0_#111] transition hover:-translate-y-0.5 hover:bg-[#1e40af]"
                >
                  Add Schedule
                </button>
              </form>

              <div className="mt-4 space-y-2">
                {maintenance.length === 0 && (
                  <p className="rounded-xl border-2 border-neutral-900 bg-[#fafafa] p-3 text-sm text-neutral-600">
                    No maintenance scheduled.
                  </p>
                )}
                {maintenance.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-xl border-2 border-neutral-900 bg-[#fffdf9] p-3"
                  >
                    <p className="font-medium">{item.toiletName}</p>
                    <p className="text-sm text-neutral-600">Date: {item.date}</p>
                    <p className="text-sm text-neutral-600">Staff: {item.staff}</p>
                    {item.notes && (
                      <p className="text-sm text-neutral-600">Notes: {item.notes}</p>
                    )}
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
