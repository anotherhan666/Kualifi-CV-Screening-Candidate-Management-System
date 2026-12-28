"use client";
import React, { useState as state, useEffect, useRef } from "react";
import {
  ScanText,
  BriefcaseBusiness,
  Plus,
  FileUp,
  Search,
  X,
  Download,
  Paperclip,
  Pencil,
  Trash2,
  LogOut,
  RefreshCw,
  NotebookPen,
  FileText,
  ChartColumn,
  Settings2,
  Database,
} from "lucide-react";
const statuses = ["Baru", "Ditinjau", "Interview", "Diterima", "Ditolak"],
  api = "/api/hr";
async function request(url = api, b) {
  const r = await fetch(url, {
    cache: "no-store",
    ...(b
      ? {
          method: "POST",
          headers: {
            "X-Kualifi": "1",
            ...(b instanceof FormData
              ? {}
              : { "Content-Type": "application/json" }),
          },
          body: b instanceof FormData ? b : JSON.stringify(b),
        }
      : {}),
  });
  const d = await r.json();
  if (!r.ok) {
    if (r.status === 401 && url === api) return { login: true };
    throw Error(d.error || "Gagal menyimpan");
  }
  return d;
}
function Logo() {
  return <strong>kualifi</strong>;
}
function Avatar({ name, account = false }) {
  const colors = ["#cfe4ff", "#d7cdfc", "#b9ebdf", "#ffdbb7", "#f5cee4"];
  const seed = Array.from(name).reduce((n, ch) => n + ch.codePointAt(0), 0);
  return (
    <span className="avatar" title={name} style={{ "--tint": account ? "var(--lime)" : colors[seed % colors.length] }}>
      <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
        <circle cx="16" cy="12" r="5.5" />
        <path d="M5 31v-2a11 10 0 0 1 22 0v2Z" />
      </svg>
    </span>
  );
}
function Credentials({ title, submit, login }) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(Object.fromEntries(new FormData(e.currentTarget)));
      }}
    >
      <label>
        Email
        <input
          name="email"
          type="email"
          autoComplete="username"
          required
          placeholder="nama@perusahaan.id"
        />
      </label>
      <label>
        Password
        <input
          name="password"
          type="password"
          minLength={12}
          maxLength={256}
          required
          placeholder="Minimal 12 karakter"
          autoComplete={login ? "current-password" : "new-password"}
        />
      </label>
      <button className="lime">{title}</button>
    </form>
  );
}
async function extract(file) {
  if (file.size > 10 * 1024 * 1024) throw Error("Maksimal 10 MB");
  let bytes = new Uint8Array(await file.arrayBuffer());
  if (/\.pdf$/i.test(file.name)) {
    let pdf = await import(/* @vite-ignore */ pdfUrl);
    pdf.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    let doc = await pdf.getDocument({
        data: bytes,
        isEvalSupported: false,
        useSystemFonts: true,
      }).promise,
      txt = "";
    try {
      if (doc.numPages > 50) throw Error("Lebih dari 50 halaman");
      for (let i = 1; i <= doc.numPages; i++) {
        let page = await doc.getPage(i);
        txt +=
          (await page.getTextContent()).items
            .map((x) => x.str + (x.hasEOL ? "\n" : " "))
            .join("") + "\n";
      }
      return txt;
    } finally {
      await doc.destroy();
    }
  }
  if (/\.docx$/i.test(file.name)) {
    await zipReady();
    let raw = window.fflate.unzipSync(bytes, {
      filter: (f) =>
        f.name === "word/document.xml" && f.originalSize < 10000000,
    })["word/document.xml"];
    if (!raw) throw Error("DOCX tidak valid");
    let xml = new DOMParser().parseFromString(
      new TextDecoder().decode(raw),
      "application/xml",
    );
    return [...xml.getElementsByTagNameNS("*", "p")]
      .map((p) => p.textContent)
      .join("\n");
  }
  if (/\.txt$/i.test(file.name)) return new TextDecoder().decode(bytes);
  throw Error("Gunakan PDF, DOCX atau TXT");
}
const pdfUrl = "/pdf.min.mjs";
function zipReady() {
  if (window.fflate) return Promise.resolve();
  return new Promise((resolve, reject) => {
    let s = document.createElement("script");
    s.src = "/zip.js";
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });
}
const date = (n) =>
  new Date(Date.now() + 25200000 - 86400000 * n).toISOString().slice(0, 10);
