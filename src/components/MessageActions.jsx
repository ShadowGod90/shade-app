import React from "react";
import { X, Reply, Forward, Pin, Copy, Trash2, ArrowRight } from "lucide-react";
import Avatar from "./Avatar";
import { chatTitle, chatAvatar } from "../lib/chatinfo";

export const REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];

export function ActionSheet({ m, canSend, canPin, canDelete, onReact, onReply, onForward, onPin, onCopy, onDelete, onClose }) {
  const btn = "w-full flex items-center gap-3 px-5 py-3 text-sm hover:bg-[var(--panel2)] text-[var(--text)]";
  return (
    <div className="absolute inset-0 z-40 flex items-end justify-center bg-black/50" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[var(--panel)] rounded-t-2xl overflow-hidden">
        <div className="flex items-center justify-center gap-3 py-4 border-b border-[var(--border)]">
          {REACTIONS.map((emo) => (
            <button key={emo} onClick={() => onReact(emo)} className="text-2xl">
              {emo}
            </button>
          ))}
        </div>
        {canSend && (
          <button className={btn} onClick={onReply}>
            <Reply size={17} /> پاسخ
          </button>
        )}
        <button className={btn} onClick={onForward}>
          <Forward size={17} /> بازارسال
        </button>
        {canPin && (
          <button className={btn} onClick={onPin}>
            <Pin size={17} /> {m.pinned ? "لغو سنجاق" : "سنجاق کردن"}
          </button>
        )}
        {m.type === "text" && (
          <button className={btn} onClick={onCopy}>
            <Copy size={17} /> کپی متن
          </button>
        )}
        {canDelete && (
          <button className={btn + " text-[#E2807E]"} onClick={onDelete}>
            <Trash2 size={17} /> حذف پیام
          </button>
        )}
      </div>
    </div>
  );
}

export function ForwardPicker({ me, chats, profiles, onPick, onClose }) {
  return (
    <div className="absolute inset-0 z-40 flex flex-col bg-[var(--bg)] text-[var(--text)]">
      <div className="flex items-center gap-3 px-4 py-4 border-b border-[var(--border)]">
        <button onClick={onClose}>
          <ArrowRight size={22} />
        </button>
        <h2 className="text-base font-medium">بازارسال به...</h2>
        <button onClick={onClose} className="mr-auto text-[var(--textDim)]">
          <X size={20} />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto">
        {chats.length === 0 && <p className="text-sm text-[var(--textDim)] text-center mt-8">گفتگویی نداری</p>}
        {chats.map((c) => {
          const title = chatTitle(c, me.uid, profiles);
          return (
            <button
              key={c.id}
              onClick={() => onPick(c.id)}
              className="w-full flex items-center gap-3 px-4 py-3 text-right hover:bg-[var(--panel2)]"
            >
              <Avatar name={title} src={chatAvatar(c, me.uid, profiles)} size={40} />
              <span className="text-sm">{title}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
