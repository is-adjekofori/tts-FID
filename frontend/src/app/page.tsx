"use client";
import { useState, useEffect, useRef } from "react";

export default function Home() {
  const [text, setText] = useState("");
  const [audio, setAudio] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [liveTTS, setLiveTTS] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [currentWordIndex, setCurrentWordIndex] = useState(-1);

  const timeoutRef = useRef<NodeJS.Timeout>();
  const lastSpokenWordRef = useRef<string>("");

  useEffect(() => {
    // Check if speech synthesis is supported
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      setSpeechSupported(true);
    }
  }, []);

  useEffect(() => {
    if (!liveTTS || !speechSupported) return;

    // Clear previous timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Set a timeout to speak the last word after user stops typing
    timeoutRef.current = setTimeout(() => {
      const words = text
        .trim()
        .split(/\s+/)
        .filter((word) => word.length > 0);
      if (words.length > 0) {
        const lastWord = words[words.length - 1];

        // Only speak if it's a different word than the last spoken one
        if (lastWord !== lastSpokenWordRef.current && lastWord.length > 0) {
          speakWord(lastWord);
          lastSpokenWordRef.current = lastWord;
          setCurrentWordIndex(words.length - 1);
        }
      }
    }, 500); // Wait 500ms after user stops typing

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [text, liveTTS, speechSupported]);

  const speakWord = (word: string) => {
    if (!speechSupported) return;

    // Cancel any ongoing speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(word);
    utterance.rate = 1;
    utterance.pitch = 1;
    utterance.volume = 0.8;

    utterance.onend = () => {
      setCurrentWordIndex(-1);
    };

    window.speechSynthesis.speak(utterance);
  };

  const handleConvert = async () => {
    if (!text.trim()) return;

    setLoading(true);
    setError(null);
    setAudio(null);

    try {
      const response = await fetch("http://localhost:8000/tts/convert/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Something went wrong");
      }

      const data = await response.json();
      setAudio(data.audio);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleLiveTTS = () => {
    setLiveTTS(!liveTTS);
    if (liveTTS) {
      // Stop any ongoing speech when disabling
      window.speechSynthesis.cancel();
      setCurrentWordIndex(-1);
      lastSpokenWordRef.current = "";
    }
  };

  const clearText = () => {
    setText("");
    setAudio(null);
    setError(null);
    setCurrentWordIndex(-1);
    setSpokenWords(new Set());
    lastWordCountRef.current = 0;
    if (speechSupported) {
      window.speechSynthesis.cancel();
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && e.ctrlKey) {
      handleConvert();
    }
  };

  const words = text.split(/\s+/).filter((word) => word.length > 0);

  return (
    <main className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl md:text-6xl font-bold text-white mb-4 tracking-tight">
            Text to Speech
            <span className="block text-2xl md:text-3xl font-normal text-purple-300 mt-2">Converter Studio</span>
          </h1>
          <p className="text-purple-200 text-lg">Convert your text to speech with live pronunciation as you type</p>
        </div>

        {/* Main Card */}
        <div className="bg-white/10 backdrop-blur-lg rounded-3xl shadow-2xl border border-white/20 p-6 md:p-8">
          {/* Controls Bar */}
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            {speechSupported && (
              <div className="flex items-center">
                <button
                  onClick={toggleLiveTTS}
                  className={`flex items-center gap-3 px-4 py-2 rounded-full transition-all duration-300 ${
                    liveTTS ? "bg-green-500 hover:bg-green-600 text-white shadow-lg shadow-green-500/30" : "bg-white/20 hover:bg-white/30 text-white border border-white/30"
                  }`}
                >
                  <div className={`w-3 h-3 rounded-full ${liveTTS ? "bg-white animate-pulse" : "bg-gray-300"}`} />
                  <span className="font-medium">{liveTTS ? "Live TTS ON" : "Live TTS OFF"}</span>
                </button>
              </div>
            )}

            <button onClick={clearText} className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-300 rounded-full transition-all duration-300 border border-red-400/30">
              Clear All
            </button>
          </div>

          {/* Text Input Section */}
          <div className="space-y-6">
            <div className="space-y-3">
              <label htmlFor="text" className="block text-xl font-semibold text-white">
                Enter Your Text
              </label>

              {/* Word Count & Live Status */}
              <div className="flex justify-between items-center text-sm text-purple-300">
                <span>
                  {words.length} words • {text.length} characters
                </span>
                {liveTTS && speechSupported && (
                  <span className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                    Live pronunciation active
                  </span>
                )}
              </div>

              <div className="relative">
                <textarea
                  id="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={handleKeyPress}
                  className="w-full h-48 p-4 bg-white/5 border-2 border-white/20 rounded-2xl shadow-inner backdrop-blur text-white placeholder-purple-300 focus:outline-none focus:border-purple-400 focus:ring-4 focus:ring-purple-400/20 transition-all duration-300 text-lg leading-relaxed resize-none"
                  placeholder="Type or paste your text here and watch it come alive..."
                />

                {/* Visual feedback for current word */}
                {liveTTS && currentWordIndex >= 0 && <div className="absolute top-4 right-4 px-3 py-1 bg-green-500 text-white rounded-full text-sm font-medium animate-pulse">Speaking: "{words[currentWordIndex]}"</div>}
              </div>

              <p className="text-xs text-purple-400">Press Ctrl+Enter to convert, or use the button below</p>
            </div>

            {/* Convert Button */}
            <button
              onClick={handleConvert}
              disabled={loading || !text.trim()}
              className="w-full py-4 px-6 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 disabled:from-gray-600 disabled:to-gray-600 text-white font-bold text-lg rounded-2xl shadow-xl transition-all duration-300 transform hover:scale-[1.02] disabled:scale-100 disabled:cursor-not-allowed flex items-center justify-center gap-3"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Converting to Audio...
                </>
              ) : (
                <>
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 14.142M9 17a1 1 0 01-1-1v-4a1 1 0 011-1h1l4-4v12l-4-4H9z" />
                  </svg>
                  Generate High-Quality Audio
                </>
              )}
            </button>
          </div>

          {/* Error Display */}
          {error && (
            <div className="mt-6 p-4 bg-red-500/20 border border-red-400/30 rounded-2xl">
              <div className="flex items-center gap-3">
                <svg className="w-6 h-6 text-red-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div>
                  <h3 className="font-semibold text-red-300">Conversion Error</h3>
                  <p className="text-red-200">{error}</p>
                </div>
              </div>
            </div>
          )}

          {/* Audio Player */}
          {audio && (
            <div className="mt-8 p-6 bg-white/5 rounded-2xl border border-white/10">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">Generated Audio</h2>
                  <p className="text-purple-300">Your text has been converted successfully</p>
                </div>
              </div>

              <audio
                controls
                src={`data:audio/mpeg;base64,${audio}`}
                className="w-full h-12 bg-white/10 rounded-xl"
                style={{
                  filter: "invert(1) hue-rotate(180deg)",
                }}
              >
                Your browser does not support the audio element.
              </audio>

              <div className="flex gap-3 mt-4">
                <a href={`data:audio/mpeg;base64,${audio}`} download="speech.mp3" className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors duration-300 flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Download
                </a>
              </div>
            </div>
          )}

          {/* Feature Info */}
          {!speechSupported && (
            <div className="mt-6 p-4 bg-yellow-500/20 border border-yellow-400/30 rounded-2xl">
              <p className="text-yellow-200">
                <strong>Note:</strong> Live text-to-speech is not supported in your browser. You can still use the main conversion feature.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="text-center mt-8 text-purple-300">
          <p>Powered by advanced text-to-speech technology</p>
        </div>
      </div>
    </main>
  );
}
