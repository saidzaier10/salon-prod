import { Component, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles/tailwind.css";
import "./styles/global.css";
import "./styles/animations-advanced.css";

class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || "Une erreur est survenue.",
    };
  }

  componentDidCatch(error) {
    console.error("Rendering error:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "24px", fontFamily: "Inter, sans-serif", background: "#F5F5F5", color: "#0F0F0F" }}>
          <div style={{ maxWidth: "520px", background: "#fff", border: "1px solid #E0E0E0", borderRadius: "12px", padding: "20px" }}>
            <h1 style={{ margin: 0, fontSize: "20px" }}>Erreur d affichage</h1>
            <p style={{ margin: "10px 0 0", color: "#666" }}>
              L application a rencontre une erreur JavaScript. Rechargez la page. Si le probleme persiste, contactez le support.
            </p>
            <p style={{ margin: "10px 0 0", color: "#999", fontSize: "13px" }}>
              Details: {this.state.errorMessage}
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// Avoid stale cached assets in local dev that can lead to a blank page.
if (import.meta.env.DEV && "serviceWorker" in navigator) {
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    registrations.forEach((registration) => registration.unregister());
  });

  if ("caches" in window) {
    caches.keys().then((cacheNames) => {
      cacheNames.forEach((cacheName) => caches.delete(cacheName));
    });
  }
}

let rootElement = document.getElementById("root");
if (!rootElement) {
  rootElement = document.createElement("div");
  rootElement.id = "root";
  document.body.appendChild(rootElement);
}

createRoot(rootElement).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>
);
