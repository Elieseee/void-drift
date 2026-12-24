import { Crosshair, Pause, Play, Volume2, VolumeX, Zap } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { SoundEngine } from "./game/audio";
import { createInitialState, selectUpgrade, startGame, stepGame } from "./game/engine";
import { createStarfield, renderFrame } from "./game/renderer";
import { loadProgress, saveProgress } from "./game/storage";
import type { GameState, HighScoreData, InputState, UpgradeId } from "./game/types";

export function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<GameState>(createInitialState("menu"));
  const camRef = useRef({ x: stateRef.current.player.x, y: stateRef.current.player.y });
  const starsRef = useRef(createStarfield(165));
  const soundRef = useRef(new SoundEngine());
  const pointerRef = useRef<{ x: number; y: number } | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const mouseDownRef = useRef(false);
  const dashQueuedRef = useRef(false);
  const viewSizeRef = useRef({ w: window.innerWidth, h: window.innerHeight });

  const [progress, setProgress] = useState<HighScoreData>(() => {
    const loaded = loadProgress();
    soundRef.current.setMuted(loaded.muted);
    return loaded;
  });
  const [newRecord, setNewRecord] = useState(false);
  const [, setHudTick] = useState(0);

  const syncHud = useCallback(() => setHudTick((n) => (n + 1) % 1000000), []);

  const persistIfRecord = useCallback((state: GameState) => {
    setProgress((prev) => {
      const beaten = state.stats.score > prev.bestScore;
      const bestScore = Math.max(prev.bestScore, state.stats.score);
      const bestWave = Math.max(prev.bestWave, state.stats.wave);
      if (bestScore !== prev.bestScore || bestWave !== prev.bestWave) {
        if (beaten) setNewRecord(true);
        const next = { ...prev, bestScore, bestWave };
        saveProgress(next);
        return next;
      }
      return prev;
    });
  }, []);

  const handleStart = useCallback(() => {
    soundRef.current.unlock();
    setNewRecord(false);
    stateRef.current = startGame();
    camRef.current = { x: stateRef.current.player.x, y: stateRef.current.player.y };
    syncHud();
  }, [syncHud]);

  const handleTogglePause = useCallback(() => {
    const s = stateRef.current;
    if (s.phase === "playing") s.phase = "paused";
    else if (s.phase === "paused") s.phase = "playing";
    syncHud();
  }, [syncHud]);

  const handleToggleMute = useCallback(() => {
    soundRef.current.unlock();
    setProgress((prev) => {
      const next = { ...prev, muted: !prev.muted };
      soundRef.current.setMuted(next.muted);
      saveProgress(next);
      return next;
    });
  }, []);

  const handleToggleAutoFire = useCallback(() => {
    stateRef.current.player.autoFire = !stateRef.current.player.autoFire;
    syncHud();
  }, [syncHud]);

  const handlePickUpgrade = useCallback(
    (id: UpgradeId) => {
      soundRef.current.unlock();
      selectUpgrade(stateRef.current, id);
      syncHud();
    },
    [syncHud],
  );

  // Canvas resize + main 60 FPS loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = window.innerWidth;
      const h = window.innerHeight;
      viewSizeRef.current = { w, h };
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    let rafId = 0;
    let lastTime = performance.now();
    let hudAccum = 0;
    let lastPhase = stateRef.current.phase;

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const s = stateRef.current;
      const { w, h } = viewSizeRef.current;
      const ptr = pointerRef.current ?? { x: w / 2 + 120, y: h / 2 };
      const aimWorldX = camRef.current.x + (ptr.x - w / 2);
      const aimWorldY = camRef.current.y + (ptr.y - h / 2);

      const keys = keysRef.current;
      const input: InputState = {
        up: keys.has("KeyW") || keys.has("ArrowUp"),
        down: keys.has("KeyS") || keys.has("ArrowDown"),
        left: keys.has("KeyA") || keys.has("ArrowLeft"),
        right: keys.has("KeyD") || keys.has("ArrowRight"),
        dash: dashQueuedRef.current,
        fire: mouseDownRef.current,
        aimWorldX,
        aimWorldY,
      };
      dashQueuedRef.current = false;

      stepGame(s, input, dt);
      if (s.soundQueue.length > 0) {
        soundRef.current.playMany(s.soundQueue);
      }

      if (s.phase === "gameover" && lastPhase !== "gameover") {
        persistIfRecord(s);
        syncHud();
      } else if (s.phase === "levelup" && lastPhase !== "levelup") {
        syncHud();
      }
      lastPhase = s.phase;

      // Smooth camera follow with subtle cursor lead
      const leadX = s.phase === "playing" ? (ptr.x - w / 2) * 0.14 : 0;
      const leadY = s.phase === "playing" ? (ptr.y - h / 2) * 0.14 : 0;
      const targetCamX = s.player.x + leadX;
      const targetCamY = s.player.y + leadY;
      camRef.current.x += (targetCamX - camRef.current.x) * Math.min(1, dt * 7);
      camRef.current.y += (targetCamY - camRef.current.y) * Math.min(1, dt * 7);

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderFrame(ctx, s, w, h, camRef.current, starsRef.current, pointerRef.current);

      hudAccum += dt;
      if (hudAccum >= 0.08) {
        hudAccum = 0;
        syncHud();
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [persistIfRecord, syncHud]);

  // Global keyboard listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      soundRef.current.unlock();
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
        e.preventDefault();
      }
      keysRef.current.add(e.code);
      const s = stateRef.current;

      if (s.phase === "menu" && e.code === "Enter") {
        handleStart();
        return;
      }
      if (s.phase === "gameover" && e.code === "Enter") {
        handleStart();
        return;
      }
      if (s.phase === "levelup") {
        const idx = e.key === "1" ? 0 : e.key === "2" ? 1 : e.key === "3" ? 2 : -1;
        if (idx >= 0 && s.upgradeChoices[idx]) {
          handlePickUpgrade(s.upgradeChoices[idx].id);
        }
        return;
      }
      if (e.code === "Escape" && (s.phase === "playing" || s.phase === "paused")) {
        handleTogglePause();
        return;
      }
      if (s.phase === "playing") {
        if (e.code === "Space" || e.code === "ShiftLeft" || e.code === "ShiftRight") {
          dashQueuedRef.current = true;
        } else if (e.code === "KeyF") {
          handleToggleAutoFire();
        } else if (e.code === "KeyM") {
          handleToggleMute();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [handleStart, handlePickUpgrade, handleTogglePause, handleToggleAutoFire, handleToggleMute]);

  const s = stateRef.current;
  const p = s.player;
  const hpPct = Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100));
  const xpPct = Math.max(0, Math.min(100, (p.xp / p.xpToNext) * 100));
  const hpColor = hpPct > 55 ? "#34d399" : hpPct > 28 ? "#f59e0b" : "#f43f5e";
  const boss = s.enemies.find((e) => e.kind === "boss");

  return (
    <div className="game-root">
      <canvas
        ref={canvasRef}
        className={`game-canvas ${s.phase === "playing" ? "playing" : ""}`}
        onPointerMove={(e) => {
          pointerRef.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerDown={() => {
          soundRef.current.unlock();
          mouseDownRef.current = true;
        }}
        onPointerUp={() => {
          mouseDownRef.current = false;
        }}
        onPointerLeave={() => {
          mouseDownRef.current = false;
        }}
      />

      {s.phase !== "menu" && (
        <div className="hud-layer">
          <div className="hud-top">
            <div className="hud-card hud-left">
              <div>
                <div className="bar-row">
                  <span>HULL</span>
                  <span>
                    {Math.round(p.hp)}/{p.maxHp}
                  </span>
                </div>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${hpPct}%`, background: hpColor }} />
                </div>
              </div>
              <div>
                <div className="bar-row">
                  <span>LVL {p.level}</span>
                  <span>
                    {Math.round(p.xp)}/{p.xpToNext} XP
                  </span>
                </div>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${xpPct}%`, background: "#22d3ee" }} />
                </div>
              </div>
              <div className={`dash-pill ${p.dashCooldown > 0 ? "cooling" : ""}`}>
                <Zap size={12} />
                {p.dashCooldown > 0 ? `DASH ${p.dashCooldown.toFixed(1)}s` : "PHASE DASH READY"}
              </div>
            </div>

            <div className="hud-center">
              <div className="wave-badge">WAVE {s.wave}</div>
              {boss && (
                <div className="boss-bar">
                  <div className="boss-label">
                    <span>VOID DREADNOUGHT</span>
                    <span>
                      {boss.hp}/{boss.maxHp}
                    </span>
                  </div>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{
                        width: `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`,
                        background: "linear-gradient(90deg, #f43f5e, #facc15)",
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="hud-right">
              <div className="hud-card score-block">
                <div className="score-value">{s.stats.score.toLocaleString()}</div>
                <div className="score-meta">
                  <span className="combo-pill">x{s.combo.toFixed(1)}</span>
                  <span>{s.stats.kills} KO</span>
                </div>
              </div>
              <div className="icon-row">
                <button
                  className={`hud-btn ${p.autoFire ? "active" : ""}`}
                  onClick={handleToggleAutoFire}
                  title="Toggle Auto-Fire (F)"
                  aria-label="Toggle auto-fire"
                >
                  <Crosshair size={16} />
                </button>
                <button
                  className="hud-btn"
                  onClick={handleToggleMute}
                  title="Toggle Audio (M)"
                  aria-label="Toggle mute"
                >
                  {progress.muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                </button>
                <button
                  className="hud-btn"
                  onClick={handleTogglePause}
                  title="Pause (Esc)"
                  aria-label="Pause game"
                >
                  {s.phase === "paused" ? <Play size={16} /> : <Pause size={16} />}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {s.phase === "menu" && (
        <div className="overlay menu">
          <div className="menu-card">
            <span className="title-eyebrow">Tactical Orbital Roguelite</span>
            <h1 className="title-logo">VOID DRIFT</h1>
            <p className="title-sub">
              Outmaneuver interceptor laser locks, chain EMP phase dashes, draft upgrades, and
              survive the Void Dreadnought every 5 waves.
            </p>
            <div className="best-strip">
              <span>BEST {progress.bestScore.toLocaleString()}</span>
              <span>WAVE {progress.bestWave}</span>
            </div>
            <button className="cta-btn" onClick={handleStart}>
              Launch Sortie
            </button>
            <div className="controls-strip">
              <span>
                <kbd>WASD</kbd> Move
              </span>
              <span>
                <kbd>Mouse</kbd> Aim
              </span>
              <span>
                <kbd>Space</kbd> Dash
              </span>
              <span>
                <kbd>F</kbd> Auto-Fire
              </span>
              <span>
                <kbd>Esc</kbd> Pause
              </span>
            </div>
          </div>
        </div>
      )}

      {s.phase === "levelup" && (
        <div className="overlay">
          <div className="draft-wrap" role="dialog" aria-modal="true" aria-labelledby="draft-title">
            <span className="title-eyebrow">Level {p.level} Reached</span>
            <h2 id="draft-title" style={{ fontSize: 28, fontWeight: 800 }}>
              Select Combat Upgrade
            </h2>
            <div className="draft-grid">
              {s.upgradeChoices.map((card, idx) => (
                <button
                  key={card.id}
                  className={`upgrade-card ${card.rarity}`}
                  onClick={() => handlePickUpgrade(card.id)}
                >
                  <div className="upgrade-top">
                    <span className={`rarity-${card.rarity}`}>{card.rarity.toUpperCase()}</span>
                    <kbd>{idx + 1}</kbd>
                  </div>
                  <div className="upgrade-name">{card.name}</div>
                  <span className="upgrade-tag">{card.shortTag}</span>
                  <p className="upgrade-desc">{card.description}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {s.phase === "paused" && (
        <div className="overlay">
          <div className="menu-card" role="dialog" aria-modal="true" aria-labelledby="pause-title">
            <h2 id="pause-title" style={{ fontSize: 28, fontWeight: 800, letterSpacing: "0.08em" }}>
              PAUSED
            </h2>
            <p className="title-sub">Wave {s.wave} · Score {s.stats.score.toLocaleString()}</p>
            <button className="cta-btn" onClick={handleTogglePause}>
              Resume Sortie
            </button>
            <button className="hud-btn" style={{ width: "auto", padding: "0 16px" }} onClick={handleStart}>
              Restart Run
            </button>
          </div>
        </div>
      )}

      {s.phase === "gameover" && (
        <div className="overlay">
          <div className="menu-card" role="dialog" aria-modal="true" aria-label="Run Debrief">
            <span className="title-eyebrow" style={{ color: newRecord ? "#facc15" : "#f43f5e" }}>
              {newRecord ? "New Personal Record" : "Hull Breached"}
            </span>
            <h2 style={{ fontSize: 32, fontWeight: 900 }}>
              {s.stats.score.toLocaleString()} PTS
            </h2>
            <div className="stats-grid">
              <div className="stat-tile">
                <div className="stat-tile-k">Wave</div>
                <div className="stat-tile-v">{s.stats.wave}</div>
              </div>
              <div className="stat-tile">
                <div className="stat-tile-k">Kills</div>
                <div className="stat-tile-v">{s.stats.kills}</div>
              </div>
              <div className="stat-tile">
                <div className="stat-tile-k">Peak Combo</div>
                <div className="stat-tile-v">x{s.stats.peakCombo.toFixed(1)}</div>
              </div>
              <div className="stat-tile">
                <div className="stat-tile-k">Damage</div>
                <div className="stat-tile-v">{s.stats.damageDealt.toLocaleString()}</div>
              </div>
              <div className="stat-tile">
                <div className="stat-tile-k">Level</div>
                <div className="stat-tile-v">{p.level}</div>
              </div>
              <div className="stat-tile">
                <div className="stat-tile-k">Time</div>
                <div className="stat-tile-v">{Math.floor(s.stats.timeSurvived)}s</div>
              </div>
            </div>
            <button className="cta-btn" onClick={handleStart}>
              Deploy Again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
