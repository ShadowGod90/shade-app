import React, { useState, useEffect, useRef } from "react";
import {
  ArrowRight, Phone, Video, MoreVertical, Paperclip, Send, X, Pin, Trash2, Flag, Ban,
  Image as ImageIcon, MapPin, LogOut,
} from "lucide-react";
import { Geolocation } from "@capacitor/geolocation";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "../firebaseConfig";
import Avatar from "../components/Avatar";
import MessageBubble from "../components/MessageBubble";
import { ActionSheet, ForwardPicker } from "../components/MessageActions";
import { chatTitle, chatAvatar, otherUid } from "../lib/chatinfo";
import { resizeImage } from "../lib/util";
import {
  subscribeMessages, sendMessage, setReaction, setPinned, deleteMessage,
  clearHistory, blockUser, unblockUser, leaveRoom,
} from "../lib/db";

function previewText(m) {
  if (m.type === "image") return "📷 عکس";
  if (m.type === "location") return "📍 موقعیت مکانی";
  return (m.text || "").slice(0, 80);
}

export default function ChatView({
  me, chat, chats, profiles, blocked, wallpaper, ensureProfiles, onBack, onCall, onLeft, onWallpaper,
}) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [replyTo, setReplyTo] = useState(null);
  const [selected, setSelected] = useState(null);
  const [forwarding, setForwarding] = useState(null);
  const [menu, setMenu] = useState(false);
  const [attach, setAttach] = useState(false);
  const scrollRef = useRef(null);
  const imgRef = useRef(null);
  const wallRef = useRef(null);
  const touch = useRef({ x: 0, moved: false, timer: null });

  const isDirect = chat.type === "direct";
  const isChannel = chat.type === "channel";
  const other = isDirect ? otherUid(chat, me.uid) : "";
  const iBlocked = isDirect && blocked.includes(other);
  const isOwner = chat.owner === me.uid;
  const canSend = !iBlocked && (!isChannel || isOwner);
  const canPin = !isChannel || isOwner;
  const title = chatTitle(chat, me.uid, profiles);

  useEffect(() => subscribeMessages(chat.id, setMessages), [chat.id]);

  useEffect(() => {
    const ids = Array.from(new Set(messages.map((m) => m.senderId)));
    ensureProfiles(ids);
  }, [messages]);

  const visible = messages.filter((m) => !blocked.includes(m.senderId));

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [visible.length]);

  const pinned = visible.filter((m) => m.pinned).slice(-1)[0];

  function nameOf(uid) {
    if (uid === me.uid) return me.username;
    return profiles[uid] ? profiles[uid].username : "";
  }

  async function send(data) {
    if (!canSend) return;
    try {
      await sendMessage(chat.id, me.uid, {
        ...data,
        replyTo: replyTo ? { text: previewText(replyTo), name: nameOf(replyTo.senderId) } : undefined,
      });
      setReplyTo(null);
    } catch {
      window.alert("ارسال نشد");
    }
  }

  function sendText() {
    const t = text.trim();
    if (!t) return;
    setText("");
    send({ type: "text", text: t });
  }

  async function pickImage(e) {
    const f = e.target.files && e.target.files[0];
    e.target.value = "";
    setAttach(false);
    if (!f) return;
    try {
      const data = await resizeImage(f, 800, 0.7);
      send({ type: "image", image: data });
    } catch {
      window.alert("خواندن عکس ممکن نشد");
    }
  }

  async function sendLocation() {
    setAttach(false);
    try {
      const pos = await Geolocation.getCurrentPosition();
      send({ type: "location", lat: pos.coords.latitude, lng: pos.coords.longitude });
    } catch {
      window.alert("دسترسی به موقعیت مکانی ممکن نشد");
    }
  }

  async function pickWallpaper(e) {
    const f = e.target.files && e.target.files[0];
    e.target.value = "";
    setMenu(false);
    if (!f) return;
    try {
      onWallpaper(chat.id, await resizeImage(f, 800, 0.6));
    } catch {}
  }

  async function doClear() {
    setMenu(false);
    if (!window.confirm("تاریخچه‌ی این گفتگو برای همه پاک شود؟")) return;
    try {
      await clearHistory(chat.id);
    } catch {
      window.alert("پاک نشد");
    }
  }

  async function doReport() {
    setMenu(false);
    try {
      await addDoc(collection(db, "reports"), { chatId: chat.id, by: me.uid, at: serverTimestamp() });
      window.alert("گزارش ثبت شد");
    } catch {
      window.alert("ثبت گزارش ممکن نشد");
    }
  }

  async function toggleBlock() {
    setMenu(false);
    try {
      if (iBlocked) await unblockUser(me.uid, other);
      else await blockUser(me.uid, other);
    } catch {
      window.alert("انجام نشد");
    }
  }

  async function doLeave() {
    setMenu(false);
    if (!window.confirm("از این گفتگو خارج می‌شوی؟")) return;
    try {
      await leaveRoom(chat.id, me.uid);
      onLeft();
    } catch {
      window.alert("انجام نشد");
    }
  }

  function bubbleHandlers(m) {
    return {
      start: (e) => {
        touch.current.x = e.touches[0].clientX;
        touch.current.moved = false;
        clearTimeout(touch.current.timer);
        touch.current.timer = setTimeout(() => {
          if (!touch.current.moved) setSelected(m);
        }, 450);
      },
      move: (e) => {
        const dx = e.touches[0].clientX - touch.current.x;
        if (Math.abs(dx) > 12) {
          touch.current.moved = true;
          clearTimeout(touch.current.timer);
        }
      },
      end: (e) => {
        clearTimeout(touch.current.timer);
        if (touch.current.moved && canSend) {
          const dx = e.changedTouches[0].clientX - touch.current.x;
          if (Math.abs(dx) > 60) setReplyTo(m);
        }
      },
    };
  }

  function forwardTo(targetId) {
    const m = forwarding;
    setForwarding(null);
    if (!m) return;
    sendMessage(targetId, me.uid, {
      type: m.type,
      text: m.text,
      image: m.image,
      lat: m.lat,
      lng: m.lng,
      forwarded: true,
    }).catch(() => window.alert("بازارسال نشد"));
  }

  const menuBtn = "w-full flex items-center gap-2 px-4 py-3 text-sm hover:bg-[var(--panel2)] text-[var(--text)]";
  const bg = wallpaper
    ? { backgroundImage: "url(" + wallpaper + ")", backgroundSize: "cover", backgroundPosition: "center" }
    : undefined;

  return (
    <div className="h-full w-full flex flex-col relative text-[var(--text)]">
      <div className="flex items-center gap-3 px-3 py-3 border-b border-[var(--border)] relative">
        <button onClick={onBack} className="text-[var(--textDim)]">
          <ArrowRight size={22} />
        </button>
        <Avatar name={title} src={chatAvatar(chat, me.uid, profiles)} size={38} />
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium truncate">{title}</div>
          <div className="text-xs text-[var(--textFaint)]">
            {isDirect ? (iBlocked ? "مسدود شده" : "گفتگوی خصوصی") : (chat.members || []).length + " عضو"}
          </div>
        </div>
        {!isChannel && (
          <>
            <button onClick={() => onCall("voice")} className="text-[var(--textDim)]">
              <Phone size={19} />
            </button>
            <button onClick={() => onCall("video")} className="text-[var(--textDim)]">
              <Video size={19} />
            </button>
          </>
        )}
        <button onClick={() => setMenu((v) => !v)} className="text-[var(--textDim)]">
          <MoreVertical size={19} />
        </button>
        {menu && (
          <div className="absolute left-3 top-14 z-30 bg-[var(--panel)] border border-[var(--border2)] rounded-xl overflow-hidden w-56 shadow-lg">
            <button className={menuBtn} onClick={doClear}>
              <Trash2 size={16} /> پاک کردن تاریخچه
            </button>
            <button className={menuBtn + " border-t border-[var(--border)]"} onClick={doReport}>
              <Flag size={16} /> گزارش گفتگو
            </button>
            {isDirect ? (
              <button className={menuBtn + " border-t border-[var(--border)] text-[#E2807E]"} onClick={toggleBlock}>
                <Ban size={16} /> {iBlocked ? "رفع مسدودیت" : "مسدود کردن"}
              </button>
            ) : (
              <button className={menuBtn + " border-t border-[var(--border)] text-[#E2807E]"} onClick={doLeave}>
                <LogOut size={16} /> ترک {isChannel ? "کانال" : "گروه"}
              </button>
            )}
            <button
              className={menuBtn + " border-t border-[var(--border)]"}
              onClick={() => wallRef.current && wallRef.current.click()}
            >
              <ImageIcon size={16} /> تغییر پس‌زمینه
            </button>
          </div>
        )}
        <input ref={wallRef} type="file" accept="image/*" className="hidden" onChange={pickWallpaper} />
      </div>

      {pinned && (
        <div className="flex items-center gap-2 px-4 py-2 bg-[var(--panel)] border-b border-[var(--border)] text-xs">
          <Pin size={13} className="text-[#7C6FE0] shrink-0" />
          <span className="truncate text-[var(--textDim)]">{previewText(pinned)}</span>
        </div>
      )}

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-4 flex flex-col gap-3" style={bg}>
        {visible.length === 0 && (
          <p className="text-xs text-[var(--textFaint)] text-center mt-6">هنوز پیامی نیست</p>
        )}
        {visible.map((m) => (
          <MessageBubble
            key={m.id}
            m={m}
            mine={m.senderId === me.uid}
            senderName={nameOf(m.senderId)}
            showName={!isDirect}
            handlers={bubbleHandlers(m)}
          />
        ))}
      </div>

      {replyTo && (
        <div className="px-4 py-2 flex items-center gap-2 bg-[var(--panel)] border-t border-[var(--border)]">
          <div className="flex-1 border-r-2 border-[#7C6FE0] pr-2 text-xs text-[var(--textDim)] min-w-0">
            <div className="font-medium truncate">{nameOf(replyTo.senderId)}</div>
            <div className="truncate">{previewText(replyTo)}</div>
          </div>
          <button onClick={() => setReplyTo(null)}>
            <X size={16} className="text-[var(--textDim)]" />
          </button>
        </div>
      )}

      {canSend ? (
        <div className="px-3 py-3 border-t border-[var(--border)] flex items-center gap-2 relative">
          {attach && (
            <div className="absolute bottom-16 right-3 bg-[var(--panel)] border border-[var(--border2)] rounded-xl overflow-hidden w-48 shadow-lg">
              <button className={menuBtn} onClick={() => imgRef.current && imgRef.current.click()}>
                <ImageIcon size={16} /> عکس
              </button>
              <button className={menuBtn + " border-t border-[var(--border)]"} onClick={sendLocation}>
                <MapPin size={16} /> موقعیت مکانی
              </button>
            </div>
          )}
          <input ref={imgRef} type="file" accept="image/*" className="hidden" onChange={pickImage} />
          <button onClick={() => setAttach((v) => !v)}>
            <Paperclip size={20} className="text-[var(--textDim)]" />
          </button>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendText()}
            placeholder="پیام بنویس..."
            className="flex-1 bg-[var(--panel2)] rounded-full px-4 py-2 text-sm outline-none text-[var(--text)] placeholder-[var(--textFaint)]"
          />
          <button
            onClick={sendText}
            className="w-9 h-9 rounded-full bg-gradient-to-br from-[#7C6FE0] to-[#4FA3A0] flex items-center justify-center shrink-0"
          >
            <Send size={16} className="text-white" style={{ transform: "scaleX(-1)" }} />
          </button>
        </div>
      ) : (
        <div className="px-4 py-3 border-t border-[var(--border)] text-center text-xs text-[var(--textDim)]">
          {iBlocked ? (
            <button onClick={toggleBlock} className="text-[#7C6FE0]">
              این کاربر را مسدود کرده‌ای. رفع مسدودیت
            </button>
          ) : (
            "فقط مدیر کانال می‌تواند پیام بگذارد"
          )}
        </div>
      )}

      {selected && (
        <ActionSheet
          m={selected}
          canSend={canSend}
          canPin={canPin}
          canDelete={selected.senderId === me.uid || isOwner}
          onClose={() => setSelected(null)}
          onReact={(emo) => {
            const cur = (selected.reactions || {})[me.uid];
            setReaction(chat.id, selected.id, me.uid, cur === emo ? null : emo).catch(() => {});
            setSelected(null);
          }}
          onReply={() => {
            setReplyTo(selected);
            setSelected(null);
          }}
          onForward={() => {
            setForwarding(selected);
            setSelected(null);
          }}
          onPin={() => {
            setPinned(chat.id, selected.id, !selected.pinned).catch(() => {});
            setSelected(null);
          }}
          onCopy={() => {
            try {
              navigator.clipboard.writeText(selected.text || "");
            } catch {}
            setSelected(null);
          }}
          onDelete={() => {
            deleteMessage(chat.id, selected.id).catch(() => {});
            setSelected(null);
          }}
        />
      )}

      {forwarding && (
        <ForwardPicker
          me={me}
          chats={chats}
          profiles={profiles}
          onPick={forwardTo}
          onClose={() => setForwarding(null)}
        />
      )}
    </div>
  );
}
