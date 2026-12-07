import { useState } from "react";
import {
  Blocks, Box, Brush, CircleDot, Cpu, Grid2X2, Grid3X3, Layers3,
  Orbit, Palette, Pencil, PenTool, Triangle, UserRound, Zap,
} from "lucide-react";
import "../../../assets/css/ai-styles.css";

const STYLES = [
  { name: "Poly", icon: Triangle, color: "#447b70", background: "#dceee7" },
  { name: "Anime Portrait", icon: UserRound, color: "#aa6480", background: "#f7e5ed" },
  { name: "3D Cartoon", icon: Box, color: "#a16d36", background: "#faebd5" },
  { name: "Comic Book", icon: Zap, color: "#ba6353", background: "#fae4db" },
  { name: "Watercolor", icon: Brush, color: "#5c8c96", background: "#e1f1f0" },
  { name: "Pencil Sketch", icon: Pencil, color: "#666e69", background: "#e9ece9" },
  { name: "Vector Art", icon: PenTool, color: "#618766", background: "#e4f0e2" },
  { name: "Mosaic Art", icon: Grid2X2, color: "#a67853", background: "#f4e9dc" },
  { name: "Glitch Art", icon: Layers3, color: "#77719a", background: "#eeebf7" },
  { name: "Cyberpunk", icon: Cpu, color: "#6573a5", background: "#e8ecfa" },
  { name: "Risograph", icon: CircleDot, color: "#bd7463", background: "#f7e5dc" },
  { name: "Pixel Art", icon: Grid3X3, color: "#658675", background: "#e1f0e6" },
  { name: "Clay Art", icon: Blocks, color: "#ae775f", background: "#f4e6dc" },
  { name: "Psychedelic", icon: Orbit, color: "#9674a3", background: "#f1e7f4" },
];

const AI = () => {
  const [selectedStyle, setSelectedStyle] = useState(null);

  return (
    <div className="ai-styles-panel">
      <div className="ai-styles-heading">
        <div className="ai-styles-heading__icon"><Palette size={18} aria-hidden="true" /></div>
        <div>
          <h4>Explore styles</h4>
          <p>Choose a style. AI generation coming soon.</p>
        </div>
      </div>
      <ul className="ai-styles-grid" aria-label="AI styles">
        {STYLES.map((style) => (
          <li key={style.name}>
            <button
              type="button"
              className="ai-style"
              aria-pressed={selectedStyle === style.name}
              onClick={() => setSelectedStyle(style.name)}
            >
              <span className="ai-style__circle" style={{ "--style-color": style.color, "--style-background": style.background }}>
                <style.icon size={28} strokeWidth={1.6} aria-hidden="true" />
              </span>
              <span className="ai-style__name">{style.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default AI;
