import { useEffect, useRef } from "react";
import Phaser from "phaser";
import { io } from "socket.io-client";

const socket = io(import.meta.env.VITE_API_URL || "http://localhost:3001");

const GW = 900, GH = 480;
const HEADER_H = 56, GROUND_H = 60;
const ROPE_Y = GH - GROUND_H - 78;
const PAD = 110, MAX_DRAG = 140;

// ── Draw a cartoon boy (left player) on a RenderTexture ─────────────────────
function drawBoy(gfx, cx, cy, phase, lean) {
  const bob = Math.sin(phase) * 4;
  const armSwing = Math.sin(phase * 1.8) * 8;
  const legSwing = Math.sin(phase * 1.8 + 0.5) * 6;
  const y = cy + bob;

  gfx.save();
  gfx.translate(cx, y);
  gfx.rotate((lean * Math.PI) / 180);

  // Shadow
  gfx.fillStyle = "rgba(0,0,0,0.13)";
  gfx.beginPath(); gfx.ellipse(0, 58, 28, 8, 0, 0, Math.PI * 2); gfx.fill();

  // Left leg
  gfx.save(); gfx.rotate(((legSwing + 12) * Math.PI) / 180);
  gfx.fillStyle = "#3B5998"; gfx.fillRect(-14, 22, 13, 34);
  gfx.fillStyle = "#D32F2F"; gfx.beginPath(); gfx.ellipse(-8, 58, 10, 6, 0, 0, Math.PI * 2); gfx.fill();
  gfx.restore();

  // Right leg
  gfx.save(); gfx.rotate(((-legSwing - 5) * Math.PI) / 180);
  gfx.fillStyle = "#3B5998"; gfx.fillRect(2, 22, 13, 34);
  gfx.fillStyle = "#D32F2F"; gfx.beginPath(); gfx.ellipse(8, 58, 10, 6, 0, 0, Math.PI * 2); gfx.fill();
  gfx.restore();

  // Body / shirt
  gfx.fillStyle = "#FFC107";
  gfx.beginPath();
  gfx.moveTo(-20, -8); gfx.lineTo(20, -8);
  gfx.quadraticCurveTo(24, 10, 18, 26);
  gfx.lineTo(-18, 26);
  gfx.quadraticCurveTo(-24, 10, -20, -8);
  gfx.fill();
  // Shirt collar
  gfx.fillStyle = "#F9A825";
  gfx.fillRect(-12, -8, 24, 5);

  // Back arm (behind body)
  gfx.save(); gfx.rotate(((armSwing + 30) * Math.PI) / 180);
  gfx.fillStyle = "#FFC107"; gfx.fillRect(12, -6, 30, 10);
  gfx.fillStyle = "#FFCCBC"; gfx.beginPath(); gfx.arc(44, 0, 7, 0, Math.PI * 2); gfx.fill();
  gfx.restore();

  // Front arm (reaching for rope)
  gfx.save(); gfx.rotate(((-armSwing - 20) * Math.PI) / 180);
  gfx.fillStyle = "#FFC107"; gfx.fillRect(-42, -6, 32, 10);
  gfx.fillStyle = "#FFCCBC"; gfx.beginPath(); gfx.arc(-44, 0, 7, 0, Math.PI * 2); gfx.fill();
  gfx.restore();

  // Neck
  gfx.fillStyle = "#FFCCBC"; gfx.fillRect(-5, -18, 10, 12);

  // Head
  gfx.fillStyle = "#FFCCBC";
  gfx.beginPath(); gfx.arc(0, -30, 18, 0, Math.PI * 2); gfx.fill();

  // Hair
  gfx.fillStyle = "#5D4037";
  gfx.beginPath(); gfx.arc(0, -36, 17, Math.PI, 2 * Math.PI); gfx.fill();
  gfx.fillRect(-16, -38, 32, 8);

  // Cap
  gfx.fillStyle = "#D32F2F";
  gfx.beginPath(); gfx.arc(0, -40, 16, Math.PI, 2 * Math.PI); gfx.fill();
  gfx.fillStyle = "#B71C1C"; gfx.fillRect(-22, -42, 38, 5);
  // Cap brim
  gfx.fillStyle = "#D32F2F";
  gfx.beginPath(); gfx.ellipse(15, -40, 14, 5, 0.2, 0, Math.PI * 2); gfx.fill();

  // Eyes
  gfx.fillStyle = "#fff";
  gfx.beginPath(); gfx.ellipse(-7, -32, 5, 6, 0, 0, Math.PI * 2); gfx.fill();
  gfx.beginPath(); gfx.ellipse(7, -32, 5, 6, 0, 0, Math.PI * 2); gfx.fill();
  gfx.fillStyle = "#222";
  gfx.beginPath(); gfx.arc(-6, -31, 2.5, 0, Math.PI * 2); gfx.fill();
  gfx.beginPath(); gfx.arc(8, -31, 2.5, 0, Math.PI * 2); gfx.fill();

  // Eyebrows (determined look)
  gfx.strokeStyle = "#5D4037"; gfx.lineWidth = 2;
  gfx.beginPath(); gfx.moveTo(-12, -38); gfx.lineTo(-3, -37); gfx.stroke();
  gfx.beginPath(); gfx.moveTo(3, -37); gfx.lineTo(12, -38); gfx.stroke();

  // Mouth (grinning)
  gfx.strokeStyle = "#C62828"; gfx.lineWidth = 2;
  gfx.beginPath(); gfx.arc(0, -24, 8, 0.1, Math.PI - 0.1); gfx.stroke();
  gfx.fillStyle = "#EF5350";
  gfx.beginPath(); gfx.arc(0, -24, 6, 0.2, Math.PI - 0.2); gfx.fill();

  // Ears
  gfx.fillStyle = "#FFCCBC";
  gfx.beginPath(); gfx.ellipse(-17, -30, 4, 6, 0, 0, Math.PI * 2); gfx.fill();
  gfx.beginPath(); gfx.ellipse(17, -30, 4, 6, 0, 0, Math.PI * 2); gfx.fill();

  gfx.restore();
}

