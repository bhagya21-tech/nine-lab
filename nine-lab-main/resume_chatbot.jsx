import { useState, useRef, useEffect } from "react";

// ── Mock resume data (would come from real analysis) ──────────────────────
const DEMO_RESUME_DATA = {
  score: 62,
  role: "Data Analyst",
  matched_skills: ["Python", "Excel", "Data Visualization"],
  missing_skills: ["SQL", "Power BI", "Tableau"],
  projects: 1,
  experience: 0,
  certifications: 0,
  education: "B.Tech Computer Science",
  strengths: ["Python proficiency", "Strong academic background"],
  weaknesses: ["No SQL experience", "No internship experience", "Only 1 project"],
};

// ── Rule-based engine ─────────────────────────────────────────────────────
function ruleEngine(query, data) {
  const q = query.toLowerCase();

  if ((q.includes("what") || q.includes("my")) && q.includes("score")) {
    return `Your ATS score is **${data.score}/100** for a ${data.role} role. ${data.score >= 75 ? "You're in a strong position!" : "You need improvement to get shortlisted."}`;
  }
  if (q.includes("why") && (q.includes("score") || q.includes("low"))) {
    return `Your score is **${data.score}** because:\n• Missing critical skills: ${data.missing_skills.join(", ")}\n• Only ${data.projects} project(s) — recruiters want 2–3\n• ${data.experience === 0 ? "No internship/work experience listed" : `${data.experience} year(s) experience (good)` }`;
  }
  if (q.includes("missing") || (q.includes("skills") && !q.includes("matched"))) {
    return `You are missing **${data.missing_skills.length} key skills** for ${data.role}:\n${data.missing_skills.map(s => `• ${s}`).join("\n")}\n\nFocus on SQL first — it appears in 90%+ of ${data.role} job descriptions.`;
  }
  if (q.includes("matched") || q.includes("have") && q.includes("skill")) {
    return `Your matched skills: ${data.matched_skills.map(s => `**${s}**`).join(", ")}.\n\nThese cover ~${Math.round((data.matched_skills.length / (data.matched_skills.length + data.missing_skills.length)) * 100)}% of required skills for ${data.role}.`;
  }
  if (q.includes("ready") || q.includes("job ready")) {
    if (data.score >= 75) return `✅ Yes, you are **job-ready** for ${data.role} roles! Your score of ${data.score} is above the 75-point shortlist threshold.`;
    return `❌ Not yet. Your score is **${data.score}** — below the 75-point threshold most ATS systems use. You need ${75 - data.score} more points.`;
  }
  if (q.includes("improve") || q.includes("increase") || q.includes("boost") || q.includes("how to")) {
    return `To increase your score from **${data.score} → 75+**:\n\n1. **Add SQL** — do 1 project using SQL (e.g., sales analysis on Kaggle)\n2. **Learn Power BI** — build 1 dashboard (2 weeks, free on YouTube)\n3. **Add a 2nd project** — this alone adds ~8 points\n4. **Quantify bullets** — e.g., "Analyzed 10K rows" not "Analyzed data"`;
  }
  if (q.includes("project")) {
    return `You have **${data.projects} project(s)** — recruiters expect 2–3 for freshers.\n\nSuggested project: Build a ${data.role.toLowerCase()} dashboard using SQL + ${data.missing_skills[1] || "Power BI"} on a public dataset. Estimated time: 1 week.`;
  }
  if (q.includes("certif")) {
    return `You have **${data.certifications} certifications** listed.\n\nRecommended: Google Data Analytics Certificate or Microsoft Power BI Data Analyst (PL-300). Both are recognized and affordable.`;
  }
  if (q.includes("strength")) {
    return `Your resume strengths:\n${data.strengths.map(s => `• ${s}`).join("\n")}`;
  }
  if (q.includes("weak") || q.includes("problem")) {
    return `Key resume weaknesses:\n${data.weaknesses.map(w => `• ${w}`).join("\n")}`;
  }
  if (q.includes("hello") || q.includes("hi") || q.includes("hey")) {
    return `Hi! I'm your Career Assistant. I have your resume data loaded.\n\nYour current ATS score: **${data.score}/100** for ${data.role}.\n\nAsk me anything about your resume, score, or what to improve.`;
  }
  return null;
}

