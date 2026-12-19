import React from "react";
import { Pin, MapPin } from "lucide-react";
import { formatTime } from "../lib/util";

export default function MessageBubble({ m, mine, senderName, showName, handlers }) {
  const reactions = m.reactions || {};
  const counts = {};
  Object.keys(reactions).forEach((u) => {
    counts[reactions[u]] = (counts[reactions[u]] || 0) + 1;
  });
  const emojis = Object.keys(counts);

  const bubble = mine
    ? "bg-gradient-to-br from-[#4A3FA0] to-[#3D6E86] text-white rounded-bl-md"
    : "bg-[var(--bubbleThem)] text-[var(--text)] rounded-br-md";

  return (
    <div className={"flex " + (mine ? "justify-start" : "justify-end")}>
      <div
        className={"relative max-w-[78%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed " + bubble + (emojis.length ? " mb-3" : "")}
        onTouchStart={handlers.start}
        onTouchMove={handlers.move}
        onTouchEnd={handlers.end}
      >
        {m.pinned && (
          <Pin size={12} className="absolute -top-1.5 -right-1.5 text-[#7C6FE0] bg-[var(--bg)] rounded-full p-0.5" />
        )}
        {showName && !mine && <div className="text-[11px] text-[#7C6FE0] mb-0.5">{senderName}</div>}
        {m.forwarded && <div className="text-[10px] opacity-60 mb-1">بازارسال‌شده</div>}
        {m.replyTo && (
          <div className="border-r-2 border-white/40 pr-2 mb-1 text-xs opacity-75">
            <div className="font-medium truncate">{m.replyTo.name}</div>
            <div className="truncate">{m.replyTo.text}</div>
          </div>
        )}
        {m.type === "image" && <img src={m.image} alt="" className="rounded-lg max-w-full mb-1 max-h-72 object-cover" />}
        {m.type === "location" && (
          <a
            href={"https://www.google.com/maps?q=" + m.lat + "," + m.lng}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 bg-black/20 rounded-lg px-2 py-2 mb-1"
          >
            <MapPin size={18} />
            <span className="text-xs">مشاهده‌ی موقعیت مکانی</span>
          </a>
        )}
        {m.type === "text" && <div className="whitespace-pre-wrap break-words">{m.text}</div>}
        <div className="text-[10px] opacity-60 mt-1 text-left">{formatTime(m.createdAt)}</div>
        {emojis.length > 0 && (
          <div className="absolute -bottom-3 left-2 flex gap-1">
            {emojis.map((e) => (
              <span
                key={e}
                className="bg-[var(--panel)] border border-[var(--border2)] rounded-full text-xs px-1.5 leading-tight text-[var(--text)]"
              >
                {e}
                {counts[e] > 1 ? " " + counts[e] : ""}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