// ── Draw a cartoon girl (right player) on a RenderTexture ───────────────────
function drawGirl(gfx, cx, cy, phase, lean) {
  const bob = Math.sin(phase + 0.8) * 4;
  const armSwing = Math.sin(phase * 1.8 + 0.5) * 8;
  const legSwing = Math.sin(phase * 1.8 + 1.0) * 6;
  const y = cy + bob;

  gfx.save();
  gfx.translate(cx, y);
  gfx.scale(-1, 1); // Mirror for right side
  gfx.rotate((lean * Math.PI) / 180);

  // Shadow
  gfx.fillStyle = "rgba(0,0,0,0.13)";
  gfx.beginPath(); gfx.ellipse(0, 55, 26, 7, 0, 0, Math.PI * 2); gfx.fill();

  // Left leg
  gfx.save(); gfx.rotate(((legSwing + 12) * Math.PI) / 180);
  gfx.fillStyle = "#FFCCBC"; gfx.fillRect(-12, 20, 11, 30);
  gfx.fillStyle = "#D32F2F"; gfx.beginPath(); gfx.ellipse(-7, 52, 9, 5, 0, 0, Math.PI * 2); gfx.fill();
  gfx.restore();

  // Right leg
  gfx.save(); gfx.rotate(((-legSwing - 5) * Math.PI) / 180);
  gfx.fillStyle = "#FFCCBC"; gfx.fillRect(2, 20, 11, 30);
  gfx.fillStyle = "#D32F2F"; gfx.beginPath(); gfx.ellipse(7, 52, 9, 5, 0, 0, Math.PI * 2); gfx.fill();
  gfx.restore();

  // Skirt
  gfx.fillStyle = "#7B1FA2";
  gfx.beginPath();
  gfx.moveTo(-22, 12); gfx.lineTo(22, 12);
  gfx.lineTo(26, 28); gfx.lineTo(-26, 28);
  gfx.closePath(); gfx.fill();
  // Skirt pleats
  gfx.strokeStyle = "#6A1B9A"; gfx.lineWidth = 1;
  for (let i = -16; i <= 16; i += 8) {
    gfx.beginPath(); gfx.moveTo(i, 12); gfx.lineTo(i + 2, 28); gfx.stroke();
  }

  // Body / shirt
  gfx.fillStyle = "#E91E63";
  gfx.beginPath();
  gfx.moveTo(-18, -10); gfx.lineTo(18, -10);
  gfx.quadraticCurveTo(22, 5, 20, 16);
  gfx.lineTo(-20, 16);
  gfx.quadraticCurveTo(-22, 5, -18, -10);
  gfx.fill();

  // Back arm
  gfx.save(); gfx.rotate(((armSwing + 30) * Math.PI) / 180);
  gfx.fillStyle = "#E91E63"; gfx.fillRect(10, -5, 28, 9);
  gfx.fillStyle = "#FFCCBC"; gfx.beginPath(); gfx.arc(40, 0, 6, 0, Math.PI * 2); gfx.fill();
  gfx.restore();

  // Front arm
  gfx.save(); gfx.rotate(((-armSwing - 20) * Math.PI) / 180);
  gfx.fillStyle = "#E91E63"; gfx.fillRect(-38, -5, 28, 9);
  gfx.fillStyle = "#FFCCBC"; gfx.beginPath(); gfx.arc(-40, 0, 6, 0, Math.PI * 2); gfx.fill();
  gfx.restore();

  // Neck
  gfx.fillStyle = "#FFCCBC"; gfx.fillRect(-4, -20, 8, 12);

  // Head
  gfx.fillStyle = "#FFCCBC";
  gfx.beginPath(); gfx.arc(0, -32, 17, 0, Math.PI * 2); gfx.fill();

  // Hair
  gfx.fillStyle = "#5D4037";
  gfx.beginPath(); gfx.arc(0, -36, 18, Math.PI * 0.9, Math.PI * 2.1); gfx.fill();
  gfx.fillRect(-17, -42, 34, 10);
  // Side hair
  gfx.beginPath(); gfx.ellipse(-17, -26, 6, 14, -0.15, 0, Math.PI * 2); gfx.fill();
  gfx.beginPath(); gfx.ellipse(17, -26, 6, 14, 0.15, 0, Math.PI * 2); gfx.fill();

  // Hair bow
  gfx.fillStyle = "#E91E63";
  gfx.beginPath();
  gfx.moveTo(10, -48); gfx.quadraticCurveTo(22, -56, 18, -46);
  gfx.quadraticCurveTo(22, -36, 10, -44); gfx.fill();
  gfx.beginPath();
  gfx.moveTo(10, -48); gfx.quadraticCurveTo(-2, -56, 2, -46);
  gfx.quadraticCurveTo(-2, -36, 10, -44); gfx.fill();
  gfx.fillStyle = "#C2185B";
  gfx.beginPath(); gfx.arc(10, -46, 3, 0, Math.PI * 2); gfx.fill();

  // Eyes
  gfx.fillStyle = "#fff";
  gfx.beginPath(); gfx.ellipse(-7, -34, 5, 6, 0, 0, Math.PI * 2); gfx.fill();
  gfx.beginPath(); gfx.ellipse(7, -34, 5, 6, 0, 0, Math.PI * 2); gfx.fill();
  gfx.fillStyle = "#222";
  gfx.beginPath(); gfx.arc(-6, -33, 2.5, 0, Math.PI * 2); gfx.fill();
  gfx.beginPath(); gfx.arc(8, -33, 2.5, 0, Math.PI * 2); gfx.fill();

  // Eyebrows (fierce look)
  gfx.strokeStyle = "#5D4037"; gfx.lineWidth = 2;
  gfx.beginPath(); gfx.moveTo(-12, -41); gfx.lineTo(-3, -39); gfx.stroke();
  gfx.beginPath(); gfx.moveTo(3, -39); gfx.lineTo(12, -41); gfx.stroke();

  // Blush
  gfx.fillStyle = "rgba(244,143,177,0.45)";
  gfx.beginPath(); gfx.ellipse(-12, -28, 5, 3, 0, 0, Math.PI * 2); gfx.fill();
  gfx.beginPath(); gfx.ellipse(12, -28, 5, 3, 0, 0, Math.PI * 2); gfx.fill();

  // Mouth (tongue out, determined)
  gfx.strokeStyle = "#C62828"; gfx.lineWidth = 2;
  gfx.beginPath(); gfx.arc(1, -24, 6, 0.2, Math.PI - 0.2); gfx.stroke();
  gfx.fillStyle = "#EF5350";
  gfx.beginPath(); gfx.ellipse(1, -20, 4, 3, 0, 0, Math.PI * 2); gfx.fill();

  // Ears
  gfx.fillStyle = "#FFCCBC";
  gfx.beginPath(); gfx.ellipse(-16, -32, 3, 5, 0, 0, Math.PI * 2); gfx.fill();

  gfx.restore();
}

