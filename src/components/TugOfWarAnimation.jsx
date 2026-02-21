import { useState, useEffect, useRef } from "react";

// ─── Boy SVG ────────────────────────────────────────────────────────────────
const BoyCharacter = ({ pulling }) => (
  <svg width="90" height="120" viewBox="0 0 90 120"
    style={{ filter: "drop-shadow(2px 4px 6px rgba(0,0,0,0.2))" }}>
    <ellipse cx="45" cy="22" rx="18" ry="16" fill="#5C3317" />
    <ellipse cx="45" cy="28" rx="16" ry="17" fill="#FDBCB4" />
    <ellipse cx="39" cy="26" rx="2.5" ry="2.5" fill="#2C1810" />
    <ellipse cx="51" cy="26" rx="2.5" ry="2.5" fill="#2C1810" />
    <circle cx="40" cy="25" r="1" fill="white" />
    <circle cx="52" cy="25" r="1" fill="white" />
    <path d="M 38 33 Q 45 39 52 33" stroke="#C47A6B" strokeWidth="1.5" fill="none" strokeLinecap="round" />
    <ellipse cx="29" cy="28" rx="4" ry="5" fill="#FDBCB4" />
    <ellipse cx="61" cy="28" rx="4" ry="5" fill="#FDBCB4" />
    <rect x="40" y="43" width="10" height="8" fill="#FDBCB4" />
    <path d="M 22 51 Q 20 58 20 70 L 70 70 Q 70 58 68 51 Q 55 46 45 46 Q 35 46 22 51 Z" fill="#E03A3A" />
    <path d="M 35 51 Q 45 56 55 51" stroke="#C42020" strokeWidth="1" fill="none" />
    {/* Front arm reaching for rope */}
    <path d="M 22 54 Q 10 60 6 68" stroke="#E03A3A" strokeWidth="10" strokeLinecap="round" fill="none"
      style={{ transformOrigin: "22px 54px", transform: pulling ? "rotate(-15deg)" : "rotate(-5deg)", transition: "transform 0.3s" }} />
    <ellipse cx="5" cy="70" rx="5" ry="5" fill="#FDBCB4" />
    {/* Back arm */}
    <path d="M 68 54 Q 80 60 84 66" stroke="#C42020" strokeWidth="10" strokeLinecap="round" fill="none"
      style={{ transformOrigin: "68px 54px", transform: pulling ? "rotate(20deg)" : "rotate(10deg)", transition: "transform 0.3s" }} />
    <ellipse cx="85" cy="68" rx="5" ry="5" fill="#FDBCB4" />
    <path d="M 25 70 L 28 90 L 45 88 L 62 90 L 65 70 Z" fill="#3A6BE0" />
    <line x1="45" y1="70" x2="45" y2="88" stroke="#2A5BC0" strokeWidth="1.5" />
    {/* Legs */}
    <path d="M 33 90 Q 30 104 29 112" stroke="#FDBCB4" strokeWidth="11" strokeLinecap="round" fill="none"
      style={{ transformOrigin: "33px 90px", transform: pulling ? "rotate(10deg)" : "rotate(0deg)", transition: "transform 0.3s" }} />
    <ellipse cx="27" cy="115" rx="8" ry="4" fill="#5C3317" />
    <path d="M 57 90 Q 60 104 61 112" stroke="#FDBCB4" strokeWidth="11" strokeLinecap="round" fill="none"
      style={{ transformOrigin: "57px 90px", transform: pulling ? "rotate(-10deg)" : "rotate(0deg)", transition: "transform 0.3s" }} />
    <ellipse cx="63" cy="115" rx="8" ry="4" fill="#5C3317" />
  </svg>
);

