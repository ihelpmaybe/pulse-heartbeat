import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";

export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand-block">
          <a className="suite-link" href="../">
            ← Heartbeats
          </a>
          <div className="brand">Viz</div>
        </div>
        <nav className="nav" aria-label="Visualizer">
          <NavLink to="/" end className={({ isActive }) => (isActive ? "active" : undefined)}>
            Hub
          </NavLink>
          <NavLink
            to="/bridge"
            className={({ isActive }) => (isActive ? "active" : undefined)}
          >
            Bridge
          </NavLink>
          <NavLink
            to="/validators"
            className={({ isActive }) => (isActive ? "active" : undefined)}
          >
            Validators
          </NavLink>
        </nav>
      </header>
      <main className="main">{children}</main>
    </div>
  );
}