// ════════════════════════════════════════════════════════════════════════════
//  PHASER SCENE
// ════════════════════════════════════════════════════════════════════════════
class TugScene extends Phaser.Scene {
  constructor() { super({ key: "TugScene" }); }
  preload() { }

  create() {
    this.ropeTarget = 50; this.displayPos = 50;
    this.gameRunning = false; this.timeLeft = 59;
    this._p1Name = "Player 1"; this._p2Name = "Player 2";
    this._p1Id = null; this._p2Id = null;
    this._p1Gender = "male"; this._p2Gender = "female";
    this._gameDuration = 59; this._gameOverShown = false;
    this._phase = 0; this._dustParticles = [];

    // ── Sky ──────────────────────────────────────────────────────────────────
    const sky = this.add.graphics();
    sky.fillGradientStyle(0x87CEEB, 0xA8D8EA, 0xD4EAF7, 0xE8F4F8, 1);
    sky.fillRect(0, HEADER_H, GW, GH - HEADER_H);

    // Clouds
    this._drawCloud(100, 95, 0.55);
    this._drawCloud(380, 80, 0.4);
    this._drawCloud(650, 100, 0.6);

    // ── Ground ───────────────────────────────────────────────────────────────
    const gnd = this.add.graphics().setDepth(1);
    gnd.fillStyle(0x8DC44A, 1); gnd.fillRect(0, GH - GROUND_H, GW, GROUND_H);
    gnd.fillStyle(0x6AA832, 1); gnd.fillRect(0, GH - GROUND_H, GW, 8);
    gnd.fillStyle(0x4E8A28, 1); gnd.fillRect(0, GH - 6, GW, 6);
    for (let x = 8; x < GW; x += 24) {
      gnd.fillStyle(0x5A9628, 1);
      gnd.fillTriangle(x, GH - GROUND_H, x + 5, GH - GROUND_H - 9, x + 10, GH - GROUND_H);
    }

    // ── Center line ──────────────────────────────────────────────────────────
    this._centerGfx = this.add.graphics().setDepth(3);
    const cg = this._centerGfx;
    cg.lineStyle(2, 0xdd3333, 0.5);
    for (let yy = HEADER_H + 4; yy < GH - GROUND_H; yy += 18) cg.lineBetween(GW / 2, yy, GW / 2, yy + 10);
    cg.fillStyle(0xdd3333, 0.6);
    cg.fillTriangle(GW / 2 - 8, GH - GROUND_H, GW / 2 + 8, GH - GROUND_H, GW / 2, GH - GROUND_H - 12);

    // ── Header ───────────────────────────────────────────────────────────────
    const hdr = this.add.graphics().setDepth(20);
    hdr.fillStyle(0xffffff, 1); hdr.fillRect(0, 0, GW, HEADER_H);
    hdr.lineStyle(2, 0xe2e8f0, 1); hdr.lineBetween(0, HEADER_H, GW, HEADER_H);

    this.p1NameTxt = this.add.text(24, 8, "PLAYER 1", { fontFamily: "Arial", fontSize: "12px", color: "#2255CC", fontStyle: "bold" }).setDepth(21);
    this.p1ScoreTxt = this.add.text(24, 24, "0", { fontFamily: "Arial", fontSize: "26px", color: "#2255CC", fontStyle: "bold" }).setDepth(21);

    this._timerBadgeGfx = this.add.graphics().setDepth(21);
    this._drawTimerBadge(0x2255CC);
    this.timerTxt = this.add.text(GW / 2, 28, "1:00", { fontFamily: "Arial", fontSize: "20px", color: "#fff", fontStyle: "bold" }).setOrigin(0.5).setDepth(22);

    this.p2NameTxt = this.add.text(GW - 24, 8, "PLAYER 2", { fontFamily: "Arial", fontSize: "12px", color: "#CC1199", fontStyle: "bold" }).setOrigin(1, 0).setDepth(21);
    this.p2ScoreTxt = this.add.text(GW - 24, 24, "0", { fontFamily: "Arial", fontSize: "26px", color: "#CC1199", fontStyle: "bold" }).setOrigin(1, 0).setDepth(21);

    // ── Canvas for characters + rope (redrawn every frame) ───────────────────
    this._canvas = document.createElement("canvas");
    this._canvas.width = GW; this._canvas.height = GH;
    this._ctx = this._canvas.getContext("2d");
    this._canvasTex = this.textures.createCanvas("charCanvas", GW, GH);
    this._charImage = this.add.image(GW / 2, GH / 2, "charCanvas").setDepth(5);

    // ── Dust graphics ────────────────────────────────────────────────────────
    this._dustGfx = this.add.graphics().setDepth(4);

    // Name labels
    this._p1Hint = this.add.text(PAD, ROPE_Y - 80, "PLAYER 1", { fontFamily: "Arial", fontSize: "15px", color: "#2255CC", fontStyle: "bold", stroke: "#fff", strokeThickness: 3, backgroundColor: "rgba(255,255,255,0.6)", padding: { x: 6, y: 2 } }).setOrigin(0.5).setDepth(12);
    this._p2Hint = this.add.text(GW - PAD, ROPE_Y - 80, "PLAYER 2", { fontFamily: "Arial", fontSize: "15px", color: "#CC1199", fontStyle: "bold", stroke: "#fff", strokeThickness: 3, backgroundColor: "rgba(255,255,255,0.6)", padding: { x: 6, y: 2 } }).setOrigin(0.5).setDepth(12);

    // ── Strength bar ─────────────────────────────────────────────────────────
    this._barGfx = this.add.graphics().setDepth(15);

    // ── Timer ────────────────────────────────────────────────────────────────
    this._timerEvt = this.time.addEvent({ delay: 1000, repeat: -1, callback: this._tick, callbackScope: this });

    // ── Socket ───────────────────────────────────────────────────────────────
    socket.on("answer-evaluated", (p) => {
      const pos = p?.game?.ropePosition ?? p?.ropePosition;
      if (pos !== undefined) this.ropeTarget = Phaser.Math.Clamp(pos, 0, 100);
      const score = p?.evaluation?.score ?? 0;
      if (score > 0) {
        const side = p?.userId === this._p1Id ? "left" : "right";
        this._pop(side, `+${score}`);
        this._jerk(side);
        this._spawnDust(side === "left" ? "right" : "left");
      }
      this._syncScores(p?.game);
    });
    socket.on("game-started", (p) => {
      this.ropeTarget = 50; this.displayPos = 50;
      this.gameRunning = true; this.timeLeft = this._gameDuration ?? 59;
      this._gameOverShown = false; this._dustParticles = [];
      this.timerTxt.setText(this._fmt(this.timeLeft));
      this._drawTimerBadge(0x2255CC); this._syncScores(p?.game);
    });
    socket.on("timer-sync", (data) => {
      if (data && typeof data.timeRemaining === 'number') {
        this.timeLeft = data.timeRemaining;
        this.timerTxt.setText(this._fmt(this.timeLeft));
        
        // Update badge color for last 10 seconds
        if (this.timeLeft <= 10) {
          this._drawTimerBadge(0xCC2200);
          this.tweens.add({ targets: this.timerTxt, scaleX: 1.3, scaleY: 1.3, duration: 180, yoyo: true });
        } else {
          this._drawTimerBadge(0x2255CC);
        }
      }
    });
    socket.on("game-ended", (p) => {
      this.gameRunning = false;
      if (!this._gameOverShown) { this._gameOverShown = true; this._endBanner(p); }
    });
  }