// ── AI fallback via Anthropic API ─────────────────────────────────────────
async function aiFallback(query, data) {
  const prompt = `You are a strict career assistant for resume analysis. You ONLY give specific, data-backed answers. No generic advice.

Resume Data:
- Role: ${data.role}
- ATS Score: ${data.score}/100
- Matched Skills: ${data.matched_skills.join(", ")}
- Missing Skills: ${data.missing_skills.join(", ")}
- Projects: ${data.projects}
- Experience: ${data.experience} years

User question: "${query}"

Rules:
- Use exact numbers from the data above
- Give a direct answer in 2-4 lines max
- Use bullet points if listing items
- Never say "I don't know" — use the data to infer
- Format key info in **bold**`;

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      messages: [{ role: "user", content: prompt }],
    }),
  });
  const json = await res.json();
  return json.content?.[0]?.text || "Sorry, I couldn't process that.";
}

// ── Markdown-ish renderer ─────────────────────────────────────────────────
function renderMessage(text) {
  const lines = text.split("\n");
  return lines.map((line, i) => {
    const bold = line.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    const isPoint = line.trim().startsWith("•") || line.trim().startsWith("-") || /^\d+\./.test(line.trim());
    return (
      <p
        key={i}
        className={isPoint ? "point" : ""}
        dangerouslySetInnerHTML={{ __html: bold }}
        style={{ margin: isPoint ? "2px 0" : "4px 0" }}
      />
    );
  });
}

