import React, { useState } from 'react';
import { Download, Loader2, Volume2, AlertCircle, Sparkles } from 'lucide-react';
import { getToken } from '../api';

const PRESET_TEXT = 'ಈ call ಅನ್ನು monitor ಮಾಡಲಾಗುತ್ತಿದೆ.';
const MAX_CHARS = 3500;

export const TtsTestView: React.FC = () => {
  const [text, setText] = useState(PRESET_TEXT);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  const handleSpeak = async () => {
    setError('');
    const trimmed = text.trim();
    if (!trimmed) {
      setError('Please enter text before clicking Speak.');
      return;
    }
    if (trimmed.length > MAX_CHARS) {
      setError(`Text exceeds ${MAX_CHARS} character limit.`);
      return;
    }

    setLoading(true);
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }

    try {
      const token = getToken();
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ text: trimmed }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({ detail: res.statusText }));
        throw new Error(errData.detail || 'TTS request failed');
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      setAudioUrl(url);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to generate speech');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Sarvam Text-to-Speech Test
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Model: <span className="font-mono text-slate-700">bulbul:v4-flash</span> · Speaker:{' '}
          <span className="font-mono text-slate-700">shubh_enhi_ads</span> · Language:{' '}
          <span className="font-mono text-slate-700">kn-IN</span> · 24 kHz
        </p>
      </div>

      <div className="saas-card rounded-2xl p-6 space-y-5 max-w-3xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-700">
            Announcement / Kannada-English Text
          </span>
          <button
            type="button"
            onClick={() => setText(PRESET_TEXT)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100 text-xs font-medium transition"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Preset: &ldquo;{PRESET_TEXT}&rdquo;
          </button>
        </div>

        <div>
          <textarea
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Enter Kannada or Kannada-English text..."
            className="w-full saas-input rounded-xl p-3.5 text-sm leading-relaxed"
          />
          <div className="flex items-center justify-between mt-1.5 text-xs">
            <span className="text-slate-400">
              API key is read exclusively from backend <code className="text-slate-600">.env</code>
            </span>
            <span
              className={`font-mono ${
                text.length > MAX_CHARS ? 'text-red-600 font-semibold' : 'text-slate-500'
              }`}
            >
              {text.length} / {MAX_CHARS}
            </span>
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleSpeak}
            disabled={loading || text.trim().length === 0 || text.length > MAX_CHARS}
            className="btn-emerald px-5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating Speech...
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4" />
                Speak
              </>
            )}
          </button>

          {audioUrl && (
            <a
              href={audioUrl}
              download="sarvam_announcement.mp3"
              className="px-4 py-2.5 rounded-xl border border-[#E6E9E8] bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-2 transition"
            >
              <Download className="w-4 h-4 text-emerald-700" />
              Download Audio
            </a>
          )}
        </div>

        {audioUrl && (
          <div className="p-3.5 rounded-2xl bg-[#FAFBFB] border border-[#E6E9E8]">
            <audio controls autoPlay src={audioUrl} className="w-full" />
          </div>
        )}
      </div>
    </div>
  );
};
