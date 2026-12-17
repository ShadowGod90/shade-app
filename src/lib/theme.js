export const THEMES = {
  dark: {
    bg: "#0B0D12", panel: "#12151C", panel2: "#151821", border: "#1E212B", border2: "#2A2E3A",
    text: "#E7E8EC", textDim: "#8B8D98", textFaint: "#5F6270", bubbleThem: "#1B1E28",
  },
  gray: {
    bg: "#2A2D34", panel: "#33363E", panel2: "#3A3D46", border: "#454852", border2: "#565A66",
    text: "#F0F0F2", textDim: "#B7B9C2", textFaint: "#8C8F99", bubbleThem: "#3A3D46",
  },
  light: {
    bg: "#F5F6F8", panel: "#FFFFFF", panel2: "#F0F1F4", border: "#E4E6EB", border2: "#D5D8DE",
    text: "#1A1B1F", textDim: "#6B6E76", textFaint: "#9497A0", bubbleThem: "#FFFFFF",
  },
};

export const THEME_LABELS = { dark: "مشکی", gray: "خاکستری", light: "سفید" };

export function themeVars(name) {
  const t = THEMES[name] || THEMES.dark;
  return {
    "--bg": t.bg,
    "--panel": t.panel,
    "--panel2": t.panel2,
    "--border": t.border,
    "--border2": t.border2,
    "--text": t.text,
    "--textDim": t.textDim,
    "--textFaint": t.textFaint,
    "--bubbleThem": t.bubbleThem,
  };
}
