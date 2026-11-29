import { useCallback, useEffect, useRef, useState } from "react";

import type { SpeechLanguage } from "@/types/domain";
import {
  detectWakeWordPhrase,
  getSpeechRecognitionConstructor,
  isNavigatorOnline,
  mapSpeechErrorToCode,
  queryMicrophonePermission,
  type SpeechErrorCode,
  type SpeechRecognitionErrorEventLike,
  type SpeechRecognitionEventLike,
  type SpeechRecognitionInstance,
} from "@/utils/voiceSupport";

interface UseWakeWordSessionOptions {
  language: SpeechLanguage;
  paused: boolean;
  onWakeWordDetected: (trailingQuery: string) => void;
}

/**
 * Explicit opt-in foreground-only 'Hey Vattaram' active-tab wake phrase listener.
 * Stops automatically when the tab is hidden or during playback/API requests, and
 * never claims background or closed-tab listening capabilities.
 */
export function useWakeWordSession({
  language,
  paused,
  onWakeWordDetected,
}: UseWakeWordSessionOptions) {
  const [isSupported] = useState<boolean>(
    () => getSpeechRecognitionConstructor() !== null,
  );
  const [isEnabled, setIsEnabled] = useState(false);
  const [isListeningForWakeWord, setIsListeningForWakeWord] = useState(false);
  const [wakeErrorCode, setWakeErrorCode] = useState<SpeechErrorCode | null>(
    null,
  );
  const [lastDetectedPhrase, setLastDetectedPhrase] = useState<string | null>(
    null,
  );

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const enabledRef = useRef(false);
  const pausedRef = useRef(paused);
  const onWakeWordDetectedRef = useRef(onWakeWordDetected);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    onWakeWordDetectedRef.current = onWakeWordDetected;
  }, [onWakeWordDetected]);

  const stopListener = useCallback(() => {
    const current = recognitionRef.current;
    if (current) {
      current.onstart = null;
      current.onresult = null;
      current.onerror = null;
      current.onend = null;
      try {
        current.abort();
      } catch {
        // Ignore stop errors on closed recognition sessions.
      }
      recognitionRef.current = null;
    }
    void Promise.resolve().then(() => {
      setIsListeningForWakeWord(false);
    });
  }, []);

  const startListener = useCallback(() => {
    if (!enabledRef.current || pausedRef.current) return;
    if (
      typeof document !== "undefined" &&
      document.visibilityState === "hidden"
    ) {
      return;
    }
    if (!isNavigatorOnline()) {
      setWakeErrorCode("network_error");
      setIsEnabled(false);
      enabledRef.current = false;
      return;
    }

    const RecognitionCtor = getSpeechRecognitionConstructor();
    if (!RecognitionCtor) {
      setWakeErrorCode("unsupported");
      setIsEnabled(false);
      enabledRef.current = false;
      return;
    }

    stopListener();
    const recognition = new RecognitionCtor();
    recognition.lang = language;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognitionRef.current = recognition;

    recognition.onstart = () => {
      setIsListeningForWakeWord(true);
      setWakeErrorCode(null);
    };

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const text = result[0]?.transcript ?? "";
        const match = detectWakeWordPhrase(text);
        if (match.detected && (result.isFinal || match.remainingQuery.length > 0)) {
          setLastDetectedPhrase(match.matchedPhrase);
          stopListener();
          onWakeWordDetectedRef.current(match.remainingQuery);
          return;
        }
        if (match.detected && !result.isFinal) {
          setLastDetectedPhrase(match.matchedPhrase);
        }
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      const code = mapSpeechErrorToCode(event.error);
      if (code === "permission_denied" || code === "no_microphone") {
        enabledRef.current = false;
        setIsEnabled(false);
        setWakeErrorCode(code);
        stopListener();
      } else if (code !== "aborted" && code !== "no_speech") {
        setWakeErrorCode(code);
      }
      setIsListeningForWakeWord(false);
    };

    recognition.onend = () => {
      recognitionRef.current = null;
      setIsListeningForWakeWord(false);
    };

    try {
      recognition.start();
    } catch {
      setWakeErrorCode("recognition_failed");
      setIsListeningForWakeWord(false);
    }
  }, [language, stopListener]);

  useEffect(() => {
    if (!isEnabled || paused) {
      stopListener();
      return;
    }
    const timer = window.setTimeout(() => {
      startListener();
    }, 50);
    return () => {
      window.clearTimeout(timer);
      stopListener();
    };
  }, [isEnabled, paused, startListener, stopListener]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === "hidden") {
        stopListener();
      } else if (enabledRef.current && !pausedRef.current) {
        startListener();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [startListener, stopListener]);

  useEffect(() => {
    return () => {
      enabledRef.current = false;
      stopListener();
    };
  }, [stopListener]);

  const disableWakeWord = useCallback(() => {
    enabledRef.current = false;
    setIsEnabled(false);
    stopListener();
  }, [stopListener]);

  const enableWakeWord = useCallback(async (): Promise<boolean> => {
    setWakeErrorCode(null);
    if (!isSupported) {
      setWakeErrorCode("unsupported");
      return false;
    }
    if (!isNavigatorOnline()) {
      setWakeErrorCode("network_error");
      return false;
    }
    const perm = await queryMicrophonePermission();
    if (perm === "denied") {
      setWakeErrorCode("permission_denied");
      return false;
    }

    // Explicitly verify microphone access with immediate track release (zero audio retained).
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
      } catch {
        setWakeErrorCode("permission_denied");
        return false;
      }
    }

    enabledRef.current = true;
    setIsEnabled(true);
    return true;
  }, [isSupported]);

  return {
    isSupported,
    isEnabled,
    isListeningForWakeWord,
    wakeErrorCode,
    lastDetectedPhrase,
    enableWakeWord,
    disableWakeWord,
  };
}
