import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { SpeechLanguage } from "@/types/domain";
import {
  getSpeechRecognitionConstructor,
  isNavigatorOnline,
  mapSpeechErrorToCode,
  queryMicrophonePermission,
  type MicPermissionState,
  type SpeechErrorCode,
  type SpeechRecognitionErrorEventLike,
  type SpeechRecognitionEventLike,
  type SpeechRecognitionInstance,
} from "@/utils/voiceSupport";

export interface StartSpeechRecognitionOptions {
  lang: SpeechLanguage;
  continuous?: boolean;
  onInterim?: (text: string) => void;
  onFinal?: (text: string) => void;
  onError?: (code: SpeechErrorCode) => void;
  onEnd?: () => void;
}

/**
 * React hook wrapping Web Speech API recognition (`ta-IN` / `en-IN`).
 * Never records or stores raw audio streams; outputs browser transcripts only.
 */
export function useSpeechRecognition() {
  const [isSupported] = useState<boolean>(
    () => getSpeechRecognitionConstructor() !== null,
  );
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [finalTranscript, setFinalTranscript] = useState("");
  const [errorCode, setErrorCode] = useState<SpeechErrorCode | null>(null);
  const [permissionState, setPermissionState] =
    useState<MicPermissionState>("unknown");

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const deliberateStopRef = useRef(false);

  const cleanupInstance = useCallback((abort = true) => {
    const current = recognitionRef.current;
    if (!current) return;
    current.onstart = null;
    current.onresult = null;
    current.onerror = null;
    current.onend = null;
    try {
      if (abort) {
        current.abort();
      } else {
        current.stop();
      }
    } catch {
      // Ignore browser state errors when stopping an already closed session.
    }
    recognitionRef.current = null;
    setIsListening(false);
  }, []);

  useEffect(() => {
    let active = true;
    void queryMicrophonePermission().then((state) => {
      if (active) setPermissionState(state);
    });
    return () => {
      active = false;
      deliberateStopRef.current = true;
      cleanupInstance(true);
    };
  }, [cleanupInstance]);

  const stopListening = useCallback(() => {
    deliberateStopRef.current = true;
    const current = recognitionRef.current;
    if (!current) {
      setIsListening(false);
      return;
    }
    try {
      current.stop();
    } catch {
      cleanupInstance(true);
    }
  }, [cleanupInstance]);

  const abortListening = useCallback(() => {
    deliberateStopRef.current = true;
    cleanupInstance(true);
    setInterimTranscript("");
  }, [cleanupInstance]);

  const clearError = useCallback(() => {
    setErrorCode(null);
  }, []);

  const startListening = useCallback(
    async ({
      lang,
      continuous = false,
      onInterim,
      onFinal,
      onError,
      onEnd,
    }: StartSpeechRecognitionOptions): Promise<boolean> => {
      cleanupInstance(true);
      deliberateStopRef.current = false;
      setErrorCode(null);
      setInterimTranscript("");

      const RecognitionCtor = getSpeechRecognitionConstructor();
      if (!RecognitionCtor) {
        setErrorCode("unsupported");
        onError?.("unsupported");
        return false;
      }

      if (!isNavigatorOnline()) {
        setErrorCode("network_error");
        onError?.("network_error");
        return false;
      }

      const perm = await queryMicrophonePermission();
      setPermissionState(perm);
      if (perm === "denied") {
        setErrorCode("permission_denied");
        onError?.("permission_denied");
        return false;
      }

      const recognition = new RecognitionCtor();
      recognition.lang = lang;
      recognition.continuous = continuous;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognitionRef.current = recognition;

      let committedText = "";

      recognition.onstart = () => {
        setIsListening(true);
        setPermissionState("granted");
      };

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let liveInterim = "";
        let latestFinal = "";

        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          const text = result[0]?.transcript ?? "";
          if (result.isFinal) {
            latestFinal += `${text} `;
          } else {
            liveInterim += `${text} `;
          }
        }

        const cleanInterim = liveInterim.trim();
        setInterimTranscript(cleanInterim);
        if (cleanInterim) {
          onInterim?.(cleanInterim);
        }

        const cleanFinalChunk = latestFinal.trim();
        if (cleanFinalChunk) {
          committedText = cleanFinalChunk;
          setFinalTranscript(cleanFinalChunk);
          setInterimTranscript("");
          onFinal?.(cleanFinalChunk);
        }
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        const mapped = mapSpeechErrorToCode(event.error);
        if (mapped === "aborted" && deliberateStopRef.current) {
          setIsListening(false);
          return;
        }
        if (mapped === "permission_denied") {
          setPermissionState("denied");
        }
        setErrorCode(mapped);
        setIsListening(false);
        onError?.(mapped);
      };

      recognition.onend = () => {
        recognitionRef.current = null;
        setIsListening(false);
        onEnd?.();
        void committedText;
      };

      try {
        recognition.start();
        setIsListening(true);
        return true;
      } catch {
        cleanupInstance(true);
        setErrorCode("recognition_failed");
        onError?.("recognition_failed");
        return false;
      }
    },
    [cleanupInstance],
  );

  return useMemo(
    () => ({
      isSupported,
      isListening,
      interimTranscript,
      finalTranscript,
      errorCode,
      permissionState,
      startListening,
      stopListening,
      abortListening,
      clearError,
    }),
    [
      isSupported,
      isListening,
      interimTranscript,
      finalTranscript,
      errorCode,
      permissionState,
      startListening,
      stopListening,
      abortListening,
      clearError,
    ],
  );
}
