import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Play, Radio, ShieldAlert } from 'lucide-react';
import { api } from '../api';

interface LiveLine {
  speaker: string;
  start_time: number;
  text: string;
  simulated?: boolean;
}

interface LiveAlert {
  category: string;
  priority: string;
  quote: string;
  reason: string;
  latency_ms?: number;
}

export const LiveMonitorView: React.FC = () => {
  const [callId, setCallId] = useState('call-demo-01');
  const [connected, setConnected] = useState(false);
  const [lines, setLines] = useState<LiveLine[]>([]);
  const [liveAlert, setLiveAlert] = useState<LiveAlert | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  const connect = () => {
    if (wsRef.current) wsRef.current.close();
    const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const ws = new WebSocket(`${proto}://${window.location.host}/ws/live/${callId}`);
    ws.onopen = () => setConnected(true);
    ws.onclose = () => setConnected(false);
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.type === 'transcript') {
        setLines((prev) => [...prev, msg]);
      } else if (msg.type === 'live_alert') {
        setLiveAlert(msg);
      }
    };
    wsRef.current = ws;
  };

  useEffect(() => {
    connect();
    return () => wsRef.current?.close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [callId]);

  const startSimulatedDemo = async () => {
    setLines([]);
    setLiveAlert(null);
    await api.triggerSimulatedCall(callId);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Live Call Monitoring</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Near real-time transcript stream with rolling 90s context screening · Calls are never cut automatically
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div
            className={`flex items-center gap-2 text-xs px-3.5 py-2 rounded-xl border ${
              connected
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700 font-medium'
                : 'bg-slate-100 border-slate-200 text-slate-500'
            }`}
          >
            <Radio className={`w-3.5 h-3.5 ${connected ? 'animate-pulse' : ''}`} />
            <span>{connected ? 'Stream Connected' : 'Disconnected'}</span>
            {connected && (
              <div className="flex items-end gap-0.5 h-3 ml-1">
                <span className="w-0.5 h-3 bg-emerald-600 rounded-full waveform-bar" />
                <span
                  className="w-0.5 h-3 bg-emerald-600 rounded-full waveform-bar"
                  style={{ animationDelay: '0.2s' }}
                />
                <span
                  className="w-0.5 h-3 bg-emerald-600 rounded-full waveform-bar"
                  style={{ animationDelay: '0.4s' }}
                />
              </div>
            )}
          </div>
          <button
            onClick={startSimulatedDemo}
            className="btn-emerald flex items-center gap-1.5 px-4 py-2 font-semibold rounded-xl text-xs"
          >
            <Play className="w-3.5 h-3.5" /> Run Simulated Live Call
          </button>
        </div>
      </div>

      {liveAlert && (
        <div className="saas-card p-5 rounded-2xl border-red-300 bg-red-50 flex items-start justify-between gap-4 animate-fade-in-up">
          <div className="flex items-start gap-3.5">
            <div className="p-2.5 rounded-xl bg-red-100 text-red-600 animate-pulse">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <div className="text-sm font-bold text-red-800 uppercase tracking-wide">
                LIVE THREAT ALERT: {liveAlert.category.replace('_', ' ')} ({liveAlert.priority})
              </div>
              <p className="text-sm text-slate-900 font-medium italic mt-1">"{liveAlert.quote}"</p>
              <p className="text-xs text-red-700 mt-1">{liveAlert.reason}</p>
              {liveAlert.latency_ms !== undefined && (
                <p className="text-[11px] font-mono text-red-600 mt-1.5">
                  Speech-to-alert latency: {liveAlert.latency_ms} ms
                </p>
              )}
            </div>
          </div>
          <button
            onClick={() => setLiveAlert(null)}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-xl transition shrink-0"
          >
            Acknowledge
          </button>
        </div>
      )}

      <div className="saas-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>Channel ID:</span>
            <input
              value={callId}
              onChange={(e) => setCallId(e.target.value)}
              className="saas-input rounded-lg px-2.5 py-1 font-mono text-xs"
            />
          </div>
          <span className="text-[11px] text-slate-600 flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            Phone Banner: "This call is being monitored"
          </span>
        </div>

        <div className="min-h-[340px] rounded-2xl bg-[#FAFBFB] border border-[#E6E9E8] p-5 space-y-3">
          {lines.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-slate-400 gap-2">
              <Radio className="w-7 h-7 opacity-40" />
              <p className="text-sm">
                Waiting for live audio stream... Click "Run Simulated Live Call" for a live demo.
              </p>
            </div>
          ) : (
            lines.map((l, idx) => (
              <div
                key={idx}
                className={`flex items-start gap-3 text-xs p-3.5 rounded-xl border animate-fade-in-up ${
                  l.speaker === 'Prisoner'
                    ? 'bg-white border-slate-200'
                    : 'bg-emerald-50/60 border-emerald-200'
                }`}
              >
                <span className="font-mono text-emerald-700 font-medium shrink-0">
                  [{l.start_time.toFixed(1)}s]
                </span>
                <span className="font-bold text-slate-900 shrink-0">{l.speaker}:</span>
                <span className="text-slate-700 flex-1 leading-relaxed">{l.text}</span>
                {l.simulated && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-500">
                    simulated
                  </span>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
