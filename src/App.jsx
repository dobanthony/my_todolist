import React, { useEffect, useState } from "react";
import { supabase } from "./supabaseClient";

export default function App() {
  const [todos, setTodos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [editDueAt, setEditDueAt] = useState("");

  async function fetchTodos() {
    setLoading(true);
    const { data, error } = await supabase
      .from("todos")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) console.error("Error fetching todos", error);
    else setTodos(data || []);
    setLoading(false);
  }

  useEffect(() => {
    fetchTodos();

    const subscription = supabase
      .channel("public:todos")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "todos" },
        () => fetchTodos()
      )
      .subscribe();

    return () => supabase.removeChannel(subscription);
  }, []);

  function toLocalDatetimeInput(ts) {
    if (!ts) return "";
    const d = new Date(ts);
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(
      d.getDate()
    )}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  async function handleCreate(e) {
    e.preventDefault();
    if (!name.trim()) return alert("Please enter a name");

    const payload = {
      name: name.trim(),
      notes: notes.trim() || null,
      due_at: dueAt ? new Date(dueAt).toISOString() : null,
      completed: false,
    };

    const { error } = await supabase.from("todos").insert(payload);
    if (error) return alert("Insert error: " + error.message);

    setName("");
    setNotes("");
    setDueAt("");
    fetchTodos();
  }

  async function handleDelete(id) {
    if (!confirm("Delete this todo?")) return;
    const { error } = await supabase.from("todos").delete().eq("id", id);
    if (error) return alert("Delete error: " + error.message);
    fetchTodos();
  }

  async function toggleComplete(todo) {
    const { error } = await supabase
      .from("todos")
      .update({ completed: !todo.completed })
      .eq("id", todo.id);
    if (error) return alert("Update error: " + error.message);
    setTodos((t) =>
      t.map((x) =>
        x.id === todo.id ? { ...x, completed: !x.completed } : x
      )
    );
  }

  function startEdit(todo) {
    setEditingId(todo.id);
    setEditName(todo.name);
    setEditNotes(todo.notes || "");
    setEditDueAt(toLocalDatetimeInput(todo.due_at));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveEdit(e) {
    e.preventDefault();
    if (!editName.trim()) return alert("Name required");

    const payload = {
      name: editName.trim(),
      notes: editNotes.trim() || null,
      due_at: editDueAt ? new Date(editDueAt).toISOString() : null,
    };

    const { error } = await supabase
      .from("todos")
      .update(payload)
      .eq("id", editingId);
    if (error) return alert("Update error: " + error.message);

    setEditingId(null);
    fetchTodos();
  }

  return (
    <div className="container py-4">
      <div className="row justify-content-center">
        <div className="col-lg-8 col-md-10 col-12">
          <div className="text-center mb-4">
            <h2 className="fw-bold">
              <i className="bi bi-check2-circle text-primary me-2"></i>
              TodoList
            </h2>
            <p className="text-muted">
              Made By Anthony
            </p>
          </div>

          {/* Form */}
          <div className="card shadow-sm mb-4 border-0">
            <div className="card-body">
              <h5 className="card-title mb-3">
                <i
                  className={`bi ${
                    editingId ? "bi-pencil-square" : "bi-plus-circle"
                  } me-2`}
                ></i>
                {editingId ? "Edit Todo" : "Add Todo"}
              </h5>

              <form onSubmit={editingId ? saveEdit : handleCreate}>
                <div className="mb-3">
                  <label className="form-label fw-semibold">Name</label>
                  <input
                    className="form-control"
                    value={editingId ? editName : name}
                    onChange={(e) =>
                      editingId
                        ? setEditName(e.target.value)
                        : setName(e.target.value)
                    }
                    placeholder="Enter todo name"
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold">Notes</label>
                  <textarea
                    className="form-control"
                    rows={2}
                    value={editingId ? editNotes : notes}
                    onChange={(e) =>
                      editingId
                        ? setEditNotes(e.target.value)
                        : setNotes(e.target.value)
                    }
                    placeholder="Optional notes"
                  ></textarea>
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold">
                    Due (date & time)
                  </label>
                  <input
                    type="datetime-local"
                    className="form-control"
                    value={editingId ? editDueAt : dueAt}
                    onChange={(e) =>
                      editingId
                        ? setEditDueAt(e.target.value)
                        : setDueAt(e.target.value)
                    }
                  />
                </div>

                <div className="d-flex gap-2 flex-wrap">
                  <button className="btn btn-primary flex-grow-1" type="submit">
                    <i className="bi bi-save me-1"></i>
                    {editingId ? "Save Changes" : "Add Todo"}
                  </button>
                  {editingId && (
                    <button
                      type="button"
                      className="btn btn-secondary flex-grow-1"
                      onClick={() => setEditingId(null)}
                    >
                      <i className="bi bi-x-circle me-1"></i>Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>

          {/* Todo List */}
          <div className="card shadow-sm border-0">
            <div className="card-body">
              <h5 className="card-title mb-3">
                <i className="bi bi-list-task me-2"></i>Your Todos
              </h5>

              {loading ? (
                <div className="text-center py-3">
                  <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                  </div>
                </div>
              ) : todos.length === 0 ? (
                <div className="text-muted text-center py-3">
                  <i className="bi bi-emoji-smile text-secondary fs-4"></i>
                  <p className="mb-0 mt-2">No todos yet — add one above!</p>
                </div>
              ) : (
                <ul className="list-group list-group-flush">
                  {todos.map((todo) => (
                    <li
                      key={todo.id}
                      className="list-group-item d-flex justify-content-between align-items-start flex-wrap"
                    >
                      <div className="me-auto">
                        <div
                          className={`fw-semibold ${
                            todo.completed ? "text-decoration-line-through" : ""
                          }`}
                        >
                          {todo.name}
                        </div>
                        {todo.notes && (
                          <div className="small text-muted">{todo.notes}</div>
                        )}
                        <div className="small mt-1 text-secondary">
                          <i className="bi bi-calendar-event me-1"></i>
                          {todo.due_at
                            ? new Date(todo.due_at).toLocaleString()
                            : "—"}
                        </div>
                      </div>

                      <div className="btn-group btn-group-sm mt-2 mt-md-0">
                        <button
                          className={`btn ${
                            todo.completed
                              ? "btn-success"
                              : "btn-outline-secondary"
                          }`}
                          onClick={() => toggleComplete(todo)}
                          title="Toggle complete"
                        >
                          <i
                            className={`bi ${
                              todo.completed
                                ? "bi-check-circle-fill"
                                : "bi-circle"
                            }`}
                          ></i>
                        </button>
                        <button
                          className="btn btn-outline-primary"
                          onClick={() => startEdit(todo)}
                          title="Edit"
                        >
                          <i className="bi bi-pencil-square"></i>
                        </button>
                        <button
                          className="btn btn-outline-danger"
                          onClick={() => handleDelete(todo.id)}
                          title="Delete"
                        >
                          <i className="bi bi-trash"></i>
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <footer className="text-center mt-4 text-muted small">
            <i className="bi bi-code-slash"></i> Built with ❤️ using React +
            Supabase
          </footer>
        </div>
      </div>
    </div>
  );
}