  _drawCloud(x, y, a) {
    const g = this.add.graphics();
    g.fillStyle(0xffffff, a * 0.5);
    g.fillCircle(x, y, 22); g.fillCircle(x + 20, y - 7, 18); g.fillCircle(x + 40, y, 25); g.fillCircle(x + 18, y + 4, 15);
  }

  _drawTimerBadge(c) {
    this._timerBadgeGfx.clear(); this._timerBadgeGfx.fillStyle(c, 1);
    this._timerBadgeGfx.fillRoundedRect(GW / 2 - 50, 8, 100, 40, 10);
  }

  _fmt(s) { return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; }

  _tick() {
    // Timer is now controlled by server via timer-sync events
    // This function is kept for compatibility but does nothing
    // All timer updates come from the server to ensure synchronization
  }

  _syncScores(g) {
    if (!g?.players) return;
    const [p1, p2] = g.players;
    if (p1) { this.p1ScoreTxt.setText(String(p1.score ?? 0)); this.tweens.add({ targets: this.p1ScoreTxt, scaleX: 1.5, scaleY: 1.5, duration: 150, yoyo: true }); }
    if (p2) { this.p2ScoreTxt.setText(String(p2.score ?? 0)); this.tweens.add({ targets: this.p2ScoreTxt, scaleX: 1.5, scaleY: 1.5, duration: 150, yoyo: true }); }
  }

