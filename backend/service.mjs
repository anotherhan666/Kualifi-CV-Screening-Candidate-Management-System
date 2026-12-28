export const json = (v, status = 200) =>
  Response.json(v, { status, headers: { "Cache-Control": "no-store" } });
export function requireValue(test, message = "Data tidak valid", status = 400) {
  if (!test) throw json({ error: message }, status);
}
export async function handle(req, db, bucket, user, local = false) {
  const check = requireValue,
    admin = user?.role === "admin";
  const all = async (sql, ...args) =>
    (
      await (
        args.length ? db.prepare(sql).bind(...args) : db.prepare(sql)
      ).all()
    ).results;
  const run = async (sql, ...args) => {
    const result = await db
      .prepare(sql)
      .bind(...args)
      .run();
    check(result.meta.changes, "Data berubah. Muat ulang halaman.", 409);
  };
  const valid = (s, n = 100) =>
    typeof s === "string" && s.trim() && s.length <= n;
  try {
    check(user, "Silakan masuk", 401);
    if (req.method === "GET") {
      const url = new URL(req.url),
        id = url.searchParams.get("id");
      if (id) {
        const [record] = await all("SELECT * FROM candidates WHERE id=?", id);
        check(record, "Kandidat tidak ditemukan", 404);
        if (url.searchParams.has("download")) {
          check(record.filename, "Tidak ada dokumen", 404);
          const file = await bucket.get(id);
          check(file, "File tidak ditemukan", 404);
          return new Response(file.body, {
            headers: {
              "Content-Type": "application/octet-stream",
              "Content-Disposition":
                "attachment; filename*=UTF-8''" +
                encodeURIComponent(record.filename),
              "Cache-Control": "private, no-store",
              "X-Content-Type-Options": "nosniff",
            },
          });
        }
        return json(record);
      }
      const jobs = await all("SELECT * FROM jobs ORDER BY name");
      return json({
        user,
        local,
        jobs: jobs.map((j) => ({ ...j, skills: JSON.parse(j.skills) })),
        people: await all(
          "SELECT id,job,name,status,date,version FROM candidates ORDER BY rowid DESC",
        ),
      });
    }
    check(
      req.method === "POST" && req.headers.get("X-Kualifi") === "1",
      "Permintaan ditolak",
      403,
    );
    const upload = req.headers
      .get("content-type")
      ?.startsWith("multipart/form-data");
    let data, file;
    if (upload) {
      const form = await req.formData();
      data = JSON.parse(form.get("data"));
      file = form.get("file");
    } else data = await req.json();
    let { op, id, name, skills, job, body, note, status, version } = data;
    if (op === "job") {
      check(admin, "Khusus admin", 403);
      check(
        valid(name) &&
          Array.isArray(skills) &&
          skills.length > 0 &&
          skills.length <= 50 &&
          skills.every((k) => valid(k, 60)),
      );
      if (id)
        await run(
          "UPDATE jobs SET name=?,skills=?,version=version+1 WHERE id=? AND version=?",
          name.trim(),
          JSON.stringify(skills),
          id,
          version,
        );
      else
        await run(
          "INSERT INTO jobs(id,name,skills,version) VALUES(?,?,?,1)",
          crypto.randomUUID(),
          name.trim(),
          JSON.stringify(skills),
        );
    } else if (op === "add") {
      check(valid(name) && valid(job) && valid(body, 80000));
      check(
        (await all("SELECT id FROM jobs WHERE id=?", job)).length,
        "Posisi tidak tersedia",
      );
      if (file)
        check(
          file.size <= 10485760 && /\.(pdf|docx|txt)$/i.test(file.name),
          "Gunakan PDF, DOCX, TXT maksimal 10 MB",
        );
      const fingerprint = Array.from(
        new Uint8Array(
          await crypto.subtle.digest(
            "SHA-256",
            new TextEncoder().encode(job + "|" + body.replace(/\s+/g, " ")),
          ),
        ),
      ).join("-");
      id = crypto.randomUUID();
      if (file) await bucket.put(id, await file.arrayBuffer());
      try {
        await run(
          "INSERT INTO candidates(id,job,name,status,note,date,body,filename,fingerprint,version) VALUES(?,?,?,?,?,?,?,?,?,1)",
          id,
          job,
          name.trim(),
          "Baru",
          "",
          new Date(Date.now() + 25200000).toISOString().slice(0, 10),
          body,
          file?.name || "",
          fingerprint,
        );
      } catch (e) {
        if (file) await bucket.delete(id);
        throw e;
      }
    } else if (op === "update") {
      check(
        valid(name) &&
          ["Baru", "Ditinjau", "Interview", "Diterima", "Ditolak"].includes(
            status,
          ) &&
          typeof note === "string" &&
          note.length <= 5000,
      );
      await run(
        "UPDATE candidates SET name=?,status=?,note=?,version=version+1 WHERE id=? AND version=?",
        name.trim(),
        status,
        note,
        id,
        version,
      );
    } else if (op === "remove" || op === "removeJob") {
      check(admin, "Khusus admin", 403);
      if (op === "removeJob")
        await run("DELETE FROM jobs WHERE id=? AND version=?", id, version);
      else {
        await run(
          "DELETE FROM candidates WHERE id=? AND version=?",
          id,
          version,
        );
        await bucket.delete(id);
      }
    } else check(false);
    return json({ ok: true, id });
  } catch (e) {
    if (e instanceof Response) return e;
    if (/unique/i.test(e.message))
      return json({ error: "Nama posisi atau CV sudah ada." }, 409);
    if (/foreign key/i.test(e.message))
      return json({ error: "Posisi masih digunakan." }, 409);
    return json(
      { error: "Operasi gagal. Periksa data dan koneksi database." },
      500,
    );
  }
}