// ── Score Ring ────────────────────────────────────────────────────────────
function ScoreRing({ score }) {
  const r = 36, c = 2 * Math.PI * r;
  const fill = (score / 100) * c;
  const color = score >= 75 ? "#22c55e" : score >= 55 ? "#f59e0b" : "#ef4444";
  return (
    <svg width="92" height="92" viewBox="0 0 92 92">
      <circle cx="46" cy="46" r={r} fill="none" stroke="#1e293b" strokeWidth="8" />
      <circle cx="46" cy="46" r={r} fill="none" stroke={color} strokeWidth="8"
        strokeDasharray={`${fill} ${c}`} strokeLinecap="round"
        transform="rotate(-90 46 46)" style={{ transition: "stroke-dasharray 1s ease" }} />
      <text x="46" y="50" textAnchor="middle" fill={color} fontSize="18" fontWeight="700" fontFamily="'DM Mono', monospace">{score}</text>
    </svg>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────
export default function App() {
  const data = DEMO_RESUME_DATA;
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: `Resume loaded ✓ — **${data.role}** | ATS Score: **${data.score}/100**\n\nI have your full analysis. Ask me anything about your resume.`,
      source: "rule",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const SUGGESTIONS = [
    "What is my score?",
    "Why is my score low?",
    "What skills am I missing?",
    "Am I job ready?",
    "How to improve?",
    "How many projects do I have?",
  ];

  async function send(text) {
    const q = text || input.trim();
    if (!q) return;
    setInput("");
    setMessages(m => [...m, { role: "user", text: q }]);
    setLoading(true);

    const rule = ruleEngine(q, data);
    if (rule) {
      setTimeout(() => {
        setMessages(m => [...m, { role: "assistant", text: rule, source: "rule" }]);
        setLoading(false);
      }, 320);
    } else {
      try {
        const ai = await aiFallback(q, data);
        setMessages(m => [...m, { role: "assistant", text: ai, source: "ai" }]);
      } catch {
        setMessages(m => [...m, { role: "assistant", text: "Connection error. Please try again.", source: "error" }]);
      }
      setLoading(false);
    }
  }

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:ital,wght@0,300;0,400;0,500;1,300&family=Syne:wght@400;600;700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #080c14; font-family: 'Syne', sans-serif; }

        .app { display: flex; height: 100vh; background: #080c14; color: #e2e8f0; overflow: hidden; }

        /* Sidebar */
        .sidebar {
          width: 260px; flex-shrink: 0;
          background: #0d1117; border-right: 1px solid #1e2d42;
          display: flex; flex-direction: column; gap: 0;
          padding: 24px 0;
        }
        .sidebar-header { padding: 0 20px 20px; border-bottom: 1px solid #1e2d42; }
        .logo { font-size: 13px; font-weight: 700; letter-spacing: 3px; text-transform: uppercase; color: #4ade80; }
        .logo-sub { font-size: 11px; color: #475569; letter-spacing: 1px; margin-top: 2px; }

        .score-panel {
          padding: 20px;
          border-bottom: 1px solid #1e2d42;
          display: flex; flex-direction: column; align-items: center; gap: 8px;
        }
        .score-label { font-size: 10px; letter-spacing: 2px; color: #64748b; text-transform: uppercase; }
        .score-status {
          font-size: 11px; font-weight: 600; letter-spacing: 1px;
          padding: 3px 10px; border-radius: 20px;
          background: #1e293b; color: #f59e0b;
        }

        .skill-section { padding: 16px 20px; }
        .skill-title { font-size: 10px; color: #475569; letter-spacing: 2px; text-transform: uppercase; margin-bottom: 8px; }
        .skill-tag {
          display: inline-block; font-family: 'DM Mono', monospace;
          font-size: 11px; padding: 3px 8px; border-radius: 4px; margin: 2px;
        }
        .skill-match { background: #052e16; color: #4ade80; border: 1px solid #166534; }
        .skill-miss { background: #2d1515; color: #f87171; border: 1px solid #7f1d1d; }

        .progress-bar-wrap { padding: 0 20px 16px; }
        .pb-label { font-size: 10px; color: #475569; letter-spacing: 1px; margin-bottom: 6px; display: flex; justify-content: space-between; }
        .pb-track { height: 4px; background: #1e293b; border-radius: 2px; overflow: hidden; }
        .pb-fill { height: 100%; background: linear-gradient(90deg, #f59e0b, #ef4444); border-radius: 2px; transition: width 1s ease; }

        /* Chat area */
        .chat-area { flex: 1; display: flex; flex-direction: column; min-width: 0; }

        .chat-topbar {
          padding: 16px 24px; border-bottom: 1px solid #1e2d42;
          display: flex; align-items: center; justify-content: space-between;
          background: #0a0f1a;
        }
        .chat-title { font-size: 15px; font-weight: 700; }
        .role-badge {
          font-family: 'DM Mono', monospace; font-size: 11px;
          padding: 4px 12px; background: #0f2a4a; color: #38bdf8;
          border: 1px solid #0c4a6e; border-radius: 20px;
        }

        .messages { flex: 1; overflow-y: auto; padding: 20px 24px; display: flex; flex-direction: column; gap: 14px; }
        .messages::-webkit-scrollbar { width: 4px; }
        .messages::-webkit-scrollbar-track { background: transparent; }
        .messages::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 2px; }

        .msg { display: flex; gap: 10px; max-width: 82%; }
        .msg.user { align-self: flex-end; flex-direction: row-reverse; }
        .msg.assistant { align-self: flex-start; }

        .avatar {
          width: 30px; height: 30px; border-radius: 6px; flex-shrink: 0;
          display: flex; align-items: center; justify-content: center; font-size: 13px;
        }
        .avatar.bot { background: #0f2a4a; color: #38bdf8; font-family: 'DM Mono', monospace; font-weight: 700; }
        .avatar.user { background: #1a2535; color: #94a3b8; }

        .bubble {
          padding: 10px 14px; border-radius: 12px; line-height: 1.55;
          font-size: 13.5px;
        }
        .bubble.bot {
          background: #0d1829; border: 1px solid #1e2d42;
          border-radius: 2px 12px 12px 12px; color: #cbd5e1;
        }
        .bubble.user {
          background: #0f2a4a; border: 1px solid #1e3a5f;
          border-radius: 12px 2px 12px 12px; color: #bae6fd;
        }
        .bubble strong { color: #e2e8f0; }
        .source-tag {
          font-family: 'DM Mono', monospace; font-size: 9px;
          color: #334155; margin-top: 4px; letter-spacing: 1px;
        }

        .typing { display: flex; gap: 4px; padding: 12px 14px; align-items: center; }
        .dot { width: 6px; height: 6px; border-radius: 50%; background: #38bdf8; animation: blink 1.2s infinite; }
        .dot:nth-child(2) { animation-delay: 0.2s; }
        .dot:nth-child(3) { animation-delay: 0.4s; }
        @keyframes blink { 0%,80%,100% { opacity: 0.2 } 40% { opacity: 1 } }

        /* Suggestions */
        .suggestions { padding: 8px 24px; display: flex; flex-wrap: wrap; gap: 6px; border-top: 1px solid #0d1117; }
        .sug-btn {
          font-family: 'DM Mono', monospace; font-size: 11px;
          padding: 5px 12px; background: #0d1117; border: 1px solid #1e2d42;
          border-radius: 20px; color: #64748b; cursor: pointer; transition: all 0.15s;
          white-space: nowrap;
        }
        .sug-btn:hover { background: #0f2a4a; border-color: #1e4a7a; color: #93c5fd; }

        /* Input */
        .input-row {
          padding: 14px 24px 20px; display: flex; gap: 10px;
          border-top: 1px solid #0d1117;
        }
        .chat-input {
          flex: 1; background: #0d1117; border: 1px solid #1e2d42;
          border-radius: 10px; padding: 10px 16px; color: #e2e8f0;
          font-family: 'Syne', sans-serif; font-size: 13.5px; outline: none;
          transition: border-color 0.2s;
        }
        .chat-input:focus { border-color: #1e4a7a; }
        .chat-input::placeholder { color: #334155; }
        .send-btn {
          background: linear-gradient(135deg, #0ea5e9, #0284c7);
          border: none; border-radius: 10px; padding: 10px 18px;
          color: #fff; font-family: 'Syne', sans-serif; font-size: 13px; font-weight: 600;
          cursor: pointer; transition: opacity 0.2s; flex-shrink: 0;
        }
        .send-btn:hover { opacity: 0.85; }
        .send-btn:disabled { opacity: 0.4; cursor: default; }
      `}</style>

      <div className="app">
        {/* ── Sidebar ── */}
        <div className="sidebar">
          <div className="sidebar-header">
            <div className="logo">CareerATS</div>
            <div className="logo-sub">Resume Intelligence</div>
          </div>

          <div className="score-panel">
            <div className="score-label">ATS Score</div>
            <ScoreRing score={data.score} />
            <div className="score-status">NEEDS IMPROVEMENT</div>
          </div>

          <div className="progress-bar-wrap" style={{ paddingTop: 16 }}>
            <div className="pb-label">
              <span>Skill Coverage</span>
              <span style={{ color: "#f59e0b" }}>
                {data.matched_skills.length}/{data.matched_skills.length + data.missing_skills.length}
              </span>
            </div>
            <div className="pb-track">
              <div className="pb-fill" style={{ width: `${Math.round(data.matched_skills.length / (data.matched_skills.length + data.missing_skills.length) * 100)}%` }} />
            </div>
          </div>

          <div className="skill-section">
            <div className="skill-title">Matched Skills</div>
            {data.matched_skills.map(s => <span key={s} className="skill-tag skill-match">{s}</span>)}
          </div>

          <div className="skill-section" style={{ paddingTop: 0 }}>
            <div className="skill-title">Missing Skills</div>
            {data.missing_skills.map(s => <span key={s} className="skill-tag skill-miss">{s}</span>)}
          </div>
        </div>

        {/* ── Chat ── */}
        <div className="chat-area">
          <div className="chat-topbar">
            <div className="chat-title">Career Assistant</div>
            <div className="role-badge">{data.role}</div>
          </div>

          <div className="messages">
            {messages.map((m, i) => (
              <div key={i} className={`msg ${m.role}`}>
                <div className={`avatar ${m.role === "assistant" ? "bot" : "user"}`}>
                  {m.role === "assistant" ? "A" : "U"}
                </div>
                <div>
                  <div className={`bubble ${m.role === "assistant" ? "bot" : "user"}`}>
                    {renderMessage(m.text)}
                  </div>
                  {m.source && (
                    <div className="source-tag">
                      {m.source === "ai" ? "▲ AI RESPONSE" : m.source === "rule" ? "● INSTANT" : ""}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="msg assistant">
                <div className="avatar bot">A</div>
                <div className="bubble bot">
                  <div className="typing">
                    <div className="dot" /><div className="dot" /><div className="dot" />
                  </div>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="suggestions">
            {SUGGESTIONS.map(s => (
              <button key={s} className="sug-btn" onClick={() => send(s)}>{s}</button>
            ))}
          </div>

          <div className="input-row">
            <input
              className="chat-input"
              placeholder="Ask about your resume, score, or skills…"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && !loading && send()}
            />
            <button className="send-btn" onClick={() => send()} disabled={loading || !input.trim()}>
              Send →
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
