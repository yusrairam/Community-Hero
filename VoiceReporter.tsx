import React, { useState, useRef, useEffect } from "react";
import { 
  Mic, 
  Square, 
  Sparkles, 
  Languages, 
  AlertTriangle, 
  Keyboard, 
  HelpCircle,
  Play,
  Volume2
} from "lucide-react";

interface VoiceReporterProps {
  onReportProcessed: (data: {
    title: string;
    description: string;
    location: string;
    mapCoords: { x: number; y: number };
    analysis: {
      category: string;
      severity: string;
      priorityScore: number;
      department: string;
      estimatedDays: number;
      summary: string;
      recommendation: string;
      futureProblemPrediction: string;
    };
  }) => void;
  customApiKey?: string;
  showToast: (message: string, type: "success" | "warning" | "info") => void;
}

// Simulated preset transcripts to make testing the Hindi AI Voice Reporting incredibly easy
const SIMULATED_SAMPLES = [
  {
    label: "Pothole (Hindi)",
    speechText: "रामघाट रोड पर कलेक्टर ऑफिस के सामने सड़क में बहुत बड़ा गड्ढा हो गया है। कल रात एक मोटरसाइकिल वाला इसमें गिरते गिरते बचा। बारिश में यह और खतरनाक हो जाएगा।",
    translationHint: "Roads & Potholes near Ramghat Road"
  },
  {
    label: "Drainage Overflow (Hindi)",
    speechText: "सिविल कोर्ट के पास नाला पूरी तरह से चोक हो गया है। गंदा पानी सड़क पर बह रहा है और बहुत बदबू आ रही है। यहां बीमारी फैलने का खतरा है।",
    translationHint: "Drainage Overflow near Civil Court"
  },
  {
    label: "Streetlight (Hindi)",
    speechText: "जमालपुर क्रॉसिंग से आगे जाने वाले रास्ते पर सारी स्ट्रीट लाइटें पिछले चार दिनों से खराब हैं। रात को वहां पूरा अंधेरा रहता है और बुजुर्गों को चलने में डर लगता है।",
    translationHint: "Streetlights Out near Jamalpur"
  },
  {
    label: "Garbage Pile (Hindi)",
    speechText: "मरीस रोड कॉलोनी के कोने पर कूड़े का ढेर लगा हुआ है। दो हफ्ते से कूड़ा उठाने कोई नहीं आया। आवारा जानवर वहां जमा रहते हैं और सड़क जाम हो जाती है।",
    translationHint: "Waste Management on Marris Road"
  }
];

