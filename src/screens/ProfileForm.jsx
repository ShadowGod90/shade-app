import React, { useState, useRef } from "react";
import { Camera, ArrowRight } from "lucide-react";
import { saveProfile } from "../lib/db";
import { resizeImage } from "../lib/util";
import Avatar from "../components/Avatar";

export default function ProfileForm({ uid, initial, title, subtitle, submitLabel, onSaved, onCancel }) {
  const [username, setUsername] = useState(initial.username || "");
  const [bio, setBio] = useState(initial.bio || "");
  const [avatar, setAvatar] = useState(initial.avatar || "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);

  async function pick(e) {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    try {
      setAvatar(await resizeImage(f, 320, 0.8));
    } catch {}
    e.target.value = "";
  }

  async function submit() {
    const name = username.trim();
    if (!/^[A-Za-z0-9_\u0600-\u06FF]{3,20}$/.test(name)) {
      setError("نام کاربری باید ۳ تا ۲۰ حرف باشد و فقط حرف، عدد یا _ داشته باشد");
      return;
    }
    setError("");
    setBusy(true);
    try {
      await saveProfile(uid, { username: name, bio: bio.trim(), avatar });
      onSaved({ username: name, bio: bio.trim(), avatar });
    } catch (err) {
      const m = String((err && err.message) || err);
      if (m.includes("username-taken")) setError("این نام کاربری قبلاً گرفته شده");
      else setError("ذخیره نشد: " + m);
    }
    setBusy(false);
  }

  const box =
    "w-full bg-[var(--panel2)] rounded-xl px-4 py-3 text-sm outline-none text-[var(--text)] placeholder-[var(--textFaint)] mb-3";

  return (
    <div className="h-full w-full flex flex-col items-center overflow-y-auto px-6 py-8 text-[var(--text)]">
      <div className="w-full max-w-[340px] flex flex-col items-center">
        {onCancel && (
          <button onClick={onCancel} className="self-start mb-4 text-[var(--textDim)]">
            <ArrowRight size={22} />
          </button>
        )}
        <h1 className="text-xl font-medium mb-1.5">{title}</h1>
        {subtitle && <p className="text-sm text-[var(--textDim)] text-center mb-6">{subtitle}</p>}
        <button onClick={() => fileRef.current && fileRef.current.click()} className="relative mb-5">
          <Avatar name={username || "؟"} src={avatar} size={96} />
          <span className="absolute bottom-0 left-0 bg-[#7C6FE0] rounded-full p-1.5">
            <Camera size={14} className="text-white" />
          </span>
        </button>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={pick} />
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="نام کاربری"
          className={box}
        />
        <textarea
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="بیوگرافی (اختیاری)"
          rows={3}
          maxLength={200}
          className={box + " resize-none"}
        />
        {error && <p className="text-xs text-red-400 w-full text-right mb-2">{error}</p>}
        <button
          onClick={submit}
          disabled={busy}
          className="w-full mt-2 bg-[#7C6FE0] text-white text-sm font-medium rounded-xl py-3 disabled:opacity-60"
        >
          {busy ? "لطفاً صبر کن..." : submitLabel}
        </button>
      </div>
    </div>
  );
        }
