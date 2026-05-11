import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';

export default function MeetingDetail() {
  const { id } = useParams();
  const [meeting, setMeeting] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [pushing, setPushing] = useState(false);
  const [sending, setSending] = useState(false);
  const [notionSynced, setNotionSynced] = useState(false);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    fetch(`/api/fireflies/meetings/${id}`)
      .then(r => r.json())
      .then(data => {
        if (data.error) throw new Error(data.error);
        setMeeting(data);
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));

    const synced = JSON.parse(localStorage.getItem('briefly_notion_synced') || '[]');
    setNotionSynced(synced.includes(id));
  }, [id]);

  useEffect(() => {
    if (!analysis?.tasks?.length || !meeting) return;
    const stored = JSON.parse(localStorage.getItem('briefly_todos') || '[]');
    const next = [
      ...stored.filter(t => t.meetingId !== meeting.id),
      ...analysis.tasks.map(t => ({ ...t, done: false, meeting: meeting.title, meetingId: meeting.id })),
    ];
    localStorage.setItem('briefly_todos', JSON.stringify(next));
  }, [analysis, meeting]);

  async function analyze() {
    if (!meeting) return;
    setAnalyzing(true);
    setError(null);
    try {
      const transcript =
        meeting.sentences?.map(s => `${s.speaker_name}: ${s.text}`).join('\n') || '';
      const res = await fetch('/api/analysis/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript, title: meeting.title }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setAnalysis(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setAnalyzing(false);
    }
  }

  async function pushToNotion() {
    if (!analysis?.tasks?.length) return;
    setPushing(true);
    try {
      const res = await fetch('/api/notion/push-tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tasks: analysis.tasks, meetingTitle: meeting.title }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      const synced = JSON.parse(localStorage.getItem('briefly_notion_synced') || '[]');
      if (!synced.includes(id)) {
        localStorage.setItem('briefly_notion_synced', JSON.stringify([...synced, id]));
      }
      setNotionSynced(true);
      showToast(`${data.pushed} tasks pushed to Notion`);
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setPushing(false);
    }
  }

  async function sendToSlack() {
    if (!analysis) return;
    setSending(true);
    try {
      const res = await fetch('/api/slack/send-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          summary: analysis.summary,
          title: meeting.title,
          tasks: analysis.tasks,
          decisions: analysis.decisions,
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

  return (
    <div className="p-8 max-w-4xl">
      {toast && (
        <div
          className={`fixed top-4 right-4 px-4 py-2.5 rounded-lg text-white text-sm shadow-lg z-50 ${
            toast.type === 'error' ? 'bg-red-500' : 'bg-green-500'
          }`}
        >
          {toast.msg}
        </div>
      )}

      <Link to="/meetings" className="text-sm text-gray-400 hover:text-gray-600 mb-4 inline-block">
        ← Back to meetings
      </Link>

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{meeting.title}</h1>
        <p className="text-gray-400 mt-1 text-sm">
          {date.toLocaleDateString()} · {Math.round((meeting.duration || 0) / 60)} min
          {meeting.meeting_attendees?.length
            ? ` · ${meeting.meeting_attendees.length} attendees`
            : ''}
        </p>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}

      <div className="mb-8 flex flex-wrap gap-3">
        {!analysis ? (
          <button
            onClick={analyze}
            disabled={analyzing}
            className="px-6 py-2.5 bg-brand-500 text-white rounded-lg font-medium hover:bg-brand-600 disabled:opacity-50 transition-colors text-sm"
          >
            {analyzing ? 'Analyzing with Claude…' : 'Analyze with Claude AI'}
          </button>
        ) : (
          <>
            <button
              onClick={pushToNotion}
              disabled={pushing || !analysis.tasks?.length}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-40 ${
                notionSynced
                  ? 'bg-green-50 text-green-700 border border-green-200 hover:bg-green-100'
                  : 'bg-gray-900 text-white hover:bg-gray-700'
              }`}
            >
              {pushing
                ? 'Pushing…'
                : notionSynced
                ? `Synced to Notion (${analysis.tasks?.length || 0} tasks) ✓`
                : `Push ${analysis.tasks?.length || 0} Tasks to Notion`}
            </button>
            <button
              onClick={sendToSlack}
              disabled={sending}
              className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-40 transition-colors"
            >
              {sending ? 'Sending…' : 'Send Summary to Slack'}
            </button>
            <button
              onClick={analyze}
              disabled={analyzing}
              className="px-4 py-2 border border-gray-200 text-gray-600 rounded-lg text-sm font-medium hover:bg-gray-50 disabled:opacity-40 transition-colors"
            >
              Re-analyze
            </button>
          </>
        )}
      </div>

      {analysis && (
        <div className="space-y-5">
          <Section title="Summary">
            <p className="text-gray-700 leading-relaxed text-sm">{analysis.summary}</p>
          </Section>

          <Section title={`Action Items (${analysis.tasks?.length || 0})`}>
            {analysis.tasks?.length ? (
              <ul className="space-y-2">
                {analysis.tasks.map((t, i) => (
                  <li key={i} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                    <PriorityBadge priority={t.priority} />
                    <div>
                      <p className="text-sm font-medium text-gray-900">{t.title}</p>
                      {(t.owner || t.due) && (
                        <p className="text-xs text-gray-400 mt-0.5">
                          {t.owner && `Owner: ${t.owner}`}
                          {t.owner && t.due ? ' · ' : ''}
                          {t.due && `Due: ${t.due}`}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-gray-400 text-sm">No action items found.</p>
            )}
          </Section>

          <Section title={`Decisions (${analysis.decisions?.length || 0})`}>
            {analysis.decisions?.length ? (
              <ul className="space-y-2">
                {analysis.decisions.map((d, i) => (
                  <li key={i} className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm font-medium text-gray-900">{d.title}</p>
                    {d.context && (
                      <p className="text-xs text-gray-500 mt-0.5">{d.context}</p>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-gray-400 text-sm">No decisions recorded.</p>
            )}
          </Section>

          <Section title={`Open Questions (${analysis.openQuestions?.length || 0})`}>
            {analysis.openQuestions?.length ? (
              <ul className="space-y-2">
                {analysis.openQuestions.map((q, i) => (
                  <li
                    key={i}
                    className="p-3 bg-yellow-50 border border-yellow-100 rounded-lg"
                  >
                    <p className="text-sm text-gray-900">{q.question}</p>
                    {q.raisedBy && (
                      <p className="text-xs text-gray-400 mt-0.5">— {q.raisedBy}</p>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-gray-400 text-sm">No open questions.</p>
            )}
          </Section>
        </div>
      )}

      {meeting.sentences?.length > 0 && (
        <details className="mt-8">
          <summary className="cursor-pointer text-sm font-medium text-gray-500 hover:text-gray-700 select-none">
            View Full Transcript ({meeting.sentences.length} segments)
          </summary>
          <div className="mt-4 space-y-2 max-h-96 overflow-y-auto bg-white border border-gray-200 rounded-xl p-4">
            {meeting.sentences.map((s, i) => (
              <div key={i} className="flex gap-3">
                <span className="text-xs text-gray-400 w-24 shrink-0 pt-0.5 truncate">
                  {s.speaker_name}
                </span>
                <p className="text-sm text-gray-700">{s.text}</p>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
        {title}
      </h2>
      {children}
    </div>
  );
}

function PriorityBadge({ priority }) {
  const colors = {
    high: 'bg-red-100 text-red-700',
    medium: 'bg-yellow-100 text-yellow-700',
    low: 'bg-gray-100 text-gray-600',
  };
  return (
    <span
      className={`text-xs px-2 py-0.5 rounded font-medium capitalize shrink-0 ${
        colors[priority] || colors.medium
      }`}
    >
      {priority || 'medium'}
    </span>
  );
}