  _pop(side, msg) {
    const x = side === "left" ? this._boyX ?? PAD : this._girlX ?? GW - PAD;
    const txt = this.add.text(x, ROPE_Y - 90, msg, { fontFamily: "Arial", fontSize: "34px", color: side === "left" ? "#2255CC" : "#CC1199", fontStyle: "bold", stroke: "#fff", strokeThickness: 5 }).setOrigin(0.5).setDepth(20);
    this.tweens.add({ targets: txt, y: txt.y - 70, alpha: 0, scaleX: 1.5, scaleY: 1.5, duration: 1000, ease: "Cubic.easeOut", onComplete: () => txt.destroy() });
  }

  _jerk(side) {
    this._jerkSide = side; this._jerkTime = 12;
  }

  _spawnDust(side) {
    const bx = side === "left" ? (this._boyX ?? PAD) : (this._girlX ?? GW - PAD);
    for (let i = 0; i < 6; i++) {
      this._dustParticles.push({ x: bx + Phaser.Math.Between(-25, 25), y: ROPE_Y + 45 + Phaser.Math.Between(-4, 4), vx: Phaser.Math.Between(-15, 15) / 10, vy: -Phaser.Math.Between(8, 25) / 10, sz: Phaser.Math.Between(4, 10), a: 0.45, life: 0, max: Phaser.Math.Between(25, 50) });
    }
  }

