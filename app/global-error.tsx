"use client";

import "./globals.css";

// Replaces the root layout when it fails, so it brings its own <html> and theme.
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var r=localStorage.getItem("user-theme-preferences-v1");if(r&&JSON.parse(r).state.mode==="dark")document.documentElement.classList.add("theme-dark","dark")}catch(e){}`,
          }}
        />
      </head>
      <body className="antialiased">
        <main className="app-state" role="alert">
          <h1 className="app-state-title">Something went wrong</h1>
          <p className="app-state-text">EpicShow could not load. Please try again.</p>
          <div className="app-state-actions">
            <button type="button" onClick={reset} className="app-state-button app-state-button-primary">
              Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
