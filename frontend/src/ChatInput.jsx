import { useState } from "react";
import { extractTrip, planTrip } from "./api.js";

const wrap = { display: "flex", flexDirection: "column", gap: 8, maxWidth: 560 };
const textareaStyle = {
  width: "100%",
  minHeight: 160,
  boxSizing: "border-box",
  fontFamily: "inherit",
  fontSize: 14,
};
const btnStyle = { alignSelf: "flex-start", padding: "8px 14px", cursor: "pointer" };
const muted = { fontSize: 13, color: "#444" };
const errStyle = { fontSize: 13, color: "#a30" };

export default function ChatInput({ onPlanReady }) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(null);
  const [error, setError] = useState(null);

  async function handleBuild() {
    setError(null);
    const messages = text
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    if (messages.length === 0) {
      setError("Paste at least one line of chat.");
      return;
    }

    try {
      setLoading("extract");
      const tripContext = await extractTrip(messages);
      setLoading("route");
      const tripPlan = await planTrip(tripContext);
      onPlanReady?.(tripPlan);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(null);
    }
  }

  return (
    <div style={wrap}>
      <textarea
        style={textareaStyle}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste group chat, one message per line…"
        disabled={loading !== null}
        aria-label="Group chat conversation"
      />
      <button
        type="button"
        style={btnStyle}
        onClick={handleBuild}
        disabled={loading !== null}
      >
        Build Plan
      </button>
      {loading === "extract" && <p style={muted}>Extracting intent…</p>}
      {loading === "route" && <p style={muted}>Routing…</p>}
      {error && <p style={errStyle}>{error}</p>}
    </div>
  );
}
