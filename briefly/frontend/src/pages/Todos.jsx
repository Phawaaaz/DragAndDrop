import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

export default function Todos() {
  const [todos, setTodos] = useState([]);
  const [filter, setFilter] = useState('all');
  const [groupByOwner, setGroupByOwner] = useState(false);

  useEffect(() => {
    const stored = JSON.parse(localStorage.getItem('briefly_todos') || '[]');
    setTodos(stored);
  }, []);

  function toggleDone(globalIdx) {
    const updated = todos.map((t, i) => (i === globalIdx ? { ...t, done: !t.done } : t));
    setTodos(updated);
    localStorage.setItem('briefly_todos', JSON.stringify(updated));
  }

  function clearDone() {
    const updated = todos.filter(t => !t.done);
    setTodos(updated);
    localStorage.setItem('briefly_todos', JSON.stringify(updated));
  }

  const filtered = todos.filter(t => {
    if (filter === 'done') return t.done;
    if (filter === 'pending') return !t.done;
    return true;
  });

  const pending = todos.filter(t => !t.done).length;
  const done = todos.filter(t => t.done).length;

  const groups = groupByOwner ? groupTodosByOwner(filtered) : null;

  return (
    <div className="p-8">
      <div className="flex items-start justify-between mb-1">
        <h1 className="text-2xl font-bold text-gray-900">To-Dos</h1>
        {done > 0 && (
          <button
            onClick={clearDone}
            className="text-xs text-gray-400 hover:text-red-500 transition-colors"
          >
            Clear {done} done
          </button>
        )}
      </div>
      <p className="text-gray-500 mb-6">
        Action items extracted from your meetings · {pending} pending
      </p>

      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="flex gap-1.5">
          {['all', 'pending', 'done'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium capitalize transition-colors ${
                filter === f
                  ? 'bg-brand-500 text-white'
                  : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <button
          onClick={() => setGroupByOwner(g => !g)}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            groupByOwner
              ? 'bg-brand-50 text-brand-600 border border-brand-500'
              : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
          }`}
        >
          Group by owner
        </button>
      </div>

      {todos.length === 0 ? (
        <div className="bg-white border border-dashed border-gray-200 rounded-xl p-10 text-center">
          <p className="text-gray-400 text-sm mb-2">No to-dos yet.</p>
          <p className="text-gray-400 text-sm">
            Open a{' '}
            <Link to="/meetings" className="text-brand-500 hover:underline">
              meeting
            </Link>{' '}
            and run the AI analysis to extract action items.
          </p>
        </div>
      ) : groupByOwner && groups ? (
        <div className="space-y-6">
          {groups.map(({ owner, items }) => (
            <div key={owner}>
              <div className="flex items-center gap-2 mb-2">
                <span className="h-6 w-6 rounded-full bg-brand-50 text-brand-600 text-xs font-bold flex items-center justify-center uppercase">
                  {owner[0]}
                </span>
                <h2 className="text-sm font-semibold text-gray-700">{owner}</h2>
                <span className="text-xs text-gray-400">
                  {items.filter(t => !t.done).length} pending
                </span>
              </div>
              <div className="space-y-2">
                {items.map(todo => (
                  <TodoRow
                    key={todo._idx}
                    todo={todo}
                    onToggle={() => toggleDone(todo._idx)}
                  />
                ))}
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <p className="text-gray-400 text-sm py-4">No {filter} items.</p>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((todo, i) => (
            <TodoRow
              key={i}
              todo={todo}
              onToggle={() => toggleDone(todos.indexOf(todo))}
            />
          ))}
          {filtered.length === 0 && (
            <p className="text-gray-400 text-sm py-4">No {filter} items.</p>
          )}
        </div>
      )}
    </div>
  );
}

function TodoRow({ todo, onToggle }) {
  return (
    <div
      className={`flex items-start gap-3 bg-white border rounded-xl px-5 py-4 transition-colors ${
        todo.done ? 'border-gray-100 opacity-60' : 'border-gray-200'
      }`}
    >
      <input
        type="checkbox"
        checked={todo.done}
        onChange={onToggle}
        className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-brand-500 cursor-pointer"
      />
      <div className="flex-1 min-w-0">
        <p
          className={`text-sm font-medium ${
            todo.done ? 'line-through text-gray-400' : 'text-gray-900'
          }`}
        >
          {todo.title}
        </p>
        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
          {todo.owner && (
            <span className="text-xs text-gray-400">{todo.owner}</span>
          )}
          {todo.due && (
            <span className="text-xs text-gray-400">· Due {todo.due}</span>
          )}
          {todo.meeting && (
            <span className="text-xs text-gray-400">· "{todo.meeting}"</span>
          )}
        </div>
      </div>
      <PriorityBadge priority={todo.priority} />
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

function groupTodosByOwner(todos) {
  const map = new Map();
  todos.forEach((todo, i) => {
    const owner = todo.owner || 'Unassigned';
    if (!map.has(owner)) map.set(owner, []);
    map.get(owner).push({ ...todo, _idx: i });
  });
  return Array.from(map.entries())
    .sort(([a], [b]) => (a === 'Unassigned' ? 1 : b === 'Unassigned' ? -1 : a.localeCompare(b)))
    .map(([owner, items]) => ({ owner, items }));
}
