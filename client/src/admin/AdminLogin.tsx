import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import type { AxiosError } from "axios";
import { api } from "../api/http";
import { isLoggedIn, setToken } from "./auth";

export default function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Déjà connecté ? Direction le dashboard (empêche de revenir au login via "retour")
  if (isLoggedIn()) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setLoading(true);
      setError(null);
      const res = await api.post<{ token: string }>("/api/auth/login", {
        email,
        password,
      });
      setToken(res.data.token);
      navigate("/admin");
    } catch (e: unknown) {
      const err = e as AxiosError<{ message?: string }>;
      setError(err.response?.data?.message ?? "Identifiants invalides");
    } finally {
      setLoading(false);
    }
  };

  const inputCls =
    "w-full rounded-xl border border-app bg-card px-3 py-2.5 text-sm text-app placeholder:text-[var(--app-faint)]  ";

  return (
    <div className="min-h-screen bg-card-2 text-app grid place-items-center px-4">
      <div className="w-full max-w-sm">
        <Link
          to="/"
          className="flex items-center justify-center gap-2.5 type-title text-xl mb-8"
        >
          <img src="/favicon.svg" alt="" className="h-9 w-9 rounded-lg" />
          GayeTech Store
        </Link>

        <form
          onSubmit={handleSubmit}
          className="bg-card border border-app rounded-xl p-7"
        >
          <h1 className="text-xl font-bold">Espace admin</h1>
          <p className="text-sm text-muted mt-1">
            Connectez-vous pour gérer la boutique.
          </p>

          <div className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1 text-soft">
                Email
              </label>
              <input
                type="email"
                required
                className={inputCls}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1 text-soft">
                Mot de passe
              </label>
              <input
                type="password"
                required
                className={inputCls}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>
          </div>

          {error && <div className="mt-4 text-sm text-danger">{error}</div>}

          <button
            type="submit"
            disabled={loading}
            className="mt-6 w-full px-4 py-3 rounded-xl bg-accent-500 text-white hover:bg-accent-700 text-sm font-semibold transition disabled:opacity-50"
          >
            {loading ? "Connexion..." : "Se connecter"}
          </button>
        </form>

        <Link
          to="/shop"
          className="block text-center text-sm text-faint hover-text-app mt-5 transition"
        >
          Retour à la boutique
        </Link>
      </div>
    </div>
  );
}
