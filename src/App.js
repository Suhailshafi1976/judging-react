import React, { useEffect, useMemo, useState } from "react";
import './App.css';
/** Generate unique IDs */
const uid = () => Math.random().toString(36).slice(2, 10);

/** LocalStorage helpers */
const LS_KEY = "competitions_v2";

function readFromStorage() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeToStorage(data) {
  localStorage.setItem(LS_KEY, JSON.stringify(data));
}

/* Hardcoded login details */
const USERS = {
  organiser: { username: "organiser", password: "1234" },
  judge: { username: "judge", password: "1111" },
};

export default function App() {
  const [role, setRole] = useState(""); // "organiser" or "judge"
  const [competitions, setCompetitions] = useState([]);
  const [authError, setAuthError] = useState("");
  const [loggedIn, setLoggedIn] = useState(false);

  // Login form states
  const [loginRole, setLoginRole] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  // Load once on mount
  useEffect(() => {
    setCompetitions(readFromStorage());
  }, []);

  // Persist changes
  useEffect(() => {
    writeToStorage(competitions);
  }, [competitions]);

  const resetAll = () => {
    if (window.confirm("Clear all competitions and scores?")) {
      setCompetitions([]);
      writeToStorage([]);
    }
  };

  const handleLogin = () => {
    if (!loginRole) {
      setAuthError("Select Judge or Organiser");
      return;
    }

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
    setRole("");
    setLoggedIn(false);
  };

  return (
    <div style={{ padding: 16, fontFamily: "system-ui, Arial, sans-serif" }}>
      <h1 style={{ textAlign: "center", marginBottom: 20, color: "#004aad" }}>
        SAHITYOTSAV SSF HANGALOOR UNIT
      </h1>

      {/* Login Page */}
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

      {/* After login */}
      {loggedIn && role === "organiser" && (
        <Organiser
          competitions={competitions}
          setCompetitions={setCompetitions}
          back={handleLogout}
          resetAll={resetAll}
        />
      )}

      {loggedIn && role === "judge" && (
        <Judge
          competitions={competitions}
          setCompetitions={setCompetitions}
          back={handleLogout}
        />
      )}
    </div>
  );
}

/* ===================== ORGANISER ===================== */
function Organiser({ competitions, setCompetitions, back, resetAll }) {
  const [name, setName] = useState("");
  const [competitorNames, setCompetitorNames] = useState("");

  const addCompetition = () => {
    const trimmed = name.trim();
    const list = competitorNames
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);

    if (!trimmed) {
      alert("Enter a competition name.");
      return;
    }
    if (list.length < 1) {
      alert("Enter at least one competitor name (comma separated).");
      return;
    }
    if (list.length > 26) {
      alert("Max 26 competitors (A–Z).");
      return;
    }

    const compId = uid();
    const competitors = list.map((n, i) => ({
      code: String.fromCharCode(65 + i), // A, B, C…
      name: n,
    }));

    const newComp = {
      id: compId,
      name: trimmed,
      competitors,
      // scoresByJudge: { [judgeId]: { [code]: number } }
      scoresByJudge: {},
    };

    setCompetitions((prev) => [...prev, newComp]);
    setName("");
    setCompetitorNames("");
    alert("Competition created.");
  };

  const computeTotals = (comp) => {
    // Sum across all judges for each (safe) competitor code
    const perCodeTotal = {};
    const safeCodes = comp.competitors.map((c, i) => c.code ?? String.fromCharCode(65 + i));
    safeCodes.forEach((code) => (perCodeTotal[code] = 0));

    Object.values(comp.scoresByJudge || {}).forEach((byCode) => {
      Object.entries(byCode || {}).forEach(([code, score]) => {
        perCodeTotal[code] = (perCodeTotal[code] || 0) + Number(score || 0);
      });
    });

    // Join with names using safe codes
    const rows = comp.competitors.map((c, i) => {
      const code = c.code ?? String.fromCharCode(65 + i);
      return {
        code,
        name: c.name ?? `Code ${code}`,
        total: perCodeTotal[code] || 0,
      };
    });

    rows.sort((a, b) => b.total - a.total);
    return rows;
  };

  return (
    <div style={{ maxWidth: 820 }}>
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <button onClick={back}>← Back</button>
        <button onClick={resetAll}>Reset All</button>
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
              <small style={{ color: "#666" }}>ID: {c.id}</small>
            </div>

            <p style={{ marginTop: 8 }}>
              <b>Competitors:</b>{" "}
              {c.competitors
                .map((p, i) => {
                  const code = p.code ?? String.fromCharCode(65 + i);
                  const name = p.name ?? `Code ${code}`;
                  return `${name} (${code})`;
                })
                .join(", ")}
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

function Judge({ competitions, setCompetitions, back }) {
  const [selectedId, setSelectedId] = useState("");
  const [judgeId, setJudgeId] = useState("");
  const [scores, setScores] = useState({});
  const [refreshTick, setRefreshTick] = useState(0); // force reload from LS

  // Force re-read from localStorage (in case you created comps in a different tab or after HMR)
  const reloadFromStorage = () => {
    const fresh = readFromStorage();
    setCompetitions(fresh);
    setRefreshTick((t) => t + 1);
  };

  const comp = useMemo(
    () => competitions.find((c) => c.id === selectedId),
    [competitions, selectedId, refreshTick]
  );

  const handleScoreChange = (code, val) => {
    const num = Number(val);
    setScores((prev) => ({ ...prev, [code]: isNaN(num) ? 0 : num }));
  };

  const submitScores = () => {
    if (!selectedId) {
      alert("Select a competition.");
      return;
    }
    if (!judgeId.trim()) {
      alert("Enter your Judge ID/Number.");
      return;
    }
    if (!comp) return;

    // Write scores into competitions state (and localStorage via effect)
    setCompetitions((prev) =>
      prev.map((c) => {
        if (c.id !== comp.id) return c;

        const next = { ...c, scoresByJudge: { ...(c.scoresByJudge || {}) } };
        const judgeKey = judgeId.trim();
        next.scoresByJudge[judgeKey] = {
          ...(next.scoresByJudge[judgeKey] || {}),
        };

        // Fill each competitor code (with safe fallback)
        comp.competitors.forEach((p, i) => {
          const code = p.code ?? String.fromCharCode(65 + i);
          next.scoresByJudge[judgeKey][code] = Number(scores[code] || 0);
        });

        return next;
      })
    );

    setScores({});
    setJudgeId("");
    alert("Scores submitted.");
  };

  return (
    <div style={{ maxWidth: 720 }}>
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <button onClick={back}>← Back</button>
        <button onClick={reloadFromStorage}>Refresh competitions</button>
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
                {comp.competitors.map((p, i) => {
                  const code = p.code ?? String.fromCharCode(65 + i); // SAFE CODE
                  return (
                    <label key={code} style={{ display: "flex", gap: 8 }}>
                      <span style={{ width: 80 }}>Code {code}</span>
                      <input
                        type="number"
                        placeholder="Score"
                        value={scores[code] ?? ""}
                        onChange={(e) =>
                          handleScoreChange(code, e.target.value)
                        }
                      />
                    </label>
                  );
                })}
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
