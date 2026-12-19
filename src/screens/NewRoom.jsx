import React, { useState, useEffect } from "react";
import { ArrowRight, Search, Check } from "lucide-react";
import Avatar from "../components/Avatar";
import { searchUsers, createRoom } from "../lib/db";

export default function NewRoom({ me, type, onBack, onCreated }) {
  const isChannel = type === "channel";
  const [name, setName] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [q, setQ] = useState("");
  const [results, setResults] = useState([]);
  const [picked, setPicked] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const t = q.trim();
    if (!t) {
      setResults([]);
      return undefined;
    }
    const id = setTimeout(async () => {
      try {
        setResults(await searchUsers(t, me.uid));
      } catch {
        setResults([]);
      }
    }, 350);
    return () => clearTimeout(id);
  }, [q]);

  function toggle(u) {
    setPicked((p) => (p.some((x) => x.uid === u.uid) ? p.filter((x) => x.uid !== u.uid) : [...p, u]));
  }

  async function create() {
    const n = name.trim();
    if (n.length < 2) {
      setError("اسم باید حداقل ۲ حرف باشد");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const id = await createRoom(me.uid, {
        type,
        name: n,
        memberUids: picked.map((u) => u.uid),
        isPublic: isChannel ? isPublic : false,
      });
      onCreated(id);
    } catch {
      setError("ساخته نشد، دوباره تلاش کن");
    }
    setBusy(false);
  }

  return (
    <div className="h-full w-full flex flex-col text-[var(--text)]">
      <div className="flex items-center gap-3 px-4 py-4 border-b border-[var(--border)]">
        <button onClick={onBack}>
          <ArrowRight size={22} />
        </button>
        <h2 className="text-base font-medium">{isChannel ? "کانال جدید" : "گروه جدید"}</h2>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="px-4 pt-4">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={isChannel ? "اسم کانال" : "اسم گروه"}
            className="w-full bg-[var(--panel2)] rounded-xl px-4 py-3 text-sm outline-none text-[var(--text)] placeholder-[var(--textFaint)]"
          />
        </div>

        {isChannel && (
          <button onClick={() => setIsPublic((v) => !v)} className="mx-4 mt-3 flex items-center gap-2 text-sm">
            <span
              className={
                "w-5 h-5 rounded-full border flex items-center justify-center " +
                (isPublic ? "bg-[#7C6FE0] border-[#7C6FE0]" : "border-[var(--textFaint)]")
              }
            >
              {isPublic && <Check size={12} className="text-white" />}
            </span>
            قابل جستجو برای همه‌ی کاربران
          </button>
        )}

        <div className="px-4 pt-5 pb-2 text-xs text-[var(--textDim)]">افزودن عضو (جستجو با نام کاربری)</div>

        {picked.length > 0 && (
          <div className="px-4 pb-2 flex flex-wrap gap-2">
            {picked.map((u) => (
              <button
                key={u.uid}
                onClick={() => toggle(u)}
                className="flex items-center gap-1 bg-[var(--panel2)] rounded-full pl-3 pr-1 py-1 text-xs"
              >
                <Avatar name={u.username} src={u.avatar} size={22} />
                {u.username} ✕
              </button>
            ))}
          </div>
        )}

        <div className="px-3 pb-2">
          <div className="flex items-center gap-2 bg-[var(--panel2)] rounded-lg px-3 py-2">
            <Search size={16} className="text-[var(--textDim)]" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="جستجوی نام کاربری"
              className="bg-transparent outline-none text-sm w-full placeholder-[var(--textFaint)] text-[var(--text)]"
            />
          </div>
        </div>

        {results.map((u) => {
          const on = picked.some((x) => x.uid === u.uid);
          return (
            <button
              key={u.uid}
              onClick={() => toggle(u)}
              className="w-full flex items-center gap-3 px-4 py-3 text-right hover:bg-[var(--panel2)]"
            >
              <Avatar name={u.username} src={u.avatar} size={38} />
              <span className="flex-1 text-sm">{u.username}</span>
              <span
                className={
                  "w-5 h-5 rounded-full border flex items-center justify-center " +
                  (on ? "bg-[#7C6FE0] border-[#7C6FE0]" : "border-[var(--textFaint)]")
                }
              >
                {on && <Check size={12} className="text-white" />}
              </span>
            </button>
          );
        })}
      </div>

      <div className="p-4">
        {error && <p className="text-xs text-red-400 mb-2">{error}</p>}
        <button
          onClick={create}
          disabled={busy}
          className="w-full bg-gradient-to-br from-[#7C6FE0] to-[#4FA3A0] text-white text-sm font-medium rounded-xl py-3 disabled:opacity-60"
        >
          {busy ? "لطفاً صبر کن..." : isChannel ? "ساخت کانال" : "ساخت گروه"}
        </button>
      </div>
    </div>
  );
}
