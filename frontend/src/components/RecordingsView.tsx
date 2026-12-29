import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileAudio,
  Play,
  RefreshCw,
  Search,
  ShieldCheck,
  Upload,
  XCircle,
} from 'lucide-react';
import { api, getToken } from '../api';
import type { Recording, RecordingDetail } from '../types';

interface Props {
  initialRecordingId?: number;
}

export const RecordingsView: React.FC<Props> = ({ initialRecordingId }) => {
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [selected, setSelected] = useState<RecordingDetail | null>(null);
  const [search, setSearch] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [prisonerId, setPrisonerId] = useState('KA-BLR-3011');
  const [callerName, setCallerName] = useState('');
  const [callerRelation, setCallerRelation] = useState('Family');
  const [callerNumber, setCallerNumber] = useState('+919845123456');
  const [jailName, setJailName] = useState('Bengaluru Central Prison');

  const loadRecordings = async (q?: string) => {
    const list = await api.listRecordings(q);
    setRecordings(list);
  };

  const openDetail = async (id: number) => {
    const detail = await api.getRecording(id);
    setSelected(detail);
  };

  useEffect(() => {
    loadRecordings();
  }, []);

  // Auto-poll while any recording is still processing
  useEffect(() => {
    const isProcessing = (s: string) =>
      s === 'uploaded' || s === 'transcribing' || s === 'analysing';
    const needsPoll =
      recordings.some((r) => isProcessing(r.status)) ||
      (selected ? isProcessing(selected.status) : false);
    if (!needsPoll) return;

    const timer = window.setInterval(() => {
      loadRecordings(search || undefined);
      if (selected && isProcessing(selected.status)) {
        openDetail(selected.id);
      }
    }, 2500);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recordings, selected, search]);

  useEffect(() => {
    if (initialRecordingId) {
      openDetail(initialRecordingId);
    }
  }, [initialRecordingId]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    setUploadError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('prisoner_id', prisonerId);
      fd.append('caller_name', callerName);
      fd.append('caller_relation', callerRelation);
      fd.append('caller_number', callerNumber);
      fd.append('jail_name', jailName);
      const created = await api.uploadRecording(fd);
      setFile(null);
      await loadRecordings(search);
      setTimeout(() => openDetail(created.id), 700);
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleRetry = async (id: number) => {
    await api.retryRecording(id);
    await loadRecordings(search);
    if (selected?.id === id) {
      setTimeout(() => openDetail(id), 700);
    }
  };

  const seekTo = (seconds: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = seconds;
      audioRef.current.play().catch(() => {});
    }
  };

  const handleFeedback = async (alertId: number, feedback: 'correct' | 'false_alert') => {
    await api.updateAlert(alertId, { feedback, status: 'acknowledged' });
    if (selected) openDetail(selected.id);
  };

  const handleSpeakerEdit = async (segId: number, currentSpeaker: string) => {
    if (!selected) return;
    const next = currentSpeaker === 'Prisoner' ? 'Visitor' : 'Prisoner';
    await api.updateSegmentSpeaker(selected.id, segId, next);
    openDetail(selected.id);
  };

  const statusBadge = (status: string) => {
    switch (status) {
      case 'done':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'failed':
        return 'bg-red-50 text-red-700 border-red-200';
      case 'excluded_privileged':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      default:
        return 'bg-amber-50 text-amber-700 border-amber-200';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Recorded Audio Analysis</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Tamper-hashed ingestion, speaker-separated transcription, and one-click evidence playback
        </p>
      </div>

      {/* Upload Card */}
      <form onSubmit={handleUpload} className="saas-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700">
              <Upload className="w-4 h-4" />
            </div>
            Ingest Authorised Call Recording
          </div>
          <span className="text-[11px] text-slate-500 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            SHA-256 + Lawyer Exclusion Active
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <input
            type="text"
            placeholder="Prisoner ID (e.g. KA-BLR-3011)"
            value={prisonerId}
            onChange={(e) => setPrisonerId(e.target.value)}
            required
            className="saas-input rounded-xl px-3.5 py-2.5 font-mono"
          />
          <input
            type="text"
            placeholder="Caller Name (optional)"
            value={callerName}
            onChange={(e) => setCallerName(e.target.value)}
            className="saas-input rounded-xl px-3.5 py-2.5"
          />
          <input
            type="text"
            placeholder="Caller Number (+91...)"
            value={callerNumber}
            onChange={(e) => setCallerNumber(e.target.value)}
            required
            className="saas-input rounded-xl px-3.5 py-2.5 font-mono"
          />
          <select
            value={callerRelation}
            onChange={(e) => setCallerRelation(e.target.value)}
            className="saas-input rounded-xl px-3.5 py-2.5"
          >
            <option>Family</option>
            <option>Friend</option>
            <option>Lawyer</option>
            <option>Other</option>
          </select>
          <input
            type="text"
            placeholder="Jail Name"
            value={jailName}
            onChange={(e) => setJailName(e.target.value)}
            required
            className="saas-input rounded-xl px-3.5 py-2.5"
          />
          <input
            type="file"
            accept="audio/*"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            required
            className="saas-input rounded-xl px-3 py-2 text-slate-600 file:mr-3 file:py-0.5 file:px-2.5 file:rounded-lg file:border-0 file:text-xs file:bg-emerald-50 file:text-emerald-700 file:font-semibold"
          />
        </div>
        {uploadError && <p className="text-xs text-red-600">{uploadError}</p>}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={uploading || !file}
            className="btn-emerald px-5 py-2.5 font-semibold rounded-xl text-xs disabled:opacity-50"
          >
            {uploading ? 'Processing Pipeline...' : 'Upload & Analyse'}
          </button>
        </div>
      </form>

      {/* Search + List + Detail Split */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-2 saas-card rounded-2xl p-4 space-y-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search transcript, prisoner ID, phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && loadRecordings(search)}
                className="w-full saas-input rounded-xl pl-9 pr-3 py-2 text-xs"
              />
            </div>
            <button
              onClick={() => loadRecordings(search)}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-medium text-slate-700 transition"
            >
              Search
            </button>
          </div>

          <div className="space-y-2.5 max-h-[560px] overflow-y-auto pr-1">
            {recordings.map((rec) => (
              <div
                key={rec.id}
                onClick={() => openDetail(rec.id)}
                className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                  selected?.id === rec.id
                    ? 'bg-emerald-50/70 border-emerald-500/50 shadow-sm'
                    : 'bg-[#FAFBFB] border-[#ECEFEF] hover:bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900 truncate">
                    <span className="font-mono text-emerald-700">{rec.prisoner_id}</span> ·{' '}
                    {rec.filename}
                  </span>
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${statusBadge(
                      rec.status
                    )}`}
                  >
                    {rec.status}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 mt-1.5 flex items-center justify-between">
                  <span>
                    {rec.caller_relation} ({rec.caller_number})
                  </span>
                  {rec.alert_count > 0 && (
                    <span className="text-red-600 font-semibold">{rec.alert_count} flags</span>
                  )}
                </div>
                {rec.repeated_flagged_number && (
                  <div className="mt-1.5 text-[10px] text-amber-700 font-medium">
                    ⚠ Repeated flagged calls from this number
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Detail / Audio Player / Transcript Viewer */}
        <div className="lg:col-span-3 saas-card rounded-2xl p-6">
          {!selected ? (
            <div className="flex flex-col items-center justify-center text-slate-400 py-28 gap-3">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <FileAudio className="w-8 h-8 text-slate-400" />
              </div>
              <p className="text-sm text-slate-500">
                Select a recording to inspect its transcript, audio playback, and AI flags.
              </p>
            </div>
          ) : (
            <div className="space-y-5 animate-fade-in-up">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{selected.filename}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Prisoner: <span className="font-mono text-slate-800">{selected.prisoner_id}</span> ·
                    Caller: {selected.caller_relation} ({selected.caller_number}) · {selected.jail_name}
                  </p>
                  <p className="text-[11px] text-slate-400 font-mono mt-1">
                    SHA-256: {selected.file_hash.slice(0, 28)}...
                  </p>
                </div>
                {selected.status === 'failed' && (
                  <button
                    onClick={() => handleRetry(selected.id)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-xl text-xs font-medium"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Retry
                  </button>
                )}
              </div>

              {selected.low_confidence && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2.5">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  Low transcription confidence detected. Officer should listen to the audio personally.
                </div>
              )}

              {selected.error_message && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                  {selected.error_message}
                </div>
              )}

              <div className="p-3 rounded-2xl bg-[#FAFBFB] border border-[#E6E9E8]">
                <audio
                  ref={audioRef}
                  controls
                  className="w-full"
                  src={`/api/recordings/${selected.id}/audio?token=${encodeURIComponent(
                    getToken() || ''
                  )}`}
                />
              </div>

              {/* AI Flagged Moments */}
              {selected.alerts.length > 0 && (
                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    AI Flagged Moments ({selected.alerts.length})
                  </h4>
                  {selected.alerts.map((a) => (
                    <div
                      key={a.id}
                      className="p-4 rounded-xl bg-red-50/60 border border-red-200 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold uppercase text-red-700">
                            {a.category.replace('_', ' ')} ({a.priority})
                          </span>
                          <button
                            onClick={() => seekTo(a.start_time)}
                            className="flex items-center gap-1 text-[11px] font-mono px-2.5 py-1 rounded-lg bg-white border border-red-200 hover:bg-red-100/50 text-slate-800 transition"
                          >
                            <Play className="w-3 h-3 text-emerald-700" /> {a.start_time.toFixed(1)}s
                          </button>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleFeedback(a.id, 'correct')}
                            className={`flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg border transition ${
                              a.feedback === 'correct'
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : 'bg-white border-slate-200 text-slate-700 hover:border-emerald-500'
                            }`}
                          >
                            <CheckCircle2 className="w-3 h-3" /> Correct Alert
                          </button>
                          <button
                            onClick={() => handleFeedback(a.id, 'false_alert')}
                            className={`flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg border transition ${
                              a.feedback === 'false_alert'
                                ? 'bg-slate-800 border-slate-800 text-white'
                                : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
                            }`}
                          >
                            <XCircle className="w-3 h-3" /> False Alert
                          </button>
                        </div>
                      </div>
                      <p className="text-xs text-slate-900 font-medium italic">"{a.quote}"</p>
                      <p className="text-xs text-slate-600">{a.reason}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Transcript Segments */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Transcript (click timestamp to play · click speaker to swap)
                </h4>
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {selected.segments.map((seg) => (
                    <div
                      key={seg.id}
                      className="p-3 rounded-xl bg-[#FAFBFB] border border-[#ECEFEF] hover:border-slate-300 flex items-start gap-3 text-xs transition"
                    >
                      <button
                        onClick={() => seekTo(seg.start_time)}
                        className="shrink-0 font-mono text-emerald-700 hover:underline pt-0.5 font-medium"
                      >
                        [{seg.start_time.toFixed(1)}s]
                      </button>
                      <div className="flex-1">
                        <button
                          onClick={() => handleSpeakerEdit(seg.id, seg.speaker)}
                          title="Click to toggle speaker label"
                          className={`font-semibold hover:underline mr-2 ${
                            seg.speaker === 'Prisoner' ? 'text-slate-900' : 'text-emerald-700'
                          }`}
                        >
                          {seg.speaker}:
                        </button>
                        <span className="text-slate-700 leading-relaxed">{seg.text}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
