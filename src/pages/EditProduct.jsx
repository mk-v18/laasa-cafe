import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { auth } from "../firebase";
import {
  getItem,
  getCategories,
  updateItem,
} from "../services/api";
import "./AddProduct.css";

function EditProduct() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    price: "",
    categoryId: "",
    available: true,
  });

  const [categories, setCategories] = useState([]);

  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadingCategories, setLoadingCategories] =
    useState(true);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // =========================
  // LOAD PRODUCT + CATEGORIES
  // =========================

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const user = auth.currentUser;

      if (!user) {
        throw new Error("You are not logged in.");
      }

      const token = await user.getIdToken();

      const [itemData, categoryData] =
        await Promise.all([
          getItem(id, token),
          getCategories(token),
        ]);

      const item = itemData.item;

      setForm({
        name: item.name || "",
        price:
          item.price !== undefined
            ? String(item.price)
            : "",
        categoryId: item.categoryId || "",
        available:
          item.available === true,
      });

      setPreview(item.imageUrl || "");

      setCategories(
        categoryData.categories || []
      );
    } catch (error) {
      console.error(error);
      setError(error.message);
    } finally {
      setLoading(false);
      setLoadingCategories(false);
    }
  };


  // =========================
  // FORM CHANGE
  // =========================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };


  // =========================
  // IMAGE CHANGE
  // =========================

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) {
      return;
    }

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError(
        "Image size must be less than 5 MB."
      );
      return;
    }

    setError("");
    setImage(file);

    const imageUrl = URL.createObjectURL(file);

    setPreview(imageUrl);
  };


  // =========================
  // SUBMIT
  // =========================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!form.name.trim()) {
      setError("Product name is required.");
      return;
    }

    if (
      form.price === "" ||
      Number(form.price) < 0
    ) {
      setError("Please enter a valid price.");
      return;
    }

    if (!form.categoryId) {
      setError("Please select a category.");
      return;
    }

    try {
      setSaving(true);

      const user = auth.currentUser;

      if (!user) {
        throw new Error(
          "You are not logged in."
        );
      }

      const token = await user.getIdToken();

      const formData = new FormData();

      formData.append(
        "name",
        form.name.trim()
      );

      formData.append(
        "price",
        form.price
      );

      formData.append(
        "categoryId",
        form.categoryId
      );

      formData.append(
        "available",
        form.available
      );

      // Only send image if user selected a new one
      if (image) {
        formData.append("image", image);
      }

      const data = await updateItem(
        id,
        formData,
        token
      );

      console.log(
        "Product updated:",
        data
      );

      setSuccess(
        "Product updated successfully!"
      );

      // Wait a little so user can see success message
      setTimeout(() => {
        navigate("/products");
      }, 800);

    } catch (error) {
      console.error(error);
      setError(error.message);
    } finally {
      setSaving(false);
    }
  };


  // =========================
  // LOADING
  // =========================

  if (loading) {
    return (
      <div className="add-product-page">
        <div className="add-product-card">
          <div className="loading">
            Loading product...
          </div>
        </div>
      </div>
    );
  }


  // =========================
  // UI
  // =========================

  return (
    <div className="add-product-page">
      <div className="add-product-card">

        <div className="page-header">

          <div>
            <p className="eyebrow">
              PRODUCT MANAGEMENT
            </p>

            <h1>Edit Product</h1>

            <p className="subtitle">
              Update your café menu item.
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

          {/* PRODUCT NAME */}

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


          {/* PRICE */}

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


          {/* CATEGORY */}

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

              {categories.map(
                (category) => (
                  <option
                    key={category.id}
                    value={category.id}
                  >
                    {category.name}
                  </option>
                )
              )}

            </select>

          </div>


          {/* IMAGE */}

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

                  <span className="upload-icon">
                    ＋
                  </span>

                  <strong>
                    Choose New Product Image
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
                New image: {image.name}
              </p>
            )}

            {!image && preview && (
              <p className="selected-file">
                Current product image
              </p>
            )}

          </div>


          {/* AVAILABILITY */}

          <div className="availability">

            <div>

              <strong>
                Available
              </strong>

              <p>
                Show this product as available.
              </p>

            </div>


            <label className="switch">

              <input
                type="checkbox"
                checked={form.available}
                onChange={(e) =>
                  setForm(
                    (previous) => ({
                      ...previous,
                      available:
                        e.target.checked,
                    })
                  )
                }
              />

              <span className="slider"></span>

            </label>

          </div>


          {/* BUTTONS */}

          <div
            style={{
              display: "flex",
              gap: "12px",
            }}
          >

            <button
              type="button"
              className="submit-button"
              style={{
                background: "#ddd8ca",
                color: "#37412f",
              }}
              onClick={() =>
                navigate("/products")
              }
              disabled={saving}
            >
              Cancel
            </button>


            <button
              type="submit"
              className="submit-button"
              disabled={saving}
            >
              {saving
                ? "Updating Product..."
                : "Update Product"}
            </button>

          </div>

        </form>

      </div>
    </div>
  );
}

export default EditProduct;