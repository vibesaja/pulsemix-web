import React, { useEffect, useState } from "react";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:3000";
const TOKEN_STORAGE_KEY = "pulsemix_token";

export default function App() {
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY) || "");
  const [user, setUser] = useState(null);

  // State form login
  const [identifier, setIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // State form register
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [email, setEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");

  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);

  // Helper fetch terautentikasi dengan Bearer token
  async function authFetch(path, options = {}) {
    const headers = {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    return fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  }

  // Muat profil pengguna jika token sudah tersimpan
  useEffect(() => {
    if (!token) {
      setUser(null);
      return;
    }

    let active = true;
    (async () => {
      try {
        const res = await authFetch("/api/auth/me");
        if (!res.ok) throw new Error("Sesi tidak valid");
        const data = await res.json();
        if (active) {
          setUser(data.user || data);
        }
      } catch {
        if (active) {
          localStorage.removeItem(TOKEN_STORAGE_KEY);
          setToken("");
          setUser(null);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [token]);

  function saveSession(nextToken, nextUser) {
    if (!nextToken) return;
    localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    setToken(nextToken);
    if (nextUser) setUser(nextUser);
  }

  function handleLogout() {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken("");
    setUser(null);
    setLoginPassword("");
  }

  async function handleLoginSubmit(e) {
    e.preventDefault();
    setErrorMsg("");

    if (!identifier.trim() || !loginPassword) {
      setErrorMsg("Email/username dan kata sandi wajib diisi.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: identifier.trim(),
          email: identifier.trim(),
          password: loginPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || data.message || "Gagal masuk.");
      }

      const receivedToken = data.token || data.accessToken;
      if (!receivedToken) {
        throw new Error("Token autentikasi tidak diterima dari server.");
      }

      saveSession(receivedToken, data.user || null);
      setLoginPassword("");
    } catch (err) {
      setErrorMsg(err.message || "Terjadi kesalahan saat masuk.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRegisterSubmit(e) {
    e.preventDefault();
    setErrorMsg("");

    const cleanHandle = handle.trim().startsWith("@")
      ? handle.trim()
      : `@${handle.trim()}`;

    if (!name.trim() || !handle.trim() || !email.trim() || !regPassword) {
      setErrorMsg("Semua kolom pendaftaran wajib diisi.");
      return;
    }

    if (regPassword.length < 6) {
      setErrorMsg("Kata sandi minimal 6 karakter.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          handle: cleanHandle,
          username: cleanHandle.replace(/^@/, ""),
          email: email.trim(),
          password: regPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || data.message || "Gagal mendaftar.");
      }

      const receivedToken = data.token || data.accessToken;
      if (receivedToken) {
        saveSession(receivedToken, data.user || null);
      } else {
        // Jika endpoint register tidak langsung mengembalikan token, arahkan ke login
        setMode("login");
        setIdentifier(email.trim());
        setErrorMsg("Akun berhasil dibuat. Silakan masuk.");
      }
      setRegPassword("");
    } catch (err) {
      setErrorMsg(err.message || "Terjadi kesalahan saat mendaftar.");
    } finally {
      setLoading(false);
    }
  }

  // Tampilan saat sudah login
  if (token) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold">PulseMix</h1>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 text-xs rounded-lg bg-slate-800 hover:bg-slate-700"
            >
              Keluar
            </button>
          </div>
          <p className="text-sm text-slate-300">
            Masuk sebagai{" "}
            <span className="font-semibold text-white">
              {user?.name || user?.email || identifier || "Pengguna"}
            </span>
          </p>
          <p className="text-xs text-slate-400">
            Token aktif tersimpan dan siap dikirim pada header{" "}
            <code className="text-indigo-300">Authorization: Bearer ...</code>.
          </p>
        </div>
      </div>
    );
  }

  // Tampilan form Login & Register tanpa akun demo
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold">PulseMix</h1>
          <p className="text-xs text-slate-400">
            {mode === "login"
              ? "Masuk menggunakan akun Anda"
              : "Buat akun baru (kata sandi minimal 6 karakter)"}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 bg-slate-950 p-1 rounded-xl border border-slate-800">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setErrorMsg("");
            }}
            className={`py-2 text-xs font-semibold rounded-lg transition ${
              mode === "login"
                ? "bg-indigo-600 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Masuk
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setErrorMsg("");
            }}
            className={`py-2 text-xs font-semibold rounded-lg transition ${
              mode === "register"
                ? "bg-indigo-600 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Daftar
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}

        {mode === "login" ? (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Email atau Username
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="nama@email.com atau @username"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Kata Sandi
              </label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 py-2.5 rounded-xl text-sm font-semibold transition"
            >
              {loading ? "Memproses..." : "Masuk ke PulseMix"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Nama Lengkap
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nama lengkap kamu"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Username
              </label>
              <input
                type="text"
                required
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                placeholder="@username"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@kamu.com"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Kata Sandi (Minimal 6 karakter)
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 py-2.5 rounded-xl text-sm font-semibold transition"
            >
              {loading ? "Mendaftarkan..." : "Daftar Akun"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}