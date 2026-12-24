import { useEffect, useRef, useState } from "react";
import { Button, Panel, SectionHead } from "@/components/vx/ui";
import { IconCheck, IconKeyboard, IconPhone, IconRestart, IconSoundOff, IconSoundOn } from "@/lib/icons";
import { toast } from "@/lib/toast";
import {
  DEFAULT_KEYS,
  loadSettings,
  prettyKeyLabel,
  rebindKey,
  resetKeys,
  updateSettings,
  type ControlAction,
  type GameSettings,
} from "@/lib/settings";
import { audioManager } from "@/lib/audioManager";

const ACTION_LABELS: Record<ControlAction, string> = {
  left: "Steer left",
  right: "Steer right",
  forward: "Accelerate",
  back: "Brake",
  boost: "Nitrous boost",
};

const ACTION_ORDER: ControlAction[] = ["left", "right", "forward", "back", "boost"];

const PLATFORMS = [
  { id: "desktop" as const, label: "Desktop", Icon: IconKeyboard, desc: "Keyboard controls" },
  { id: "mobile" as const, label: "Mobile", Icon: IconPhone, desc: "On-screen touch buttons" },
];

export default function SettingsPage() {
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [listening, setListening] = useState<ControlAction | null>(null);
  const listeningRef = useRef<ControlAction | null>(null);
  listeningRef.current = listening;

  // Capture key for rebinding
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const action = listeningRef.current;
      if (!action) return;
      e.preventDefault();
      e.stopPropagation();

      if (e.code === "Escape") {
        setListening(null);
        return;
      }

      const newCode = e.code;
      // duplicate check
      const dup = (Object.entries(settings.keys) as Array<[ControlAction, string]>).find(
        ([a, k]) => a !== action && k === newCode,
      );
      if (dup) {
        toast.warning("Key already in use", `${prettyKeyLabel(newCode)} is set to ${ACTION_LABELS[dup[0]].toLowerCase()}.`);
        setListening(null);
        return;
      }

      setSettings(rebindKey(action, newCode));
      setListening(null);
    };
    window.addEventListener("keydown", handler, true);
    return () => window.removeEventListener("keydown", handler, true);
  }, [settings.keys]);

  const toggleMute = () => {
    const next = updateSettings({ muted: !settings.muted });
    audioManager.setMuted(next.muted);
    setSettings(next);
  };

  const handleReset = () => {
    setSettings(resetKeys());
    toast.info("Controls reset to default");
  };

  return (
    <div className="vx-page mx-auto grid max-w-[1080px] content-start gap-x-8 gap-y-7 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div className="flex flex-col gap-7">
        <section className="flex flex-col gap-3">
          <SectionHead title="Sound" />
          <Panel className="flex items-center justify-between gap-4 p-4">
            <div>
              <p className="text-[17px] font-bold">{settings.muted ? "Audio is muted" : "Audio is on"}</p>
              <p className="text-[15px] text-ink-2">Engine, boost and music.</p>
            </div>
            <Button
              onClick={toggleMute}
              aria-pressed={!settings.muted}
              className="min-w-[126px]"
              data-testid="button-toggle-sound"
            >
              {settings.muted ? <IconSoundOff size={19} color="var(--vx-ink-3)" /> : <IconSoundOn size={19} color="var(--vx-cyan)" />}
              {settings.muted ? "Unmute" : "Mute"}
            </Button>
          </Panel>
          <Panel className="p-4">
            <label className="flex flex-col gap-2">
              <span className="flex justify-between text-[17px] font-bold">
                Music volume
                <span className="vx-num text-cy">{Math.round(settings.musicVolume * 100)}%</span>
              </span>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={Math.round(settings.musicVolume * 100)}
                onChange={(e) => setSettings(updateSettings({ musicVolume: Number(e.target.value) / 100 }))}
                className="h-8 w-full"
                style={{ accentColor: "var(--vx-cyan)" }}
                data-testid="slider-music-volume"
              />
            </label>
          </Panel>
        </section>

        <section className="flex flex-col gap-3">
          <SectionHead title="Platform" />
          <div className="grid grid-cols-2 gap-3">
            {PLATFORMS.map(({ id, label, Icon, desc }) => {
              const active = settings.platform === id;
              return (
                <button
                  key={id}
                  type="button"
                  className="vx-panel flex flex-col items-start gap-1 p-4"
                  data-selected={active}
                  aria-pressed={active}
                  data-testid={`button-platform-${id}`}
                  onClick={() => setSettings(updateSettings({ platform: id }))}
                >
                  <span className="mb-2 flex w-full items-start justify-between">
                    <Icon size={30} color={active ? "var(--vx-cyan)" : "var(--vx-ink-2)"} strokeWidth={1.5} />
                    {active && <IconCheck size={18} color="var(--vx-cyan)" strokeWidth={2.4} />}
                  </span>
                  <span className="text-[17px] font-bold">{label}</span>
                  <span className="text-[15px] leading-snug text-ink-2">{desc}</span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      <section className="flex flex-col gap-3">
        <SectionHead
          title="Controls"
          action={
            <Button size="sm" variant="ghost" onClick={handleReset} data-testid="button-reset-controls">
              <IconRestart size={15} />
              Reset to default
            </Button>
          }
        />
        <Panel>
          {ACTION_ORDER.map((action) => {
            const isListening = listening === action;
            const cur = settings.keys[action];
            const isDefault = cur === DEFAULT_KEYS[action];
            return (
              <div key={action} className="flex items-center justify-between gap-4 border-line/60 px-4 py-3 [&+&]:border-t">
                <div>
                  <p className="text-[17px] font-bold leading-tight">{ACTION_LABELS[action]}</p>
                  {!isDefault && <p className="text-[14px] text-ink-2">Default: {prettyKeyLabel(DEFAULT_KEYS[action])}</p>}
                </div>
                <Button
                  size="sm"
                  variant={isListening ? "listening" : "secondary"}
                  className="min-w-[142px] !min-h-10"
                  aria-label={`${ACTION_LABELS[action]}: ${isListening ? "press a key" : prettyKeyLabel(cur)}`}
                  data-testid={`button-bind-${action}`}
                  onClick={() => setListening(action)}
                >
                  {isListening ? "Press a key" : prettyKeyLabel(cur)}
                </Button>
              </div>
            );
          })}
        </Panel>
        <p className="text-[15px] text-ink-2">Select a key, then press the new one. Esc cancels.</p>
      </section>
    </div>
  );
}
