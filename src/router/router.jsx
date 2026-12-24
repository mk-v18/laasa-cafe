import { createBrowserRouter } from "react-router-dom";
import App from "../App";
import Login from "../pages/Login";
import Dashboard from "../pages/Dashboard";
import MenuHome from "../pages/MenuHome";
import PublicOnlyRoute from "../components/PublicOnlyRoute";
import AddProduct from "../pages/AddProduct";
import ProductManagement from "../pages/ProductManagement";
import EditProduct from "../pages/EditProduct";
import CategoryManager from "../pages/CategoryManager";
import Tables from "../pages/Tables";

const router = createBrowserRouter([
  {
    path: "/login",
    element: (
      <PublicOnlyRoute>
        <Login />
      </PublicOnlyRoute>
    ),
  },

  {
    path: "/",
    element: <App />,

    children: [
      {
        index: true,
        element: <MenuHome />,
      },

      // Table orders
      {
        path: "tables",
        element: <Tables />,
      },

      {
        path: "dashboard",
        element: <Dashboard />,
      },

      {
        path: "add-items",
        element: <AddProduct />,
      },

      {
        path: "products",
        element: <ProductManagement />,
      },
      {
        path: "add-category",
        element: <CategoryManager />,
      },
      {
        path: "edit-product/:id",
        element: <EditProduct />,
      },
    ],
  },
]);

export default router;