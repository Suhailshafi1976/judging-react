// src/App.js
import React, { useEffect, useMemo, useState } from "react";
import "./App.css";
import { db } from "./firebase";
import { ref, set, push, onValue } from "firebase/database";

import {
  collection,
  addDoc,
  onSnapshot,
  updateDoc,
  doc,
  serverTimestamp,
} from "firebase/firestore";


/** Hardcoded login (simple gate for organiser/judge) */
const USERS = {
  organiser: { username: "organiser", password: "1234" },
  judge: { username: "judge", password: "1111" },
};

/** Helpers */
const uid = () => Math.random().toString(36).slice(2, 10);
const codeForIndex = (i) => String.fromCharCode(65 + i); // A..Z

export default function App() {
  const [role, setRole] = useState(""); // "organiser" | "judge"
  const [loggedIn, setLoggedIn] = useState(false);
  const [loginRole, setLoginRole] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");

  const [competitions, setCompetitions] = useState([]);

  // Live Firestore subscription (keeps all devices in sync)
  useEffect(() => {
    const unsub = onSnapshot(collection(db, "competitions"), (snap) => {
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      // optional: sort by createdAt desc
      rows.sort((a, b) => {
        const ax = a.createdAt?.seconds || 0;
        const bx = b.createdAt?.seconds || 0;
        return bx - ax;
      });
      setCompetitions(rows);
    });
    return () => unsub();
  }, []);

  const handleLogin = () => {
    if (!loginRole) return setAuthError("Select Judge or Organiser");
    const creds = USERS[loginRole];
    if (username === creds.username && password === creds.password) {
      setRole(loginRole);
      setLoggedIn(true);
      setAuthError("");
      setUsername("");
      setPassword("");
    } else {
      setAuthError("Invalid username or password");
    }
  };

  const handleLogout = () => {
    setLoggedIn(false);
    setRole("");
  };

  return (
    <div style={{ padding: 16, fontFamily: "system-ui, Arial, sans-serif" }}>
      <h1 style={{ textAlign: "center", marginBottom: 20, color: "#004aad" }}>
        SAHITYOTSAV SSF HANGALOOR UNIT
      </h1>

      {/* Login */}
      {!loggedIn && (
        <div
          style={{
            maxWidth: 400,
            margin: "0 auto",
            padding: 20,
            border: "1px solid #ccc",
            borderRadius: 8,
            background: "linear-gradient(to right, skyblue 50%, white 50%)",
          }}
        >
          <h2 style={{ textAlign: "center" }}>Login</h2>

          <div style={{ display: "flex", justifyContent: "center", gap: 10 }}>
            <button
              style={{
                background: loginRole === "organiser" ? "#3498db" : "#eee",
                color: loginRole === "organiser" ? "#fff" : "#000",
                padding: "6px 12px",
                borderRadius: 4,
              }}
              onClick={() => setLoginRole("organiser")}
            >
              Organiser
            </button>
            <button
              style={{
                background: loginRole === "judge" ? "#3498db" : "#eee",
                color: loginRole === "judge" ? "#fff" : "#000",
                padding: "6px 12px",
                borderRadius: 4,
              }}
              onClick={() => setLoginRole("judge")}
            >
              Judge
            </button>
          </div>

          <input
            type="text"
            placeholder="Username"
            style={{ marginTop: 12, width: "100%", padding: 6 }}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          <input
            type="password"
            placeholder="Password"
            style={{ marginTop: 8, width: "100%", padding: 6 }}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          {authError && (
            <p style={{ color: "red", marginTop: 8 }}>{authError}</p>
          )}

          <button
            style={{
              marginTop: 12,
              width: "100%",
              padding: 8,
              background: "#004aad",
              color: "white",
              borderRadius: 4,
            }}
            onClick={handleLogin}
          >
            Login
          </button>
        </div>
      )}

      {/* Dashboards */}
      {loggedIn && role === "organiser" && (
        <Organiser competitions={competitions} onLogout={handleLogout} />
      )}

      {loggedIn && role === "judge" && (
        <Judge competitions={competitions} onLogout={handleLogout} />
      )}
    </div>
  );
}

