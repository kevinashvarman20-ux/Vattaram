import type { SpeechLanguage } from "@/types/domain";

export type SpeechErrorCode =
  | "unsupported"
  | "permission_denied"
  | "no_microphone"
  | "network_error"
  | "no_speech"
  | "aborted"
  | "recognition_failed";

export type MicPermissionState = "granted" | "denied" | "prompt" | "unknown";

export interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

export interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

export interface SpeechRecognitionResultListLike {
  length: number;
  [index: number]: SpeechRecognitionResultLike;
}

export interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultListLike;
}

export interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
  message?: string;
}

export interface SpeechRecognitionInstance extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: ((this: SpeechRecognitionInstance, ev: Event) => unknown) | null;
  onend: ((this: SpeechRecognitionInstance, ev: Event) => unknown) | null;
  onresult:
    | ((this: SpeechRecognitionInstance, ev: SpeechRecognitionEventLike) => unknown)
    | null;
  onerror:
    | ((
        this: SpeechRecognitionInstance,
        ev: SpeechRecognitionErrorEventLike,
      ) => unknown)
    | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

export interface SelectedVoiceResult {
  voice: SpeechSynthesisVoice | null;
  hasExactLanguageVoice: boolean;
  hasTamilVoice: boolean;
}

export interface WakeWordMatch {
  detected: boolean;
  matchedPhrase: string | null;
  remainingQuery: string;
}

const WAKE_WORD_PATTERNS: Array<{ phrase: string; regex: RegExp }> = [
  {
    phrase: "Hey Vattaram",
    regex: /^(?:hey|hi|ok)\s+vatt?aram(?:s)?[\s,.:!?-]*/i,
  },
  {
    phrase: "ஹே வட்டாரம்",
    regex: /^(?:ஹே|ஏய்|வணக்கம்)\s+வட்டாரம்[\s,.:!?-]*/,
  },
];

/** Locate Web Speech API constructor across standard and WebKit-prefixed browsers. */
export function getSpeechRecognitionConstructor(
  targetWindow: Window | typeof globalThis | undefined =
    typeof window !== "undefined" ? window : undefined,
): SpeechRecognitionConstructor | null {
  if (!targetWindow) return null;
  const candidate = targetWindow as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return candidate.SpeechRecognition || candidate.webkitSpeechRecognition || null;
}

/** Check if browser SpeechSynthesis playback is available. */
export function isSpeechSynthesisSupported(
  targetWindow: Window | typeof globalThis | undefined =
    typeof window !== "undefined" ? window : undefined,
): boolean {
  if (!targetWindow) return false;
  return (
    "speechSynthesis" in targetWindow &&
    typeof (targetWindow as unknown as { SpeechSynthesisUtterance?: unknown })
      .SpeechSynthesisUtterance !== "undefined"
  );
}

/** Check browser online status without throwing in non-DOM test environments. */
export function isNavigatorOnline(
  targetNavigator: Navigator | undefined =
    typeof navigator !== "undefined" ? navigator : undefined,
): boolean {
  if (!targetNavigator || typeof targetNavigator.onLine !== "boolean") {
    return true;
  }
  return targetNavigator.onLine;
}

/** Safely query browser microphone permission status where Permissions API supports it. */
export async function queryMicrophonePermission(
  targetNavigator: Navigator | undefined =
    typeof navigator !== "undefined" ? navigator : undefined,
): Promise<MicPermissionState> {
  if (!targetNavigator?.permissions?.query) {
    return "unknown";
  }
  try {
    const status = await targetNavigator.permissions.query({
      name: "microphone" as PermissionName,
    });
    if (
      status.state === "granted" ||
      status.state === "denied" ||
      status.state === "prompt"
    ) {
      return status.state;
    }
    return "unknown";
  } catch {
    return "unknown";
  }
}

/** Convert Web Speech API error strings into normalized VATTARAM error codes. */
export function mapSpeechErrorToCode(errorName: string): SpeechErrorCode {
  switch (errorName) {
    case "not-allowed":
    case "service-not-allowed":
      return "permission_denied";
    case "audio-capture":
      return "no_microphone";
    case "network":
      return "network_error";
    case "no-speech":
      return "no_speech";
    case "aborted":
      return "aborted";
    default:
      return "recognition_failed";
  }
}

/** Select the best available SpeechSynthesis voice preferring exact ta-IN / en-IN locale matches. */
export function selectPreferredVoice(
  voices: SpeechSynthesisVoice[],
  targetLang: SpeechLanguage,
): SelectedVoiceResult {
  const normalizedTarget = targetLang.toLowerCase();
  const langPrefix = normalizedTarget.split("-")[0];

  const hasTamilVoice = voices.some((v) =>
    v.lang.toLowerCase().startsWith("ta"),
  );

  const exactMatch =
    voices.find((v) => v.lang.toLowerCase() === normalizedTarget) || null;
  if (exactMatch) {
    return {
      voice: exactMatch,
      hasExactLanguageVoice: true,
      hasTamilVoice,
    };
  }

  const prefixMatch =
    voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix)) || null;
  if (prefixMatch) {
    return {
      voice: prefixMatch,
      hasExactLanguageVoice: true,
      hasTamilVoice,
    };
  }

  return {
    voice: null,
    hasExactLanguageVoice: false,
    hasTamilVoice,
  };
}

/** Detect an explicit 'Hey Vattaram' wake phrase at the start of an active-session transcript. */
export function detectWakeWordPhrase(transcript: string): WakeWordMatch {
  const clean = transcript.normalize("NFC").trim();
  if (!clean) {
    return { detected: false, matchedPhrase: null, remainingQuery: "" };
  }

  for (const pattern of WAKE_WORD_PATTERNS) {
    const match = clean.match(pattern.regex);
    if (match) {
      const remaining = clean.slice(match[0].length).trim();
      return {
        detected: true,
        matchedPhrase: pattern.phrase,
        remainingQuery: remaining,
      };
    }
  }

  return { detected: false, matchedPhrase: null, remainingQuery: clean };
}