export default function App() {
  const [d, set] = state(null),
    [mode, show] = state(""),
    [err, error] = state(""),
    [id, select] = state(""),
    [c, detail] = state(null),
    [f, filter] = state({}),
    [j, position] = state(null),
    [users, team] = state([]),
    [busy, wait] = state(false),
    [ai, summary] = state(""),
    [msg, message] = state("");
  const ref = useRef(null);
  function open(m) {
    error("");
    message("");
    summary("");
    show(m);
  }
  async function act(fn) {
    if (busy) return;
    wait(true);
    error("");
    message("");
    try {
      await fn();
    } catch (e) {
      error(e.message);
    } finally {
      wait(false);
    }
  }
  async function refresh() {
    let data = await request();
    set(data);
    if (data.login) show("");
  }
  useEffect(() => {
    act(refresh);
  }, []);
  useEffect(() => {
    if (mode) ref.current?.showModal();
    else ref.current?.close();
  }, [mode]);
  const alertBox = (
    <>
      {err && <p role="alert">{err}</p>}
      {msg && <p role="status">{msg}</p>}
    </>
  );
  if (!d || d.login)
    return (
      <div className="auth">
        <div className="login">
          <Logo />
          <h1>{!d ? "Ruang HR" : d.setup ? "Buat admin" : "Masuk"}</h1>
          {!d ? (
            err ? (
              <button onClick={() => act(refresh)}>Coba lagi</button>
            ) : (
              <p>Memuat ruang kerja…</p>
            )
          ) : d.local ? (
            <>
              <p>
                {d.setup
                  ? "Daftarkan pengelola pertama di perangkat ini."
                  : "Masuk ke ruang rekrutmen perusahaan."}
              </p>
              <Credentials
                login={!d.setup}
                title={d.setup ? "Buat akun admin" : "Masuk"}
                submit={(b) =>
                  act(async () => {
                    await request(d.setup ? "/api/setup" : "/api/login", b);
                    await refresh();
                  })
                }
              />
            </>
          ) : (
            <a href="/signin-with-chatgpt?return_to=%2F" target="_top">
              Masuk dengan ChatGPT
            </a>
          )}
          {alertBox}
        </div>
      </div>
    );
  const { people, jobs, user, local } = d,
    admin = user.role === "admin",
    job = (x) => jobs.find((k) => k.id === x?.job),
    n = (s) => people.filter((x) => !s || x.status === s).length;
  const rows = people.filter(
    (x) =>
      (!f.job || x.job === f.job) &&
      (!f.status || f.status === x.status) &&
      (!f.q || x.name.toLowerCase().includes(f.q.toLowerCase())) &&
      (!f.start || x.date >= f.start) &&
      (!f.end || x.date <= f.end),
  );
  const cur = rows.find((x) => x.id === id) || rows[0],
    active = c?.id === cur?.id && c?.version === cur?.version ? c : null;
  function evidence(x) {
    return job(x).skills.map((k) => {
      let t = x.body,
        re = new RegExp(
          "(?:^|[^\\p{L}\\p{N}])(" +
            k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+") +
            ")(?=$|[^\\p{L}\\p{N}])",
          "iu",
        ),
        m = re.exec(t);
      return [
        k,
        m
          ? t
              .slice(Math.max(0, m.index - 65), m.index + m[0].length + 85)
              .trim()
          : "",
      ];
    });
  }
  const e = active && job(active) ? evidence(active) : [],
    hits = e.filter((x) => x[1]).length;
  function field(k) {
    return {
      value: f[k] || "",
      onChange: (event) => filter({ ...f, [k]: event.target.value }),
    };
  }
  async function save(b) {
    await request(api, b);
    await refresh();
    open("");
  }
  function manage(x) {
    position(x);
    open("Lowongan");
  }
  function upload() {
    if (!jobs.length) return manage(null);
    open("Unggah CV");
  }
  async function ingest(form) {
    let files = Array.from(form.elements.namedItem("files").files),
      paste = form.elements.namedItem("paste").value.trim(),
      job = form.elements.namedItem("position").value,
      errors = [],
      count = 0;
    if (paste) files.push(new File([paste], "Tempel.txt"));
    if (!files.length) throw Error("Pilih file atau tempel teks CV.");
    for (const [i, file] of files.entries()) {
      message("Memproses " + (i + 1) + " / " + files.length);
      try {
        const body = (await extract(file)).trim();
        if (body.length < 12 || body.length > 80000)
          throw Error("Gunakan 12–80.000 karakter teks. PDF scan perlu OCR.");
        let name =
          body
            .split("\n")
            .map((x) => x.trim())
            .find(
              (x) =>
                x.length > 2 &&
                x.length < 65 &&
                !/curriculum vitae|resume|@|^cv$/i.test(x),
            ) || file.name.slice(0, 100);
        const data = new FormData();
        data.append("file", file);
        data.append("data", JSON.stringify({ op: "add", name, job, body }));
        const result = await request(api, data);
        select(result.id);
        count++;
      } catch (ex) {
        errors.push(file.name + " • " + ex.message);
      }
    }
    filter({});
    await refresh();
    form.reset();
    if (!errors.length) open("");
    message(count + " CV tersimpan. Periksa nama kandidat.");
    error(errors.join("\n"));
  }
  function csv() {
    let content = [
      ["Nama", "Posisi", "Tanggal", "Status"],
      ...rows.map((x) => [x.name, job(x)?.name || "", x.date, x.status]),
    ]
      .map((r) =>
        r
          .map(
            (s) =>
              '"' + s.replace(/^([\s=+@-])/, "'$1").replaceAll('"', '""') + '"',
          )
          .join(","),
      )
      .join("\r\n");
    let a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(["\uFEFF" + content], { type: "text/csv" }),
    );
    a.download = "Kualifi.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  return (
    <main>
      <Load
        key={(cur?.id || "") + cur?.version + Boolean(active)}
        item={cur}
        active={active}
        done={detail}
        error={error}
      />
      <header>
        <Logo />
        <nav id="nav">
          <button onClick={() => open("Ringkasan")}>
            <ChartColumn />
            Ringkasan
          </button>
          <button className="active" onClick={() => filter({})}>
            Kandidat
          </button>
          <button onClick={() => manage(null)}>
            <BriefcaseBusiness />
            Lowongan
          </button>
          <button onClick={upload}>
            <ScanText />
            Cek CV
          </button>
        </nav>
        <aside id="tools">
          <button
            onClick={() =>
              act(async () => {
                if (local && admin) team(await request("/api/users"));
                open("Akun");
              })
            }
          >
            <Avatar name={user.email} account />
            {admin ? "Admin" : "Staf"}
          </button>
          <button
            className="round"
            title="Muat ulang"
            onClick={() =>
              act(async () => {
                detail(null);
                await refresh();
              })
            }
          >
            <RefreshCw />
          </button>
          <button
            className="round"
            title="Keluar"
            onClick={() =>
              act(async () => {
                if (local) {
                  await request("/api/logout", {});
                  location.reload();
                } else
                  window.open("/signout-with-chatgpt?return_to=%2F", "_top");
              })
            }
          >
            <LogOut />
          </button>
        </aside>
      </header>
      <section>
        <h1>Kandidat</h1>
        <aside id="actions">
          <button
            className="round"
            title="Kelola posisi"
            onClick={() => manage(null)}
          >
            <Settings2 />
          </button>
          <button onClick={upload}>
            <FileUp />
            Unggah CV
          </button>
        </aside>
      </section>
      {!mode && alertBox}
      <div id="overview">
        <div className="card">
          <div className="stats">
            {["Total kandidat", "Belum ditinjau", "Interview"].map((s, i) => (
              <div
                key={s}
                onClick={() => filter({ status: ["", "Baru", "Interview"][i] })}
              >
                {s}
                <div className="number">{n(["", "Baru", "Interview"][i])}</div>
              </div>
            ))}
          </div>
          <div className="trend">
            {[3, 2, 1, 0].map((k) => {
              let a = people.filter(
                (x) => x.date >= date(7 * k + 6) && x.date <= date(7 * k),
              );
              return (
                <div key={k} title={a.length + " CV"}>
                  {new Date(date(7 * k + 6) + "T12:00").toLocaleDateString(
                    "id-ID",
                    { month: "short", day: "numeric" },
                  )}
                  <div className="bar">
                    <i
                      style={{
                        width: (100 * a.length) / (people.length || 1) + "%",
                      }}
                    />
                  </div>
                  <div className="stack">
                    {a.length ? (
                      a
                        .slice(0, 4)
                        .map((x) => <Avatar key={x.id} name={x.name} />)
                    ) : (
                      <small>0 CV</small>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="card">
          <section>
            <div>
              Lowongan aktif<div className="number">{jobs.length}</div>
            </div>
            <button
              className="round"
              title="Lowongan"
              onClick={() => manage(null)}
            >
              <Plus />
            </button>
          </section>
          <div className="chips">
            {statuses.slice(0, 3).map((s) => (
              <button key={s} onClick={() => filter({ status: s })}>
                <b>{n(s)}</b>
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div id="filters">
        <button onClick={() => filter({})}>
          Reset filter <em>{Object.values(f).filter(Boolean).length}</em>
        </button>
        <select aria-label="Posisi" {...field("job")}>
          <option value="">Semua posisi</option>
          {jobs.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
        <select aria-label="Status" {...field("status")}>
          <option value="">Semua status</option>
          {statuses.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <input type="date" aria-label="Mulai" {...field("start")} />
        <input type="date" aria-label="Akhir" {...field("end")} />
        <div className="search">
          <input type="search" placeholder="Cari kandidat" {...field("q")} />
          <Search />
        </div>
      </div>
      <article>
        <section>
          <span id="title">Daftar kandidat</span>
          <nav id="tabs">
            {["", "Baru", "Ditinjau"].map((s) => (
              <button
                key={s}
                className={(f.status || "") === s ? "active" : ""}
                onClick={() => filter({ ...f, status: s })}
              >
                {s || "Semua"}
                {s && <em>{n(s)}</em>}
              </button>
            ))}
          </nav>
          <aside id="more">
            <button className="round" title="Unduh CSV" onClick={csv}>
              <Download />
            </button>
          </aside>
        </section>
        <div className="split">
          <div id="list">
            {rows.map((x) => (
              <button
                key={x.id}
                className={"row " + (x === cur ? "selected" : "")}
                onClick={() => select(x.id)}
              >
                <span className="person">
                  <Avatar name={x.name} />
                  <div>
                    {x.name}
                    <small>{job(x)?.name}</small>
                  </div>
                </span>
                <span className="badge">{x.status}</span>
              </button>
            ))}
            {!rows.length && (
              <div className="empty">
                {people.length ? "Tidak ada hasil" : "Belum ada kandidat"}
              </div>
            )}
          </div>
          <div id="detail">
            {active ? (
              <>
                <section>
                  <div style={{ minWidth: 0 }}>
                    <small>Nama kandidat</small>
                    <h2 className="cut">{active.name}</h2>
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <small>Posisi</small>
                    <div className="cut">{job(active)?.name}</div>
                  </div>
                  <Avatar name={active.name} />
                </section>
                <div className="tiles">
                  {[
                    [
                      hits + " / " + e.length,
                      "Kata kunci",
                      ScanText,
                      "Review CV",
                    ],
                    [e.length - hits, "Belum ada", Search, "Review CV"],
                    ["CV", "Lihat teks", FileText, "Dokumen"],
                    [
                      "Catatan",
                      active.note ? "Tersimpan" : "Tambah",
                      NotebookPen,
                      "Edit kandidat",
                    ],
                  ].map(([v, l, I, m]) => (
                    <button key={l} onClick={() => open(m)}>
                      <section>
                        {v}
                        <I />
                      </section>
                      <small>{l}</small>
                    </button>
                  ))}
                </div>
                <div className="bottom">
                  <div>
                    <small>Tgl. masuk</small>
                    {active.date}
                  </div>
                  <div>
                    <small>Status</small>
                    {active.status}
                  </div>
                  <aside>
                    <button
                      className="round"
                      title="Dokumen"
                      onClick={() => open("Dokumen")}
                    >
                      <Paperclip />
                    </button>
                    <button className="lime" onClick={() => open("Review CV")}>
                      Review CV
                    </button>
                  </aside>
                </div>
              </>
            ) : (
              <div className="welcome">
                <Database />
                <h2>
                  {cur
                    ? "Membaca CV…"
                    : people.length
                      ? "Ubah filter untuk melihat CV"
                      : jobs.length
                        ? "Tambahkan kandidat pertama"
                        : "Mulai rekrutmen"}
                </h2>
                {!cur && (
                  <button
                    className="lime"
                    onClick={people.length ? () => filter({}) : upload}
                  >
                    {people.length
                      ? "Reset filter"
                      : jobs.length
                        ? "Unggah CV"
                        : admin
                          ? "Buat lowongan"
                          : "Lihat lowongan"}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </article>
      <dialog
        ref={ref}
        onCancel={(ev) => (busy ? ev.preventDefault() : open(""))}
      >
        <section>
          <h2>{mode}</h2>
          <button className="round" disabled={busy} onClick={() => open("")}>
            <X />
          </button>
        </section>
        <fieldset disabled={busy}>
          {mode === "Akun" && (
            <>
              <p>
                {user.email} · {user.role}
              </p>
              {local && admin && (
                <>
                  {users
                    .filter((x) => x.role === "staff")
                    .map((x) => (
                      <div className="line" key={x.email}>
                        {x.email}
                        <button
                          onClick={() =>
                            confirm("Cabut akses staf ini?") &&
                            act(async () => {
                              await request("/api/revoke", { email: x.email });
                              team(await request("/api/users"));
                            })
                          }
                        >
                          Cabut
                        </button>
                      </div>
                    ))}
                  <h3>Tambah staf HR</h3>
                  <Credentials
                    title="Buat akun staf"
                    submit={(b) =>
                      act(async () => {
                        await request("/api/users", b);
                        open("");
                        message("Akun staf dibuat");
                      })
                    }
                  />
                </>
              )}
              {!local && (
                <p>Akses privat dikelola melalui akun ChatGPT pemilik situs.</p>
              )}
            </>
          )}
          {mode === "Ringkasan" &&
            statuses.map((s) => (
              <div className="line" key={s}>
                {s}
                <button
                  onClick={() => {
                    filter({ status: s });
                    open("");
                  }}
                >
                  {n(s)} kandidat
                </button>
              </div>
            ))}
          {mode === "Lowongan" && (
            <>
              {jobs.map((x) => (
                <div className="line" key={x.id}>
                  <div>
                    {x.name}
                    <br />
                    <small>{x.skills.join(", ")}</small>
                  </div>
                  {admin && (
                    <aside>
                      <button className="round" onClick={() => position(x)}>
                        <Pencil />
                      </button>
                      {!people.some((y) => y.job === x.id) && (
                        <button
                          className="round"
                          onClick={() =>
                            confirm("Hapus posisi?") &&
                            act(() => save({ op: "removeJob", ...x }))
                          }
                        >
                          <Trash2 />
                        </button>
                      )}
                    </aside>
                  )}
                </div>
              ))}
              {admin ? (
                <form
                  key={j?.id || "new"}
                  onSubmit={(ev) => {
                    ev.preventDefault();
                    const a = Object.fromEntries(
                      new FormData(ev.currentTarget),
                    );
                    act(() =>
                      save({
                        ...j,
                        op: "job",
                        name: a.name,
                        skills: [
                          ...new Set(
                            a.skills
                              .split(",")
                              .map((x) => x.trim())
                              .filter(Boolean),
                          ),
                        ],
                      }),
                    );
                  }}
                >
                  <h3>{j ? "Ubah posisi" : "Posisi baru"}</h3>
                  <label>
                    Nama posisi
                    <input
                      required
                      maxLength={100}
                      name="name"
                      defaultValue={j?.name}
                    />
                  </label>
                  <label>
                    Kata kunci, pisahkan dengan koma
                    <textarea
                      name="skills"
                      required
                      defaultValue={j?.skills.join(", ")}
                      placeholder="Figma, Prototyping, Design system"
                    />
                  </label>
                  <button className="lime">Simpan lowongan</button>
                </form>
              ) : (
                !jobs.length && <p>Minta admin membuat lowongan.</p>
              )}
            </>
          )}
          {mode === "Unggah CV" && (
            <form
              onSubmit={(ev) => {
                ev.preventDefault();
                let el = ev.currentTarget;
                act(() => ingest(el));
              }}
            >
              <label>
                Posisi
                <select name="position" defaultValue={f.job}>
                  {jobs.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </select>
              </label>
              <label
                id="drop"
                onDragOver={(ev) => ev.preventDefault()}
                onDrop={(ev) => {
                  ev.preventDefault();
                  ev.currentTarget.querySelector("input").files =
                    ev.dataTransfer.files;
                }}
              >
                Tarik CV ke sini atau pilih file
                <input
                  name="files"
                  type="file"
                  multiple
                  accept=".pdf,.docx,.txt"
                />
                <small>PDF teks, DOCX, TXT • Maksimal 10 MB per file</small>
              </label>
              <label>
                Atau tempel teks CV
                <textarea
                  name="paste"
                  placeholder="Nama lengkap di baris pertama"
                />
              </label>
              <button className="lime">Proses CV</button>
            </form>
          )}
          {active && mode === "Review CV" && (
            <>
              <h3>{active.name}</h3>
              <p>
                Periksa konteks kata kunci. Istilah yang tidak ditemukan bisa
                dikonfirmasi saat wawancara.
              </p>
              {e.map(([k, t]) => (
                <div key={k}>
                  <div className="line">
                    {k}
                    <small>{t ? "Tercantum" : "Belum ditemukan"}</small>
                  </div>
                  {t && <pre>{t}</pre>}
                </div>
              ))}
              <p>{active.note}</p>
              <aside>
                <button onClick={() => open("Dokumen")}>Lihat CV</button>
                <button className="lime" onClick={() => open("Edit kandidat")}>
                  Update status
                </button>
              </aside>
              {local && (
                <button
                  onClick={() =>
                    act(async () =>
                      summary(
                        (await request("/api/summary", { id: active.id }))
                          .summary,
                      ),
                    )
                  }
                >
                  Ringkas dengan Ollama
                </button>
              )}
              {ai && <pre>{ai}</pre>}
            </>
          )}
          {active && mode === "Dokumen" && (
            <>
              <pre>{active.body}</pre>
              {active.filename && (
                <a href={api + "?download=1&id=" + active.id}>
                  Unduh {active.filename}
                </a>
              )}
              <button onClick={() => open("Review CV")}>Review CV</button>
            </>
          )}
          {active && mode === "Edit kandidat" && (
            <form
              onSubmit={(ev) => {
                ev.preventDefault();
                const b = Object.fromEntries(new FormData(ev.currentTarget));
                act(() =>
                  save({
                    ...b,
                    id: active.id,
                    version: active.version,
                    op: "update",
                  }),
                );
              }}
            >
              <label>
                Nama
                <input
                  name="name"
                  defaultValue={active.name}
                  required
                  maxLength={100}
                />
              </label>
              <label>
                Status
                <select name="status" defaultValue={active.status}>
                  {statuses.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                Catatan HR
                <textarea
                  name="note"
                  defaultValue={active.note}
                  maxLength={5000}
                />
              </label>
              <aside>
                <button className="lime">Simpan</button>
                {admin && (
                  <button
                    type="button"
                    onClick={() =>
                      confirm("Hapus CV dan catatan ini?") &&
                      act(() =>
                        save({
                          op: "remove",
                          id: active.id,
                          version: active.version,
                        }),
                      )
                    }
                  >
                    Hapus
                  </button>
                )}
              </aside>
            </form>
          )}
        </fieldset>
        {busy && <small>Memproses…</small>}
        {alertBox}
      </dialog>
    </main>
  );
}
function Load({ item, active, done, error }) {
  useEffect(() => {
    let live = true;
    if (item && !active)
      request(api + "?id=" + item.id)
        .then((x) => {
          if (live) {
            if (x.login) location.reload();
            else if (x.version !== item.version)
              error("Data telah berubah. Tekan tombol muat ulang.");
            else done(x);
          }
        })
        .catch((e) => {
          if (live) error(e.message);
        });
    return () => {
      live = false;
    };
  }, [item?.id, item?.version]);
  return null;
}
