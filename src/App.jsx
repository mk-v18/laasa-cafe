import { useState } from "react";
import { Outlet } from "react-router-dom";
import "./App.css";
import Sidebar from "./components/Sidebar";
import RequireAuth from "./components/RequireAuth";

function App() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <RequireAuth>
      <div className="app-shell">
        <Sidebar
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((c) => !c)}
        />
        <main className={`app-content ${collapsed ? "app-content--collapsed" : ""}`}>
          <Outlet />
        </main>
      </div>
    </RequireAuth>
  );
}

export default App;