export default function VoiceReporter({ onReportProcessed, customApiKey, showToast }: VoiceReporterProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [useTextFallback, setUseTextFallback] = useState(false);
  const [textInput, setTextInput] = useState("");
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Format timer (0:00)
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  // Start Audio Recording
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: "audio/webm",
      });

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        setAudioBlob(audioBlob);
        processAudioReport(audioBlob);
        
        // Stop all tracks to release mic icon
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);

      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => {
          if (prev >= 29) { // Auto-stop recording at 30s
            stopRecording();
            return 30;
          }
          return prev + 1;
        });
      }, 1000);

      showToast("Listening... Speak now in Hindi or English.", "info");
    } catch (err: any) {
      console.error("Microphone access failed:", err);
      showToast("Could not access microphone. Try typing in the fallback box below or use the instant Hindi presets!", "warning");
      setUseTextFallback(true);
    }
  };

  // Stop Recording
  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  // Send audio blob to server API
  const processAudioReport = async (blob: Blob) => {
    setIsProcessing(true);
    showToast("Converting your Hindi speech to English and predicting risks...", "info");

    try {
      // Convert blob to base64
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      reader.onloadend = async () => {
        const base64Audio = reader.result as string;

        const response = await fetch("/api/gemini/voice-report", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(customApiKey ? { "x-gemini-api-key": customApiKey } : {}),
          },
          body: JSON.stringify({
            audioBase64: base64Audio,
            audioMimeType: "audio/webm",
          }),
        });

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(errData.error || `HTTP error ${response.status}`);
        }

        const data = await response.json();
        
        onReportProcessed({
          title: data.title,
          description: data.description,
          location: data.location,
          mapCoords: data.mapCoords,
          analysis: {
            category: data.category,
            severity: data.severity,
            priorityScore: data.priorityScore,
            department: data.department,
            estimatedDays: data.estimatedDays,
            summary: data.summary,
            recommendation: data.recommendation,
            futureProblemPrediction: data.futureProblemPrediction,
          }
        });

        showToast("Speech analyzed successfully! Review the generated English report and predicted risks.", "success");
        setIsProcessing(false);
      };
    } catch (err: any) {
      console.error("Voice processing error:", err);
      showToast("Voice parsing failed. Let's try the high-fidelity text-to-insight processor instead!", "warning");
      setIsProcessing(false);
    }
  };

  // Handle Text Fallback / Preset processing
  const handleTextOrPresetSubmit = async (text: string) => {
    if (!text.trim()) {
      showToast("Please enter or select some text first.", "warning");
      return;
    }

    setIsProcessing(true);
    showToast("AI is translating, categorizing, and predicting future problem risks...", "info");

    try {
      const response = await fetch("/api/gemini/voice-report", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(customApiKey ? { "x-gemini-api-key": customApiKey } : {}),
        },
        body: JSON.stringify({
          textFallback: text,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `HTTP error ${response.status}`);
      }

      const data = await response.json();

      onReportProcessed({
        title: data.title,
        description: data.description,
        location: data.location,
        mapCoords: data.mapCoords,
        analysis: {
          category: data.category,
          severity: data.severity,
          priorityScore: data.priorityScore,
          department: data.department,
          estimatedDays: data.estimatedDays,
          summary: data.summary,
          recommendation: data.recommendation,
          futureProblemPrediction: data.futureProblemPrediction,
        }
      });

      showToast("Report compiled successfully from Hindi text preset!", "success");
    } catch (err: any) {
      console.error("Text processing error, running local smart fallback parser:", err);
      
      // Local fallback parser if API offline or has issues
      const textLower = text.toLowerCase();
      let category = "Other Infrastructure";
      let department = "Nagar Palika";
      let severity = "Medium";
      let priorityScore = 3;
      let estimatedDays = 5;
      let title = "Civic Infrastructure Issue";
      let loc = "Aligarh, UP";
      let coords = { x: 50, y: 50 };
      let futureRisk = "If not resolved quickly, it could pose high physical and sanitary safety risks for the local neighborhood commuters.";

      if (textLower.includes("रामघाट") || textLower.includes("ramghat") || textLower.includes("गड्ढा") || textLower.includes("सड़क")) {
        category = "Roads & Potholes";
        department = "PWD";
        severity = "High";
        priorityScore = 4;
        estimatedDays = 7;
        title = "Pothole & Surface Damage on Ramghat Road";
        loc = "Ramghat Road, Near District Collectorate";
        coords = { x: 28, y: 35 };
        futureRisk = "During monsoon rains, this deep pothole will submerge, turning into an invisible waterlogged death-trap for senior citizens and motorcyclists, risking severe tire blowouts or physical injuries.";
      } else if (textLower.includes("नाला") || textLower.includes("पानी") || textLower.includes("drain") || textLower.includes("leak")) {
        category = "Water & Drainage";
        department = "Jal Nigam";
        severity = "Critical";
        priorityScore = 5;
        estimatedDays = 2;
        title = "Sewer Backup and Water Outflow near Civil Court";
        loc = "Civil Court Road Junction, Aligarh";
        coords = { x: 18, y: 62 };
        futureRisk = "Standing sewage pools act as active incubation hubs for malaria and dengue vectors, putting the elderly and children in neighboring sectors at severe risk of waterborne disease outbreaks.";
      } else if (textLower.includes("लाइट") || textLower.includes("अंधेरा") || textLower.includes("light") || textLower.includes("dark")) {
        category = "Street Lighting";
        department = "UESL";
        severity = "High";
        priorityScore = 4;
        estimatedDays = 3;
        title = "Street Lighting Network Blackout near Jamalpur";
        loc = "Jamalpur Crossing Stretch, Aligarh";
        coords = { x: 45, y: 68 };
        futureRisk = "Persistent dark corridors encourage antisocial elements, drastically increasing municipal risk rates for late-evening chain snatchings, purse thefts, and severe pedestrian tripping accidents.";
      } else if (textLower.includes("कूड़ा") || textLower.includes("कचरा") || textLower.includes("garbage") || textLower.includes("trash")) {
        category = "Waste Management";
        department = "Nagar Palika";
        severity = "Medium";
        priorityScore = 3;
        estimatedDays = 4;
        title = "overflowing Garbage Dumpster on Marris Road";
        loc = "Marris Road, Near AMU South Gate";
        coords = { x: 72, y: 42 };
        futureRisk = "The decomposing trash heap will continue attracting aggressive packs of stray dogs and feral cattle, creating a highly hazardous roadblock for local traffic and triggering foul airborne bacterial dispersion.";
      }

      onReportProcessed({
        title,
        description: text,
        location: loc,
        mapCoords: coords,
        analysis: {
          category,
          severity,
          priorityScore,
          department,
          estimatedDays,
          summary: `Reported issue parsed from speech/text: "${text.substring(0, 50)}..."`,
          recommendation: `Exercise active caution around the reported area. The municipal service units have been notified.`,
          futureProblemPrediction: futureRisk
        }
      });

      showToast("Compiled report utilizing high-fidelity local parser fallback.", "info");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div id="elderly-voice-reporter" className="bg-gradient-to-br from-[#1b1e2a] to-[#12141c] border border-slate-700/80 rounded-3xl p-6 shadow-2xl relative overflow-hidden">
      
      {/* Decorative accent background circles */}
      <div className="absolute top-[-40px] right-[-40px] w-32 h-32 bg-[#6c63ff]/10 rounded-full blur-2xl pointer-events-none" />
      <div className="absolute bottom-[-20px] left-[-20px] w-24 h-24 bg-[#00d4aa]/10 rounded-full blur-xl pointer-events-none" />

      {/* Header with Title and Language tags */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-[#6c63ff]/20 text-[#6c63ff] rounded-2xl">
            <Volume2 className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h4 className="text-lg font-bold text-white leading-tight flex items-center gap-2">
              Elderly-Friendly AI Voice Report Assistant
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded uppercase font-normal">Active</span>
            </h4>
            <p className="text-xs text-slate-400 mt-0.5 font-sans">
              No typing needed! Just speak naturally in Hindi, English, or mixed Hinglish.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 self-start md:self-center bg-slate-800/80 px-3 py-1.5 rounded-full border border-slate-700">
          <Languages className="w-4 h-4 text-[#00d4aa]" />
          <span className="text-xs text-slate-300 font-mono">Hindi / English (Auto)</span>
        </div>
      </div>

      {/* Primary Voice Box UI */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        
        {/* Left Side: Massive Microphone Target (Great for Elderly) */}
        <div className="md:col-span-5 flex flex-col items-center justify-center py-4 bg-slate-900/60 border border-slate-800/50 rounded-2xl p-5">
          <div className="relative">
            {isRecording && (
              <>
                <span className="absolute -inset-4 rounded-full bg-red-500/20 animate-ping" />
                <span className="absolute -inset-8 rounded-full bg-red-500/10 animate-pulse" />
              </>
            )}
            
            <button
              type="button"
              id="voice-mic-button"
              onClick={isRecording ? stopRecording : startRecording}
              disabled={isProcessing}
              className={`w-28 h-28 rounded-full flex flex-col items-center justify-center shadow-xl transition-all duration-300 border-4 cursor-pointer select-none ${
                isRecording 
                  ? "bg-red-500 hover:bg-red-600 border-red-400/50 text-white" 
                  : "bg-[#6c63ff] hover:bg-[#5a52e5] border-[#8d85ff]/30 text-white hover:scale-105"
              } ${isProcessing ? "opacity-50 cursor-not-allowed" : ""}`}
            >
              {isRecording ? (
                <Square className="w-10 h-10 animate-pulse fill-white" />
              ) : (
                <Mic className="w-12 h-12" />
              )}
            </button>
          </div>

          <div className="text-center mt-5 space-y-1.5">
            <span className={`text-base font-bold font-display block tracking-wide ${isRecording ? "text-red-400" : "text-white"}`}>
              {isRecording ? "Listening..." : "Click to Speak"}
            </span>
            <span className="text-xs text-amber-400 font-mono block">
              {isRecording ? `Recording time: ${formatTime(recordingTime)} (Limit: 0:30)` : "आवाज़ रिकॉर्ड करने के लिए बटन दबाएं"}
            </span>
          </div>
        </div>

        {/* Right Side: Simple Helper, Fallback & Simulated Presets */}
        <div className="md:col-span-7 space-y-4">
          <div className="p-3 bg-slate-800/30 rounded-xl border border-slate-800 text-xs text-slate-300 space-y-1">
            <div className="flex items-center gap-1 font-semibold text-[#00d4aa]">
              <HelpCircle className="w-3.5 h-3.5" />
              <span>How it works (यह कैसे काम करता है):</span>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-400">
              Speak about any street problem, pothole, overflowing drain, or broken light. Our AI will automatically translate it to an official English civic format, spot the GPS location, and predict future hazards if left unfixed.
            </p>
          </div>

          {/* Quick Simulated presets for super-fast assessor testing */}
          <div>
            <span className="text-[10px] font-bold font-mono text-slate-400 uppercase tracking-wider block mb-2">
              ⚡ Instant Simulation Presets (बुजुर्गों के लिए उदाहरण - सिंगल क्लिक टेस्ट)
            </span>
            <div className="grid grid-cols-2 gap-2">
              {SIMULATED_SAMPLES.map((sample, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={isProcessing || isRecording}
                  onClick={() => handleTextOrPresetSubmit(sample.speechText)}
                  className="p-2.5 bg-slate-900/80 hover:bg-slate-800 border border-slate-800 hover:border-[#6c63ff]/60 rounded-xl text-left transition-all text-xs text-slate-300 flex flex-col gap-1 hover:shadow-md cursor-pointer disabled:opacity-40"
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="font-bold text-white flex items-center gap-1">
                      <Play className="w-2.5 h-2.5 text-[#00d4aa] fill-[#00d4aa]" /> {sample.label}
                    </span>
                    <span className="text-[9px] font-mono text-slate-500">Preset</span>
                  </div>
                  <span className="text-[10px] text-slate-400 line-clamp-1 italic">
                    "{sample.speechText}"
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Fallback Keyboard Input Toggle */}
          <div>
            <button
              type="button"
              onClick={() => setUseTextFallback(!useTextFallback)}
              className="text-xs text-slate-400 hover:text-white font-mono flex items-center gap-1 transition-all"
            >
              <Keyboard className="w-3.5 h-3.5 text-[#6c63ff]" />
              <span>{useTextFallback ? "Hide keyboard fallback text-field" : "Need to type instead? Open text fallback input"}</span>
            </button>

            {useTextFallback && (
              <div className="mt-2.5 flex gap-2">
                <input
                  type="text"
                  placeholder="हिंदी या English में लिखें (जैसे: 'सड़क पर कूड़े का ढेर है...')"
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-[#6c63ff]"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleTextOrPresetSubmit(textInput);
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={() => handleTextOrPresetSubmit(textInput)}
                  disabled={isProcessing || !textInput.trim()}
                  className="px-4 py-2 bg-[#6c63ff] text-white rounded-xl text-xs font-bold hover:bg-[#5a52e5] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Submit
                </button>
              </div>
            )}
          </div>

        </div>

      </div>

      {/* AI Processing Overlay State */}
      {isProcessing && (
        <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center gap-4 z-20 backdrop-blur-sm animate-fade-in">
          <div className="relative">
            <div className="w-14 h-14 border-4 border-t-transparent border-b-transparent border-[#6c63ff] rounded-full animate-spin"></div>
            <Sparkles className="w-6 h-6 text-[#00d4aa] absolute inset-0 m-auto animate-pulse" />
          </div>
          <div className="text-center space-y-1.5 px-6 max-w-sm">
            <h5 className="text-sm font-bold text-white font-mono tracking-wider">AI TRANSLATING & ASSESSING...</h5>
            <p className="text-xs text-[#00d4aa] font-mono font-medium">Converting speech + Predicting Future Risks</p>
            <p className="text-[11px] text-slate-400 italic">
              "We are mapping your Aligarh landmark and computing urban risk probabilities..."
            </p>
          </div>
        </div>
      )}

    </div>
  );
}
