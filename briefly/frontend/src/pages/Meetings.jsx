import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

const PRESETS = [
  { label: 'All time', days: null },
  { label: 'This week', days: 7 },
  { label: 'This month', days: 30 },
  { label: 'Last 3 months', days: 90 },
];

export default function Meetings() {
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [preset, setPreset] = useState(PRESETS[0]);
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  useEffect(() => {
    fetch('/api/fireflies/meetings')
      .then(r => r.json())
      .then(data => {
        if (data.error) throw new Error(data.error);
        setMeetings(data);
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered = meetings.filter(m => {
    if (!m.title?.toLowerCase().includes(search.toLowerCase())) return false;

    const meetingDate = new Date(m.date * 1000);

    if (customFrom || customTo) {
      if (customFrom && meetingDate < new Date(customFrom)) return false;
      if (customTo && meetingDate > new Date(customTo + 'T23:59:59')) return false;
      return true;
    }

    if (preset.days) {
      const cutoff = new Date(Date.now() - preset.days * 24 * 60 * 60 * 1000);
      return meetingDate >= cutoff;
    }

    return true;
  });

  function handlePreset(p) {
    setPreset(p);
    setCustomFrom('');
    setCustomTo('');
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Meetings</h1>
      <p className="text-gray-500 mb-6">All your Google Meet transcripts from Fireflies</p>

      <div className="flex flex-wrap items-center gap-3 mb-6">
        <input
          type="text"
          placeholder="Search meetings…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-56 px-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
        />

        <div className="flex gap-1.5">
          {PRESETS.map(p => (
            <button
              key={p.label}
              onClick={() => handlePreset(p)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                preset.label === p.label && !customFrom && !customTo
                  ? 'bg-brand-500 text-white'
                  : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <input
            type="date"
            value={customFrom}
            onChange={e => { setCustomFrom(e.target.value); setPreset(PRESETS[0]); }}
            className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
          <span className="text-gray-400 text-xs">to</span>
          <input
            type="date"
            value={customTo}
            onChange={e => { setCustomTo(e.target.value); setPreset(PRESETS[0]); }}
            className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
          {(customFrom || customTo) && (
            <button
              onClick={() => { setCustomFrom(''); setCustomTo(''); }}
              className="text-xs text-gray-400 hover:text-red-500 transition-colors"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-gray-400 text-sm">Loading…</p>
      ) : (
        <>
          <p className="text-xs text-gray-400 mb-3">
            {filtered.length} meeting{filtered.length !== 1 ? 's' : ''}
          </p>
          <div className="space-y-3">
            {filtered.map(m => (
              <MeetingCard key={m.id} meeting={m} />
            ))}
            {filtered.length === 0 && (
              <p className="text-gray-400 text-sm">No meetings match the current filters.</p>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function MeetingCard({ meeting }) {
  const date = new Date(meeting.date * 1000);
  const attendees = meeting.meeting_attendees || [];

  return (
    <Link
      to={`/meetings/${meeting.id}`}
      className="block bg-white border border-gray-200 rounded-xl px-5 py-4 hover:border-brand-500 transition-colors"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="font-semibold text-gray-900">{meeting.title}</p>
          <p className="text-sm text-gray-400 mt-0.5">
            {date.toLocaleDateString()} · {Math.round((meeting.duration || 0) / 60)} min
          </p>
          {attendees.length > 0 && (
            <p className="text-xs text-gray-400 mt-1">
              {attendees
                .map(a => a.displayName || a.email)
                .slice(0, 3)
                .join(', ')}
              {attendees.length > 3 && ` +${attendees.length - 3} more`}
            </p>
          )}
        </div>
        <span className="text-brand-500 text-sm font-medium shrink-0 ml-4">Analyze →</span>
      </div>
    </Link>
  );
}
