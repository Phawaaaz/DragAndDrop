import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

export default function Meetings() {
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');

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

  const filtered = meetings.filter(m =>
    m.title?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Meetings</h1>
      <p className="text-gray-500 mb-6">All your Google Meet transcripts from Fireflies</p>

      <input
        type="text"
        placeholder="Search meetings…"
        value={search}
        onChange={e => setSearch(e.target.value)}
        className="w-full max-w-sm mb-6 px-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
      />

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-gray-400 text-sm">Loading…</p>
      ) : (
        <div className="space-y-3">
          {filtered.map(m => (
            <MeetingCard key={m.id} meeting={m} />
          ))}
          {filtered.length === 0 && (
            <p className="text-gray-400 text-sm">No meetings found.</p>
          )}
        </div>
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
