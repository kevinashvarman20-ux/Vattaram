import { motion } from "framer-motion";
import { AlertTriangle, Mic, Square, Volume2 } from "lucide-react";

import { cn } from "@/utils/cn";

export type VoiceUIState =
  | "idle"
  | "listening"
  | "processing"
  | "responding"
  | "error";

interface VoiceOrbProps {
  state: VoiceUIState;
  onActivate: () => void;
  ariaLabel: string;
  disabled?: boolean;
}

/**
 * Primary voice-first interactive microphone button with subtle acoustic waveform
 * visualization for the Farmer Voice Assistant.
 */
export function VoiceOrb({
  state,
  onActivate,
  ariaLabel,
  disabled = false,
}: VoiceOrbProps) {
  const isAnimated = state === "listening" || state === "responding";

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative flex items-center justify-center">
        {isAnimated && (
          <motion.span
            aria-hidden="true"
            initial={{ scale: 0.95, opacity: 0.45 }}
            animate={{ scale: 1.32, opacity: 0 }}
            transition={{
              duration: 1.4,
              repeat: Infinity,
              ease: "easeOut",
            }}
            className="absolute h-24 w-24 rounded-full bg-primary/25"
          />
        )}

        <button
          type="button"
          onClick={onActivate}
          disabled={disabled}
          aria-label={ariaLabel}
          aria-pressed={state === "listening"}
          className={cn(
            "relative flex h-24 w-24 min-h-[96px] min-w-[96px] items-center justify-center rounded-full shadow-sm transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-60",
            state === "error"
              ? "bg-destructive text-destructive-foreground"
              : state === "listening"
                ? "bg-primary text-primary-foreground scale-105"
                : "bg-primary text-primary-foreground hover:bg-primary/90",
          )}
        >
          {state === "listening" ? (
            <Square className="h-7 w-7 fill-current" aria-hidden="true" />
          ) : state === "responding" ? (
            <Volume2 className="h-9 w-9" aria-hidden="true" />
          ) : state === "error" ? (
            <AlertTriangle className="h-9 w-9" aria-hidden="true" />
          ) : (
            <Mic className="h-9 w-9" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Subtle acoustic bars */}
      <div
        className="flex h-7 items-center justify-center gap-1.5"
        aria-hidden="true"
      >
        {[0.45, 0.8, 1, 0.7, 0.5, 0.9, 0.6].map((amp, idx) => (
          <motion.span
            key={idx}
            animate={
              isAnimated
                ? { height: [`${amp * 10}px`, `${amp * 26}px`, `${amp * 10}px`] }
                : state === "processing"
                  ? { height: ["8px", "14px", "8px"] }
                  : { height: "6px" }
            }
            transition={{
              duration: 0.75,
              repeat: isAnimated || state === "processing" ? Infinity : 0,
              delay: idx * 0.08,
            }}
            className={cn(
              "w-1.5 rounded-full transition-colors",
              state === "error"
                ? "bg-destructive/50"
                : isAnimated || state === "processing"
                  ? "bg-primary"
                  : "bg-border",
            )}
          />
        ))}
      </div>
    </div>
  );
}
