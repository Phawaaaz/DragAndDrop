import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

export default function Todos() {
  const [todos, setTodos] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('http://localhost:3001/api/tasks')
      .then(res => res.json())
      .then(data => {
        setTodos(data);
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  async function toggleDone(id) {
    const previous = [...todos];
    const updated = todos.map(t => (t.id === id ? { ...t, done: !t.done } : t));
    setTodos(updated);
    
    try {
      await fetch(`http://localhost:3001/api/tasks/${id}/toggle`, { method: 'PUT' });
    } catch (err) {
      console.error(err);
      setTodos(previous); // rollback on error
    }
  }

  function clearDone() {
    // We would need a backend route for clearDone, or just filter it locally for now.
    // For simplicity, let's just hide them locally if there's no backend route.
    setTodos(todos.filter(t => !t.done));
  }

  const filtered = todos.filter(t => {
    if (filter === 'done') return t.done;
    if (filter === 'pending') return !t.done;
    return true;
  });

  const pending = todos.filter(t => !t.done).length;
  const done = todos.filter(t => t.done).length;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="p-4 md:p-8"
    >
      <div className="flex items-start justify-between mb-1">
        <h1 className="text-2xl font-bold text-balance text-gray-900 tracking-tight">To-Dos</h1>
        {done > 0 && (
          <button
            onClick={clearDone}
            className="text-xs text-gray-400 hover:text-red-500 transition-colors"
          >
            Clear {done} done
          </button>
        )}
      </div>
      <p className="text-gray-500 mb-8 text-pretty">
        Action items extracted from your meetings · {pending} pending
      </p>

      <div className="flex gap-2 mb-6">
        {['all', 'pending', 'done'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium capitalize transition-colors ${
              filter === f
                ? 'bg-brand-500 text-white shadow-soft'
                : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-gray-400">Loading tasks...</p>
      ) : todos.length === 0 ? (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white border border-dashed border-gray-200 rounded-2xl p-10 text-center shadow-soft"
        >
          <p className="text-gray-400 text-sm mb-2">No to-dos yet.</p>
          <p className="text-gray-400 text-sm">
            Open a{' '}
            <Link to="/meetings" className="text-brand-500 hover:underline">
              meeting
            </Link>{' '}
            and run the AI analysis to extract action items.
          </p>
        </motion.div>
      ) : (
        <motion.div layout className="space-y-3">
          <AnimatePresence mode="popLayout">
            {filtered.map((todo) => (
              <motion.div
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                key={todo.id}
                className={`flex items-start gap-4 bg-white border rounded-2xl px-5 py-4 transition-all shadow-soft hover:shadow-promax ${
                  todo.done ? 'border-gray-100 opacity-50 bg-gray-50/50' : 'border-gray-200'
                }`}
              >
                <div className="relative flex items-center justify-center mt-1">
                  <input
                    type="checkbox"
                    checked={todo.done}
                    onChange={() => toggleDone(todo.id)}
                    className="peer h-5 w-5 appearance-none rounded border-2 border-gray-300 checked:border-brand-500 checked:bg-brand-500 transition-colors cursor-pointer"
                  />
                  <svg className="absolute w-3 h-3 text-white pointer-events-none opacity-0 peer-checked:opacity-100 transition-opacity" viewBox="0 0 14 10" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M1 5L4.5 8.5L13 1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
                
                <div className="flex-1 min-w-0 pt-0.5">
                  <p
                    className={`text-sm font-medium text-pretty transition-all ${
                      todo.done ? 'line-through text-gray-400' : 'text-gray-900'
                    }`}
                  >
                    {todo.title}
                  </p>
                  <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                    {todo.owner && (
                      <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded-md">@{todo.owner}</span>
                    )}
                    {todo.due && (
                      <span className="text-xs text-gray-400">Due {todo.due}</span>
                    )}
                    {todo.meeting && (
                      <span className="text-xs text-gray-400 truncate max-w-[200px]">· {todo.meeting}</span>
                    )}
                  </div>
                </div>
                <div className="pt-0.5">
                  <PriorityBadge priority={todo.priority} />
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {filtered.length === 0 && (
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-gray-400 text-sm py-4 text-center">
              No {filter} items.
            </motion.p>
          )}
        </motion.div>
      )}
    </motion.div>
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
      className={`text-[10px] px-2 py-1 rounded-md font-semibold tracking-wide uppercase shrink-0 ${
        colors[priority.toLowerCase()] || colors.medium
      }`}
    >
      {priority}
    </span>
  );
}
