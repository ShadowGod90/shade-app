import React, { useState } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
} from "firebase/auth";
import { auth } from "../firebaseConfig";

function errText(err) {
  if (!err) return "unknown";
  const parts = [];
  if (err.code) parts.push(String(err.code));
  if (err.message) parts.push(String(err.message));
  if (parts.length === 0) {
    try {
      parts.push(JSON.stringify(err));
    } catch {
      parts.push(String(err));
    }
  }
  return parts.join(" | ");
}

function friendly(err) {
  const t = errText(err).toLowerCase();
  if (t.includes("email-already-in-use") || t.includes("already in use")) return "این ایمیل قبلاً ثبت‌نام کرده";
  if (t.includes("weak-password") || t.includes("at least 6")) return "رمز عبور ضعیفه (حداقل ۶ کاراکتر)";
  if (t.includes("invalid-email") || t.includes("badly formatted")) return "ایمیل معتبر نیست";
  if (
    t.includes("invalid-credential") ||
    t.includes("wrong-password") ||
    t.includes("user-not-found") ||
    t.includes("password is invalid") ||
    t.includes("no user record") ||
    t.includes("credential is incorrect")
  )
    return "ایمیل یا رمز عبور اشتباهه";
  if (t.includes("network")) return "اتصال اینترنت (یا فیلترشکن) را بررسی کن";
  return "خطا در انجام کار";
}

export default function AuthScreen({ onDone }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [detail, setDetail] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  function fail(err) {
    setError(friendly(err));
    setDetail(errText(err));
  }

  async function submit() {
    const em = email.trim();
    if (!em || !password) {
      setError("ایمیل و رمز عبور را وارد کن");
      return;
    }
    setError("");
    setDetail("");
    setInfo("");
    setBusy(true);
    try {
      const cred =
        mode === "register"
          ? await createUserWithEmailAndPassword(auth, em, password)
          : await signInWithEmailAndPassword(auth, em, password);
      if (cred && cred.user) onDone(cred.user);
    } catch (err) {
      fail(err);
    }
    setBusy(false);
  }

  async function resetPassword() {
    const em = email.trim();
    if (!em) {
      setError("اول ایمیلت را وارد کن");
      return;
    }
    setError("");
    setDetail("");
    try {
      await sendPasswordResetEmail(auth, em);
      setInfo("ایمیل بازیابی رمز عبور فرستاده شد");
    } catch (err) {
      fail(err);
    }
  }

  const box =
    "w-full bg-[var(--panel2)] rounded-xl px-4 py-3 text-sm outline-none text-[var(--text)] placeholder-[var(--textFaint)] mb-3 text-left";

  return (
    <div className="h-full w-full flex flex-col items-center justify-center px-6 text-[var(--text)]">
      <div className="w-full max-w-[340px] flex flex-col items-center">
        <img src="/favicon.png" alt="Shade" className="w-16 h-16 rounded-2xl mb-5" />
        <h1 className="text-xl font-medium mb-1.5">
          {mode === "register" ? "ساخت حساب جدید" : "ورود به Shade"}
        </h1>
        <p className="text-sm text-[var(--textDim)] text-center mb-6">
          {mode === "register" ? "ایمیل و یه رمز عبور انتخاب کن" : "ایمیل و رمز عبورت را وارد کن"}
        </p>
        <input
          type="email"
          dir="ltr"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="email@example.com"
          className={box}
        />
        <input
          type="password"
          dir="ltr"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="رمز عبور (حداقل ۶ کاراکتر)"
          className={box}
        />
        <button
          onClick={submit}
          disabled={busy}
          className="w-full mt-2 bg-[#7C6FE0] text-white text-sm font-medium rounded-xl py-3 disabled:opacity-60"
        >
          {busy ? "لطفاً صبر کن..." : mode === "register" ? "ثبت‌نام" : "ورود"}
        </button>
        <button
          onClick={() => {
            setMode(mode === "register" ? "login" : "register");
            setError("");
            setDetail("");
            setInfo("");
          }}
          className="text-xs text-[var(--textDim)] mt-4"
        >
          {mode === "register" ? "قبلاً حساب ساخته‌ام، ورود" : "حساب ندارم، ساخت حساب جدید"}
        </button>
        {mode === "login" && (
          <button onClick={resetPassword} className="text-xs text-[var(--textFaint)] mt-3">
            فراموشی رمز عبور
          </button>
        )}
        {info && <p className="text-xs text-green-500 w-full text-right mt-3">{info}</p>}
        {error && <p className="text-xs text-red-400 w-full text-right mt-3">{error}</p>}
        {detail && (
          <p dir="ltr" className="text-[10px] text-[var(--textFaint)] w-full text-left mt-1 break-words">
            {detail}
          </p>
        )}
      </div>
    </div>
  );
}