  _endBanner(payload) {
    const ov = this.add.graphics().setDepth(30);
    ov.fillStyle(0x000000, 0.6); ov.fillRect(0, 0, GW, GH);
    const isP1 = this.displayPos < 50;
    const isDraw = Math.abs(this.displayPos - 50) < 2;
    const winName = isDraw ? null : (isP1 ? this._p1Name : this._p2Name);
    const bc = isDraw ? 0x334155 : (isP1 ? 0x1a3d99 : 0x7c1266);
    const rc = isDraw ? 0x94a3b8 : (isP1 ? 0x4488FF : 0xFF44CC);
    const box = this.add.graphics().setDepth(31);
    box.fillStyle(bc, 0.95); box.fillRoundedRect(GW / 2 - 230, GH / 2 - 90, 460, 180, 18);
    box.lineStyle(3, rc, 1); box.strokeRoundedRect(GW / 2 - 230, GH / 2 - 90, 460, 180, 18);
    this.add.text(GW / 2, GH / 2 - 45, "🏆  GAME OVER  🏆", { fontFamily: "Arial", fontSize: "34px", color: "#FFD700", fontStyle: "bold", stroke: "#000", strokeThickness: 5 }).setOrigin(0.5).setDepth(32);
    this.add.text(GW / 2, GH / 2 + 10, isDraw ? "It's a Draw!" : `🎉 Winner: ${winName}`, { fontFamily: "Arial", fontSize: "26px", color: "#fff", fontStyle: "bold", stroke: "#000", strokeThickness: 3 }).setOrigin(0.5).setDepth(32);
    this.add.text(GW / 2, GH / 2 + 50, `${this._p1Name}: ${this.p1ScoreTxt?.text ?? 0}  —  ${this._p2Name}: ${this.p2ScoreTxt?.text ?? 0}`, { fontFamily: "Arial", fontSize: "16px", color: "#ccc", fontStyle: "bold" }).setOrigin(0.5).setDepth(32);
  }

