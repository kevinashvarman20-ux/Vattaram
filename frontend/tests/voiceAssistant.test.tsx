import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AppSettingsProvider } from "@/contexts/AppSettingsContext";
import { ProductIdentificationPage } from "@/pages/farmer/ProductIdentificationPage";
import { VoiceAssistantPage } from "@/pages/farmer/VoiceAssistantPage";
import { vattaramApi } from "@/services/vattaramApi";
import {
  detectWakeWordPhrase,
  mapSpeechErrorToCode,
  selectPreferredVoice,
} from "@/utils/voiceSupport";
import "@/i18n";

const supabaseMockState = vi.hoisted(() => ({
  enabled: false,
  sessionToken: "mock-token",
}));

vi.mock("@/services/supabaseClient", () => ({
  get supabase() {
    if (!supabaseMockState.enabled) return null;
    return {
      auth: {
        getSession: vi.fn(async () => ({
          data: {
            session: {
              access_token: supabaseMockState.sessionToken,
              user: { id: "farmer-1" },
            },
          },
        })),
        onAuthStateChange: vi.fn(() => ({
          data: { subscription: { unsubscribe: vi.fn() } },
        })),
        signOut: vi.fn(async () => ({ error: null })),
      },
    };
  },
  isSupabaseEnabled: () => supabaseMockState.enabled,
}));

interface MockRecognitionControl {
  instances: MockSpeechRecognition[];
}

class MockSpeechRecognition extends EventTarget {
  lang = "ta-IN";
  continuous = false;
  interimResults = true;
  maxAlternatives = 1;
  onstart: ((this: MockSpeechRecognition, ev: Event) => unknown) | null = null;
  onend: ((this: MockSpeechRecognition, ev: Event) => unknown) | null = null;
  onresult: ((this: MockSpeechRecognition, ev: unknown) => unknown) | null = null;
  onerror: ((this: MockSpeechRecognition, ev: unknown) => unknown) | null = null;
  started = false;
  stopped = false;
  aborted = false;

  start = vi.fn(() => {
    this.started = true;
    this.onstart?.(new Event("start"));
  });

  stop = vi.fn(() => {
    this.stopped = true;
    this.onend?.(new Event("end"));
  });

  abort = vi.fn(() => {
    this.aborted = true;
  });

  emitFinalResult(transcript: string) {
    this.onresult?.({
      resultIndex: 0,
      results: {
        length: 1,
        0: {
          isFinal: true,
          length: 1,
          0: { transcript, confidence: 0.94 },
        },
      },
    });
    this.onend?.(new Event("end"));
  }

  emitError(error: string) {
    this.onerror?.({ error });
    this.onend?.(new Event("end"));
  }
}

class MockUtterance {
  text: string;
  lang = "";
  voice: SpeechSynthesisVoice | null = null;
  onstart: (() => void) | null = null;
  onpause: (() => void) | null = null;
  onresume: (() => void) | null = null;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;

  constructor(text: string) {
    this.text = text;
  }
}

function installVoiceMocks(voices: SpeechSynthesisVoice[] = []) {
  const control: MockRecognitionControl = { instances: [] };

  class TrackedRecognition extends MockSpeechRecognition {
    constructor() {
      super();
      control.instances.push(this);
    }
  }

  Object.defineProperty(window, "SpeechRecognition", {
    configurable: true,
    writable: true,
    value: TrackedRecognition,
  });
  Object.defineProperty(window, "webkitSpeechRecognition", {
    configurable: true,
    writable: true,
    value: undefined,
  });

  const spokenUtterances: MockUtterance[] = [];
  const synthMock = {
    getVoices: vi.fn(() => voices),
    speak: vi.fn((u: MockUtterance) => {
      spokenUtterances.push(u);
      u.onstart?.();
    }),
    pause: vi.fn(() => {
      const latest = spokenUtterances[spokenUtterances.length - 1];
      latest?.onpause?.();
    }),
    resume: vi.fn(() => {
      const latest = spokenUtterances[spokenUtterances.length - 1];
      latest?.onresume?.();
    }),
    cancel: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };

  Object.defineProperty(window, "speechSynthesis", {
    configurable: true,
    writable: true,
    value: synthMock,
  });
  Object.defineProperty(window, "SpeechSynthesisUtterance", {
    configurable: true,
    writable: true,
    value: MockUtterance,
  });

  return { control, synthMock, spokenUtterances };
}

