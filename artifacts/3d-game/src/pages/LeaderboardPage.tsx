import { getLeaderboard, formatTime } from "@/lib/trackData";
import AnimeBackground from "@/components/AnimeBackground";

interface LeaderboardPageProps {
  onBack: () => void;
}

const RED    = "#ef5350";
const CYAN   = "#00e5ff";
const GOLD   = "#ffa726";
const SILVER = "#b0bec5";
const BRONZE = "#a1887f";
const NAVY   = "#0d0d1a";
const PANEL  = "rgba(13,13,26,0.90)";
const BORDER = "rgba(239,83,80,0.22)";

const MEDALS = ["🥇", "🥈", "🥉"];
const RANK_COLORS = [GOLD, SILVER, BRONZE];

export default function LeaderboardPage({ onBack }: LeaderboardPageProps) {
  const entries = getLeaderboard();

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden"
      style={{ background: NAVY, fontFamily: "'Courier New',monospace" }}>

      {/* Anime background */}
      <AnimeBackground/>

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center gap-5 w-full max-w-lg px-4">

        {/* Header */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
          <span style={{ color: "#555", fontSize: 9, letterSpacing: "0.45em" }}>HALL OF FAME</span>
          <h2 style={{
            color: RED,
            fontSize: 42,
            fontWeight: 900,
            letterSpacing: "0.15em",
            textShadow: `0 0 24px ${RED}88, 0 0 60px ${RED}33`,
            margin: 0,
          }}>
            LEADERBOARD
          </h2>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 2 }}>
            <div style={{ flex: 1, height: 1, width: 60, background: `linear-gradient(90deg,transparent,${BORDER})` }}/>
            <div style={{ width: 6, height: 6, transform: "rotate(45deg)", background: RED, opacity: 0.7 }}/>
            <div style={{ flex: 1, height: 1, width: 60, background: `linear-gradient(90deg,${BORDER},transparent)` }}/>
          </div>
        </div>

        {/* Entries */}
        <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 6 }}>
          {entries.length === 0 ? (
            <div style={{ textAlign: "center", padding: "40px 0",
              background: PANEL, border: `1px solid ${BORDER}` }}>
              <p style={{ color: "#555", fontSize: 22, fontWeight: 700, marginBottom: 6 }}>--:--:--</p>
              <p style={{ color: "#444", fontSize: 11, letterSpacing: "0.18em" }}>NO RACES COMPLETED YET</p>
              <p style={{ color: "#333", fontSize: 10, letterSpacing: "0.15em", marginTop: 4 }}>START A RACE TO SET A TIME</p>
            </div>
          ) : (
            entries.map((entry, i) => {
              const isGold = i === 0;
              const rankColor = RANK_COLORS[i] ?? "#444";
              const timeColor = isGold ? GOLD : CYAN;
              const rowBg = isGold
                ? "linear-gradient(90deg,rgba(255,167,38,0.10),rgba(13,13,26,0.88))"
                : PANEL;
              const rowBorder = isGold
                ? `1px solid ${GOLD}44`
                : `1px solid rgba(0,229,255,0.10)`;

              return (
                <div key={i} style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  padding: "11px 16px",
                  background: rowBg,
                  border: rowBorder,
                  clipPath: "polygon(8px 0%,100% 0%,calc(100% - 8px) 100%,0% 100%)",
                }}>
                  {/* Rank / medal */}
                  <span style={{ fontSize: i < 3 ? 18 : 13, width: 28, textAlign: "center",
                    color: rankColor, fontWeight: 900 }}>
                    {i < 3 ? MEDALS[i] : `${i + 1}`}
                  </span>

                  {/* Name */}
                  <span style={{ flex: 1, color: isGold ? "#f0d090" : "#8899aa",
                    fontSize: 12, letterSpacing: "0.12em", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {entry.name.toUpperCase()}
                  </span>

                  {/* Time */}
                  <span style={{
                    color: timeColor,
                    fontSize: isGold ? 18 : 15,
                    fontWeight: 900,
                    letterSpacing: "0.06em",
                    textShadow: isGold ? `0 0 10px ${GOLD}88` : `0 0 8px ${CYAN}66`,
                  }}>
                    {formatTime(entry.time)}
                  </span>

                  {/* Date */}
                  <span style={{ color: "#333", fontSize: 9, letterSpacing: "0.12em", width: 72, textAlign: "right" }}>
                    {entry.date}
                  </span>
                </div>
              );
            })
          )}
        </div>

        {/* Back button */}
        <button
          onClick={onBack}
          style={{
            marginTop: 8,
            padding: "11px 40px",
            background: "transparent",
            color: CYAN,
            border: `1px solid rgba(0,229,255,0.35)`,
            fontFamily: "'Courier New',monospace",
            fontWeight: 700,
            fontSize: 11,
            letterSpacing: "0.25em",
            textTransform: "uppercase",
            cursor: "pointer",
            clipPath: "polygon(10px 0%,100% 0%,calc(100% - 10px) 100%,0% 100%)",
            transition: "filter .15s,transform .12s",
          }}
          className="hover:brightness-125 active:scale-95"
        >
          ← BACK TO MENU
        </button>
      </div>
    </div>
  );
}