/* ===================== ORGANISER ===================== */
function Organiser({ competitions, onLogout }) {
  const [name, setName] = useState("");
  const [competitorNames, setCompetitorNames] = useState("");

  const addCompetition = async () => {
    const trimmed = name.trim();
    const list = competitorNames
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);

    if (!trimmed) {
      return alert("Enter a competition name.");
    }
    if (list.length < 1) {
      return alert("Enter at least one competitor name (comma separated).");
    }
    if (list.length > 26) {
      return alert("Max 26 competitors (A–Z).");
    }

    const competitors = list.map((n, i) => ({
      code: codeForIndex(i), // A, B, C…
      name: n,
    }));

    await addDoc(collection(db, "competitions"), {
      name: trimmed,
      competitors,
      scoresByJudge: {}, // judgeId -> { code -> score }
      createdAt: serverTimestamp(),
    });

    setName("");
    setCompetitorNames("");
    alert("Competition created.");
  };

  const computeTotals = (comp) => {
    const perCodeTotal = {};
    comp.competitors.forEach((c) => (perCodeTotal[c.code] = 0));
    const S = comp.scoresByJudge || {};
    Object.values(S).forEach((byCode) => {
      Object.entries(byCode || {}).forEach(([code, score]) => {
        perCodeTotal[code] = (perCodeTotal[code] || 0) + Number(score || 0);
      });
    });

    const rows = comp.competitors.map((c) => ({
      code: c.code,
      name: c.name,
      total: perCodeTotal[c.code] || 0,
    }));
    rows.sort((a, b) => b.total - a.total);
    return rows;
  };

  const printWinners = (comp) => {
    const rows = computeTotals(comp);
    const title = `Winners - ${comp.name}`;
    const w = window.open("", "_blank");
    if (!w) return;

    const html = `
      <html>
      <head>
        <title>${title}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 20px; }
          h2 { margin-top: 0; }
          table { border-collapse: collapse; width: 100%; margin-top: 12px; }
          th, td { border: 1px solid #ccc; padding: 8px; text-align: left; }
          .winners { margin-top: 12px; font-size: 16px; }
        </style>
      </head>
      <body>
        <h2>${title}</h2>
        <p><b>Competitors:</b> ${comp.competitors
          .map((p) => `${p.name} (${p.code})`)
          .join(", ")}</p>
        <table>
          <thead><tr><th>Code</th><th>Name</th><th>Total</th></tr></thead>
          <tbody>
            ${rows
              .map(
                (r) =>
                  `<tr><td>${r.code}</td><td>${r.name}</td><td>${r.total}</td></tr>`
              )
              .join("")}
          </tbody>
        </table>
        ${
          rows.length
            ? `<div class="winners">
                🥇 <b>1st:</b> ${rows[0].name} (${rows[0].total})<br/>
                🥈 <b>2nd:</b> ${
                  rows[1] ? `${rows[1].name} (${rows[1].total})` : "N/A"
                }
               </div>`
            : ""
        }
        <script>window.print();</script>
      </body>
      </html>
    `;
    w.document.write(html);
    w.document.close();
  };

  return (
    <div style={{ maxWidth: 860, margin: "0 auto" }}>
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <button onClick={onLogout}>← Logout</button>
      </div>

      <h2>Create Competition</h2>
      <div style={{ display: "grid", gap: 8, maxWidth: 640 }}>
        <input
          placeholder="Competition name (e.g., Singing 2025)"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <textarea
          rows={3}
          placeholder="Competitor names (comma separated)"
          value={competitorNames}
          onChange={(e) => setCompetitorNames(e.target.value)}
        />
        <button onClick={addCompetition}>Create</button>
      </div>

      <h2 style={{ marginTop: 24 }}>Competitions</h2>
      {competitions.length === 0 && (
        <p style={{ color: "#666" }}>No competitions yet.</p>
      )}

      {competitions.map((c) => {
        const rows = computeTotals(c);
        return (
          <div
            key={c.id}
            style={{
              margin: "16px 0",
              padding: 12,
              border: "1px solid #ddd",
              borderRadius: 8,
              background: "#f9f9f9",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
                flexWrap: "wrap",
              }}
            >
              <h3 style={{ margin: 0 }}>{c.name}</h3>
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={() => printWinners(c)}>Print/Download</button>
              </div>
            </div>

            <p style={{ marginTop: 8 }}>
              <b>Competitors:</b>{" "}
              {c.competitors.map((p) => `${p.name} (${p.code})`).join(", ")}
            </p>

            <div style={{ overflowX: "auto" }}>
              <table
                border="1"
                cellPadding="6"
                style={{ borderCollapse: "collapse", minWidth: 520 }}
              >
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Name</th>
                    <th>Totals</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.code}>
                      <td>{r.code}</td>
                      <td>{r.name}</td>
                      <td>{r.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {rows.length > 0 && (
              <div style={{ marginTop: 8 }}>
                <p style={{ margin: 4 }}>
                  🥇 <b>1st:</b> {rows[0].name} ({rows[0].total})
                </p>
                <p style={{ margin: 4 }}>
                  🥈 <b>2nd:</b>{" "}
                  {rows[1] ? `${rows[1].name} (${rows[1].total})` : "N/A"}
                </p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ======================= JUDGE ======================= */
function Judge({ competitions, onLogout }) {
  const [selectedId, setSelectedId] = useState("");
  const [judgeId, setJudgeId] = useState("");
  const [scores, setScores] = useState({});

  const comp = useMemo(
    () => competitions.find((c) => c.id === selectedId),
    [competitions, selectedId]
  );

  const handleScoreChange = (code, val) => {
    const num = Number(val);
    setScores((prev) => ({ ...prev, [code]: isNaN(num) ? 0 : num }));
  };

  const submitScores = async () => {
    if (!selectedId) return alert("Select a competition.");
    if (!judgeId.trim()) return alert("Enter your Judge ID/Number.");
    if (!comp) return;

    const judgeKey = judgeId.trim();
    const nextScoresByJudge = { ...(comp.scoresByJudge || {}) };
    nextScoresByJudge[judgeKey] = { ...(nextScoresByJudge[judgeKey] || {}) };

    comp.competitors.forEach((p) => {
      nextScoresByJudge[judgeKey][p.code] = Number(scores[p.code] || 0);
    });

    await updateDoc(doc(db, "competitions", comp.id), {
      scoresByJudge: nextScoresByJudge,
    });

    setScores({});
    setJudgeId("");
    alert("Scores submitted.");
  };

  return (
    <div style={{ maxWidth: 760, margin: "0 auto" }}>
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <button onClick={onLogout}>← Logout</button>
      </div>

      <h2>Judge</h2>

      {competitions.length === 0 ? (
        <p style={{ color: "#a00" }}>
          No competitions found. Ask organiser to create one first.
        </p>
      ) : (
        <>
          <div style={{ display: "grid", gap: 8, maxWidth: 420 }}>
            <label>
              Competition:
              <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                style={{ marginLeft: 8 }}
              >
                <option value="">-- Select --</option>
                {competitions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>

            <input
              placeholder="Your Judge ID / Number"
              value={judgeId}
              onChange={(e) => setJudgeId(e.target.value)}
            />
          </div>

          {comp && (
            <div style={{ marginTop: 16 }}>
              <h3>{comp.name}</h3>
              <p style={{ marginTop: -8, color: "#666" }}>
                Competitors are shown as codes only.
              </p>
              <div style={{ display: "grid", gap: 8, maxWidth: 360 }}>
                {comp.competitors.map((p) => (
                  <label key={p.code} style={{ display: "flex", gap: 8 }}>
                    <span style={{ width: 80 }}>Code {p.code}</span>
                    <input
                      type="number"
                      placeholder="Score"
                      value={scores[p.code] ?? ""}
                      onChange={(e) =>
                        handleScoreChange(p.code, e.target.value)
                      }
                    />
                  </label>
                ))}
              </div>
              <button style={{ marginTop: 12 }} onClick={submitScores}>
                Submit Scores
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
