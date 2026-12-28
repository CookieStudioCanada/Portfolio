export type VoyagePalette = {
  stripe: string;
  soft: string;
  ink: string;
  sticker: string;
};

const PALETTES: VoyagePalette[] = [
  { stripe: "#FF6B9D", soft: "#FFE8F1", ink: "#5C1A3D", sticker: "🌺" },
  { stripe: "#6C5CE7", soft: "#ECE9FF", ink: "#2D1B69", sticker: "✈️" },
  { stripe: "#00B894", soft: "#DFFFF6", ink: "#0B4D3C", sticker: "🌴" },
  { stripe: "#FDCB6E", soft: "#FFF6DC", ink: "#7D5A12", sticker: "☀️" },
  { stripe: "#0984E3", soft: "#E3F4FF", ink: "#0A3D62", sticker: "🌊" },
  { stripe: "#E17055", soft: "#FFECE6", ink: "#6E2C1E", sticker: "🧳" },
];

export function paletteForVoyage(title: string): VoyagePalette {
  let hash = 0;
  for (let i = 0; i < title.length; i++) {
    hash = (hash * 31 + title.charCodeAt(i)) >>> 0;
  }
  return PALETTES[hash % PALETTES.length];
}