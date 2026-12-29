import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  Mic,
  Play,
  Radio,
  ShieldAlert,
  Square,
} from 'lucide-react';
import { getToken } from '../api';

interface Segment {
  id: number;
  speaker: string;
  start_time: number;
  end_time: number;
  text: string;
}

interface FlagItem {
  segment_ids: number[];
  category: string;
  priority: string;
  start_time: number;
  end_time: number;
  reason: string;
}

function formatMMSS(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export const LiveRecordView: React.FC = () => {
  const [recording, setRecording] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState('');

  // Stage 2 live stream state
  const [liveSegments, setLiveSegments] = useState<Segment[]>([]);
  const [liveAlerts, setLiveAlerts] = useState<FlagItem[]>([]);

  // Stage 1 final result state
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [finalSegments, setFinalSegments] = useState<Segment[]>([]);
  const [finalFlags, setFinalFlags] = useState<FlagItem[]>([]);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      wsRef.current?.close();
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const startRecording = async () => {
    setError('');
    setLiveSegments([]);
    setLiveAlerts([]);
    setFinalSegments([]);
    setFinalFlags([]);
    setAudioUrl(null);
    setElapsed(0);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Stage 1 MediaRecorder (captures full audio for Batch Sarvam STT)
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        runStage1BatchAnalysis(blob);
      };
      mediaRecorderRef.current = recorder;
      recorder.start(500);

      // Stage 2 WebSocket + 16kHz PCM streamer
      const sessionId = `rec-${Date.now()}`;
      const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
      const ws = new WebSocket(`${proto}://${window.location.host}/ws/live-record/${sessionId}`);
      wsRef.current = ws;

      ws.onmessage = (ev) => {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'live_transcript' && msg.segment) {
          setLiveSegments((prev) => [...prev, msg.segment]);
        } else if (msg.type === 'possible_threat' && msg.alert) {
          setLiveAlerts((prev) => [...prev, msg.alert]);
        } else if (msg.type === 'error' && msg.message) {
          setError(msg.message);
        }
      };

      const audioCtx = new AudioContext({ sampleRate: 16000 });
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const processor = audioCtx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      processor.onaudioprocess = (e) => {
        if (ws.readyState !== WebSocket.OPEN) return;
        const float32 = e.inputBuffer.getChannelData(0);
        const int16 = new Int16Array(float32.length);
        for (let i = 0; i < float32.length; i++) {
          const s = Math.max(-1, Math.min(1, float32[i]));
          int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
        }
        ws.send(
          JSON.stringify({
            type: 'audio_chunk',
            audio: arrayBufferToBase64(int16.buffer),
          })
        );
      };

      source.connect(processor);
      processor.connect(audioCtx.destination);

      setRecording(true);
      timerRef.current = window.setInterval(() => {
        setElapsed((prev) => prev + 1);
      }, 1000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Microphone access denied or unavailable.');
    }
  };

  const stopRecording = () => {
    setRecording(false);
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      const wsToClose = wsRef.current;
      wsToClose.send(JSON.stringify({ type: 'stop' }));
      window.setTimeout(() => {
        if (wsToClose.readyState === WebSocket.OPEN) wsToClose.close();
      }, 1500);
    }
    processorRef.current?.disconnect();
    audioCtxRef.current?.close();
    streamRef.current?.getTracks().forEach((t) => t.stop());

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const runStage1BatchAnalysis = async (blob: Blob) => {
    setAnalyzing(true);
    try {
      const fd = new FormData();
      fd.append('file', blob, 'live_recording.webm');
      const token = getToken();
      const res = await fetch('/api/live-record/analyze', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: fd,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: res.statusText }));
        throw new Error(err.detail || 'Batch analysis failed');
      }

      const data = await res.json();
      setFinalSegments(data.segments || []);
      setFinalFlags(data.flags || []);
      if (data.audio_url) {
        const t = token ? `?token=${encodeURIComponent(token)}` : '';
        setAudioUrl(`${data.audio_url}${t}`);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to analyze recording.');
    } finally {
      setAnalyzing(false);
    }
  };

  const seekTo = (sec: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = sec;
      audioRef.current.play().catch(() => {});
    }
  };

  const flagBySegmentId = new Map<number, FlagItem>();
  for (const f of finalFlags) {
    for (const id of f.segment_ids) {
      if (!flagBySegmentId.has(id)) flagBySegmentId.set(id, f);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Live Record &amp; Threat Analysis
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Stage 2 live streaming STT (90s rolling check) + Stage 1 final Sarvam Batch diarization &amp; LLM screening
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3.5 py-2 rounded-xl bg-white border border-[#E6E9E8] font-mono text-sm font-bold text-slate-900 flex items-center gap-2">
            {recording && <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />}
            <span>{formatMMSS(elapsed)}</span>
          </div>

          {!recording ? (
            <button
              type="button"
              onClick={startRecording}
              disabled={analyzing}
              className="btn-emerald px-5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 disabled:opacity-50"
            >
              <Mic className="w-4 h-4" />
              Start
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold flex items-center gap-2 shadow-sm transition"
            >
              <Square className="w-4 h-4" />
              Stop
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Stage 2: Live Streaming Alerts & Transcript */}
      {(recording || liveSegments.length > 0 || liveAlerts.length > 0) && (
        <div className="saas-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Radio className={`w-4 h-4 ${recording ? 'text-emerald-600 animate-pulse' : 'text-slate-400'}`} />
              Stage 2 — Live Streaming Transcript (90s Rolling Window)
            </div>
            <span className="text-[11px] font-mono text-slate-500">saaras:v4 · codemix · kn-IN</span>
          </div>

          {liveAlerts.length > 0 && (
            <div className="space-y-2">
              {liveAlerts.map((a, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 flex items-start gap-3 text-xs"
                >
                  <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-amber-900 uppercase">
                      Possible Threat: {a.category.replace('_', ' ')} ({a.priority}) [
                      {formatMMSS(a.start_time)} - {formatMMSS(a.end_time)}]
                    </div>
                    <p className="text-amber-800 mt-0.5">{a.reason}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="max-h-56 overflow-y-auto space-y-2 bg-[#FAFBFB] border border-[#E6E9E8] rounded-xl p-4">
            {liveSegments.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">
                Listening for speech via Sarvam streaming STT...
              </p>
            ) : (
              liveSegments.map((s) => (
                <div key={s.id} className="text-xs flex items-start gap-2.5">
                  <span className="font-mono text-emerald-700 shrink-0">
                    [{formatMMSS(s.start_time)} - {formatMMSS(s.end_time)}]
                  </span>
                  <span className="text-slate-800">{s.text}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Stage 1: Final Batch Result */}
      {analyzing && (
        <div className="saas-card rounded-2xl p-8 flex flex-col items-center justify-center gap-2 text-sm text-slate-700">
          <div className="flex items-center gap-3 font-semibold">
            <Loader2 className="w-5 h-5 animate-spin text-emerald-700" />
            <span>Running Stage 1: Sarvam Batch Diarization + Sarvam-105B Screening...</span>
          </div>
          <p className="text-xs text-slate-500">
            Batch diarization typically takes 20–45 seconds on Sarvam servers. Please wait.
          </p>
        </div>
      )}

      {!analyzing && finalSegments.length > 0 && (
        <div className="saas-card rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900">
              Stage 1 — Final Diarized Transcript &amp; Threat Screening
            </h2>
            <span className="text-xs font-mono text-slate-500">
              {finalSegments.length} segments · {finalFlags.length} flagged
            </span>
          </div>

          {audioUrl && (
            <div className="p-3 rounded-2xl bg-[#FAFBFB] border border-[#E6E9E8]">
              <audio ref={audioRef} controls src={audioUrl} className="w-full" />
            </div>
          )}

          <div className="space-y-2.5">
            {finalSegments.map((seg) => {
              const flag = flagBySegmentId.get(seg.id);
              return (
                <div
                  key={seg.id}
                  onClick={() => seekTo(seg.start_time)}
                  className={`p-3.5 rounded-xl border cursor-pointer transition ${
                    flag
                      ? 'bg-red-50/70 border-red-300 hover:bg-red-50'
                      : 'bg-[#FAFBFB] border-[#ECEFEF] hover:bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start gap-3 text-xs">
                    <span className="font-mono text-emerald-700 font-semibold shrink-0 flex items-center gap-1 pt-0.5">
                      <Play className="w-3 h-3" />[{formatMMSS(seg.start_time)} -{' '}
                      {formatMMSS(seg.end_time)}]
                    </span>
                    <div className="flex-1 space-y-1">
                      <div>
                        <span className="font-bold text-slate-900 mr-2">{seg.speaker}:</span>
                        <span className="text-slate-800">{seg.text}</span>
                      </div>
                      {flag && (
                        <div className="pt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-red-100 text-red-800">
                            {flag.category.replace('_', ' ')} · {flag.priority}
                          </span>
                          <span className="text-red-800 font-medium">{flag.reason}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
