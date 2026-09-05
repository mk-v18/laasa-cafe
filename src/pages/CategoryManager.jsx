import { useEffect, useState } from "react";
import { auth } from "../firebase";
import "./CategoryManager.css";

const API_URL = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api`;

function CategoryManager() {
  const [categories, setCategories] = useState([]);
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

      const response = await fetch(`${API_URL}/categories`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load categories");
      }

      setCategories(data.categories || []);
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
        <div className="category-list">

          <div className="list-header">
            <h2>Categories</h2>

            <span>
              {categories.length} categories
            </span>
          </div>

          {loading ? (
            <p className="empty-message">
              Loading categories...
            </p>
          ) : categories.length === 0 ? (
            <p className="empty-message">
              No categories yet. Add your first category above.
            </p>
          ) : (
            categories.map((category) => (
              <div
                className="category-item"
                key={category.id}
              >
                <span>{category.name}</span>

                <button
                  onClick={() => handleDelete(category.id)}
                  className="delete-button"
                >
                  Delete
                </button>
              </div>
            ))
          )}

        </div>

      </div>
    </div>
  );
}

export default CategoryManager;