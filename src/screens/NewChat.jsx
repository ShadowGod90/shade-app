import React, { useState, useEffect } from "react";
import { ArrowRight, Search, UserPlus } from "lucide-react";
import { Contacts } from "@capacitor-community/contacts";
import { Share } from "@capacitor/share";
import Avatar from "../components/Avatar";
import { searchUsers, openDirectChat } from "../lib/db";

export default function NewChat({ me, onBack, onOpenChat }) {
  const [text, setText] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [contacts, setContacts] = useState(null);
  const [contactsErr, setContactsErr] = useState("");
  const [loadingContacts, setLoadingContacts] = useState(false);

  useEffect(() => {
    const t = text.trim();
    if (!t) {
      setResults([]);
      return undefined;
    }
    setSearching(true);
    const id = setTimeout(async () => {
      try {
        setResults(await searchUsers(t, me.uid));
      } catch {
        setResults([]);
      }
      setSearching(false);
    }, 350);
    return () => clearTimeout(id);
  }, [text]);

  async function startChat(u) {
    try {
      const id = await openDirectChat(me.uid, u.uid);
      onOpenChat(id);
    } catch {
      window.alert("شروع گفتگو ممکن نشد");
    }
  }

  async function loadContacts() {
    setLoadingContacts(true);
    setContactsErr("");
    try {
      const perm = await Contacts.requestPermissions();
      if (perm.contacts !== "granted") {
        setContactsErr("اجازه‌ی دسترسی به مخاطبین داده نشد");
        setLoadingContacts(false);
        return;
      }
      const res = await Contacts.getContacts({ projection: { name: true, phones: true } });
      const list = (res.contacts || [])
        .filter((c) => c.name && c.name.display)
        .map((c) => ({
          id: c.contactId,
          name: c.name.display,
          phone: (c.phones && c.phones[0] && c.phones[0].number) || "",
        }));
      setContacts(list);
    } catch {
      setContactsErr("دسترسی به مخاطبین ممکن نشد");
    }
    setLoadingContacts(false);
  }

  async function invite(name) {
    try {
      await Share.share({
        title: "دعوت به Shade",
        text: "سلام " + name + "! بیا با اپ Shade باهم چت کنیم. نام کاربری من: @" + me.username,
        dialogTitle: "دعوت به Shade",
      });
    } catch {}
  }

  return (
    <div className="h-full w-full flex flex-col text-[var(--text)]">
      <div className="flex items-center gap-3 px-4 py-4 border-b border-[var(--border)]">
        <button onClick={onBack}>
          <ArrowRight size={22} />
        </button>
        <h2 className="text-base font-medium">چت جدید</h2>
      </div>

      <div className="px-3 py-3">
        <div className="flex items-center gap-2 bg-[var(--panel2)] rounded-lg px-3 py-2">
          <Search size={16} className="text-[var(--textDim)]" />
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="جستجوی نام کاربری"
            className="bg-transparent outline-none text-sm w-full placeholder-[var(--textFaint)] text-[var(--text)]"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {searching && <p className="text-xs text-[var(--textDim)] text-center mt-4">در حال جستجو...</p>}
        {!searching && text.trim() && results.length === 0 && (
          <p className="text-xs text-[var(--textDim)] text-center mt-4">کاربری با این نام پیدا نشد</p>
        )}
        {results.map((u) => (
          <button
            key={u.uid}
            onClick={() => startChat(u)}
            className="w-full flex items-center gap-3 px-4 py-3 text-right hover:bg-[var(--panel2)]"
          >
            <Avatar name={u.username} src={u.avatar} size={42} />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium truncate">{u.username}</div>
              {u.bio && <div className="text-xs text-[var(--textDim)] truncate">{u.bio}</div>}
            </div>
          </button>
        ))}

        <div className="px-4 pt-6 pb-2 text-xs text-[var(--textDim)]">دعوت دوستان از مخاطبین گوشی</div>
        {contacts === null && (
          <div className="px-4">
            <button
              onClick={loadContacts}
              disabled={loadingContacts}
              className="w-full bg-[var(--panel2)] rounded-xl py-3 text-sm disabled:opacity-60"
            >
              {loadingContacts ? "در حال بارگذاری..." : "نمایش مخاطبین گوشی"}
            </button>
            {contactsErr && <p className="text-xs text-red-400 mt-2">{contactsErr}</p>}
          </div>
        )}
        {contacts &&
          contacts.map((c) => (
            <div key={c.id} className="flex items-center gap-3 px-4 py-3 border-b border-[var(--border)]">
              <Avatar name={c.name} size={38} />
              <div className="flex-1 min-w-0">
                <div className="text-sm truncate">{c.name}</div>
                <div className="text-xs text-[var(--textFaint)]" dir="ltr">{c.phone}</div>
              </div>
              <button onClick={() => invite(c.name)} className="text-[var(--textDim)]">
                <UserPlus size={18} />
              </button>
            </div>
          ))}
        {contacts && contacts.length === 0 && (
          <p className="text-xs text-[var(--textDim)] text-center mt-4">مخاطبی پیدا نشد</p>
        )}
      </div>
    </div>
  );
          }
