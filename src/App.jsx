import React, { useEffect, useState, useRef } from "react";
import { supabase } from "./supabaseClient";
import * as bootstrap from "bootstrap";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import "./App.css"; // 👈 custom modern styles

export default function App() {
  const [todos, setTodos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [editDueAt, setEditDueAt] = useState("");

  const successToast = useRef(null);
  const errorToast = useRef(null);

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

  function showToast(ref, message) {
    if (ref.current) {
      ref.current.querySelector(".toast-body").textContent = message;
      const toast = new bootstrap.Toast(ref.current);
      toast.show();
    }
  }

  async function handleCreate(e) {
    e.preventDefault();
    if (!name.trim()) return showToast(errorToast, "Please enter a task name.");

    setSubmitting(true);
    const payload = {
      name: name.trim(),
      notes: notes.trim() || null,
      due_at: dueAt ? new Date(dueAt).toISOString() : null,
      completed: false,
    };

    const { error } = await supabase.from("todos").insert(payload);
    setSubmitting(false);

    if (error) return showToast(errorToast, "Insert error: " + error.message);

    showToast(successToast, "Todo added successfully!");
    setName("");
    setNotes("");
    setDueAt("");
    fetchTodos();
  }

  function handleDelete(id) {
    const confirmModal = new bootstrap.Modal(
      document.getElementById("confirmDeleteModal")
    );
    confirmModal.show();

    const confirmBtn = document.getElementById("confirmDeleteBtn");
    confirmBtn.onclick = async () => {
      const { error } = await supabase.from("todos").delete().eq("id", id);
      confirmModal.hide();
      if (error)
        return showToast(errorToast, "Delete error: " + error.message);
      showToast(successToast, "Todo deleted successfully!");
      fetchTodos();
    };
  }

  async function toggleComplete(todo) {
    const { error } = await supabase
      .from("todos")
      .update({ completed: !todo.completed })
      .eq("id", todo.id);
    if (error) return showToast(errorToast, "Update error: " + error.message);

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
    if (!editName.trim()) return showToast(errorToast, "Name required.");

    setSubmitting(true);
    const payload = {
      name: editName.trim(),
      notes: editNotes.trim() || null,
      due_at: editDueAt ? new Date(editDueAt).toISOString() : null,
    };
    const { error } = await supabase
      .from("todos")
      .update(payload)
      .eq("id", editingId);
    setSubmitting(false);

    if (error) return showToast(errorToast, "Update error: " + error.message);

    setEditingId(null);
    showToast(successToast, "Todo updated successfully!");
    fetchTodos();
  }

  return (
    <div className="app-container min-vh-100 d-flex flex-column align-items-center py-4">
      {/* Header */}
      <header className="text-center mb-5 px-3">
        <h1
          className="fw-bold mb-2"
          style={{
            fontSize: "clamp(1.8rem, 4vw, 2.8rem)",
            background: "linear-gradient(90deg, #0d6efd, #20c997)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          <i className="bi bi-check2-circle me-2"></i>My TodoList
        </h1>

        <p
          className="text-muted mb-1"
          style={{
            fontSize: "clamp(0.9rem, 2vw, 1.1rem)",
          }}
        >
          Stay productive, one task at a time
        </p>

        <p
          className="text-secondary"
          style={{
            fontSize: "clamp(0.8rem, 1.8vw, 1rem)",
            marginTop: "0.25rem",
          }}
        >
          Made by <strong>Anthony Pogi</strong>
        </p>
      </header>

      <div className="col-11 col-md-9 col-lg-7">
        {/* Form */}
        <div className="card glass-card mb-4 border-0 shadow-sm">
          <div className="card-body">
            <h5 className="card-title mb-3 fw-semibold text-primary d-flex align-items-center">
              <i
                className={`bi me-2 ${editingId ? "bi-pencil-square" : "bi-plus-circle"}`}
              ></i>
              {editingId ? "Edit Todo" : "Add New Todo"}
            </h5>

            <form onSubmit={editingId ? saveEdit : handleCreate}>
              <div className="mb-3">
                <label className="form-label">Task Name</label>
                <input
                  className="form-control rounded-3"
                  value={editingId ? editName : name}
                  onChange={(e) =>
                    editingId
                      ? setEditName(e.target.value)
                      : setName(e.target.value)
                  }
                  placeholder="e.g. Walk the dog"
                  disabled={submitting}
                />
              </div>

              <div className="mb-3">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-control rounded-3"
                  rows={2}
                  value={editingId ? editNotes : notes}
                  onChange={(e) =>
                    editingId
                      ? setEditNotes(e.target.value)
                      : setNotes(e.target.value)
                  }
                  placeholder="Add details or reminders"
                  disabled={submitting}
                ></textarea>
              </div>

              <div className="mb-3">
                <label className="form-label">Due Date & Time</label>
                <input
                  type="datetime-local"
                  className="form-control rounded-3"
                  value={editingId ? editDueAt : dueAt}
                  onChange={(e) =>
                    editingId
                      ? setEditDueAt(e.target.value)
                      : setDueAt(e.target.value)
                  }
                  disabled={submitting}
                />
              </div>

              <div className="d-flex gap-2 flex-wrap">
                <button
                  className="btn btn-primary flex-grow-1 rounded-pill"
                  type="submit"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <span
                        className="spinner-border spinner-border-sm me-2"
                        role="status"
                      ></span>
                      {editingId ? "Saving..." : "Adding..."}
                    </>
                  ) : (
                    <>
                      <i className="bi bi-save me-1"></i>
                      {editingId ? "Save Changes" : "Add Todo"}
                    </>
                  )}
                </button>

                {editingId && (
                  <button
                    type="button"
                    className="btn btn-outline-secondary flex-grow-1 rounded-pill"
                    onClick={() => setEditingId(null)}
                    disabled={submitting}
                  >
                    <i className="bi bi-x-circle me-1"></i>Cancel
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>

        {/* Todo List */}
        <div className="card glass-card border-0 shadow-sm">
          <div className="card-body">
            <h5 className="card-title mb-3 fw-semibold text-primary">
              <i className="bi bi-list-check me-2"></i>Your Todos
            </h5>

            {loading ? (
              <div className="text-center py-3">
                <div className="spinner-border text-primary" role="status"></div>
              </div>
            ) : todos.length === 0 ? (
              <div className="text-center text-muted py-3">
                <i className="bi bi-emoji-smile fs-4"></i>
                <p className="mb-0 mt-2">No todos yet — add one above!</p>
              </div>
            ) : (
              <ul className="list-group list-group-flush">
                {todos.map((todo) => (
                  <li
                    key={todo.id}
                    className="list-group-item d-flex justify-content-between align-items-start flex-wrap todo-item"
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
                              ? (() => {
                                  const date = new Date(todo.due_at);
                                  const formatted = date.toLocaleDateString("en-US", {
                                    month: "short",
                                    day: "numeric",
                                    year: "numeric",
                                  }).replace(",", "");
                                  return formatted.replace(/^([A-Za-z]+)/, "$1.");
                                })()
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

      {/* Toasts */}
      <div className="toast-container position-fixed top-0 end-0 p-3">
        <div
          ref={successToast}
          className="toast text-bg-success border-0 fade"
          role="alert"
          aria-live="assertive"
          aria-atomic="true"
        >
          <div className="toast-body fw-semibold">✅ Success!</div>
        </div>

        <div
          ref={errorToast}
          className="toast text-bg-danger border-0 fade"
          role="alert"
          aria-live="assertive"
          aria-atomic="true"
        >
          <div className="toast-body fw-semibold">⚠️ Error!</div>
        </div>
      </div>

      {/* Delete Modal */}
      <div
        className="modal fade"
        id="confirmDeleteModal"
        tabIndex="-1"
        aria-hidden="true"
      >
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header bg-warning">
              <h5 className="modal-title text-dark fw-bold">
                Confirm Delete
              </h5>
              <button
                type="button"
                className="btn-close"
                data-bs-dismiss="modal"
                aria-label="Close"
              ></button>
            </div>
            <div className="modal-body text-center">
              Are you sure you want to delete this task?
            </div>
            <div className="modal-footer justify-content-center">
              <button
                type="button"
                className="btn btn-secondary rounded-pill"
                data-bs-dismiss="modal"
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger rounded-pill"
                id="confirmDeleteBtn"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
