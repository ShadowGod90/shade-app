import React, { useState, useRef, useEffect } from "react";
import { Preferences } from "@capacitor/preferences";
import { FirebaseAuthentication } from "@capacitor-firebase/authentication";

const PHONE_KEY = "shade_auth_phone";
const PROFILE_KEY = "shade_profile";

function toE164(raw) {
  const trimmed = raw.trim();
  if (trimmed.startsWith("+")) return trimmed.replace(/[^\d+]/g, "");
  const digits = trimmed.replace(/\D/g, "");
  if (digits.startsWith("0")) return "+98" + digits.slice(1);
  if (digits.startsWith("98")) return "+" + digits;
  return "+98" + digits;
}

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

export default function App() {
  const [step, setStep] = useState("checking");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [username, setUsername] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const verificationIdRef = useRef(null);
  const phoneRef = useRef("");

  useEffect(() => {
    (async () => {
      try {
        const p = await Preferences.get({ key: PHONE_KEY });
        const pr = await Preferences.get({ key: PROFILE_KEY });
        if (p.value && pr.value) {
          setPhone(p.value);
          setUsername(JSON.parse(pr.value).username || "");
          setStep("home");
        } else if (p.value) {
          setPhone(p.value);
          setStep("profile");
        } else {
          setStep("phone");
        }
      } catch {
        setStep("phone");
      }
    })();
  }, []);

  useEffect(() => {
    const sent = FirebaseAuthentication.addListener("phoneCodeSent", (e) => {
      verificationIdRef.current = e.verificationId;
      setError("");
      setBusy(false);
      setStep("otp");
    });
    const failed = FirebaseAuthentication.addListener("phoneVerificationFailed", (e) => {
      setBusy(false);
      setError("Firebase: " + errText(e));
    });
    const done = FirebaseAuthentication.addListener("phoneVerificationCompleted", () => {
      Preferences.set({ key: PHONE_KEY, value: phoneRef.current });
      setBusy(false);
      setError("");
      setStep("profile");
    });
    return () => {
      sent.then((h) => h.remove());
      failed.then((h) => h.remove());
      done.then((h) => h.remove());
    };
  }, []);

  async function sendCode() {
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 10) {
      setError("شماره موبایل معتبر نیست");
      return;
    }
    setError("");
    setBusy(true);
    phoneRef.current = phone;
    try {
      await FirebaseAuthentication.signInWithPhoneNumber({ phoneNumber: toE164(phone) });
    } catch (err) {
      setError("Error: " + errText(err));
      setBusy(false);
    }
  }

  async function verify() {
    if (code.length < 6) {
      setError("کد ۶ رقمی را کامل وارد کن");
      return;
    }
    setError("");
    setBusy(true);
    try {
      await FirebaseAuthentication.confirmVerificationCode({
        verificationId: verificationIdRef.current,
        verificationCode: code.trim(),
      });
      await Preferences.set({ key: PHONE_KEY, value: phone });
      setStep("profile");
    } catch (err) {
      setError("Error: " + errText(err));
    }
    setBusy(false);
  }

  async function saveProfile() {
    const name = username.trim();
    if (!name) {
      setError("نام کاربری را وارد کن");
      return;
    }
    await Preferences.set({ key: PROFILE_KEY, value: JSON.stringify({ username: name }) });
    setError("");
    setStep("home");
  }

  async function logout() {
    try {
      await FirebaseAuthentication.signOut();
    } catch {}
    await Preferences.remove({ key: PHONE_KEY });
    await Preferences.remove({ key: PROFILE_KEY });
    setPhone("");
    setCode("");
    setUsername("");
    setStep("phone");
  }

  const wrap = "w-full flex flex-col items-center justify-center px-6 text-white";
  const box = "w-full bg-[#151821] rounded-xl px-4 py-3 text-sm outline-none text-white placeholder-gray-500";
  const btn = "w-full mt-4 bg-[#7C6FE0] text-white text-sm font-medium rounded-xl py-3 disabled:opacity-60";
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

        {step === "phone" && (
          <>
            <h1 className="text-xl font-medium mb-1.5">شماره موبایل خود را وارد کنید</h1>
            <p className="text-sm text-gray-400 text-center mb-6">کد تایید برای این شماره پیامک می‌شود</p>
            <input
              type="tel"
              inputMode="numeric"
              dir="ltr"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="09123456789"
              className={box + " text-left"}
            />
            <button onClick={sendCode} disabled={busy} className={btn}>
              {busy ? "در حال ارسال..." : "ارسال کد تایید"}
            </button>
          </>
        )}

        {step === "otp" && (
          <>
            <h1 className="text-xl font-medium mb-1.5">کد تایید را وارد کنید</h1>
            <p className="text-sm text-gray-400 text-center mb-1">کد پیامک‌شده به شماره</p>
            <p className="text-sm mb-5" dir="ltr">{phone}</p>
            <input
              inputMode="numeric"
              dir="ltr"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              placeholder="123456"
              className={box + " text-center tracking-widest"}
            />
            <button onClick={verify} disabled={busy} className={btn}>
              {busy ? "در حال تایید..." : "تایید و ورود"}
            </button>
            <button
              onClick={() => { setStep("phone"); setCode(""); setError(""); }}
              className="text-xs text-gray-400 mt-4"
            >
              ویرایش شماره
            </button>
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
            <p className="text-sm text-gray-400 text-center mb-6">
              ورود با موفقیت انجام شد. قابلیت‌های چت رو در مرحله‌های بعد اضافه می‌کنیم.
            </p>
            <button onClick={logout} className={btn}>خروج از حساب</button>
          </>
        )}

        {error && step !== "home" && (
          <p dir="ltr" className="text-xs text-red-400 w-full text-left mt-3 break-words">{error}</p>
        )}
      </div>
    </div>
  );
                                                    }
