import React, { useState, useEffect } from "react";
import { Preferences } from "@capacitor/preferences";
import { FirebaseAuthentication } from "@capacitor-firebase/authentication";

const PROFILE_KEY = "shade_profile";

function errText(err) {
  if (!err) return "unknown";
  const parts = [];
  if (err.code) parts.push(String(err.code));
  if (err.message) parts.push(String(err.message));
  if (parts.length === 0) {
    try { parts.push(JSON.stringify(err)); } catch { parts.push(String(err)); }
  }
  return parts.join(" | ");
}

function friendly(err) {
  const t = errText(err).toLowerCase();
  if (t.includes("email-already-in-use") || t.includes("already in use")) return "این ایمیل قبلاً ثبت‌نام کرده";
  if (t.includes("weak-password") || t.includes("at least 6")) return "رمز عبور ضعیفه (حداقل ۶ کاراکتر)";
  if (t.includes("invalid-email") || t.includes("badly formatted")) return "ایمیل معتبر نیست";
  if (
    t.includes("invalid-credential") || t.includes("wrong-password") ||
    t.includes("user-not-found") || t.includes("password is invalid") ||
    t.includes("no user record") || t.includes("credential is incorrect")
  ) return "ایمیل یا رمز عبور اشتباهه";
  if (t.includes("network")) return "اتصال اینترنت (یا فیلترشکن) را بررسی کن";
  return "خطا در انجام کار";
}

export default function App() {
  const [step, setStep] = useState("checking");
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [uid, setUid] = useState("");
  const [error, setError] = useState("");
  const [detail, setDetail] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await FirebaseAuthentication.getCurrentUser();
        const user = res && res.user;
        if (!user) {
          setStep("auth");
          return;
        }
        setUid(user.uid);
        setEmail(user.email || "");
        const pr = await Preferences.get({ key: PROFILE_KEY });
        if (pr.value) {
          const p = JSON.parse(pr.value);
          if (p.uid === user.uid && p.username) {
            setUsername(p.username);
            setStep("home");
            return;
          }
        }
        setStep("profile");
      } catch {
        setStep("auth");
      }
    })();
  }, []);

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
      const opts = { email: em, password };
      const res = mode === "register"
        ? await FirebaseAuthentication.createUserWithEmailAndPassword(opts)
        : await FirebaseAuthentication.signInWithEmailAndPassword(opts);
      const user = res && res.user;
      setUid(user ? user.uid : "");
      const pr = await Preferences.get({ key: PROFILE_KEY });
      if (pr.value && user) {
        const p = JSON.parse(pr.value);
        if (p.uid === user.uid && p.username) {
          setUsername(p.username);
          setStep("home");
          setBusy(false);
          return;
        }
      }
      setStep("profile");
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
      await FirebaseAuthentication.sendPasswordResetEmail({ email: em });
      setInfo("ایمیل بازیابی رمز عبور فرستاده شد");
    } catch (err) {
      fail(err);
    }
  }

  async function saveProfile() {
    const name = username.trim();
    if (!name) {
      setError("نام کاربری را وارد کن");
      return;
    }
    await Preferences.set({ key: PROFILE_KEY, value: JSON.stringify({ uid, username: name }) });
    setError("");
    setDetail("");
    setStep("home");
  }

  async function logout() {
    try {
      await FirebaseAuthentication.signOut();
    } catch {}
    await Preferences.remove({ key: PROFILE_KEY });
    setPassword("");
    setUsername("");
    setUid("");
    setError("");
    setDetail("");
    setInfo("");
    setStep("auth");
  }

  const wrap = "w-full flex flex-col items-center justify-center px-6 text-white";
  const box = "w-full bg-[#151821] rounded-xl px-4 py-3 text-sm outline-none text-white placeholder-gray-500 mb-3";
  const btn = "w-full mt-2 bg-[#7C6FE0] text-white text-sm font-medium rounded-xl py-3 disabled:opacity-60";
  const pageStyle = { height: "100dvh", background: "#0B0D12", fontFamily: "system-ui, sans-serif" };

  if (step === "checking") {
    return (
      <div style={pageStyle} className={wrap}>
        <img src="/favicon.png" alt="Shade" className="w-16 h-16 rounded-2xl" />
      </div>
    );
  }

  return (
    <div dir="rtl" style={pageStyle} className={wrap}>
      <div className="w-full max-w-[340px] flex flex-col items-center">
        <img src="/favicon.png" alt="Shade" className="w-16 h-16 rounded-2xl mb-5" />

        {step === "auth" && (
          <>
            <h1 className="text-xl font-medium mb-1.5">
              {mode === "register" ? "ساخت حساب جدید" : "ورود به Shade"}
            </h1>
            <p className="text-sm text-gray-400 text-center mb-6">
              {mode === "register" ? "ایمیل و یه رمز عبور انتخاب کن" : "ایمیل و رمز عبورت را وارد کن"}
            </p>
            <input
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="email@example.com"
              className={box + " text-left"}
            />
            <input
              type="password"
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="رمز عبور (حداقل ۶ کاراکتر)"
              className={box + " text-left"}
            />
            <button onClick={submit} disabled={busy} className={btn}>
              {busy ? "لطفاً صبر کن..." : mode === "register" ? "ثبت‌نام" : "ورود"}
            </button>
            <button
              onClick={() => { setMode(mode === "register" ? "login" : "register"); setError(""); setDetail(""); setInfo(""); }}
              className="text-xs text-gray-400 mt-4"
            >
              {mode === "register" ? "قبلاً حساب ساخته‌ام، ورود" : "حساب ندارم، ساخت حساب جدید"}
            </button>
            {mode === "login" && (
              <button onClick={resetPassword} className="text-xs text-gray-500 mt-3">
                فراموشی رمز عبور
              </button>
            )}
          </>
        )}

        {step === "profile" && (
          <>
            <h1 className="text-xl font-medium mb-1.5">پروفایلت رو بساز</h1>
            <p className="text-sm text-gray-400 text-center mb-6">یه نام کاربری انتخاب کن</p>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="نام کاربری"
              className={box}
            />
            <button onClick={saveProfile} className={btn}>ادامه</button>
          </>
        )}

        {step === "home" && (
          <>
            <h1 className="text-xl font-medium mb-2">خوش اومدی {username}</h1>
            <p dir="ltr" className="text-xs text-gray-500 mb-4">{email}</p>
            <p className="text-sm text-gray-400 text-center mb-6">
              ورود با موفقیت انجام شد. قابلیت‌های چت رو در مرحله‌های بعد اضافه می‌کنیم.
            </p>
            <button onClick={logout} className={btn}>خروج از حساب</button>
          </>
        )}

        {info && <p className="text-xs text-green-400 w-full text-right mt-3">{info}</p>}
        {error && <p className="text-xs text-red-400 w-full text-right mt-3">{error}</p>}
        {detail && (
          <p dir="ltr" className="text-[10px] text-gray-600 w-full text-left mt-1 break-words">{detail}</p>
        )}
      </div>
    </div>
  );
              }