  // ── UPDATE ─────────────────────────────────────────────────────────────────
  update(time, delta) {
    const dt = (delta || 16) / 1000;
    this.displayPos += (this.ropeTarget - this.displayPos) * 0.08;
    this._phase += dt * (this.gameRunning ? 5 : 2);

    const drag = ((this.displayPos - 50) / 50) * MAX_DRAG;
    const boyX = PAD + Math.max(0, drag);
    const girlX = GW - PAD + Math.min(0, drag);
    this._boyX = boyX; this._girlX = girlX;

    const boyLean = this.gameRunning ? Phaser.Math.Clamp(-drag * 0.1, -14, 14) : 0;
    const girlLean = this.gameRunning ? Phaser.Math.Clamp(-drag * 0.1, -14, 14) : 0;

    // Jerk offset
    let jerkBoyOff = 0, jerkGirlOff = 0;
    if (this._jerkTime > 0) {
      this._jerkTime--;
      const jv = Math.sin(this._jerkTime * 0.8) * 14;
      if (this._jerkSide === "left") jerkBoyOff = jv; else jerkGirlOff = -jv;
    }

    // ── Redraw characters + rope on canvas ───────────────────────────────────
    const ctx = this._ctx;
    ctx.clearRect(0, 0, GW, GH);

    // Rope
    const ropeStartX = boyX - 20, ropeEndX = girlX + 20;
    ctx.save();
    ctx.strokeStyle = "#5C3A0A"; ctx.lineWidth = 10; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(ropeStartX, ROPE_Y); ctx.lineTo(ropeEndX, ROPE_Y); ctx.stroke();
    ctx.strokeStyle = "#8B6914"; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(ropeStartX, ROPE_Y); ctx.lineTo(ropeEndX, ROPE_Y); ctx.stroke();
    ctx.strokeStyle = "#D4A637"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(ropeStartX, ROPE_Y - 1); ctx.lineTo(ropeEndX, ROPE_Y - 1); ctx.stroke();
    // Rope twist pattern
    ctx.strokeStyle = "rgba(92,58,10,0.35)"; ctx.lineWidth = 1.5;
    for (let x = ropeStartX; x < ropeEndX; x += 12) {
      ctx.beginPath(); ctx.moveTo(x, ROPE_Y - 4); ctx.lineTo(x + 6, ROPE_Y + 4); ctx.stroke();
    }
    ctx.strokeStyle = "rgba(255,230,150,0.25)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(ropeStartX, ROPE_Y - 3); ctx.lineTo(ropeEndX, ROPE_Y - 3); ctx.stroke();
    ctx.restore();

    // Flag
    const flagX = boyX + (girlX - boyX) * (this.displayPos / 100);
    ctx.strokeStyle = "#eee"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(flagX, ROPE_Y - 5); ctx.lineTo(flagX, ROPE_Y - 38); ctx.stroke();
    ctx.fillStyle = "#DD1111";
    ctx.beginPath(); ctx.moveTo(flagX, ROPE_Y - 38); ctx.lineTo(flagX + 20, ROPE_Y - 28); ctx.lineTo(flagX, ROPE_Y - 18); ctx.fill();
    ctx.fillStyle = "#8B6914"; ctx.beginPath(); ctx.arc(flagX, ROPE_Y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#D4A637"; ctx.beginPath(); ctx.arc(flagX, ROPE_Y, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#F0C050"; ctx.beginPath(); ctx.arc(flagX - 1.5, ROPE_Y - 1.5, 2.5, 0, Math.PI * 2); ctx.fill();

    // Characters (gender-based)
    if (this._p1Gender === 'female') {
      drawGirl(ctx, boyX + jerkBoyOff, ROPE_Y + 15, this._phase, boyLean);
    } else {
      drawBoy(ctx, boyX + jerkBoyOff, ROPE_Y + 18, this._phase, boyLean);
    }
    
    if (this._p2Gender === 'male') {
      drawBoy(ctx, girlX + jerkGirlOff, ROPE_Y + 18, this._phase, girlLean);
    } else {
      drawGirl(ctx, girlX + jerkGirlOff, ROPE_Y + 15, this._phase, girlLean);
    }

    // Push to texture
    this._canvasTex.getContext().drawImage(this._canvas, 0, 0);
    this._canvasTex.refresh();

    // Labels
    this._p1Hint.setPosition(boyX, ROPE_Y - 80);
    this._p2Hint.setPosition(girlX, ROPE_Y - 80);

    // Winner glow on labels
    const pt = time / 400;
    if (this.displayPos < 46) { this._p1Hint.setAlpha(0.6 + Math.sin(pt * 2) * 0.4); this._p2Hint.setAlpha(1); }
    else if (this.displayPos > 54) { this._p2Hint.setAlpha(0.6 + Math.sin(pt * 2) * 0.4); this._p1Hint.setAlpha(1); }
    else { this._p1Hint.setAlpha(1); this._p2Hint.setAlpha(1); }

    // Dust
    this._dustGfx.clear();
    if (this.gameRunning && Math.abs(this.displayPos - 50) > 8 && Math.random() < 0.12) {
      const ls = this.displayPos > 50 ? "left" : "right";
      const lx = ls === "left" ? boyX : girlX;
      this._dustParticles.push({ x: lx + Phaser.Math.Between(-18, 18), y: ROPE_Y + 42, vx: Phaser.Math.Between(-8, 8) / 10, vy: -Phaser.Math.Between(5, 12) / 10, sz: Phaser.Math.Between(3, 6), a: 0.3, life: 0, max: Phaser.Math.Between(18, 35) });
    }
    for (let i = this._dustParticles.length - 1; i >= 0; i--) {
      const p = this._dustParticles[i];
      p.x += p.vx; p.y += p.vy; p.vy -= 0.02; p.life++;
      p.a = Math.max(0, 0.4 * (1 - p.life / p.max));
      if (p.life >= p.max) { this._dustParticles.splice(i, 1); continue; }
      this._dustGfx.fillStyle(0xC8A96E, p.a);
      this._dustGfx.fillCircle(p.x, p.y, p.sz * (1 - p.life / p.max * 0.4));
    }

    // Strength bar
    const bg = this._barGfx; bg.clear();
    const bY = GH - 14, bH = 7, bW = GW - 40, bX = 20;
    bg.fillStyle(0x333333, 0.25); bg.fillRoundedRect(bX, bY, bW, bH, 3);
    bg.fillStyle(0x2255CC, 0.6); bg.fillRoundedRect(bX, bY, bW / 2, bH, { tl: 3, bl: 3, tr: 0, br: 0 });
    bg.fillStyle(0xCC1199, 0.6); bg.fillRoundedRect(bX + bW / 2, bY, bW / 2, bH, { tl: 0, bl: 0, tr: 3, br: 3 });
    const dx = bX + (this.displayPos / 100) * bW;
    bg.fillStyle(0xffffff, 1); bg.fillCircle(dx, bY + bH / 2, 6);
    bg.lineStyle(2, this.displayPos < 50 ? 0x2255CC : 0xCC1199, 1); bg.strokeCircle(dx, bY + bH / 2, 6);

    // Win check
    if (this.gameRunning && !this._gameOverShown) {
      if (this.displayPos <= 2) { this.gameRunning = false; this._gameOverShown = true; this._endBanner({ winner: "p1" }); }
      else if (this.displayPos >= 98) { this.gameRunning = false; this._gameOverShown = true; this._endBanner({ winner: "p2" }); }
    }
  }
}

// ── React Wrapper ────────────────────────────────────────────────────────────
const TugOfWarGame = ({ player1Name = "Player 1", player2Name = "Player 2", ropePosition = 50, player1Score = 0, player2Score = 0, gameDuration = 60, isActive = false, p1Id = null, p2Id = null, player1Gender = "male", player2Gender = "female" }) => {
  const mountRef = useRef(null), gameRef = useRef(null), sceneRef = useRef(null);

  useEffect(() => {
    const game = new Phaser.Game({ type: Phaser.AUTO, width: GW, height: GH, parent: mountRef.current, backgroundColor: "#87ceeb", scene: TugScene, scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: GW, height: GH } });
    gameRef.current = game;
    game.events.on("step", () => {
      if (!sceneRef.current) {
        const s = game.scene.getScene("TugScene");
        if (s?.sys.isActive()) {
          sceneRef.current = s;
          s._p1Name = player1Name; s._p2Name = player2Name;
          s._p1Id = p1Id; s._p2Id = p2Id; s._gameDuration = gameDuration;
          s._p1Gender = player1Gender; s._p2Gender = player2Gender;
          s.ropeTarget = ropePosition; s.displayPos = ropePosition;
          s.gameRunning = isActive; s.timeLeft = gameDuration;
          s.p1NameTxt?.setText(player1Name.toUpperCase());
          s.p2NameTxt?.setText(player2Name.toUpperCase());
          s._p1Hint?.setText(player1Name.toUpperCase());
          s._p2Hint?.setText(player2Name.toUpperCase());
          s.p1ScoreTxt?.setText(String(player1Score));
          s.p2ScoreTxt?.setText(String(player2Score));
          s.timerTxt?.setText(s._fmt(gameDuration));
        }
      }
    });
    return () => { socket.off("answer-evaluated"); socket.off("game-started"); socket.off("timer-sync"); socket.off("game-ended"); game.destroy(true); };
  }, []);

