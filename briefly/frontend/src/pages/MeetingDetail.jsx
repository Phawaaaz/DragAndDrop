import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { experimental_useObject as useObject } from '@ai-sdk/react';

export default function MeetingDetail() {
  const { id } = useParams();
  const [meeting, setMeeting] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pushing, setPushing] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);

  const { object, submit, isLoading, error: streamError } = useObject({
    api: 'http://localhost:3001/api/analysis/stream',
  });

  useEffect(() => {
    fetch(`http://localhost:3001/api/fireflies/meetings/${id}`)
      .then(r => r.json())
      .then(data => {
        if (data.error) throw new Error(data.error);
        setMeeting(data);
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  function analyze() {
    console.log('Analyze button clicked');
    if (!meeting) {
      console.log('No meeting data available');
      return;
    }
    setError(null);
    const transcript = meeting.sentences?.map(s => `${s.speaker_name}: ${s.text}`).join('\n') || '';
    console.log('Submitting transcript length:', transcript.length);
    console.log('Meeting ID:', meeting.id);
    
    submit({ 
      transcript, 
      title: meeting.title, 
      firefliesId: meeting.id,
      date: meeting.date,
      duration: meeting.duration
    });
  }

  async function pushToNotion() {
    if (!object?.tasks?.length && !object?.summary) return;
    setPushing(true);
    try {
      const res = await fetch('http://localhost:3001/api/notion/push-meeting', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          title: meeting.title,
          summary: object.summary,
          tasks: object.tasks, 
          decisions: object.decisions,
          questions: object.openQuestions
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      showToast(`Meeting pushed to Notion successfully`);
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setPushing(false);
    }
  }

  async function sendToSlack() {
    if (!object) return;
    setSending(true);
    try {
      const res = await fetch('http://localhost:3001/api/slack/send-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          summary: object.summary,
          title: meeting.title,
          tasks: object.tasks,
          decisions: object.decisions,
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      showToast('Summary sent to Slack');
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setSending(false);
    }
  }

  function showToast(msg, type = 'success') {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }

  if (loading) return <div className="p-8 text-gray-400 text-sm">Loading meeting…</div>;
  if (error && !meeting) return <div className="p-8 text-red-500 text-sm">{error}</div>;
  if (!meeting) return null;

  const date = new Date(meeting.date * 1000);
  const hasAnalysis = object != null;

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="p-4 md:p-8 max-w-4xl"
    >
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-4 right-4 px-4 py-2.5 rounded-lg text-white text-sm shadow-promax z-50 ${
              toast.type === 'error' ? 'bg-red-500' : 'bg-green-500'
            }`}
          >
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>

      <Link to="/meetings" className="text-sm text-gray-400 hover:text-gray-600 mb-6 inline-flex items-center gap-2 transition-colors">
        <span>←</span> Back to meetings
      </Link>

      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 tracking-tight text-balance">{meeting.title}</h1>
        <p className="text-gray-500 mt-2 text-sm flex items-center gap-2">
          <span>{date.toLocaleDateString()}</span>
          <span>·</span>
          <span>{Math.round((meeting.duration || 0) / 60)} min</span>
          {meeting.meeting_attendees?.length > 0 && (
            <>
              <span>·</span>
              <span>{meeting.meeting_attendees.length} attendees</span>
            </>
          )}
        </p>
      </div>

      {(error || streamError) && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
          {error || streamError?.message}
        </div>
      )}

      <div className="mb-8 flex flex-wrap gap-3">
        {!hasAnalysis ? (
          <button
            onClick={analyze}
            disabled={isLoading}
            className="px-6 py-2.5 bg-brand-500 text-white rounded-xl font-medium hover:bg-brand-600 disabled:opacity-50 transition-all shadow-soft active:scale-95 text-sm"
          >
            {isLoading ? 'Analyzing Meeting…' : 'Analyze Meeting'}
          </button>
        ) : (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex gap-3">
            <button
              onClick={pushToNotion}
              disabled={pushing || isLoading}
              className="px-5 py-2.5 bg-gray-900 text-white rounded-xl text-sm font-medium hover:bg-gray-800 disabled:opacity-40 transition-all shadow-soft active:scale-95"
            >
              {pushing ? 'Pushing…' : `Push to Notion`}
            </button>
            <button
              onClick={sendToSlack}
              disabled={sending || isLoading}
              className="px-5 py-2.5 bg-green-600 text-white rounded-xl text-sm font-medium hover:bg-green-700 disabled:opacity-40 transition-all shadow-soft active:scale-95"
            >
              {sending ? 'Sending…' : 'Send to Slack'}
            </button>
            <button
              onClick={analyze}
              disabled={isLoading}
              className="px-5 py-2.5 border border-gray-200 text-gray-600 rounded-xl text-sm font-medium hover:bg-gray-50 disabled:opacity-40 transition-all active:scale-95"
            >
              Re-analyze
            </button>
          </motion.div>
        )}
      </div>

      {hasAnalysis && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {object?.summary && (
            <Section title="Summary">
              <p className="text-gray-700 leading-relaxed text-sm text-pretty">{object.summary}</p>
            </Section>
          )}

          {object?.tasks?.length > 0 && (
            <Section title={`Action Items (${object.tasks.length})`}>
              <ul className="space-y-3">
                {object.tasks.map((t, i) => (
                  <motion.li 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    key={i} 
                    className="flex items-start gap-4 p-4 bg-gray-50/50 rounded-xl border border-gray-100"
                  >
                    <PriorityBadge priority={t?.priority} />
                    <div>
                      <p className="text-sm font-medium text-gray-900">{t?.title}</p>
                      {(t?.owner || t?.due) && (
                        <p className="text-xs text-gray-400 mt-1.5 flex items-center gap-2">
                          {t?.owner && <span className="bg-gray-100 px-2 py-0.5 rounded-md font-medium text-gray-500">@{t.owner}</span>}
                          {t?.due && <span>Due: {t.due}</span>}
                        </p>
                      )}
                    </div>
                  </motion.li>
                ))}
              </ul>
            </Section>
          )}

          {object?.decisions?.length > 0 && (
            <Section title={`Decisions (${object.decisions.length})`}>
              <ul className="space-y-3">
                {object.decisions.map((d, i) => (
                  <motion.li 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    key={i} 
                    className="p-4 bg-blue-50/30 border border-blue-100/50 rounded-xl"
                  >
                    <p className="text-sm font-medium text-gray-900">{d?.title}</p>
                    {d?.context && (
                      <p className="text-xs text-gray-500 mt-1">{d.context}</p>
                    )}
                  </motion.li>
                ))}
              </ul>
            </Section>
          )}

          {object?.openQuestions?.length > 0 && (
            <Section title={`Open Questions (${object.openQuestions.length})`}>
              <ul className="space-y-3">
                {object.openQuestions.map((q, i) => (
                  <motion.li
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    key={i}
                    className="p-4 bg-yellow-50/30 border border-yellow-100/50 rounded-xl"
                  >
                    <p className="text-sm text-gray-900">{q?.question}</p>
                    {q?.raisedBy && (
                      <p className="text-xs text-gray-400 mt-1">— {q.raisedBy}</p>
                    )}
                  </motion.li>
                ))}
              </ul>
            </Section>
          )}
        </motion.div>
      )}

      {meeting.sentences?.length > 0 && (
        <details className="mt-10 group">
          <summary className="cursor-pointer text-sm font-medium text-gray-500 hover:text-gray-900 select-none flex items-center gap-2 transition-colors">
            View Full Transcript ({meeting.sentences.length} segments)
          </summary>
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="mt-4 space-y-3 max-h-96 overflow-y-auto bg-white border border-gray-200 rounded-2xl p-5 shadow-inner"
          >
            {meeting.sentences.map((s, i) => (
              <div key={i} className="flex gap-4">
                <span className="text-xs font-semibold text-gray-400 w-24 shrink-0 pt-0.5 truncate text-right">
                  {s.speaker_name}
                </span>
                <p className="text-sm text-gray-700 leading-relaxed text-pretty">{s.text}</p>
              </div>
            ))}
          </motion.div>
        </details>
      )}
    </motion.div>
  );
}

function Section({ title, children }) {
  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-soft">
      <h2 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">
        {title}
      </h2>
      {children}
    </div>
  );
}

function PriorityBadge({ priority }) {
  if (!priority) return null;
  const colors = {
    high: 'bg-red-50 text-red-600 border border-red-100',
    medium: 'bg-yellow-50 text-yellow-600 border border-yellow-100',
    low: 'bg-gray-50 text-gray-500 border border-gray-200',
  };
  return (
    <span
      className={`text-[10px] px-2 py-1 rounded-md font-semibold tracking-wide uppercase shrink-0 mt-0.5 ${
        colors[priority.toLowerCase()] || colors.medium
      }`}
    >
      {priority}
    </span>
  );
}
