import React, { useState, useEffect } from "react";
import { Mic, MicOff, PhoneOff, Volume2, VolumeX, ShieldCheck } from "lucide-react";
import Avatar from "../components/Avatar";

function fmt(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return m + ":" + s;
}

export default function CallScreen({ title, avatar, type, onEnd }) {
  const [connected, setConnected] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setConnected(true), 1800);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!connected) return undefined;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [connected]);

  const round = "w-14 h-14 rounded-full flex items-center justify-center ";

  return (
    <div className="absolute inset-0 z-50 flex flex-col items-center justify-between bg-gradient-to-b from-[#151821] to-[#0B0D12] text-white px-6 py-10">
      <div className="flex flex-col items-center mt-10">
        <Avatar name={title} src={avatar} size={96} />
        <h2 className="text-xl font-medium mt-4">{title}</h2>
        <p className="text-sm text-gray-400 mt-1">
          {connected ? fmt(seconds) : type === "video" ? "در حال برقراری تماس تصویری..." : "در حال برقراری تماس..."}
        </p>
        <div className="mt-3 flex items-center gap-1.5 bg-[#1B1E28] border border-[#2A2E3A] rounded-full px-3 py-1">
          <ShieldCheck size={13} className="text-[#5DCAA5]" />
          <span className="text-[11px] text-gray-400">تماس شبیه‌سازی‌شده — صدا و تصویر واقعی رد و بدل نمی‌شود</span>
        </div>
      </div>
      <div className="flex items-center gap-6 mb-6">
        <button
          onClick={() => setMuted((v) => !v)}
          className={round + (muted ? "bg-white text-[#0B0D12]" : "bg-[#1B1E28] text-white")}
        >
          {muted ? <MicOff size={22} /> : <Mic size={22} />}
        </button>
        <button onClick={onEnd} className="w-16 h-16 rounded-full bg-[#E2534E] flex items-center justify-center">
          <PhoneOff size={26} className="text-white" />
        </button>
        <button
          onClick={() => setSpeaker((v) => !v)}
          className={round + (speaker ? "bg-white text-[#0B0D12]" : "bg-[#1B1E28] text-white")}
        >
          {speaker ? <Volume2 size={22} /> : <VolumeX size={22} />}
        </button>
      </div>
    </div>
  );
}
