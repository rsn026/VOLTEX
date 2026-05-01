import { getLeaderboard, formatTime } from "@/lib/trackData";

interface LeaderboardPageProps {
  onBack: () => void;
}

export default function LeaderboardPage({ onBack }: LeaderboardPageProps) {
  const entries = getLeaderboard();

  const medalColors = ["hsl(45 100% 55%)", "hsl(220 15% 75%)", "hsl(25 80% 55%)"];
  const medalLabels = ["1ST", "2ND", "3RD"];

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden bg-background">
      {/* Grid background */}
      <div
        className="absolute inset-0 opacity-10"
        style={{
          backgroundImage:
            "linear-gradient(hsl(185 90% 55% / 0.4) 1px, transparent 1px), linear-gradient(90deg, hsl(185 90% 55% / 0.4) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />

      <div className="relative z-10 flex flex-col items-center gap-6 w-full max-w-lg px-4">
        {/* Header */}
        <p className="text-xs font-mono tracking-[0.4em] uppercase" style={{ color: "hsl(185 90% 55%)" }}>
          Hall of Fame
        </p>
        <h2
          className="text-5xl font-black font-mono tracking-wider"
          style={{
            color: "hsl(185 90% 55%)",
            textShadow: "0 0 20px hsl(185 90% 55%)",
          }}
        >
          LEADERBOARD
        </h2>

        <div className="flex items-center gap-4 w-full">
          <div className="flex-1 h-px" style={{ background: "hsl(185 90% 55% / 0.3)" }} />
          <div className="w-2 h-2 rotate-45" style={{ background: "hsl(185 90% 55%)" }} />
          <div className="flex-1 h-px" style={{ background: "hsl(185 90% 55% / 0.3)" }} />
        </div>

        {/* Leaderboard entries */}
        <div className="w-full space-y-2">
          {entries.length === 0 ? (
            <div
              className="text-center py-12 font-mono"
              style={{ color: "hsl(220 15% 40%)" }}
            >
              <p className="text-2xl mb-2">--:--:--</p>
              <p className="text-sm">No races completed yet.</p>
              <p className="text-sm">Start a race to set a time!</p>
            </div>
          ) : (
            entries.map((entry, i) => (
              <div
                key={i}
                className="flex items-center gap-4 px-4 py-3 font-mono"
                style={{
                  background: i === 0
                    ? "linear-gradient(90deg, hsl(45 100% 55% / 0.15), transparent)"
                    : "hsl(234 25% 10%)",
                  border: `1px solid ${i === 0 ? "hsl(45 100% 55% / 0.4)" : "hsl(230 25% 18%)"}`,
                  clipPath: "polygon(8px 0%, 100% 0%, calc(100% - 8px) 100%, 0% 100%)",
                }}
              >
                <span
                  className="text-xs font-bold w-8 text-center"
                  style={{ color: medalColors[i] || "hsl(220 15% 50%)" }}
                >
                  {i < 3 ? medalLabels[i] : `${i + 1}`}
                </span>

                <span
                  className="flex-1 text-sm truncate"
                  style={{ color: "hsl(210 20% 80%)" }}
                >
                  {entry.name}
                </span>

                <span
                  className="text-lg font-bold tabular-nums"
                  style={{
                    color: i === 0 ? "hsl(45 100% 55%)" : "hsl(185 90% 55%)",
                    textShadow: i === 0 ? "0 0 8px hsl(45 100% 55%)" : undefined,
                  }}
                >
                  {formatTime(entry.time)}
                </span>

                <span className="text-xs w-20 text-right" style={{ color: "hsl(220 15% 35%)" }}>
                  {entry.date}
                </span>
              </div>
            ))
          )}
        </div>

        {/* Back button */}
        <button
          onClick={onBack}
          className="mt-4 px-10 py-3 font-mono font-bold text-base tracking-widest uppercase transition-all duration-200 hover:scale-105 active:scale-95"
          style={{
            background: "transparent",
            color: "hsl(185 90% 55%)",
            border: "1px solid hsl(185 90% 55% / 0.5)",
            clipPath: "polygon(10px 0%, 100% 0%, calc(100% - 10px) 100%, 0% 100%)",
          }}
        >
          BACK TO MENU
        </button>
      </div>
    </div>
  );
}
