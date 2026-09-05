import { useEffect, useState } from "react";
import { auth } from "../firebase";
import { createItem, getCategories } from "../services/api";
import "./AddProduct.css";

function AddProduct() {
  const [form, setForm] = useState({
    name: "",
    price: "",
    categoryId: "",
    available: true,
  });

  const [categories, setCategories] = useState([]);
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");

  const [loadingCategories, setLoadingCategories] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Load categories
  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      setLoadingCategories(true);
      setError("");

      const user = auth.currentUser;

      if (!user) {
        throw new Error("You are not logged in");
      }

      const token = await user.getIdToken();

      const data = await getCategories(token);

      setCategories(data.categories || []);
    } catch (error) {
      console.error(error);
      setError(error.message);
    } finally {
      setLoadingCategories(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) {
      return;
    }

    // Validate type
    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image.");
      return;
    }

    // Validate size - 5 MB
    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be less than 5 MB.");
      return;
    }

    setError("");
    setImage(file);

    // Preview
    const imageUrl = URL.createObjectURL(file);
    setPreview(imageUrl);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!form.name.trim()) {
      setError("Product name is required.");
      return;
    }

    if (!form.price || Number(form.price) < 0) {
      setError("Please enter a valid price.");
      return;
    }

    if (!form.categoryId) {
      setError("Please select a category.");
      return;
    }

    if (!image) {
      setError("Please select a product image.");
      return;
    }

    try {
      setSaving(true);

      const user = auth.currentUser;

      if (!user) {
        throw new Error("You are not logged in.");
      }

      // Get fresh Firebase ID token
      const token = await user.getIdToken();

      // FormData for image upload
      const formData = new FormData();

      formData.append("name", form.name.trim());
      formData.append("price", form.price);
      formData.append("categoryId", form.categoryId);
      formData.append("available", form.available);
      formData.append("image", image);

      const data = await createItem(formData, token);

      console.log("Product created:", data);

      setSuccess("Product added successfully!");

      // Reset form
      setForm({
        name: "",
        price: "",
        categoryId: "",
        available: true,
      });

      setImage(null);
      setPreview("");

      // Reset file input
      document.getElementById("product-image").value = "";
    } catch (error) {
      console.error(error);
      setError(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="add-product-page">
      <div className="add-product-card">

        <div className="page-header">
          <div>
            <p className="eyebrow">PRODUCT MANAGEMENT</p>
            <h1>Add Product</h1>
            <p className="subtitle">
              Add a new item to your café menu.
            </p>
          </div>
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

        <form onSubmit={handleSubmit}>

          {/* Product Name */}
          <div className="form-group">
            <label htmlFor="name">
              Product Name
            </label>

            <input
              id="name"
              name="name"
              type="text"
              value={form.name}
              onChange={handleChange}
              placeholder="e.g. Masala Tea"
              maxLength={100}
            />
          </div>

          {/* Price */}
          <div className="form-group">
            <label htmlFor="price">
              Price
            </label>

            <div className="price-input">
              <span>₹</span>

              <input
                id="price"
                name="price"
                type="number"
                value={form.price}
                onChange={handleChange}
                placeholder="20"
                min="0"
                step="0.01"
              />
            </div>
          </div>

          {/* Category */}
          <div className="form-group">
            <label htmlFor="categoryId">
              Category
            </label>

            <select
              id="categoryId"
              name="categoryId"
              value={form.categoryId}
              onChange={handleChange}
              disabled={loadingCategories}
            >
              <option value="">
                {loadingCategories
                  ? "Loading categories..."
                  : "Select category"}
              </option>

              {categories.map((category) => (
                <option
                  key={category.id}
                  value={category.id}
                >
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          {/* Image */}
          <div className="form-group">
            <label>
              Product Image
            </label>

            <label
              htmlFor="product-image"
              className="image-upload"
            >
              {preview ? (
                <img
                  src={preview}
                  alt="Product preview"
                  className="image-preview"
                />
              ) : (
                <div className="upload-placeholder">
                  <span className="upload-icon">＋</span>

                  <strong>
                    Choose Product Image
                  </strong>

                  <small>
                    JPG, PNG or WEBP · Maximum 5 MB
                  </small>
                </div>
              )}
            </label>

            <input
              id="product-image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageChange}
              hidden
            />

            {image && (
              <p className="selected-file">
                {image.name}
              </p>
            )}
          </div>

          {/* Availability */}
          <div className="availability">
            <div>
              <strong>Available</strong>
              <p>
                Show this product as available.
              </p>
            </div>

            <label className="switch">
              <input
                type="checkbox"
                checked={form.available}
                onChange={(e) =>
                  setForm((previous) => ({
                    ...previous,
                    available: e.target.checked,
                  }))
                }
              />

              <span className="slider"></span>
            </label>
          </div>

          {/* Submit */}
          <button
            type="submit"
            className="submit-button"
            disabled={saving}
          >
            {saving ? "Adding Product..." : "Add Product"}
          </button>

        </form>
      </div>
    </div>
  );
}

export default AddProduct;