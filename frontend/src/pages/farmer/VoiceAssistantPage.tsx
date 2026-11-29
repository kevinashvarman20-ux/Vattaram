import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Info,
  Loader2,
  MapPin,
  MicOff,
  Pause,
  Play,
  PlusCircle,
  RotateCcw,
  Send,
  ShieldAlert,
  Square,
  Volume2,
  Waves,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { toast } from "sonner";

import { DemoBanner } from "@/components/common/DemoBanner";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { VoiceOrb, type VoiceUIState } from "@/components/voice/VoiceOrb";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useAppSettings } from "@/contexts/AppSettingsContext";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import { useSpeechSynthesis } from "@/hooks/useSpeechSynthesis";
import { useWakeWordSession } from "@/hooks/useWakeWordSession";
import {
  type ApiAssistantChatResponse,
  type ApiMatchStatus,
  vattaramApi,
} from "@/services/vattaramApi";
import type { SpeechLanguage, VerificationStatus } from "@/types/domain";
import { cn } from "@/utils/cn";
import type { SpeechErrorCode } from "@/utils/voiceSupport";

function toVerificationBadgeStatus(status: ApiMatchStatus): VerificationStatus {
  if (status === "verified") return "verified";
  if (status === "ambiguous") return "clarification_required";
  return "pending";
}

interface ActiveTurn {
  id: string;
  sender: "farmer" | "assistant";
  text: string;
  language: SpeechLanguage;
  matchStatus?: ApiMatchStatus;
  productLabel?: string;
}

