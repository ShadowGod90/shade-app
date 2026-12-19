import React, { useState, useEffect, useRef } from "react";
import { ArrowRight, Edit3, Palette, HardDrive, LogOut, Check, Image as ImageIcon, Trash2 } from "lucide-react";
import Avatar from "../components/Avatar";
import { THEMES, THEME_LABELS } from "../lib/theme";
import { resizeImage, formatBytes } from "../lib/util";

export default function Settings({
  me, theme, wallpapers, onTheme, onDefaultWallpaper, onEditProfile, onLogout, onBack,
}) {
  const [view, setView] = useState("main");
  const [est, setEst] = useState(null);
  const wallRef = useRef(null);

  useEffect(() => {
    if (view !== "storage") return undefined;
    if (navigator.storage && navigator.storage.estimate) {
      navigator.storage.estimate().then(setEst).catch(() => setEst({}));
    } else {
      setEst({});
    }
    return undefined;
  }, [view]);

  function back() {
    if (view === "main") onBack();
    else setView("main");
  }

  async function pickWall(e) {
    const f = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!f) return;
    try {
      onDefaultWallpaper(await resizeImage(f, 800, 0.6));
    } catch {}
  }

  function askLogout() {
    if (window.confirm("می‌خواهی از حساب کاربری خارج شوی؟")) onLogout();
  }

  const row = "w-full flex items-center gap-3 px-4 py-4 text-sm text-right hover:bg-[var(--panel2)] text-[var(--text)]";
  const titles = { main: "تنظیمات", appearance: "ظاهر برنامه", storage: "فضای ذخیره‌شده" };
  const wallBytes = JSON.stringify(wallpapers || {}).length;

  return (
    <div className="h-full w-full flex flex-col text-[var(--text)]">
      <div className="flex items-center gap-3 px-4 py-4 border-b border-[var(--border)]">
        <button onClick={back}>
          <ArrowRight size={22} />
        </button>
        <h2 className="text-base font-medium">{titles[view]}</h2>
      </div>

      <div className="flex-1 overflow-y-auto">
        {view === "main" && (
          <>
            <div className="flex flex-col items-center py-6 border-b border-[var(--border)]">
              <Avatar name={me.username} src={me.avatar} size={84} />
              <div className="text-base font-medium mt-3">{me.username}</div>
              <div className="text-xs text-[var(--textDim)] mt-1" dir="ltr">{me.email}</div>
              {me.bio && <div className="text-sm text-[var(--textDim)] mt-2 px-8 text-center">{me.bio}</div>}
            </div>
            <button className={row} onClick={onEditProfile}>
              <Edit3 size={18} className="text-[var(--textDim)]" /> ویرایش پروفایل
            </button>
            <button className={row} onClick={() => setView("appearance")}>
              <Palette size={18} className="text-[var(--textDim)]" /> ظاهر برنامه
            </button>
            <button className={row} onClick={() => setView("storage")}>
              <HardDrive size={18} className="text-[var(--textDim)]" /> فضای ذخیره‌شده
            </button>
          </>
        )}

        {view === "appearance" && (
          <div className="p-4">
            <div className="text-xs text-[var(--textDim)] mb-3">تم برنامه</div>
            {Object.keys(THEMES).map((k) => (
              <button
                key={k}
                onClick={() => onTheme(k)}
                className={
                  "w-full flex items-center justify-between px-4 py-4 rounded-xl mb-3 border " +
                  (theme === k ? "border-[#7C6FE0]" : "border-[var(--border)]")
                }
                style={{ backgroundColor: THEMES[k].panel }}
              >
                <span className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full border border-[var(--border2)]" style={{ backgroundColor: THEMES[k].bg }} />
                  <span className="text-sm" style={{ color: THEMES[k].text }}>{THEME_LABELS[k]}</span>
                </span>
                {theme === k && <Check size={18} className="text-[#7C6FE0]" />}
              </button>
            ))}

            <div className="text-xs text-[var(--textDim)] mt-6 mb-3">پس‌زمینه‌ی پیش‌فرض چت‌ها</div>
            {wallpapers && wallpapers.default && (
              <img src={wallpapers.default} alt="" className="w-full h-40 object-cover rounded-xl mb-3" />
            )}
            <button
              onClick={() => wallRef.current && wallRef.current.click()}
              className="w-full flex items-center justify-center gap-2 bg-[var(--panel2)] rounded-xl py-3 text-sm mb-2"
            >
              <ImageIcon size={16} /> انتخاب عکس از گالری
            </button>
            {wallpapers && wallpapers.default && (
              <button
                onClick={() => onDefaultWallpaper("")}
                className="w-full flex items-center justify-center gap-2 text-[#E2807E] py-3 text-sm"
              >
                <Trash2 size={16} /> حذف پس‌زمینه
              </button>
            )}
            <input ref={wallRef} type="file" accept="image/*" className="hidden" onChange={pickWall} />
            <p className="text-xs text-[var(--textFaint)] mt-2">
              برای هر گفتگو هم می‌توانی از منوی سه‌نقطه‌ی همان چت پس‌زمینه‌ی جدا بگذاری.
            </p>
          </div>
        )}

        {view === "storage" && (
          <div className="p-4">
            <div className="text-center py-6">
              <div className="text-3xl font-medium">{est ? formatBytes(est.usage || 0) : "..."}</div>
              <div className="text-xs text-[var(--textDim)] mt-1">فضایی که برنامه روی گوشی اشغال کرده</div>
            </div>
            <div className="flex items-center justify-between px-4 py-3 bg-[var(--panel)] rounded-xl mb-2">
              <span className="text-sm">پس‌زمینه‌های ذخیره‌شده</span>
              <span className="text-sm text-[var(--textDim)]">{formatBytes(wallBytes)}</span>
            </div>
            <div className="flex items-center justify-between px-4 py-3 bg-[var(--panel)] rounded-xl mb-2">
              <span className="text-sm">سقف مجاز مرورگر داخلی برنامه</span>
              <span className="text-sm text-[var(--textDim)]">{est && est.quota ? formatBytes(est.quota) : "-"}</span>
            </div>
            <p className="text-xs text-[var(--textFaint)] mt-4 px-2 text-center">
              پیام‌ها و عکس‌های چت روی سرور ذخیره می‌شوند و جای زیادی از گوشی نمی‌گیرند.
            </p>
          </div>
        )}
      </div>

      {view === "main" && (
        <button
          onClick={askLogout}
          className="flex items-center gap-3 px-4 py-4 text-sm text-[#E2807E] border-t border-[var(--border)] hover:bg-[var(--panel2)]"
        >
          <LogOut size={18} /> خروج از حساب
        </button>
      )}
    </div>
  );
}