function renderVoiceAssistant() {
  return render(
    <MemoryRouter>
      <AppSettingsProvider>
        <VoiceAssistantPage />
      </AppSettingsProvider>
    </MemoryRouter>,
  );
}

describe("voiceSupport utilities", () => {
  it("selects ta-IN Tamil voice first and detects missing Tamil voices honestly", () => {
    const enVoice = { name: "English US", lang: "en-US" } as SpeechSynthesisVoice;
    const genericTa = { name: "Tamil Generic", lang: "ta" } as SpeechSynthesisVoice;
    const exactTaIn = { name: "Tamil India", lang: "ta-IN" } as SpeechSynthesisVoice;

    const matchTa = selectPreferredVoice([enVoice, genericTa, exactTaIn], "ta-IN");
    expect(matchTa.voice?.name).toBe("Tamil India");
    expect(matchTa.hasTamilVoice).toBe(true);
    expect(matchTa.hasExactLanguageVoice).toBe(true);

    const missingTa = selectPreferredVoice([enVoice], "ta-IN");
    expect(missingTa.voice).toBeNull();
    expect(missingTa.hasTamilVoice).toBe(false);
    expect(missingTa.hasExactLanguageVoice).toBe(false);
  });

  it("detects explicit Hey Vattaram / Tamil wake words without false-positive triggers", () => {
    const enWake = detectWakeWordPhrase(
      "Hey Vattaram மல்லாட்டை பயிருக்கு எப்போது தண்ணீர் விடலாம்?",
    );
    expect(enWake.detected).toBe(true);
    expect(enWake.matchedPhrase).toBe("Hey Vattaram");
    expect(enWake.remainingQuery).toBe(
      "மல்லாட்டை பயிருக்கு எப்போது தண்ணீர் விடலாம்?",
    );

    const taWake = detectWakeWordPhrase("ஹே வட்டாரம்");
    expect(taWake.detected).toBe(true);
    expect(taWake.remainingQuery).toBe("");

    const normalSentence = detectWakeWordPhrase("வட்டாரம் சொல்லுங்க வேர்க்கடலை");
    expect(normalSentence.detected).toBe(false);
  });

  it("maps Web Speech errors accurately", () => {
    expect(mapSpeechErrorToCode("not-allowed")).toBe("permission_denied");
    expect(mapSpeechErrorToCode("service-not-allowed")).toBe("permission_denied");
    expect(mapSpeechErrorToCode("audio-capture")).toBe("no_microphone");
    expect(mapSpeechErrorToCode("network")).toBe("network_error");
    expect(mapSpeechErrorToCode("no-speech")).toBe("no_speech");
    expect(mapSpeechErrorToCode("aborted")).toBe("aborted");
  });
});

