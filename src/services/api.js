// Reads from frontend/.env (local) or Vercel's Environment Variables
// (production). Falls back to localhost for local dev if unset.
const API_URL = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api`;


export const createItem = async (itemData, token) => {
  const response = await fetch(`${API_URL}/items`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(itemData),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to create product");
  }

  return data;
};

export const getCategories = async (token) => {
  const response = await fetch(`${API_URL}/categories`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to load categories");
  }

  return data;
};

export const getItem = async (id, token) => {
  const response = await fetch(
    `${API_URL}/items/${id}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || "Failed to get product"
    );
  }

  return data;
};


export const updateItem = async (id, formData, token) => {
  const response = await fetch(
    `${API_URL}/items/${id}`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || "Failed to update product"
    );
  }

  return data;
};


export const getItems = async (token) => {
  const response = await fetch(`${API_URL}/items`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to load products");
  }

  return data;
};


export const createSale = async (saleData, token) => {
  const response = await fetch(`${API_URL}/sales`, {
    method: "POST",

    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },

    body: JSON.stringify(saleData),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to create sale");
  }

  return data;
};

export const createBill = async (billData, token) => {
  const response = await fetch(`${API_URL}/bills`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(billData),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || "Failed to create bill"
    );
  }

  return data;
};

export const getBills = async (token) => {
  const response = await fetch(`${API_URL}/bills`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || "Failed to get bills"
    );
  }

  return data;
};

// ---------- Tables ----------
// One helper for every table request
export const tableRequest = async (token, path = "", method = "GET", body) => {
  const response = await fetch(`${API_URL}/tables${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Table request failed");
  }

  return data;
};
