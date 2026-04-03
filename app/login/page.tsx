"use client";

import { useState } from "react";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });

    if (res.ok) {
      window.location.href = "/";
    } else {
      setError("Incorrect password");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-paper flex items-center justify-center p-4">
      <div className="card-elevated rounded-xl p-8 w-full max-w-sm text-center">
        <h1 className="font-display text-3xl font-light text-walnut tracking-wider mb-1">
          Antique Identifier
        </h1>
        <div className="divider-ornament mt-2 mb-6">
          <span className="font-display text-xs uppercase tracking-[0.2em]">
            Private Collection
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            className="input-refined w-full px-4 py-3 rounded-lg text-center"
            autoFocus
          />
          {error && <p className="text-rust text-sm font-display">{error}</p>}
          <button
            type="submit"
            disabled={loading || !password}
            className="btn-primary w-full py-3 rounded-lg text-sm"
          >
            {loading ? "Verifying..." : "Enter"}
          </button>
        </form>
      </div>
    </div>
  );
}
