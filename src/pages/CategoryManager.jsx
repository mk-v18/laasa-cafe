import { useEffect, useMemo, useState } from "react";
import { auth } from "../firebase";
import "./CategoryManager.css";

const API_URL = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api`;

function CategoryManager() {
  const [categories, setCategories] = useState([]);
  const [productCounts, setProductCounts] = useState({});
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const getToken = async () => {
    const user = auth.currentUser;

    if (!user) {
      throw new Error("Please login first.");
    }

    return await user.getIdToken();
  };

  // Load categories
  const loadCategories = async () => {
    try {
      setLoading(true);
      setError("");

      const token = await getToken();

      const headers = { Authorization: `Bearer ${token}` };

      const [response, itemsResponse] = await Promise.all([
        fetch(`${API_URL}/categories`, { headers }),
        fetch(`${API_URL}/items`, { headers }).catch(() => null),
      ]);

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load categories");
      }

      setCategories(data.categories || []);

      // Product counts are a nice-to-have: ignore failures
      try {
        const itemsData = itemsResponse && itemsResponse.ok ? await itemsResponse.json() : null;
        const counts = {};
        (itemsData?.items || []).forEach((item) => {
          counts[item.categoryId] = (counts[item.categoryId] || 0) + 1;
        });
        setProductCounts(counts);
      } catch {
        setProductCounts({});
      }
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  // Search index: built once when categories load, so each keystroke is a quick lookup.
  const searchIndex = useMemo(
    () => categories.map((category) => ({ category, text: category.name.toLowerCase() })),
    [categories]
  );

  // All typed words must match (any order); results update instantly.
  const filteredCategories = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);

    if (words.length === 0) {
      return categories;
    }

    return searchIndex
      .filter((entry) => words.every((w) => entry.text.includes(w)))
      .map((entry) => entry.category);
  }, [categories, searchIndex, query]);

  // Add category
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!name.trim()) {
      setError("Enter a category name.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const token = await getToken();

      const response = await fetch(`${API_URL}/categories`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: name.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to create category");
      }

      setSuccess("Category added successfully!");
      setName("");

      // Reload categories
      await loadCategories();
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // Rename category
  const startEdit = (category) => {
    setEditingId(category.id);
    setEditName(category.name);
    setError("");
    setSuccess("");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditName("");
  };

  const handleRename = async (category) => {
    const newName = editName.trim();

    if (!newName) {
      setError("Enter a category name.");
      return;
    }

    // Nothing changed
    if (newName === category.name) {
      cancelEdit();
      return;
    }

    const duplicate = categories.some(
      (c) => c.id !== category.id && c.name.toLowerCase() === newName.toLowerCase()
    );

    if (duplicate) {
      setError("A category with this name already exists.");
      return;
    }

    try {
      setRenaming(true);
      setError("");
      setSuccess("");

      const token = await getToken();

      const response = await fetch(`${API_URL}/categories/${category.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: newName }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to rename category");
      }

      setSuccess("Category renamed successfully!");
      cancelEdit();

      await loadCategories();
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setRenaming(false);
    }
  };

  // Delete category
  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this category?"
    );

    if (!confirmed) {
      return;
    }

    try {
      setError("");
      setSuccess("");

      const token = await getToken();

      const response = await fetch(`${API_URL}/categories/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete category");
      }

      setSuccess("Category deleted successfully!");

      await loadCategories();
    } catch (err) {
      console.error(err);
      setError(err.message);
    }
  };

  return (
    <div className="category-page">
      <div className="category-card">

        <div className="page-header">
          <p className="eyebrow">MENU MANAGEMENT</p>

          <h1>Categories</h1>

          <p className="subtitle">
            Create and manage your café product categories.
          </p>
        </div>

        {error && (
          <div className="alert error">
            {error}
          </div>
        )}

        {success && (
          <div className="alert success">
            {success}
          </div>
        )}

        {/* Add category */}
        <form onSubmit={handleSubmit} className="category-form">

          <div className="form-group">
            <label htmlFor="category-name">
              Category Name
            </label>

            <input
              id="category-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Beverages"
              maxLength={50}
            />
          </div>

          <button
            type="submit"
            className="submit-button"
            disabled={saving}
          >
            {saving ? "Adding..." : "Add Category"}
          </button>

        </form>

        {/* Categories */}
        <div className="cm-list">

          <div className="cm-list-head">
            <h2>All Categories</h2>

            <span className="cm-count">
              {query
                ? `${filteredCategories.length} of ${categories.length}`
                : `${categories.length} categories`}
            </span>
          </div>

          {categories.length > 0 && (
            <div className="cm-search">
              <svg
                className="cm-search-icon"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              >
                <circle cx="9" cy="9" r="5.5" />
                <path d="M13.2 13.2L17 17" strokeLinecap="round" />
              </svg>

              <input
                type="search"
                className="cm-search-input"
                placeholder="Search categories..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search categories"
              />

              {query && (
                <button
                  type="button"
                  className="cm-search-clear"
                  aria-label="Clear search"
                  onClick={() => setQuery("")}
                >
                  &times;
                </button>
              )}
            </div>
          )}

          {loading ? (
            <p className="cm-empty">Loading categories...</p>
          ) : categories.length === 0 ? (
            <p className="cm-empty">
              No categories yet. Add your first category above.
            </p>
          ) : filteredCategories.length === 0 ? (
            <p className="cm-empty">
              No categories match &ldquo;{query}&rdquo;.
            </p>
          ) : (
            <div className="cm-grid">
              {filteredCategories.map((category) => {
                const count = productCounts[category.id] || 0;

                const isEditing = editingId === category.id;

                return (
                  <div
                    className={`cm-card ${isEditing ? "cm-card--editing" : ""}`}
                    key={category.id}
                  >
                    <div className="cm-badge" aria-hidden="true">
                      {(isEditing ? editName : category.name).trim().charAt(0).toUpperCase() || "?"}
                    </div>

                    {isEditing ? (
                      <>
                        <input
                          className="cm-edit-input"
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleRename(category);
                            if (e.key === "Escape") cancelEdit();
                          }}
                          maxLength={50}
                          autoFocus
                          aria-label="Category name"
                        />

                        <div className="cm-actions">
                          <button
                            type="button"
                            className="cm-icon-btn cm-save"
                            aria-label="Save name"
                            title="Save"
                            disabled={renaming}
                            onClick={() => handleRename(category)}
                          >
                            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8">
                              <path d="M4.5 10.5l3.5 3.5 7.5-8" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          </button>

                          <button
                            type="button"
                            className="cm-icon-btn"
                            aria-label="Cancel"
                            title="Cancel"
                            disabled={renaming}
                            onClick={cancelEdit}
                          >
                            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8">
                              <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" strokeLinecap="round" />
                            </svg>
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="cm-info">
                          <strong className="cm-name">{category.name}</strong>
                          <span className="cm-meta">
                            {count} {count === 1 ? "product" : "products"}
                          </span>
                        </div>

                        <div className="cm-actions">
                          <button
                            type="button"
                            className="cm-icon-btn"
                            aria-label={`Rename ${category.name}`}
                            title="Rename"
                            onClick={() => startEdit(category)}
                          >
                            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
                              <path d="M13.5 3.8l2.7 2.7M3.5 16.5l.7-3.2L13.2 4.3a1.3 1.3 0 011.9 0l.6.6a1.3 1.3 0 010 1.9L6.7 15.8l-3.2.7z" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          </button>

                          <button
                            type="button"
                            className="cm-icon-btn cm-delete"
                            aria-label={`Delete ${category.name}`}
                            title="Delete category"
                            onClick={() => handleDelete(category.id)}
                          >
                            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
                              <path d="M4 6h12M8 6V4.2c0-.4.3-.7.7-.7h2.6c.4 0 .7.3.7.7V6M6 6l.7 9.3c0 .4.4.7.8.7h5c.4 0 .8-.3.8-.7L14 6M8.5 9v4M11.5 9v4" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}

        </div>

      </div>
    </div>
  );
}

export default CategoryManager;