  useEffect(() => { const s = sceneRef.current; if (s) s.ropeTarget = ropePosition; }, [ropePosition]);
  useEffect(() => { const s = sceneRef.current; if (!s) return; s.p1ScoreTxt?.setText(String(player1Score)); if (player1Score > 0) s.tweens?.add({ targets: s.p1ScoreTxt, scaleX: 1.4, scaleY: 1.4, duration: 140, yoyo: true }); }, [player1Score]);
  useEffect(() => { const s = sceneRef.current; if (!s) return; s.p2ScoreTxt?.setText(String(player2Score)); if (player2Score > 0) s.tweens?.add({ targets: s.p2ScoreTxt, scaleX: 1.4, scaleY: 1.4, duration: 140, yoyo: true }); }, [player2Score]);
  useEffect(() => { const s = sceneRef.current; if (s) s.gameRunning = isActive; }, [isActive]);
  useEffect(() => { const s = sceneRef.current; if (!s) return; s._p1Name = player1Name; s._p2Name = player2Name; s.p1NameTxt?.setText(player1Name.toUpperCase()); s.p2NameTxt?.setText(player2Name.toUpperCase()); s._p1Hint?.setText(player1Name.toUpperCase()); s._p2Hint?.setText(player2Name.toUpperCase()); }, [player1Name, player2Name]);

  return <div ref={mountRef} style={{ width: "100%", maxWidth: GW, margin: "0 auto", borderRadius: 18, overflow: "hidden", boxShadow: "0 16px 50px rgba(0,0,0,0.22), 0 0 0 1.5px rgba(0,0,0,0.07)", background: "#87ceeb" }} />;
};

export default TugOfWarGame;
