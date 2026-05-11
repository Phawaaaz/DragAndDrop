import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus } from 'lucide-react';
import AudioUploader from '../components/AudioUploader';

export default function Meetings() {
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [showUploader, setShowUploader] = useState(false);

  function fetchMeetings() {
    setLoading(true);
    fetch('http://localhost:3001/api/fireflies/meetings')
      .then(r => r.json())
      .then(data => {
        if (data.error) throw new Error(data.error);
        setMeetings(data);
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    fetchMeetings();
  }, []);

  const filtered = meetings.filter(m =>
    m.title?.toLowerCase().includes(search.toLowerCase())
  );

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="p-4 md:p-8"
    >
      <div className="flex items-start justify-between mb-1">
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight text-balance">Meetings</h1>
        <button 
          onClick={() => setShowUploader(true)}
          className="flex items-center gap-2 px-4 py-2 bg-brand-500 text-white rounded-xl text-sm font-medium hover:bg-brand-600 transition-all shadow-soft active:scale-95"
        >
          <Plus size={16} />
          Upload Recording
        </button>
      </div>
      <p className="text-gray-500 mb-6 text-pretty">All your Google Meet transcripts and uploaded recordings</p>

      {showUploader && (
        <AudioUploader 
          onClose={() => setShowUploader(false)} 
          onUploadComplete={() => {
            setShowUploader(false);
            fetchMeetings();
          }} 
        />
      )}

      <input
        type="text"
        placeholder="Search meetings…"
        value={search}
        onChange={e => setSearch(e.target.value)}
        className="w-full max-w-sm mb-6 px-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 shadow-sm transition-all"
      />

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm shadow-sm">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-gray-400 text-sm">Loading…</p>
      ) : (
        <motion.div variants={container} initial="hidden" animate="show" className="space-y-4">
          {filtered.map(m => (
            <motion.div variants={item} key={m.id}>
              <MeetingCard meeting={m} />
            </motion.div>
          ))}
          {filtered.length === 0 && (
            <p className="text-gray-400 text-sm">No meetings found.</p>
          )}
        </motion.div>
      )}
    </motion.div>
  );
}

function MeetingCard({ meeting }) {
  const date = new Date(meeting.date * 1000);
  const attendees = meeting.meeting_attendees || [];

  return (
    <Link
      to={`/meetings/${meeting.id}`}
      className="block bg-white border border-gray-200 rounded-2xl px-6 py-5 hover:border-brand-500 transition-all shadow-soft hover:shadow-promax group"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="font-semibold text-gray-900 group-hover:text-brand-600 transition-colors">{meeting.title}</p>
          <p className="text-sm text-gray-500 mt-1">
            {date.toLocaleDateString()} · {Math.round((meeting.duration || 0) / 60)} min
          </p>
          {attendees.length > 0 && (
            <div className="flex -space-x-2 mt-3">
              {attendees.slice(0, 4).map((a, i) => (
                <div key={i} className="w-7 h-7 rounded-full bg-brand-100 border-2 border-white flex items-center justify-center text-[10px] font-bold text-brand-700 uppercase" title={a.displayName || a.email}>
                  {(a.displayName || a.email || 'A').charAt(0)}
                </div>
              ))}
              {attendees.length > 4 && (
                <div className="w-7 h-7 rounded-full bg-gray-100 border-2 border-white flex items-center justify-center text-[10px] font-bold text-gray-600">
                  +{attendees.length - 4}
                </div>
              )}
            </div>
          )}
        </div>
        <span className="text-brand-500 text-sm font-medium shrink-0 ml-4 opacity-0 group-hover:opacity-100 transition-opacity translate-x-2 group-hover:translate-x-0 transform duration-300">View Details →</span>
      </div>
    </Link>
  );
}
