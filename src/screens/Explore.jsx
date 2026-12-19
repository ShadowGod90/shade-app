import React, { useState, useEffect } from "react";
import { ArrowRight, Search } from "lucide-react";
import Avatar from "../components/Avatar";
import { searchRooms, joinRoom } from "../lib/db";

export default function Explore({ me, onBack, onOpen }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    const t = q.trim();
    if (!t) {
      setResults([]);
      return undefined;
    }
    setSearching(true);
    const id = setTimeout(async () => {
      try {
        setResults(await searchRooms(t));
      } catch {
        setResults([]);
      }
      setSearching(false);
    }, 350);
    return () => clearTimeout(id);
  }, [q]);

  async function open(c) {
    const isMember = (c.members || []).includes(me.uid);
    try {
      if (!isMember) await joinRoom(c.id, me.uid);
      onOpen(c.id);
    } catch {
      window.alert("انجام نشد");
    }
  }

  return (
    <div className="h-full w-full flex flex-col text-[var(--text)]">
      <div className="flex items-center gap-3 px-4 py-4 border-b border-[var(--border)]">
        <button onClick={onBack}>
          <ArrowRight size={22} />
        </button>
        <h2 className="text-base font-medium">کاوش کانال‌ها</h2>
      </div>

      <div className="px-3 py-3">
        <div className="flex items-center gap-2 bg-[var(--panel2)] rounded-lg px-3 py-2">
          <Search size={16} className="text-[var(--textDim)]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="جستجوی اسم کانال"
            className="bg-transparent outline-none text-sm w-full placeholder-[var(--textFaint)] text-[var(--text)]"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {!q.trim() && (
          <p className="text-xs text-[var(--textFaint)] text-center mt-6 px-8">
            اسم کانال را بنویس. فقط کانال‌هایی که سازنده‌شان «قابل جستجو» کرده اینجا پیدا می‌شوند.
          </p>
        )}
        {searching && <p className="text-xs text-[var(--textDim)] text-center mt-4">در حال جستجو...</p>}
        {!searching && q.trim() && results.length === 0 && (
          <p className="text-xs text-[var(--textDim)] text-center mt-4">کانالی پیدا نشد</p>
        )}
        {results.map((c) => {
          const isMember = (c.members || []).includes(me.uid);
          return (
            <button
              key={c.id}
              onClick={() => open(c)}
              className="w-full flex items-center gap-3 px-4 py-3 text-right hover:bg-[var(--panel2)]"
            >
              <Avatar name={c.name} size={44} />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">{c.name}</div>
                <div className="text-xs text-[var(--textFaint)]">{(c.members || []).length} عضو</div>
              </div>
              <span className="text-xs text-[#7C6FE0]">{isMember ? "باز کردن" : "عضو شدن"}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
