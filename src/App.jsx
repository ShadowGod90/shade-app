import React, { useState, useEffect, useRef } from "react";
import { Preferences } from "@capacitor/preferences";
import { App as CapApp } from "@capacitor/app";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "./firebaseConfig";
import { themeVars } from "./lib/theme";
import { getUser, subscribeChats, subscribeBlocked } from "./lib/db";
import { chatTitle, chatAvatar, otherUid } from "./lib/chatinfo";
import AuthScreen from "./screens/AuthScreen";
import ProfileForm from "./screens/ProfileForm";
import ChatList from "./screens/ChatList";
import ChatView from "./screens/ChatView";
import NewChat from "./screens/NewChat";
import NewRoom from "./screens/NewRoom";
import Explore from "./screens/Explore";
import Settings from "./screens/Settings";
import CallScreen from "./screens/CallScreen";

const THEME_KEY = "shade_theme";
const WALL_KEY = "shade_wallpapers";

function firstAuthUser() {
  return new Promise((resolve) => {
    let done = false;
    let un = null;
    un = onAuthStateChanged(auth, (u) => {
      if (done) return;
      done = true;
      resolve(u);
      if (un) un();
    });
    if (done && un) un();
  });
}

export default function App() {
  const [step, setStep] = useState("checking");
  const [authUser, setAuthUser] = useState(null);
  const [me, setMe] = useState(null);
  const [theme, setTheme] = useState("dark");
  const [wallpapers, setWallpapers] = useState({});
  const [chats, setChats] = useState([]);
  const [blocked, setBlocked] = useState([]);
  const [profiles, setProfiles] = useState({});
  const [screen, setScreen] = useState("list");
  const [roomType, setRoomType] = useState("group");
  const [activeId, setActiveId] = useState(null);
  const [call, setCall] = useState(null);
  const [loadError, setLoadError] = useState("");
  const requested = useRef({});
  const nav = useRef({ screen: "list", call: null, step: "checking" });
  nav.current = { screen, call, step };

  async function loadMe(user) {
    setAuthUser(user);
    try {
      const p = await getUser(user.uid);
      if (p && p.username) {
        setMe({
          uid: user.uid,
          email: user.email || "",
          username: p.username,
          bio: p.bio || "",
          avatar: p.avatar || "",
        });
        setScreen("list");
        setStep("main");
      } else {
        setStep("profile");
      }
    } catch (err) {
      setLoadError(String((err && err.code) || "") + " " + String((err && err.message) || err));
      setStep("offline");
    }
  }

  useEffect(() => {
    (async () => {
      try {
        const t = await Preferences.get({ key: THEME_KEY });
        if (t.value) setTheme(t.value);
        const w = await Preferences.get({ key: WALL_KEY });
        if (w.value) {
          try {
            setWallpapers(JSON.parse(w.value));
          } catch {}
        }
      } catch {}
      try {
        const user = await firstAuthUser();
        if (user) await loadMe(user);
        else setStep("auth");
      } catch {
        setStep("auth");
      }
    })();
  }, []);

  useEffect(() => {
    let handle = null;
    let cancelled = false;
    CapApp.addListener("backButton", () => {
      const n = nav.current;
      if (n.call) {
        setCall(null);
        return;
      }
      if (n.step === "main" && n.screen === "editprofile") {
        setScreen("settings");
        return;
      }
      if (n.step === "main" && n.screen !== "list") {
        setScreen("list");
        return;
      }
      CapApp.exitApp();
    }).then((h) => {
      if (cancelled) h.remove();
      else handle = h;
    });
    return () => {
      cancelled = true;
      if (handle) handle.remove();
    };
  }, []);

  const myUid = me ? me.uid : "";

  useEffect(() => {
    if (!myUid) return undefined;
    const u1 = subscribeChats(myUid, setChats);
    const u2 = subscribeBlocked(myUid, setBlocked);
    return () => {
      u1();
      u2();
    };
  }, [myUid]);

  function ensureProfiles(uids) {
    uids.forEach((uid) => {
      if (!uid || requested.current[uid]) return;
      requested.current[uid] = true;
      getUser(uid)
        .then((u) => {
          if (u) setProfiles((p) => ({ ...p, [uid]: u }));
        })
        .catch(() => {
          requested.current[uid] = false;
        });
    });
  }

  useEffect(() => {
    if (!myUid) return;
    ensureProfiles(chats.filter((c) => c.type === "direct").map((c) => otherUid(c, myUid)));
  }, [chats]);

  function openChat(id) {
    setActiveId(id);
    setScreen("chat");
  }

  function changeTheme(name) {
    setTheme(name);
    Preferences.set({ key: THEME_KEY, value: name });
  }

  function saveWallpapers(next) {
    setWallpapers(next);
    Preferences.set({ key: WALL_KEY, value: JSON.stringify(next) });
  }

  function setChatWallpaper(id, data) {
    saveWallpapers({ ...wallpapers, [id]: data });
  }

  function setDefaultWallpaper(data) {
    const next = { ...wallpapers };
    if (data) next.default = data;
    else delete next.default;
    saveWallpapers(next);
  }

  async function logout() {
    try {
      await signOut(auth);
    } catch {}
    requested.current = {};
    setMe(null);
    setAuthUser(null);
    setChats([]);
    setBlocked([]);
    setProfiles({});
    setActiveId(null);
    setCall(null);
    setScreen("list");
    setStep("auth");
  }

  const activeChat = chats.find((c) => c.id === activeId);
  let body = null;

  if (step === "checking") {
    body = (
      <div className="h-full flex items-center justify-center">
        <img src="/favicon.png" alt="Shade" className="w-16 h-16 rounded-2xl" />
      </div>
    );
  } else if (step === "offline") {
    body = (
      <div className="h-full flex flex-col items-center justify-center px-8 text-center">
        <p className="text-sm text-[var(--textDim)] mb-4">اتصال به سرور برقرار نشد. اینترنت (و فیلترشکن) را بررسی کن.</p>
        {loadError && (
          <p dir="ltr" className="text-[10px] text-[var(--textFaint)] mb-4 break-words">{loadError}</p>
        )}
        <button
          onClick={() => {
            setStep("checking");
            loadMe(authUser);
          }}
          className="bg-[#7C6FE0] text-white text-sm rounded-xl px-6 py-3"
        >
          تلاش دوباره
        </button>
      </div>
    );
  } else if (step === "auth") {
    body = <AuthScreen onDone={(u) => loadMe(u)} />;
  } else if (step === "profile" && authUser) {
    body = (
      <ProfileForm
        uid={authUser.uid}
        initial={{}}
        title="پروفایلت رو بساز"
        subtitle="یه نام کاربری و (اگه خواستی) عکس انتخاب کن"
        submitLabel="ادامه"
        onSaved={(p) => {
          setMe({ uid: authUser.uid, email: authUser.email || "", ...p });
          setScreen("list");
          setStep("main");
        }}
      />
    );
  } else if (step === "main" && me) {
    if (screen === "list") {
      body = (
        <ChatList
          me={me}
          chats={chats}
          profiles={profiles}
          onOpen={openChat}
          onNewChat={() => setScreen("newchat")}
          onNewRoom={(t) => {
            setRoomType(t);
            setScreen("newroom");
          }}
          onExplore={() => setScreen("explore")}
          onSettings={() => setScreen("settings")}
        />
      );
    } else if (screen === "chat") {
      body = activeChat ? (
        <ChatView
          key={activeChat.id}
          me={me}
          chat={activeChat}
          chats={chats}
          profiles={profiles}
          blocked={blocked}
          wallpaper={wallpapers[activeChat.id] || wallpapers.default || ""}
          ensureProfiles={ensureProfiles}
          onBack={() => setScreen("list")}
          onCall={(type) =>
            setCall({
              type,
              title: chatTitle(activeChat, me.uid, profiles),
              avatar: chatAvatar(activeChat, me.uid, profiles),
            })
          }
          onLeft={() => setScreen("list")}
          onWallpaper={setChatWallpaper}
        />
      ) : (
        <div className="h-full flex flex-col items-center justify-center">
          <p className="text-sm text-[var(--textDim)] mb-4">در حال بارگذاری...</p>
          <button onClick={() => setScreen("list")} className="text-xs text-[#7C6FE0]">
            بازگشت
          </button>
        </div>
      );
    } else if (screen === "newchat") {
      body = <NewChat me={me} onBack={() => setScreen("list")} onOpenChat={openChat} />;
    } else if (screen === "newroom") {
      body = <NewRoom me={me} type={roomType} onBack={() => setScreen("list")} onCreated={openChat} />;
    } else if (screen === "explore") {
      body = <Explore me={me} onBack={() => setScreen("list")} onOpen={openChat} />;
    } else if (screen === "settings") {
      body = (
        <Settings
          me={me}
          theme={theme}
          wallpapers={wallpapers}
          onTheme={changeTheme}
          onDefaultWallpaper={setDefaultWallpaper}
          onEditProfile={() => setScreen("editprofile")}
          onLogout={logout}
          onBack={() => setScreen("list")}
        />
      );
    } else if (screen === "editprofile") {
      body = (
        <ProfileForm
          uid={me.uid}
          initial={me}
          title="ویرایش پروفایل"
          submitLabel="ذخیره"
          onSaved={(p) => {
            setMe({ ...me, ...p });
            setScreen("settings");
          }}
          onCancel={() => setScreen("settings")}
        />
      );
    }
  }

  return (
    <div
      dir="rtl"
      className="relative overflow-hidden bg-[var(--bg)] text-[var(--text)]"
      style={{
        ...themeVars(theme),
        height: "100dvh",
        fontFamily: "system-ui, sans-serif",
        paddingTop: "env(safe-area-inset-top)",
        paddingBottom: "env(safe-area-inset-bottom)",
      }}
    >
      {body}
      {call && <CallScreen title={call.title} avatar={call.avatar} type={call.type} onEnd={() => setCall(null)} />}
    </div>
  );
}
