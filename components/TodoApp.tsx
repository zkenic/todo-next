"use client";

import { useState, useEffect, useRef } from "react";

type Todo = {
  id: number;
  text: string;
  done: boolean;
};

type Filter = "all" | "active" | "done";

const STORAGE_KEY = "todos-next-v1";

export default function TodoApp() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [input, setInput] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editText, setEditText] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) setTodos(JSON.parse(saved));
  }, []);

  const save = (next: Todo[]) => {
    setTodos(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const addTodo = () => {
    const text = input.trim();
    if (!text) return;
    save([{ id: Date.now(), text, done: false }, ...todos]);
    setInput("");
    inputRef.current?.focus();
  };

  const toggle = (id: number) =>
    save(todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));

  const remove = (id: number) => save(todos.filter((t) => t.id !== id));

  const startEdit = (todo: Todo) => {
    setEditingId(todo.id);
    setEditText(todo.text);
  };

  const commitEdit = (id: number) => {
    const text = editText.trim();
    if (text) save(todos.map((t) => (t.id === id ? { ...t, text } : t)));
    setEditingId(null);
  };

  const clearDone = () => save(todos.filter((t) => !t.done));

  const visible = todos.filter((t) =>
    filter === "all" ? true : filter === "done" ? t.done : !t.done
  );

  const activeCount = todos.filter((t) => !t.done).length;

  return (
    <div className="mx-auto w-full max-w-lg">
      <h1 className="mb-8 text-center text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
        ToDo
      </h1>

      {/* Input */}
      <div className="mb-6 flex gap-2">
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addTodo()}
          placeholder="新しいタスクを入力..."
          className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm shadow-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-200 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:focus:ring-violet-800"
        />
        <button
          onClick={addTodo}
          className="rounded-xl bg-violet-600 px-5 py-3 text-xl font-medium text-white shadow-sm transition hover:bg-violet-700 active:scale-95"
        >
          +
        </button>
      </div>

      {/* Filter tabs */}
      <div className="mb-4 flex gap-1 rounded-xl bg-white p-1 shadow-sm dark:bg-gray-800">
        {(["all", "active", "done"] as Filter[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`flex-1 rounded-lg py-2 text-sm font-medium transition ${
              filter === f
                ? "bg-violet-600 text-white shadow-sm"
                : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            }`}
          >
            {f === "all" ? "すべて" : f === "active" ? "未完了" : "完了"}
          </button>
        ))}
      </div>

      {/* List */}
      <ul className="flex flex-col gap-2">
        {visible.length === 0 && (
          <li className="py-10 text-center text-sm text-gray-400">
            タスクがありません
          </li>
        )}
        {visible.map((todo) => (
          <li
            key={todo.id}
            className={`flex items-center gap-3 rounded-xl bg-white px-4 py-3 shadow-sm transition dark:bg-gray-800 ${
              todo.done ? "opacity-50" : ""
            }`}
          >
            {/* Checkbox */}
            <button
              onClick={() => toggle(todo.id)}
              className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border-2 transition ${
                todo.done
                  ? "border-violet-500 bg-violet-500"
                  : "border-gray-300 dark:border-gray-600"
              }`}
            >
              {todo.done && (
                <svg
                  className="h-3 w-3 text-white"
                  fill="none"
                  viewBox="0 0 12 12"
                  stroke="currentColor"
                  strokeWidth={2.5}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M2 6l3 3 5-5"
                  />
                </svg>
              )}
            </button>

            {/* Text / Edit */}
            {editingId === todo.id ? (
              <input
                autoFocus
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                onBlur={() => commitEdit(todo.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") commitEdit(todo.id);
                  if (e.key === "Escape") setEditingId(null);
                }}
                className="flex-1 rounded-md bg-gray-100 px-2 py-0.5 text-sm outline-none dark:bg-gray-700 dark:text-white"
              />
            ) : (
              <span
                onDoubleClick={() => startEdit(todo)}
                className={`flex-1 cursor-text text-sm text-gray-800 dark:text-gray-200 ${
                  todo.done ? "line-through" : ""
                }`}
              >
                {todo.text}
              </span>
            )}

            {/* Delete */}
            <button
              onClick={() => remove(todo.id)}
              className="flex-shrink-0 rounded-md p-1 text-gray-300 transition hover:bg-red-50 hover:text-red-400 dark:text-gray-600 dark:hover:bg-red-900/30 dark:hover:text-red-400"
            >
              ✕
            </button>
          </li>
        ))}
      </ul>

      {/* Footer */}
      <div className="mt-4 flex items-center justify-between px-1 text-xs text-gray-400">
        <span>残り {activeCount} 件</span>
        <button
          onClick={clearDone}
          className="rounded-md px-2 py-1 transition hover:bg-red-50 hover:text-red-400 dark:hover:bg-red-900/30"
        >
          完了済みを削除
        </button>
      </div>
    </div>
  );
}
