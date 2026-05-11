import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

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

  const totalMinutes = meetings.reduce((sum, m) => sum + (m.duration || 0), 0);
  const thisWeek = meetings.filter(m => isThisWeek(m.date)).length;
  const recent = meetings.slice(0, 5);

  return (
    <div className="p-4 md:p-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Dashboard</h1>
      <p className="text-gray-500 mb-8">Your meeting intelligence overview</p>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-5 mb-8">
        <StatCard label="Total Meetings" value={loading ? '…' : meetings.length} />
        <StatCard label="Total Minutes" value={loading ? '…' : Math.round(totalMinutes / 60)} />
        <StatCard label="This Week" value={loading ? '…' : thisWeek} />
      </div>

      <h2 className="text-lg font-semibold text-gray-800 mb-4">Recent Meetings</h2>
      {loading ? (
        <p className="text-gray-400 text-sm">Loading…</p>
      ) : (
        <div className="space-y-3">
          {recent.map(m => (
            <MeetingRow key={m.id} meeting={m} />
          ))}
          {recent.length === 0 && (
            <p className="text-gray-400 text-sm">No meetings found.</p>
          )}
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-soft hover:shadow-md transition-shadow">
      <p className="text-sm text-gray-500 mb-1">{label}</p>
      <p className="text-3xl font-bold text-brand-500">{value}</p>
    </div>
  );
}

function MeetingRow({ meeting }) {
  const date = new Date(meeting.date * 1000);
  return (
    <Link
      to={`/meetings/${meeting.id}`}
      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-0 bg-white border border-gray-200 rounded-xl px-5 py-4 hover:border-brand-500 transition-all shadow-soft hover:shadow-promax group"
    >
      <div>
        <p className="font-medium text-gray-900 group-hover:text-brand-600 transition-colors">{meeting.title}</p>

        <p className="text-sm text-gray-400">{date.toLocaleDateString()}</p>
      </div>
      <span className="text-xs text-gray-400">
        {Math.round((meeting.duration || 0) / 60)} min
      </span>
    </Link>
  );
}

function isThisWeek(timestamp) {
  if (!timestamp) return false;
  const date = new Date(timestamp * 1000);
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  return date >= weekAgo;
}
