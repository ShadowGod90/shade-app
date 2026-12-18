export function otherUid(chat, myUid) {
  return (chat.members || []).find((u) => u !== myUid) || "";
}

export function chatTitle(chat, myUid, profiles) {
  if (chat.type !== "direct") return chat.name || "";
  const p = profiles[otherUid(chat, myUid)];
  return p ? p.username : "...";
}

export function chatAvatar(chat, myUid, profiles) {
  if (chat.type !== "direct") return "";
  const p = profiles[otherUid(chat, myUid)];
  return p ? p.avatar || "" : "";
}