// ─── Girl SVG ───────────────────────────────────────────────────────────────
const GirlCharacter = ({ pulling }) => (
  <svg width="90" height="120" viewBox="0 0 90 120"
    style={{ filter: "drop-shadow(2px 4px 6px rgba(0,0,0,0.2))" }}>
    <ellipse cx="45" cy="22" rx="18" ry="16" fill="#5C3317" />
    <ellipse cx="64" cy="18" rx="6" ry="10" fill="#5C3317" transform="rotate(20,64,18)" />
    <circle cx="60" cy="14" r="3" fill="#E03A3A" />
    <ellipse cx="45" cy="28" rx="16" ry="17" fill="#FDBCB4" />
    <ellipse cx="39" cy="26" rx="2.5" ry="3" fill="#2C1810" />
    <ellipse cx="51" cy="26" rx="2.5" ry="3" fill="#2C1810" />
    <circle cx="40" cy="25" r="1" fill="white" />
    <circle cx="52" cy="25" r="1" fill="white" />
    <path d="M 37 23 L 36 21" stroke="#2C1810" strokeWidth="1" />
    <path d="M 39 22 L 39 20" stroke="#2C1810" strokeWidth="1" />
    <path d="M 41 23 L 42 21" stroke="#2C1810" strokeWidth="1" />
    <path d="M 49 23 L 48 21" stroke="#2C1810" strokeWidth="1" />
    <path d="M 51 22 L 51 20" stroke="#2C1810" strokeWidth="1" />
    <path d="M 53 23 L 54 21" stroke="#2C1810" strokeWidth="1" />
    <path d="M 38 33 Q 45 39 52 33" stroke="#C47A6B" strokeWidth="1.5" fill="none" strokeLinecap="round" />
    <ellipse cx="36" cy="32" rx="5" ry="3" fill="#FFB5A7" opacity="0.5" />
    <ellipse cx="54" cy="32" rx="5" ry="3" fill="#FFB5A7" opacity="0.5" />
    <ellipse cx="29" cy="28" rx="4" ry="5" fill="#FDBCB4" />
    <ellipse cx="61" cy="28" rx="4" ry="5" fill="#FDBCB4" />
    <rect x="40" y="43" width="10" height="8" fill="#FDBCB4" />
    <path d="M 22 51 Q 20 58 20 70 L 70 70 Q 70 58 68 51 Q 55 46 45 46 Q 35 46 22 51 Z" fill="#3DAA5C" />
    {/* Front arm */}
    <path d="M 22 54 Q 10 60 6 68" stroke="#3DAA5C" strokeWidth="10" strokeLinecap="round" fill="none"
      style={{ transformOrigin: "22px 54px", transform: pulling ? "rotate(-15deg)" : "rotate(-5deg)", transition: "transform 0.3s" }} />
    <ellipse cx="5" cy="70" rx="5" ry="5" fill="#FDBCB4" />
    {/* Back arm */}
    <path d="M 68 54 Q 80 60 84 66" stroke="#2D8A4C" strokeWidth="10" strokeLinecap="round" fill="none"
      style={{ transformOrigin: "68px 54px", transform: pulling ? "rotate(20deg)" : "rotate(10deg)", transition: "transform 0.3s" }} />
    <ellipse cx="85" cy="68" rx="5" ry="5" fill="#FDBCB4" />
    <path d="M 22 70 Q 20 82 18 92 L 72 92 Q 70 82 68 70 Z" fill="#3A6BE0" />
    <path d="M 25 72 Q 30 82 35 88" stroke="#5A8BFF" strokeWidth="1" fill="none" opacity="0.5" />
    {/* Legs */}
    <path d="M 33 92 Q 30 104 29 112" stroke="#FDBCB4" strokeWidth="11" strokeLinecap="round" fill="none"
      style={{ transformOrigin: "33px 92px", transform: pulling ? "rotate(10deg)" : "rotate(0deg)", transition: "transform 0.3s" }} />
    <ellipse cx="27" cy="115" rx="8" ry="4" fill="#5C3317" />
    <path d="M 57 92 Q 60 104 61 112" stroke="#FDBCB4" strokeWidth="11" strokeLinecap="round" fill="none"
      style={{ transformOrigin: "57px 92px", transform: pulling ? "rotate(-10deg)" : "rotate(0deg)", transition: "transform 0.3s" }} />
    <ellipse cx="63" cy="115" rx="8" ry="4" fill="#5C3317" />
  </svg>
);

