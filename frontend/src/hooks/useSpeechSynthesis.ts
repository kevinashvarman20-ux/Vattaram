import { useCallback, useEffect, useMemo, useState } from "react";

import type { SpeechLanguage } from "@/types/domain";
import {
  isSpeechSynthesisSupported,
  selectPreferredVoice,
} from "@/utils/voiceSupport";

export type TTSPlaybackStatus = "idle" | "speaking" | "paused" | "error";

function readVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechSynthesisSupported()) return [];
  try {
    return window.speechSynthesis.getVoices();
  } catch {
    return [];
  }
}

/**
 * React hook for accessible browser SpeechSynthesis output with Tamil voice preference
 * and full play, pause, resume, and stop controls.
 */
export function useSpeechSynthesis(preferredLanguage: SpeechLanguage) {
  const [isSupported] = useState<boolean>(() => isSpeechSynthesisSupported());
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() =>
    readVoices(),
  );
  const [status, setStatus] = useState<TTSPlaybackStatus>("idle");

  useEffect(() => {
    if (!isSupported) return;
    const synth = window.speechSynthesis;

    const handleVoicesChanged = () => {
      setVoices(readVoices());
    };

    if (typeof synth.addEventListener === "function") {
      synth.addEventListener("voiceschanged", handleVoicesChanged);
    }

    return () => {
      if (typeof synth.removeEventListener === "function") {
        synth.removeEventListener("voiceschanged", handleVoicesChanged);
      }
      synth.cancel();
    };
  }, [isSupported]);

  const voiceSelection = useMemo(
    () => selectPreferredVoice(voices, preferredLanguage),
    [voices, preferredLanguage],
  );

  const stop = useCallback(() => {
    if (isSupported) {
      window.speechSynthesis.cancel();
    }
    setStatus("idle");
  }, [isSupported]);

  const pause = useCallback(() => {
    if (!isSupported || status !== "speaking") return;
    window.speechSynthesis.pause();
    setStatus("paused");
  }, [isSupported, status]);

  const resume = useCallback(() => {
    if (!isSupported || status !== "paused") return;
    window.speechSynthesis.resume();
    setStatus("speaking");
  }, [isSupported, status]);

  const speak = useCallback(
    (text: string, langOverride?: SpeechLanguage): boolean => {
      if (!isSupported || !text.trim()) {
        return false;
      }
      const targetLang = langOverride || preferredLanguage;
      const latestVoices = readVoices();
      if (latestVoices.length > 0 && latestVoices.length !== voices.length) {
        setVoices(latestVoices);
      }

      const selection = selectPreferredVoice(
        latestVoices.length > 0 ? latestVoices : voices,
        targetLang,
      );

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = targetLang;
      if (selection.voice) {
        utterance.voice = selection.voice;
      }
      utterance.onstart = () => setStatus("speaking");
      utterance.onpause = () => setStatus("paused");
      utterance.onresume = () => setStatus("speaking");
      utterance.onend = () => setStatus("idle");
      utterance.onerror = () => setStatus("error");

      try {
        window.speechSynthesis.speak(utterance);
        setStatus("speaking");
        return true;
      } catch {
        setStatus("error");
        return false;
      }
    },
    [isSupported, preferredLanguage, voices],
  );

  return useMemo(
    () => ({
      isSupported,
      voices,
      status,
      hasTamilVoice: voiceSelection.hasTamilVoice,
      hasExactLanguageVoice: voiceSelection.hasExactLanguageVoice,
      selectedVoiceName: voiceSelection.voice?.name ?? null,
      speak,
      pause,
      resume,
      stop,
    }),
    [
      isSupported,
      voices,
      status,
      voiceSelection.hasTamilVoice,
      voiceSelection.hasExactLanguageVoice,
      voiceSelection.voice?.name,
      speak,
      pause,
      resume,
      stop,
    ],
  );
}
