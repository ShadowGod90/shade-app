import React, { useState } from "react";
import { Search, MoreVertical, Plus, Users, Radio, MessageCircle, Compass } from "lucide-react";
import Avatar from "../components/Avatar";
import { chatTitle, chatAvatar } from "../lib/chatinfo";
import { formatTime } from "../lib/util";

export default function ChatList({ me, chats, profiles, onOpen, onNewChat, onNewRoom, onExplore, onSettings }) {
  const [q, setQ] = useState("");
  const [menu, setMenu] = useState(false);
  const key = q.trim().toLowerCase();
  const list = chats.filter((c) => chatTitle(c, me.uid, profiles).toLowerCase().includes(key));

  const item =
    "w-full flex items-center gap-2 px-4 py-3 text-sm hover:bg-[var(--panel2)] text-[var(--text)]";

  return (
    <div className="h-full w-full flex flex-col relative text-[var(--text)]">
      <div className="px-4 py-4 flex items-center justify-between border-b border-[var(--border)]">
        <div className="flex items-center gap-2">
          <img src="/favicon.png" alt="Shade" className="w-8 h-8 rounded-full object-cover" />
          <span className="text-lg font-medium tracking-tight">Shade</span>
        </div>
        <button onClick={onSettings} aria-label="تنظیمات">
          <MoreVertical size={20} className="text-[var(--textDim)]" />
        </button>
      </div>

      <div className="px-3 py-3">
        <div className="flex items-center gap-2 bg-[var(--panel2)] rounded-lg px-3 py-2">
          <Search size={16} className="text-[var(--textDim)]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="جستجو در گفتگوها"
            className="bg-transparent outline-none text-sm w-full placeholder-[var(--textFaint)] text-[var(--text)]"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {list.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full px-8 text-center">
            <p className="text-sm text-[var(--textFaint)]">هنوز گفتگویی نداری</p>
            <p className="text-xs text-[var(--textFaint)] mt-1">با دکمه‌ی + یه چت، گروه یا کانال جدید بساز</p>
          </div>
        )}
        {list.map((c) => {
          const title = chatTitle(c, me.uid, profiles);
          return (
            <button
              key={c.id}
              onClick={() => onOpen(c.id)}
              className="w-full flex items-center gap-3 px-4 py-3 text-right hover:bg-[var(--panel2)]"
            >
              <Avatar name={title} src={chatAvatar(c, me.uid, profiles)} size={46} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1 text-sm font-medium truncate">
                    {c.type === "group" && <Users size={13} className="text-[var(--textDim)] shrink-0" />}
                    {c.type === "channel" && <Radio size={13} className="text-[var(--textDim)] shrink-0" />}
                    <span className="truncate">{title}</span>
                  </span>
                  <span className="text-xs text-[var(--textFaint)] shrink-0">{formatTime(c.lastAt)}</span>
                </div>
                <div className="text-xs text-[var(--textDim)] truncate mt-0.5">{c.lastMessage || "چت جدید"}</div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="absolute bottom-6 left-6">
        {menu && (
          <div className="absolute bottom-16 left-0 bg-[var(--panel)] border border-[var(--border2)] rounded-xl overflow-hidden w-52 shadow-lg">
            <button className={item} onClick={() => { setMenu(false); onNewChat(); }}>
              <MessageCircle size={16} /> چت جدید
            </button>
            <button className={item + " border-t border-[var(--border)]"} onClick={() => { setMenu(false); onNewRoom("group"); }}>
              <Users size={16} /> گروه جدید
            </button>
            <button className={item + " border-t border-[var(--border)]"} onClick={() => { setMenu(false); onNewRoom("channel"); }}>
              <Radio size={16} /> کانال جدید
            </button>
            <button className={item + " border-t border-[var(--border)]"} onClick={() => { setMenu(false); onExplore(); }}>
              <Compass size={16} /> کاوش کانال‌ها
            </button>
          </div>
        )}
        <button
          onClick={() => setMenu((v) => !v)}
          className="w-14 h-14 rounded-full bg-gradient-to-br from-[#7C6FE0] to-[#4FA3A0] flex items-center justify-center shadow-lg"
        >
          <Plus size={24} className="text-white" />
        </button>
      </div>
    </div>
  );
}