// ─── Canvas Rope ─────────────────────────────────────────────────────────────
// ropeCenter: pixel x where the CENTER KNOT sits (0 = far left, containerWidth = far right)
function AnimatedRope({ ropeCenter, containerWidth = 400 }) {
  const canvasRef = useRef(null);
  const frameRef  = useRef(null);
  const timeRef   = useRef(0);
  const centerRef = useRef(ropeCenter);

  useEffect(() => { centerRef.current = ropeCenter; }, [ropeCenter]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;

    const draw = () => {
      timeRef.current += 0.045;
      const t = timeRef.current;
      ctx.clearRect(0, 0, W, H);

      const ropeY  = H * 0.5;
      const slack  = 16 + Math.sin(t * 1.1) * 3;
      const cx     = centerRef.current; // knot x in canvas coords
      const segs   = 48;

      // Build points — rope always spans full width, knot is at cx
      const pts = Array.from({ length: segs + 1 }, (_, i) => {
        const x    = (i / segs) * W;
        const sag  = Math.sin((i / segs) * Math.PI) * slack;
        const wav1 = Math.sin((i / segs) * Math.PI * 5 + t * 2.8) * 2.2;
        const wav2 = Math.sin((i / segs) * Math.PI * 9 + t * 3.8) * 1.1;
        return { x, y: ropeY + sag + wav1 + wav2 };
      });

      const curve = (dy = 0, color, lw, dash = []) => {
        ctx.beginPath();
        ctx.setLineDash(dash);
        ctx.moveTo(pts[0].x, pts[0].y + dy);
        for (let i = 1; i < pts.length - 2; i++) {
          const mx = (pts[i].x + pts[i+1].x) / 2;
          const my = (pts[i].y + pts[i+1].y) / 2 + dy;
          ctx.quadraticCurveTo(pts[i].x, pts[i].y + dy, mx, my);
        }
        ctx.strokeStyle = color; ctx.lineWidth = lw;
        ctx.lineCap = "round"; ctx.lineJoin = "round";
        ctx.stroke(); ctx.setLineDash([]);
      };

      curve(6,  "rgba(0,0,0,0.12)", 16);   // shadow
      curve(0,  "#7A4E10", 16);             // dark base
      curve(0,  "#B87428", 12);             // mid
      curve(0,  "#D4922E", 8);              // warm
      curve(-1, "#F0C050", 3, [7, 11]);     // golden dashes
      curve(-2, "rgba(255,240,180,0.3)", 2);// gloss

      // Twist strands
      for (let s = 0; s < 4; s++) {
        ctx.beginPath();
        for (let i = 0; i <= segs; i++) {
          const tw = Math.sin((i / segs) * Math.PI * 10 + t * 4.5 + s * 1.57) * 4.5;
          if (i === 0) ctx.moveTo(pts[i].x, pts[i].y + tw);
          else         ctx.lineTo(pts[i].x, pts[i].y + tw);
        }
        ctx.strokeStyle = `rgba(80,40,5,${0.18 - s * 0.03})`;
        ctx.lineWidth = 1.5; ctx.stroke();
      }

      // Knot at cx
      const knotIdx = Math.round((cx / W) * segs);
      const knotY   = pts[Math.min(knotIdx, pts.length - 1)]?.y ?? ropeY;

      // Flag pole
      ctx.beginPath();
      ctx.moveTo(cx, knotY - 4);
      ctx.lineTo(cx, knotY - 32);
      ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 2.5; ctx.stroke();

      // Flag
      ctx.beginPath();
      ctx.moveTo(cx, knotY - 32);
      ctx.lineTo(cx + 17, knotY - 25);
      ctx.lineTo(cx,      knotY - 18);
      ctx.closePath();
      ctx.fillStyle = "#E03A3A";
      ctx.shadowColor = "rgba(224,58,58,0.5)"; ctx.shadowBlur = 8;
      ctx.fill(); ctx.shadowBlur = 0;

      // Knot circle
      ctx.beginPath(); ctx.arc(cx, knotY, 10, 0, Math.PI*2);
      ctx.fillStyle = "#7A4E10"; ctx.fill();
      ctx.beginPath(); ctx.arc(cx, knotY, 7, 0, Math.PI*2);
      ctx.fillStyle = "#B87428"; ctx.fill();
      ctx.beginPath(); ctx.arc(cx - 1.5, knotY - 1.5, 3.5, 0, Math.PI*2);
      ctx.fillStyle = "#F0C050"; ctx.fill();

      frameRef.current = requestAnimationFrame(draw);
    };

    frameRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frameRef.current);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={containerWidth}
      height={80}
      style={{ width: "100%", display: "block" }}
    />
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────
export default function TugOfWarAnimation({
  ropePosition = 50,   // 0–100  (< 50 = player1 winning, > 50 = player2 winning)
  player1Name  = "Player 1",
  player2Name  = "Player 2",
  player1Score = 0,
  player2Score = 0,
  isActive     = true,
}) {
  const CONTAINER_W = 560;   // logical px width of the arena
  const ROPE_MIN    = 80;    // leftmost px the knot can reach
  const ROPE_MAX    = CONTAINER_W - 80; // rightmost px

  // Smooth display value
  const [display, setDisplay] = useState(ropePosition);
  const interpRef = useRef(null);

  useEffect(() => {
    if (interpRef.current) clearInterval(interpRef.current);
    interpRef.current = setInterval(() => {
      setDisplay(p => {
        const diff = ropePosition - p;
        if (Math.abs(diff) < 0.15) { clearInterval(interpRef.current); return ropePosition; }
        return p + diff * 0.12;
      });
    }, 16);
    return () => clearInterval(interpRef.current);
  }, [ropePosition]);

  // knot pixel X in the rope canvas
  // ropePosition 50 → center, 0 → far left (p1 winning), 100 → far right (p2 winning)
  const knotX = ROPE_MIN + ((display / 100) * (ROPE_MAX - ROPE_MIN));

  // ── Character positions ──────────────────────────────────────────────────
  // Both characters are always holding the rope ends.
  // The rope is fixed-width and spans the container.
  // When p1 wins (ropePosition < 50), p2 is dragged LEFT toward p1.
  // When p2 wins (ropePosition > 50), p1 is dragged RIGHT toward p2.
  //
  // Neutral: boy at 5% from left, girl at 5% from right
  // Max drag: 60px toward the center
  const drag = ((display - 50) / 50) * 60; // negative = p1 pulls p2 left, positive = p2 pulls p1 right

  // Boy (left side) moves right when he's losing (drag > 0)
  const boyLeft  = 10 + Math.max(0, drag);   // only moves right (toward center) when losing
  // Girl (right side) moves left when she's losing (drag < 0)
  const girlRight = 10 + Math.max(0, -drag); // only moves left (toward center) when losing

  // Lean angle — leaning back against the pull
  const boyLean  =  Math.max(-18, Math.min(18, -drag * 0.25));
  const girlLean =  Math.max(-18, Math.min(18,  drag * 0.25));

  const p1Winning = player1Score > player2Score;
  const p2Winning = player2Score > player1Score;

  return (
    <div style={{
      width: "100%", maxWidth: CONTAINER_W,
      display: "flex", flexDirection: "column", alignItems: "center",
      userSelect: "none", fontFamily: "'Fredoka One', 'Nunito', cursive",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fredoka+One&family=Nunito:wght@600;800&display=swap');
        @keyframes bobLeft  { from{transform:translateY(0)} to{transform:translateY(-6px)} }
        @keyframes bobRight { from{transform:translateY(-6px)} to{transform:translateY(0)} }
        @keyframes dustPuff { from{transform:translateY(0) scale(1);opacity:.35} to{transform:translateY(-12px) scale(1.4);opacity:0} }
        @keyframes winGlow  { 0%,100%{filter:drop-shadow(0 0 8px rgba(255,215,0,0.6))} 50%{filter:drop-shadow(0 0 20px rgba(255,215,0,1))} }
      `}</style>

      {/* ── Scoreboard ── */}
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", width:"100%", marginBottom:10, padding:"0 8px" }}>
        <div style={{ textAlign:"center" }}>
          <div style={{ fontSize:12, color:"#888", fontWeight:700, letterSpacing:1, textTransform:"uppercase" }}>{player1Name}</div>
          <div style={{ fontSize:40, fontWeight:800, color:"#E03A3A", lineHeight:1, textShadow:"2px 3px 0 rgba(224,58,58,0.15)" }}>
            {player1Score}
          </div>
          {p1Winning && <div style={{ fontSize:11, color:"#FFD700", fontWeight:700 }}>🏆 winning</div>}
        </div>
        <div style={{ fontSize:16, fontWeight:800, color:"#ccc", letterSpacing:2 }}>VS</div>
        <div style={{ textAlign:"center" }}>
          <div style={{ fontSize:12, color:"#888", fontWeight:700, letterSpacing:1, textTransform:"uppercase" }}>{player2Name}</div>
          <div style={{ fontSize:40, fontWeight:800, color:"#3DAA5C", lineHeight:1, textShadow:"2px 3px 0 rgba(61,170,92,0.15)" }}>
            {player2Score}
          </div>
          {p2Winning && <div style={{ fontSize:11, color:"#FFD700", fontWeight:700 }}>🏆 winning</div>}
        </div>
      </div>

      {/* ── Arena ── */}
      <div style={{
        position:"relative", width:"100%", height:200,
        background:"linear-gradient(180deg,#f0f9ff 0%,#e8f4e8 70%,#d4c88a 100%)",
        borderRadius:20, overflow:"hidden",
        boxShadow:"inset 0 -4px 12px rgba(0,0,0,0.08)",
      }}>

        {/* Sky gradient */}
        <div style={{ position:"absolute", inset:0, background:"linear-gradient(180deg,rgba(135,206,250,0.3) 0%,transparent 60%)" }}/>

        {/* Ground */}
        <div style={{ position:"absolute", bottom:0, left:0, right:0, height:28,
          background:"linear-gradient(180deg,#8BC34A,#689F38)", borderRadius:"0 0 20px 20px" }}/>
        {/* Grass tufts */}
        {[8,16,26,36,50,64,74,84,92].map(p => (
          <div key={p} style={{ position:"absolute", bottom:22, left:`${p}%`,
            width:5, height:10, borderRadius:"3px 3px 0 0",
            background:"#558B2F", transform:"rotate(-5deg)" }}/>
        ))}

        {/* Ground shadow under characters */}
        <div style={{ position:"absolute", bottom:26, left:"50%", transform:"translateX(-50%)",
          width:"80%", height:10, borderRadius:"50%",
          background:"radial-gradient(ellipse,rgba(0,0,0,0.12) 0%,transparent 70%)" }}/>

        {/* Dust under losing player */}
        {Math.abs(display - 50) > 5 && (
          <div style={{
            position:"absolute", bottom:28,
            left: display < 50
              ? `calc(${100 - girlRight}% - 60px)`  // dust under girl (being dragged left)
              : `calc(${boyLeft}% + 10px)`,           // dust under boy (being dragged right)
            display:"flex", gap:5,
          }}>
            {[0,1,2].map(i => (
              <div key={i} style={{
                width: 8+i*4, height: 8+i*4, borderRadius:"50%",
                background:"rgba(180,150,80,0.25)",
                animation:`dustPuff 1.${i}s ease-in-out infinite alternate`,
                animationDelay:`${i*0.2}s`,
              }}/>
            ))}
          </div>
        )}

        {/* ── BOY (left) ── */}
        <div style={{
          position:"absolute", bottom:26,
          left: `${boyLeft}px`,
          transition:"left 0.4s cubic-bezier(0.34,1.4,0.64,1)",
          transform:`rotate(${boyLean}deg)`,
          transformOrigin:"bottom center",
          animation: isActive ? "bobLeft 0.55s ease-in-out infinite alternate" : "none",
          filter: p1Winning ? "drop-shadow(0 0 10px rgba(255,215,0,0.7))" : "none",
          transition:"left 0.4s cubic-bezier(0.34,1.4,0.64,1), filter 0.4s",
        }}>
          <BoyCharacter pulling={isActive} />
        </div>

        {/* ── ROPE ── */}
        <div style={{ position:"absolute", bottom:82, left:0, width:"100%" }}>
          <AnimatedRope ropeCenter={knotX} containerWidth={CONTAINER_W} />
        </div>

        {/* ── GIRL (right, mirrored) ── */}
        <div style={{
          position:"absolute", bottom:26,
          right: `${girlRight}px`,
          transition:"right 0.4s cubic-bezier(0.34,1.4,0.64,1)",
          transform:`scaleX(-1) rotate(${-girlLean}deg)`,
          transformOrigin:"bottom center",
          animation: isActive ? "bobRight 0.55s ease-in-out infinite alternate" : "none",
          filter: p2Winning ? "drop-shadow(0 0 10px rgba(255,215,0,0.7))" : "none",
          transition:"right 0.4s cubic-bezier(0.34,1.4,0.64,1), filter 0.4s",
        }}>
          <GirlCharacter pulling={isActive} />
        </div>

        {/* Center marker line */}
        <div style={{ position:"absolute", top:0, bottom:28, left:"50%",
          width:1, background:"rgba(0,0,0,0.07)", transform:"translateX(-50%)" }}/>
      </div>

      {/* ── Rope position indicator label ── */}
      <div style={{ marginTop:10, width:"100%", padding:"0 8px" }}>
        <div style={{ display:"flex", justifyContent:"space-between", fontSize:11, color:"#aaa", fontWeight:700, marginBottom:4 }}>
          <span style={{ color: display < 50 ? "#E03A3A" : "#aaa" }}>← {player1Name} winning</span>
          <span style={{ color: display > 50 ? "#3DAA5C" : "#aaa" }}>{player2Name} winning →</span>
        </div>
        {/* Thin indicator bar */}
        <div style={{
          position:"relative", height:6, borderRadius:99,
          background:"linear-gradient(90deg,#E03A3A,#eee 50%,#3DAA5C)",
          boxShadow:"inset 0 1px 4px rgba(0,0,0,0.12)",
        }}>
          <div style={{
            position:"absolute", left:`${display}%`, top:"50%",
            transform:"translate(-50%,-50%)",
            width:16, height:16, borderRadius:"50%",
            background:"white",
            border:`3px solid ${display < 50 ? "#E03A3A" : "#3DAA5C"}`,
            boxShadow:"0 2px 8px rgba(0,0,0,0.2)",
            transition:"left 0.4s cubic-bezier(0.34,1.4,0.64,1), border-color 0.4s",
          }}/>
        </div>
      </div>
    </div>
  );
}