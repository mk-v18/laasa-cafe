import { useEffect, useMemo, useState } from "react";
import { auth } from "../firebase";
import "./ProductManagement.css";
import { useNavigate } from "react-router-dom";

const API_URL = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api`;

function ProductManagement() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

  const getToken = async () => {
    const user = auth.currentUser;

    if (!user) {
      throw new Error("Please login first.");
    }

    return await user.getIdToken();
  };

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const token = await getToken();

      const [itemsResponse, categoriesResponse] = await Promise.all([
        fetch(`${API_URL}/items`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }),

        fetch(`${API_URL}/categories`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }),
      ]);

      const itemsData = await itemsResponse.json();
      const categoriesData = await categoriesResponse.json();

      if (!itemsResponse.ok) {
        throw new Error(
          itemsData.message || "Failed to load products"
        );
      }

      if (!categoriesResponse.ok) {
        throw new Error(
          categoriesData.message || "Failed to load categories"
        );
      }

      setItems(itemsData.items || []);
      setCategories(categoriesData.categories || []);
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const getCategoryName = (categoryId) => {
    const category = categories.find(
      (category) => category.id === categoryId
    );

    return category ? category.name : "Unknown";
  };

  // Search index: built once when data loads, so each keystroke is a quick lookup.
  const searchIndex = useMemo(
    () =>
      items.map((item) => ({
        item,
        text: `${item.name} ${getCategoryName(item.categoryId)} ${item.price}`.toLowerCase(),
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, categories]
  );

  // All typed words must match (any order); results update instantly.
  const filteredItems = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);

    if (words.length === 0) {
      return items;
    }

    return searchIndex
      .filter((entry) => words.every((w) => entry.text.includes(w)))
      .map((entry) => entry.item);
  }, [items, searchIndex, query]);

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this product?"
    );

    if (!confirmed) {
      return;
    }

    try {
      setError("");

      const token = await getToken();

      const response = await fetch(`${API_URL}/items/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to delete product"
        );
      }

      await loadData();
    } catch (err) {
      console.error(err);
      setError(err.message);
    }
  };

  return (
    <div className="product-management">

      {/* HEADER */}
      <div className="product-header">
        <div>
          <p className="eyebrow">MENU MANAGEMENT</p>

          <h1>Products</h1>

          <p className="subtitle">
            Manage your café products and menu items.
          </p>
        </div>

        <button
          className="add-product-button"
          onClick={() => navigate("/add-items")}
        >
          + Add Product
        </button>
      </div>


      {/* ERROR */}
      {error && (
        <div className="alert error">
          {error}
        </div>
      )}


      {/* SEARCH */}
      {!loading && items.length > 0 && (
        <div className="pm-search-row">
          <div className="pm-search">
            <svg
              className="pm-search-icon"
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
              className="pm-search-input"
              placeholder="Search products or categories..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search products"
            />

            {query && (
              <button
                className="pm-search-clear"
                aria-label="Clear search"
                onClick={() => setQuery("")}
              >
                &times;
              </button>
            )}
          </div>

          <span className="pm-search-count">
            {query
              ? `${filteredItems.length} of ${items.length} products`
              : `${items.length} products`}
          </span>
        </div>
      )}


      {/* CONTENT */}
      {loading ? (
        <div className="loading">
          Loading products...
        </div>
      ) : items.length === 0 ? (

        <div className="empty-state">
          <h2>No products yet</h2>

          <p>
            Add your first product to start building your café menu.
          </p>

          <button
            className="add-product-button"
            onClick={() => navigate("/add-items")}
          >
            + Add Product
          </button>
        </div>

      ) : filteredItems.length === 0 ? (

        <div className="empty-state">
          <h2>No products found</h2>

          <p>
            Nothing matches &ldquo;{query}&rdquo;. Try a different name or category.
          </p>
        </div>

      ) : (

        <div className="product-table-container">

          <table className="product-table">

            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>

              {filteredItems.map((item) => (

                <tr key={item.id}>

                  {/* PRODUCT */}
                  <td>

                    <div className="product-info">

                      {item.imageUrl && (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="product-image"
                        />
                      )}

                      <div>
                        <strong>{item.name}</strong>
                      </div>

                    </div>

                  </td>


                  {/* CATEGORY */}
                  <td>
                    {getCategoryName(item.categoryId)}
                  </td>


                  {/* PRICE */}
                  <td>
                    ₹{Number(item.price).toFixed(2)}
                  </td>


                  {/* STATUS */}
                  <td>

                    {item.available ? (
                      <span className="status available">
                        Available
                      </span>
                    ) : (
                      <span className="status unavailable">
                        Unavailable
                      </span>
                    )}

                  </td>


                  {/* ACTIONS */}
                  <td>

                    <div className="actions">

                      <button
                        className="edit-button"
                        onClick={() =>
                          navigate(`/edit-product/${item.id}`)
                        }
                      >
                        Edit
                      </button>

                      <button
                        className="delete-button"
                        onClick={() =>
                          handleDelete(item.id)
                        }
                      >
                        Delete
                      </button>

                    </div>

                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        </div>

      )}

    </div>
  );
}

export default ProductManagement;