export function VoiceAssistantPage() {
  const { t } = useTranslation(["farmer", "common"]);
  const {
    uiLanguage,
    speechLanguage,
    setSpeechLanguage,
    selectedDistrictId,
    setSelectedDistrictId,
    districts,
    consentToStore,
    autoPlaySpeech,
    setAutoPlaySpeech,
    isLiveBackend,
    isAuthenticated,
    refreshLiveData,
  } = useAppSettings();

  const [voiceState, setVoiceState] = useState<VoiceUIState>("idle");
  const [transcript, setTranscript] = useState(
    "மல்லாட்டை பயிருக்கு எப்போது தண்ணீர் விடலாம்?",
  );
  const [responseText, setResponseText] = useState(
    "நீங்கள் குறிப்பிட்ட 'மல்லாட்டை' என்பது வேர்க்கடலை (Groundnut) பயிரைக் குறிக்கிறது. பூக்கும் மற்றும் விழுது மண்ணில் இறங்கும் பருவத்தில் நீர் தேங்காமல் சீரான ஈரப்பதத்தைப் பராமரிக்கவும்.",
  );
  const [textInput, setTextInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [lastFailedQuery, setLastFailedQuery] = useState<string | null>(null);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [chatResult, setChatResult] = useState<ApiAssistantChatResponse | null>(
    null,
  );
  const [turns, setTurns] = useState<ActiveTurn[]>([]);
  const [speechErrorCode, setSpeechErrorCode] =
    useState<SpeechErrorCode | null>(null);

  const timersRef = useRef<number[]>([]);
  const textInputRef = useRef<HTMLInputElement | null>(null);
  const interimLatestRef = useRef<string>("");

  const stt = useSpeechRecognition();
  const tts = useSpeechSynthesis(speechLanguage);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
    };
  }, [clearTimers]);

  const appendConversationPair = useCallback(
    (
      farmerQuery: string,
      assistantReply: string,
      lang: SpeechLanguage,
      matchStatus?: ApiMatchStatus,
      productLabel?: string,
    ) => {
      const stamp = Date.now();
      setTurns((prev) => [
        ...prev,
        {
          id: `turn-f-${stamp}`,
          sender: "farmer",
          text: farmerQuery,
          language: lang,
        },
        {
          id: `turn-a-${stamp + 1}`,
          sender: "assistant",
          text: assistantReply,
          language: lang,
          matchStatus,
          productLabel,
        },
      ]);
    },
    [],
  );

  const maybeSpeakReply = useCallback(
    (replyText: string, lang: SpeechLanguage) => {
      if (!autoPlaySpeech || !tts.isSupported) return;
      tts.speak(replyText, lang);
    },
    [autoPlaySpeech, tts],
  );

  const runDemoTurn = useCallback(
    (queryText: string) => {
      clearTimers();
      setTranscript(queryText);
      setSpeechErrorCode(null);
      setLastFailedQuery(null);
      setVoiceState("processing");

      const t1 = window.setTimeout(() => {
        const lower = queryText.toLowerCase();
        const isGroundnutQuery =
          queryText.includes("மணிலா") ||
          queryText.includes("கச்சான்") ||
          queryText.includes("மல்லாட்டை") ||
          lower.includes("groundnut");

        const reply = isGroundnutQuery
          ? speechLanguage === "en-IN"
            ? `Your question ('${queryText}') matches Groundnut (வேர்க்கடலை). Maintain even soil moisture during flowering and pegging stages without waterlogging. Specific district links remain unverified until reviewed.`
            : `உங்கள் கேள்வி ('${queryText}') வேர்க்கடலை (Groundnut) பயிருடன் பொருந்துகிறது. பூக்கும் மற்றும் விழுது இறங்கும் பருவத்தில் நீர் தேங்காமல் சீரான ஈரப்பதத்தைப் பராமரிக்கவும். குறிப்பிட்ட மாவட்டப் பயன்பாடு வல்லுநர் சரிபார்ப்பிற்குப் பிறகே உறுதி செய்யப்படும்.`
          : speechLanguage === "en-IN"
            ? `Received '${queryText}'. Sign in or connect the live backend server to search verified Tamil Nadu agricultural guides and regional names.`
            : `உங்கள் கேள்வி ('${queryText}') பெறப்பட்டது. நேரடி பின்னணிச் சேவையகம் இணைக்கப்படும்போது சரிபார்க்கப்பட்ட வேளாண் தகவல்கள் வழங்கப்படும்.`;

        setResponseText(reply);
        appendConversationPair(
          queryText,
          reply,
          speechLanguage,
          isGroundnutQuery ? "pending_verification" : undefined,
          isGroundnutQuery ? "வேர்க்கடலை · Groundnut" : undefined,
        );
        setVoiceState("responding");
        maybeSpeakReply(reply, speechLanguage);

        const t2 = window.setTimeout(() => {
          setVoiceState("idle");
        }, 1800);
        timersRef.current.push(t2);
      }, 650);

      timersRef.current.push(t1);
    },
    [appendConversationPair, clearTimers, maybeSpeakReply, speechLanguage],
  );

  const askAssistant = useCallback(
    async (queryText: string) => {
      const clean = queryText.trim();
      if (!clean) return;

      clearTimers();
      setTranscript(clean);
      setApiError(null);
      setLastFailedQuery(null);
      setSpeechErrorCode(null);

      if (!isLiveBackend) {
        runDemoTurn(clean);
        return;
      }

      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        setVoiceState("error");
        setLastFailedQuery(clean);
        setApiError(t("farmer:voice.networkErrorBody"));
        return;
      }

      setIsSubmitting(true);
      setVoiceState("processing");
      try {
        const response = await vattaramApi.chatAssistant({
          query: clean,
          district_id: selectedDistrictId || null,
          response_language: speechLanguage === "en-IN" ? "en" : "ta",
          session_id: isAuthenticated && consentToStore ? activeSessionId : null,
          consent_to_store: isAuthenticated ? consentToStore : false,
        });
        setResponseText(response.response_text);
        setChatResult(response);
        const topProduct = response.identification.candidates[0]?.product;
        const productLabel = topProduct
          ? `${topProduct.standard_name_ta} · ${topProduct.standard_name_en}`
          : undefined;
        appendConversationPair(
          clean,
          response.response_text,
          speechLanguage,
          response.identification.match_status,
          productLabel,
        );
        if (response.session_id) {
          setActiveSessionId(response.session_id);
          void refreshLiveData();
        }
        setVoiceState("responding");
        maybeSpeakReply(response.response_text, speechLanguage);
        const doneTimer = window.setTimeout(() => {
          setVoiceState("idle");
        }, 1800);
        timersRef.current.push(doneTimer);
      } catch (error) {
        setVoiceState("error");
        setLastFailedQuery(clean);
        setApiError(
          error instanceof Error
            ? error.message
            : t("farmer:voice.errorRequest"),
        );
      } finally {
        setIsSubmitting(false);
      }
    },
    [
      activeSessionId,
      appendConversationPair,
      clearTimers,
      consentToStore,
      isAuthenticated,
      isLiveBackend,
      maybeSpeakReply,
      refreshLiveData,
      runDemoTurn,
      selectedDistrictId,
      speechLanguage,
      t,
    ],
  );

  const startVoiceCapture = useCallback(async () => {
    clearTimers();
    tts.stop();
    setSpeechErrorCode(null);
    setApiError(null);
    interimLatestRef.current = "";

    let receivedFinalResult = false;
    setVoiceState("listening");

    const started = await stt.startListening({
      lang: speechLanguage,
      continuous: false,
      onInterim: (interim) => {
        interimLatestRef.current = interim;
        setTranscript(interim);
      },
      onFinal: (finalText) => {
        receivedFinalResult = true;
        interimLatestRef.current = "";
        void askAssistant(finalText);
      },
      onError: (code) => {
        setSpeechErrorCode(code);
        setVoiceState("error");
        if (code === "unsupported" || code === "permission_denied") {
          textInputRef.current?.focus();
        }
      },
      onEnd: () => {
        if (!receivedFinalResult) {
          const fallbackInterim = interimLatestRef.current.trim();
          if (fallbackInterim) {
            interimLatestRef.current = "";
            void askAssistant(fallbackInterim);
          } else {
            setVoiceState((prev) => (prev === "listening" ? "idle" : prev));
          }
        }
      },
    });

    if (!started) {
      setVoiceState("error");
    }
  }, [askAssistant, clearTimers, speechLanguage, stt, tts]);

  const handleMicPress = () => {
    if (isSubmitting) return;
    clearTimers();
    tts.stop();

    if (stt.isListening || voiceState === "listening") {
      stt.stopListening();
      return;
    }

    void startVoiceCapture();
  };

  const handleWakeWordDetected = useCallback(
    (trailingQuery: string) => {
      tts.stop();
      if (trailingQuery.trim()) {
        void askAssistant(trailingQuery);
      } else {
        void startVoiceCapture();
      }
    },
    [askAssistant, startVoiceCapture, tts],
  );

  const wakeWord = useWakeWordSession({
    language: speechLanguage,
    paused:
      stt.isListening ||
      voiceState === "listening" ||
      isSubmitting ||
      tts.status === "speaking",
    onWakeWordDetected: handleWakeWordDetected,
  });

  const handlePlayAudio = () => {
    if (!tts.isSupported) {
      toast.info(t("farmer:voice.speechUnavailable"));
      return;
    }
    if (stt.isListening) {
      stt.abortListening();
    }
    const ok = tts.speak(responseText, speechLanguage);
    if (!ok) {
      toast.info(t("farmer:voice.speechUnavailable"));
    }
  };

  const handleStartNewTopic = () => {
    clearTimers();
    stt.abortListening();
    tts.stop();
    setActiveSessionId(null);
    setTurns([]);
    setChatResult(null);
    setApiError(null);
    setLastFailedQuery(null);
    setSpeechErrorCode(null);
    setVoiceState("idle");
  };

  const getSpeechErrorMessage = (code: SpeechErrorCode): { title: string; body: string } => {
    switch (code) {
      case "unsupported":
        return {
          title: t("farmer:voice.recognitionUnsupportedTitle"),
          body: t("farmer:voice.recognitionUnsupportedBody"),
        };
      case "permission_denied":
        return {
          title: t("farmer:voice.permissionDeniedTitle"),
          body: t("farmer:voice.permissionDeniedBody"),
        };
      case "no_microphone":
        return {
          title: t("farmer:voice.states.error"),
          body: t("farmer:voice.noMicrophoneBody"),
        };
      case "network_error":
        return {
          title: t("farmer:voice.states.error"),
          body: t("farmer:voice.networkErrorBody"),
        };
      case "no_speech":
        return {
          title: t("farmer:voice.states.error"),
          body: t("farmer:voice.noSpeechBody"),
        };
      default:
        return {
          title: t("farmer:voice.states.error"),
          body: t("farmer:voice.recognitionFailedBody"),
        };
    }
  };

  const samplePrompts = t("farmer:voice.samplePrompts", {
    returnObjects: true,
  }) as string[];

  const stateHeadline: Record<VoiceUIState, string> = {
    idle: t("farmer:voice.states.idle"),
    listening: t("farmer:voice.states.listening"),
    processing: t("farmer:voice.states.processing"),
    responding: t("farmer:voice.states.responding"),
    error: t("farmer:voice.states.error"),
  };

  const stateSub: Record<VoiceUIState, string> = {
    idle: t("farmer:voice.states.idleEn"),
    listening: t("farmer:voice.states.listeningEn"),
    processing: t("farmer:voice.states.processingEn"),
    responding: t("farmer:voice.states.respondingEn"),
    error: t("farmer:voice.states.errorEn"),
  };

  const activeSpeechError = speechErrorCode
    ? getSpeechErrorMessage(speechErrorCode)
    : wakeWord.wakeErrorCode
      ? getSpeechErrorMessage(wakeWord.wakeErrorCode)
      : null;

  const missingTamilVoice =
    speechLanguage === "ta-IN" &&
    tts.isSupported &&
    tts.voices.length > 0 &&
    !tts.hasTamilVoice;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("farmer:voice.title")}
        description={t("farmer:voice.subtitle")}
        badge={
          isLiveBackend
            ? t("farmer:voice.liveBadge")
            : t("farmer:voice.demoBadge")
        }
      />

      <DemoBanner message={t("farmer:voice.wakeWordNote")} />

      {/* Context Controls: Language, District & Explicit Wake-Word / Auto-Speak Controls */}
      <div className="space-y-3 rounded-xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <Badge variant="secondary" className="gap-1.5 font-mono text-xs">
              <Waves className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              {t("farmer:voice.wakeWordBadge")}
            </Badge>
            <div className="flex items-center gap-2">
              <Switch
                id="wake-word-toggle"
                checked={wakeWord.isEnabled}
                disabled={!wakeWord.isSupported}
                onCheckedChange={(checked) => {
                  if (checked) {
                    void wakeWord.enableWakeWord();
                  } else {
                    wakeWord.disableWakeWord();
                  }
                }}
              />
              <Label
                htmlFor="wake-word-toggle"
                className="text-xs font-medium text-foreground"
              >
                {t("farmer:voice.wakeWordToggleLabel")}
              </Label>
            </div>
            {wakeWord.isEnabled && wakeWord.isListeningForWakeWord && (
              <Badge
                variant="outline"
                className="border-primary/40 bg-primary/10 text-[11px] text-primary"
              >
                {t("farmer:voice.wakeWordActive")}
              </Badge>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
              <Select
                value={selectedDistrictId}
                onValueChange={setSelectedDistrictId}
              >
                <SelectTrigger className="min-h-[44px] min-w-[155px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {districts.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {uiLanguage === "ta" ? d.nameTa : d.nameEn}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Select
              value={speechLanguage}
              onValueChange={(val) => {
                tts.stop();
                setSpeechLanguage(val === "en-IN" ? "en-IN" : "ta-IN");
              }}
            >
              <SelectTrigger
                aria-label={t("farmer:profile.speechLangLabel")}
                className="min-h-[44px] min-w-[155px]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ta-IN">
                  {t("common:language.speechTamil")}
                </SelectItem>
                <SelectItem value="en-IN">
                  {t("common:language.speechEnglish")}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-border pt-3 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            <strong className="font-semibold text-foreground">
              {t("farmer:voice.wakeWordFeasibilityTitle")}:
            </strong>{" "}
            {t("farmer:voice.wakeWordFeasibilityBody")}
          </p>
          <div className="flex shrink-0 items-center gap-2">
            <Switch
              id="voice-auto-speak"
              checked={autoPlaySpeech}
              disabled={!tts.isSupported}
              onCheckedChange={(checked) => {
                if (!checked) tts.stop();
                setAutoPlaySpeech(checked);
              }}
            />
            <Label htmlFor="voice-auto-speak" className="text-xs font-medium">
              {t("farmer:voice.autoSpeakLabel")}
            </Label>
          </div>
        </div>
      </div>

      {/* Browser Recognition Unsupported Banner */}
      {!stt.isSupported && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-pending/40 bg-pending/10 px-4 py-3 text-xs text-foreground"
        >
          <MicOff className="mt-0.5 h-4 w-4 shrink-0 text-pending" aria-hidden="true" />
          <div>
            <p className="font-semibold">
              {t("farmer:voice.recognitionUnsupportedTitle")}
            </p>
            <p className="mt-0.5 text-muted-foreground">
              {t("farmer:voice.recognitionUnsupportedBody")}
            </p>
          </div>
        </div>
      )}

      {/* Central Voice Stage */}
      <section className="rounded-2xl border border-border bg-card px-6 py-10 text-center">
        <VoiceOrb
          state={voiceState}
          onActivate={handleMicPress}
          disabled={isSubmitting}
          ariaLabel={
            stt.isListening || voiceState === "listening"
              ? t("farmer:voice.micTapToStop")
              : t("farmer:home.startSpeaking")
          }
        />

        <div className="mt-5 space-y-1.5" role="status" aria-live="polite">
          <p className="font-tamil text-xl font-semibold text-foreground sm:text-2xl">
            {stateHeadline[voiceState]}
          </p>
          <p className="text-sm text-muted-foreground">{stateSub[voiceState]}</p>
          <p className="text-xs font-medium text-primary">
            {stt.isListening || voiceState === "listening"
              ? t("farmer:voice.micTapToStop")
              : t("farmer:voice.micTapToSpeak")}
          </p>
        </div>

        {stt.interimTranscript && (
          <p className="mx-auto mt-3 max-w-xl rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 font-tamil text-sm text-foreground">
            <span className="mr-1.5 text-xs font-medium text-primary">
              {t("farmer:voice.interimLabel")}
            </span>
            {stt.interimTranscript}
          </p>
        )}

        {activeSpeechError && (
          <div
            role="alert"
            className="mx-auto mt-4 flex max-w-xl flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-left text-xs text-destructive"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">{activeSpeechError.title}</p>
                <p className="mt-0.5">{activeSpeechError.body}</p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-[36px] text-xs"
              onClick={handleMicPress}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {t("common:actions.retry")}
            </Button>
          </div>
        )}

        {/* Controlled UI State Indicator / Preview */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <span className="mr-1 text-xs text-muted-foreground">
            {t("farmer:voice.stateDemoLabel")}:
          </span>
          {(
            ["idle", "listening", "processing", "responding", "error"] as const
          ).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                clearTimers();
                stt.abortListening();
                tts.stop();
                setVoiceState(st);
              }}
              className={cn(
                "min-h-[36px] rounded-full border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                voiceState === st
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-muted-foreground hover:text-foreground",
              )}
            >
              {t(`farmer:voice.stateShort.${st}`)}
            </button>
          ))}
        </div>
      </section>

      {/* Transcript & Grounded Response */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-3 rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-muted-foreground">
              {t("farmer:voice.transcriptLabel")}
            </h2>
            <span className="font-mono text-xs text-primary">
              {speechLanguage}
            </span>
          </div>
          <p className="font-tamil text-base leading-relaxed text-foreground">
            “{transcript}”
          </p>

          <div className="space-y-2 border-t border-border pt-3">
            <p className="text-xs font-medium text-muted-foreground">
              {t("farmer:voice.samplePromptsLabel")}
            </p>
            <div className="flex flex-wrap gap-2">
              {samplePrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => void askAssistant(prompt)}
                  className="min-h-[40px] rounded-lg border border-border bg-secondary/60 px-3 py-1.5 text-left font-tamil text-xs text-foreground hover:bg-secondary disabled:opacity-60"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="space-y-4 rounded-xl border border-border bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-muted-foreground">
              {t("farmer:voice.responseLabel")}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              {chatResult ? (
                <>
                  <StatusBadge
                    status={toVerificationBadgeStatus(
                      chatResult.identification.match_status,
                    )}
                  />
                  {chatResult.identification.candidates[0] && (
                    <Badge variant="outline" className="font-tamil text-xs">
                      {
                        chatResult.identification.candidates[0].product
                          .standard_name_ta
                      }{" "}
                      ·{" "}
                      {
                        chatResult.identification.candidates[0].product
                          .standard_name_en
                      }
                    </Badge>
                  )}
                </>
              ) : (
                <>
                  <StatusBadge status="pending" />
                  <Badge variant="outline" className="font-tamil text-xs">
                    வேர்க்கடலை · Groundnut
                  </Badge>
                </>
              )}
            </div>
          </div>

          {isSubmitting && (
            <div className="flex items-center gap-2 rounded-lg border border-border bg-secondary/50 px-3 py-2 text-xs text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
              <span>{t("farmer:voice.sending")}</span>
            </div>
          )}

          {apiError && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-xs text-destructive"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{apiError}</span>
              </div>
              {lastFailedQuery && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="min-h-[36px] text-xs"
                  onClick={() => void askAssistant(lastFailedQuery)}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("common:actions.retry")}
                </Button>
              )}
            </div>
          )}

          {chatResult && chatResult.ai_provider_status !== "ok" && (
            <div className="flex items-start gap-2 rounded-lg border border-border bg-secondary/40 px-3 py-2 text-xs text-muted-foreground">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
              <span>{t("farmer:voice.fallbackNotice")}</span>
            </div>
          )}

          <p className="whitespace-pre-line font-tamil text-base leading-relaxed text-foreground">
            {responseText}
          </p>

          {missingTamilVoice && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-lg border border-pending/40 bg-pending/10 px-3 py-2 text-xs text-foreground"
            >
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-pending" aria-hidden="true" />
              <div>
                <p className="font-semibold">
                  {t("farmer:voice.missingTamilVoiceTitle")}
                </p>
                <p className="mt-0.5 text-muted-foreground">
                  {t("farmer:voice.missingTamilVoiceBody")}
                </p>
              </div>
            </div>
          )}

          {!tts.isSupported && (
            <p className="text-xs text-muted-foreground">
              {t("farmer:voice.speechUnavailable")}
            </p>
          )}

          {chatResult?.safety_note && (
            <div className="flex items-start gap-2 rounded-lg border border-pending/40 bg-pending/10 px-3 py-2 text-xs text-foreground">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-pending" aria-hidden="true" />
              <span>{chatResult.safety_note}</span>
            </div>
          )}

          {chatResult?.recommend_expert_referral && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-pending/40 bg-pending/10 px-3 py-2.5 text-xs">
              <span className="font-medium text-foreground">
                {t("farmer:voice.expertReferralTitle")}
              </span>
              <Button asChild variant="outline" size="sm" className="h-9 text-xs">
                <Link to="/farmer/agri-help">
                  {t("farmer:voice.expertReferralCta")}
                </Link>
              </Button>
            </div>
          )}

          {chatResult && chatResult.knowledge_sources.length > 0 && (
            <div className="space-y-2 border-t border-border pt-3">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                <BookOpen className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                {t("farmer:voice.sourcesHeading")}
              </p>
              <div className="space-y-1.5">
                {chatResult.knowledge_sources.map((src) => (
                  <div
                    key={src.id}
                    className="rounded-lg border border-border bg-background px-3 py-2 text-xs"
                  >
                    <p className="font-tamil font-medium text-foreground">
                      {uiLanguage === "ta" ? src.title_ta : src.title_en}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {t("farmer:agriHelp.sourceLabel")}: {src.source_name}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {chatResult && (
            <p className="text-[11px] text-muted-foreground">
              {chatResult.messages_persisted
                ? t("farmer:voice.savedWithConsent")
                : t("farmer:voice.notPersisted")}
            </p>
          )}

          {/* SpeechSynthesis Playback Controls: Play, Pause, Resume, Stop */}
          <div className="space-y-2 border-t border-border pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                className="min-h-[44px]"
                disabled={!tts.isSupported}
                onClick={handlePlayAudio}
              >
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                {tts.status === "speaking" || tts.status === "paused"
                  ? t("common:actions.replay")
                  : t("common:actions.playAudio")}
              </Button>

              {tts.status === "paused" ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-[44px]"
                  onClick={tts.resume}
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("common:actions.resumeAudio")}
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-[44px]"
                  onClick={tts.pause}
                  disabled={tts.status !== "speaking"}
                >
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("common:actions.pauseAudio")}
                </Button>
              )}

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-[44px]"
                onClick={tts.stop}
                disabled={tts.status === "idle"}
              >
                <Square className="h-3.5 w-3.5" aria-hidden="true" />
                {t("common:actions.stopAudio")}
              </Button>

              {tts.selectedVoiceName && (
                <span className="ml-auto text-[11px] text-muted-foreground">
                  {t("farmer:voice.activeVoiceLabel")}: {tts.selectedVoiceName}
                </span>
              )}
            </div>
            {(tts.status === "speaking" || tts.status === "paused") && (
              <p className="text-[11px] font-medium text-primary">
                {tts.status === "paused"
                  ? t("farmer:voice.voicePlaybackStatusPaused")
                  : t("farmer:voice.voicePlaybackStatusSpeaking")}
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Follow-Up Conversation Thread */}
      {turns.length > 0 && (
        <section className="space-y-4 rounded-xl border border-border bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                {t("farmer:voice.followUpHeading")}
              </h2>
              <p className="text-xs text-muted-foreground">
                {t("farmer:voice.followUpHint")}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-[40px]"
              onClick={handleStartNewTopic}
            >
              <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
              {t("farmer:voice.newTopicButton")}
            </Button>
          </div>

          <div className="space-y-3">
            {turns.map((turn) => (
              <div
                key={turn.id}
                className={
                  turn.sender === "farmer"
                    ? "rounded-lg bg-secondary/70 p-3 text-sm font-tamil"
                    : "space-y-1.5 rounded-lg border border-border bg-background p-3 text-sm font-tamil"
                }
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {turn.sender === "farmer"
                      ? t("common:roles.farmer")
                      : "VATTARAM"}
                  </span>
                  <div className="flex items-center gap-2">
                    {turn.productLabel && (
                      <Badge variant="outline" className="font-tamil text-[11px]">
                        {turn.productLabel}
                      </Badge>
                    )}
                    {turn.matchStatus && (
                      <StatusBadge
                        status={toVerificationBadgeStatus(turn.matchStatus)}
                      />
                    )}
                  </div>
                </div>
                <p className="whitespace-pre-line leading-relaxed text-foreground">
                  {turn.text}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Text Input Fallback */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!textInput.trim() || isSubmitting) return;
          void askAssistant(textInput.trim());
          setTextInput("");
        }}
        className="space-y-2 rounded-xl border border-border bg-card p-4"
      >
        <label
          htmlFor="voice-text-fallback"
          className="text-xs font-medium text-muted-foreground"
        >
          {t("farmer:voice.textFallbackLabel")}
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="voice-text-fallback"
            ref={textInputRef}
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder={t("farmer:voice.textFallbackPlaceholder")}
            className="min-h-[48px] font-tamil text-base"
          />
          <Button
            type="submit"
            disabled={isSubmitting || !textInput.trim()}
            className="min-h-[48px] px-5"
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {isLiveBackend
                ? t("farmer:voice.sendButton")
                : t("common:actions.send")}
            </span>
          </Button>
        </div>
      </form>
    </div>
  );
}