describe("VoiceAssistantPage Phase 5 integration", () => {
  beforeEach(() => {
    supabaseMockState.enabled = false;
    window.localStorage.clear();
    Object.defineProperty(navigator, "onLine", {
      configurable: true,
      value: true,
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("captures Tamil (ta-IN) speech transcript via Web Speech API and prevents unprompted TTS", async () => {
    const tamilVoice = { name: "Google தமிழ்", lang: "ta-IN" } as SpeechSynthesisVoice;
    const { control, synthMock } = installVoiceMocks([tamilVoice]);
    const user = userEvent.setup({ delay: null });

    renderVoiceAssistant();

    expect(synthMock.speak).not.toHaveBeenCalled();

    const micBtn = screen.getByRole("button", { name: /பேசத் தொடங்குங்கள்|Tap/i });
    expect(micBtn.className).toContain("min-h-[96px]");
    expect(micBtn).toHaveAttribute("aria-pressed", "false");

    await user.click(micBtn);
    expect(control.instances).toHaveLength(1);
    const rec = control.instances[0];
    expect(rec.lang).toBe("ta-IN");

    act(() => {
      rec.emitFinalResult("கச்சான் என்றால் என்ன பயிர்?");
    });

    expect(screen.getByText(/கச்சான் என்றால் என்ன பயிர்\?/)).toBeInTheDocument();
    await waitFor(
      () => {
        expect(screen.getAllByText(/வேர்க்கடலை \(Groundnut\)/).length).toBeGreaterThanOrEqual(1);
      },
      { timeout: 2500 },
    );
    expect(synthMock.speak).not.toHaveBeenCalled();
  });

  it("supports English (en-IN) speech recognition selection", async () => {
    window.localStorage.setItem("vattaram_speech_language", "en-IN");
    const enVoice = { name: "English India", lang: "en-IN" } as SpeechSynthesisVoice;
    const { control } = installVoiceMocks([enVoice]);
    const user = userEvent.setup({ delay: null });

    renderVoiceAssistant();

    const micBtn = screen.getByRole("button", { name: /பேசத் தொடங்குங்கள்|Tap/i });
    await user.click(micBtn);

    const rec = control.instances[0];
    expect(rec.lang).toBe("en-IN");

    act(() => {
      rec.emitFinalResult("When should groundnut be irrigated?");
    });

    await waitFor(
      () => {
        expect(
          screen.getAllByText(/matches Groundnut \(வேர்க்கடலை\)/i).length,
        ).toBeGreaterThanOrEqual(1);
      },
      { timeout: 2500 },
    );
  });

  it("handles microphone permission denial with Retry action and focuses text fallback", async () => {
    const { control } = installVoiceMocks([]);
    const user = userEvent.setup({ delay: null });

    renderVoiceAssistant();

    const micBtn = screen.getByRole("button", { name: /பேசத் தொடங்குங்கள்|Tap/i });
    await user.click(micBtn);

    act(() => {
      control.instances[0].emitError("not-allowed");
    });

    expect(screen.getByText(/Microphone permission denied/i)).toBeInTheDocument();
    const fallbackInput = screen.getByLabelText(/Or type your question/i);
    expect(document.activeElement).toBe(fallbackInput);
  });

  it("handles unsupported browsers cleanly while keeping manual text fallback active", async () => {
    installVoiceMocks([]);
    Object.defineProperty(window, "SpeechRecognition", {
      configurable: true,
      writable: true,
      value: undefined,
    });
    const user = userEvent.setup({ delay: null });

    renderVoiceAssistant();

    expect(
      screen.getByText(/Browser speech recognition is unavailable/i),
    ).toBeInTheDocument();

    const input = screen.getByLabelText(/Or type your question/i);
    await user.type(input, "மணிலாக்கொட்டை என்றால் என்ன?");
    await user.click(screen.getByRole("button", { name: /^Send$|^Ask AI$/i }));

    await waitFor(
      () => {
        expect(
          screen.getAllByText(/வேர்க்கடலை \(Groundnut\)/).length,
        ).toBeGreaterThanOrEqual(1);
      },
      { timeout: 2500 },
    );
  });

  it("provides Tamil speech output with Play, Pause, Resume, and Stop controls and warns when Tamil voice is missing", async () => {
    const tamilVoice = { name: "Tamil Neural", lang: "ta-IN" } as SpeechSynthesisVoice;
    const { synthMock, spokenUtterances } = installVoiceMocks([tamilVoice]);
    const user = userEvent.setup({ delay: null });

    renderVoiceAssistant();

    const playBtn = screen.getByRole("button", { name: /Play Voice|Replay/i });
    await user.click(playBtn);
    expect(synthMock.speak).toHaveBeenCalledTimes(1);
    expect(spokenUtterances[0].voice?.name).toBe("Tamil Neural");
    expect(spokenUtterances[0].lang).toBe("ta-IN");

    const pauseBtn = screen.getByRole("button", { name: /Pause/i });
    await user.click(pauseBtn);
    expect(synthMock.pause).toHaveBeenCalledTimes(1);

    const resumeBtn = screen.getByRole("button", { name: /Resume/i });
    await user.click(resumeBtn);
    expect(synthMock.resume).toHaveBeenCalledTimes(1);

    const stopBtn = screen.getByRole("button", { name: /^Stop$/i });
    await user.click(stopBtn);
    expect(synthMock.cancel).toHaveBeenCalled();

    cleanup();

    const enOnlyVoice = { name: "English US", lang: "en-US" } as SpeechSynthesisVoice;
    installVoiceMocks([enOnlyVoice]);
    renderVoiceAssistant();
    expect(
      screen.getByText(/Tamil voice not installed in this browser/i),
    ).toBeInTheDocument();
  });

  it("handles live API failure with Retry recovery and follow-up consented session turns", async () => {
    supabaseMockState.enabled = true;
    vi.spyOn(vattaramApi, "getAuthMe").mockResolvedValue({
      id: "farmer-1",
      email: "farmer1@example.com",
      full_name: "Farmer One",
      role: "farmer",
      district_id: "dist-tirunelveli",
      preferred_language: "en",
      speech_language: "ta-IN",
    });
    vi.spyOn(vattaramApi, "listDistricts").mockResolvedValue([
      { id: "dist-tirunelveli", name: "Tirunelveli", name_ta: "திருநெல்வேலி", state: "Tamil Nadu" },
    ]);
    vi.spyOn(vattaramApi, "listProducts").mockResolvedValue([]);
    vi.spyOn(vattaramApi, "listVocabulary").mockResolvedValue([]);
    vi.spyOn(vattaramApi, "listKnowledge").mockResolvedValue([]);
    vi.spyOn(vattaramApi, "listMyContributions").mockResolvedValue([]);
    vi.spyOn(vattaramApi, "listMyReferrals").mockResolvedValue([]);
    vi.spyOn(vattaramApi, "listConversations").mockResolvedValue([]);

    const chatSpy = vi
      .spyOn(vattaramApi, "chatAssistant")
      .mockRejectedValueOnce(new Error("Upstream OpenRouter failure"))
      .mockResolvedValue({
        query: "கச்சான் பாசனம்",
        response_text: "வேர்க்கடலை பூக்கும் பருவத்தில் சீரான ஈரப்பதம் தேவை.",
        response_language: "ta",
        intent: "irrigation",
        session_id: "sess-live-1",
        messages_persisted: true,
        identification: {
          query: "கச்சான் பாசனம்",
          normalized_query: "கச்சான் பாசனம்",
          detected_language: "ta",
          intent: "irrigation",
          match_status: "pending_verification",
          clarification_needed: false,
          clarification_prompt_ta: null,
          clarification_prompt_en: null,
          offer_contribution: false,
          candidates: [
            {
              product: {
                id: "prod-groundnut",
                code: "AGR-OIL-001",
                standard_name_en: "Groundnut",
                standard_name_ta: "வேர்க்கடலை",
                category: "oilseed_crop",
                description_en: "Oilseed crop",
                description_ta: "எண்ணெய் வித்துப் பயிர்",
                image_url: null,
                is_active: true,
              },
              matched_expressions: [],
              verified_alternatives: ["வேர்க்கடலை"],
              pending_alternatives: ["கச்சான்"],
              match_reason: "Matched kachaan",
              confidence: "high",
            },
          ],
        },
        knowledge_sources: [],
        recommend_expert_referral: false,
        safety_note: null,
        ai_provider_status: "ok",
        model_used: "openrouter/free",
      });

    const { control } = installVoiceMocks([]);
    const user = userEvent.setup({ delay: null });

    renderVoiceAssistant();
    await waitFor(() => {
      expect(screen.getByText(/Live AI Assistant/i)).toBeInTheDocument();
    });

    const micBtn = screen.getByRole("button", { name: /பேசத் தொடங்குங்கள்|Tap/i });
    await user.click(micBtn);
    act(() => {
      control.instances[0].emitFinalResult("கச்சான் பாசனம்");
    });

    await waitFor(() => {
      expect(screen.getByText(/Upstream OpenRouter failure/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /Retry/i }));
    await waitFor(() => {
      expect(
        screen.getAllByText(/வேர்க்கடலை பூக்கும் பருவத்தில்/).length,
      ).toBeGreaterThanOrEqual(1);
    });
    expect(chatSpy).toHaveBeenCalledTimes(2);
    expect(
      screen.getByText(/Saved to consented conversation history/i),
    ).toBeInTheDocument();

    // Follow-up spoken question reuses active session_id
    await user.click(micBtn);
    act(() => {
      control.instances[1].emitFinalResult("அறுவடை எப்போது?");
    });
    await waitFor(() => {
      expect(chatSpy).toHaveBeenCalledTimes(3);
    });
    expect(chatSpy.mock.calls[2][0].session_id).toBe("sess-live-1");
  });

  it("supports opt-in Hey Vattaram wake-word activation, follow-up thread reset, and keyboard focus", async () => {
    const { control } = installVoiceMocks([]);
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: vi.fn(async () => ({
          getTracks: () => [{ stop: vi.fn() }],
        })),
      },
    });
    const user = userEvent.setup({ delay: null });

    renderVoiceAssistant();

    // Opt-in wake-word toggle (off by default)
    const wakeToggle = screen.getByRole("switch", {
      name: /Enable active-tab 'Hey Vattaram'/i,
    });
    expect(wakeToggle).not.toBeChecked();
    await user.click(wakeToggle);
    expect(wakeToggle).toBeChecked();

    await waitFor(() => {
      expect(control.instances.length).toBeGreaterThanOrEqual(1);
    });

    act(() => {
      control.instances[0].emitFinalResult("Hey Vattaram மல்லாட்டை எப்போது விதைக்கலாம்?");
    });

    await waitFor(
      () => {
        expect(
          screen.getByText(/Active Conversation & Follow-Up Questions/i),
        ).toBeInTheDocument();
      },
      { timeout: 2500 },
    );

    const micBtn = screen.getByRole("button", { name: /பேசத் தொடங்குங்கள்|Tap/i });
    micBtn.focus();
    expect(document.activeElement).toBe(micBtn);

    await user.click(screen.getByRole("button", { name: /New Question Session/i }));
    expect(
      screen.queryByText(/Active Conversation & Follow-Up Questions/i),
    ).not.toBeInTheDocument();

    // Responsive mobile-first stack classes & minimum >=44px touch targets
    expect(screen.getByLabelText(/Or type your question/i).className).toContain("min-h-[48px]");
    expect(screen.getByRole("button", { name: /Play Voice|Replay/i }).className).toContain("min-h-[44px]");
  });

  it("supports spoken crop search on ProductIdentificationPage and falls back on unsupported browsers", async () => {
    const { control } = installVoiceMocks([]);
    const user = userEvent.setup({ delay: null });

    render(
      <MemoryRouter>
        <AppSettingsProvider>
          <ProductIdentificationPage />
        </AppSettingsProvider>
      </MemoryRouter>,
    );

    const speakCropBtn = screen.getByRole("button", { name: /Speak Crop Name/i });
    expect(speakCropBtn.className).toContain("min-h-[48px]");
    await user.click(speakCropBtn);

    expect(control.instances).toHaveLength(1);
    act(() => {
      control.instances[0].emitFinalResult("கச்சான்");
    });

    const searchInput = screen.getByPlaceholderText(/Type or test expression/i) as HTMLInputElement;
    expect(searchInput.value).toBe("கச்சான்");

    cleanup();
    installVoiceMocks([]);
    Object.defineProperty(window, "SpeechRecognition", {
      configurable: true,
      writable: true,
      value: undefined,
    });
    render(
      <MemoryRouter>
        <AppSettingsProvider>
          <ProductIdentificationPage />
        </AppSettingsProvider>
      </MemoryRouter>,
    );

    await user.click(screen.getByRole("button", { name: /Speak Crop Name/i }));
    expect(document.activeElement).toBe(
      screen.getByPlaceholderText(/Type or test expression/i),
    );
  });
});
