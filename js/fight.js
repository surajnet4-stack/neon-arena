/* NEON ARENA — combat simulation: fighter state machine, moves, hits, AI. */
"use strict";

const MOVES = {
  jab: {
    anim: "jab", dmg: 5, meter: 7, range: 1.66, kb: 1.0, hitstun: 14, stop: 5,
    sfx: "jab", whoosh: "whoosh_punch", power: 0.6, adv: 0.02, cancel: true, label: "JAB",
    chain: ["jab", "heavy", "kick", "uppercut", "lowkick"],
  },
  heavy: {
    anim: "heavy", dmg: 11, meter: 9, range: 1.82, kb: 2.6, hitstun: 22, stop: 9,
    sfx: "heavy", whoosh: "whoosh_heavy", power: 1.0, adv: 0.03, label: "SMASH",
    chain: ["uppercut"],
  },
  kick: {
    anim: "kick", dmg: 12, meter: 9, range: 2.0, kb: 2.7, hitstun: 22, stop: 9,
    sfx: "kick", whoosh: "whoosh_kick", power: 1.0, adv: 0.026, label: "KICK",
    chain: ["heavy", "uppercut"],
  },
  uppercut: {
    anim: "uppercut", dmg: 13, meter: 12, range: 1.52, kb: 2.0, hitstun: 26, stop: 11,
    launch: true, sfx: "uppercut", whoosh: "whoosh_heavy", power: 1.2, label: "RISER",
  },
  lowkick: {
    anim: "lowkick", dmg: 8, meter: 8, range: 1.82, kb: 1.6, hitstun: 16, stop: 7,
    low: true, sfx: "sweep", whoosh: "whoosh_kick", power: 0.85, adv: 0.02, label: "SWEEP",
    chain: ["heavy", "uppercut"],
  },
  super: {
    anim: "superA", dmg: 34, meter: 0, range: 2.55, kb: 6.5, hitstun: 54, stop: 20,
    super: true, sfx: "super", power: 2.2, adv: 0.06, label: "SUPER",
  },
  airP: {
    anim: "airP", dmg: 8, meter: 6, range: 1.52, kb: 1.8, hitstun: 18, stop: 6,
    sfx: "jab", whoosh: "whoosh_punch", power: 0.72, air: true, label: "AIR JAB",
    chain: ["airK"],
  },
  airK: {
    anim: "airK", dmg: 12, meter: 8, range: 1.78, kb: 2.6, hitstun: 24, stop: 9,
    sfx: "kick", whoosh: "whoosh_kick", power: 1.05, air: true, label: "AIR KICK",
  },
  special: {
    anim: "special", dmg: 10, meter: 0, range: 2.3, kb: 2.4, hitstun: 24, stop: 8,
    sfx: "special", whoosh: "whoosh_heavy", power: 1.1, projectile: true, cost: 35, label: "SPECIAL",
  },
};

/* Signature projectiles: each fighter's special throws a different element. */
const SPECIALS = {
  bolt: { col: "#3ce7ff", speed: 0.2, kind: "bolt" },
  flame: { col: "#ff7a33", speed: 0.16, kind: "flame" },
  frost: { col: "#a98bff", speed: 0.18, kind: "frost" },
  gale: { col: "#7dffb0", speed: 0.24, kind: "gale" },
  void: { col: "#c76bff", speed: 0.19, kind: "void" },
};

const GRAV = 0.0168;
const WALK = 0.048;
const BACK = 0.039;
const JUMP_V = 0.207;
const ARENA_X = 7.2;

const FIGHT = {
  shots: [],

  create(char, side, ai, weapon) {
    const v = makeFighterVisual(char);
    const f = {
      char,
      v,
      side,
      x: side === 0 ? -1.65 : 1.65,
      y: 0,
      vy: 0,
      vx: 0,
      face: side === 0 ? 1 : -1,
      hp: 100,
      maxHp: 100,
      meter: 0,
      state: "idle",
      stateT: 0,
      anim: "idle",
      animFrame: 0,
      move: null,
      hitDone: false,
      hitstop: 0,
      hitstun: 0,
      invuln: 0,
      combo: 0,
      comboT: 0,
      cancelT: 0,
      buf: null,
      bufT: 0,
      walkPhase: 0,
      grounded: true,
      downT: 0,
      ai: ai ? { think: 0, cool: 0, intent: 0, attack: "", block: false, hold: 0, seq: null, skill: 1 } : null,
      superT: 0,
      flash: 0,
      trail: [],
      tick: 0,
      koT: 0,
      winT: 0,
      weapon: weapon || WEAPONS[0],
      dashCd: 0,
      specialCd: 0,
      hurtFlash: 0,
      abilityCd: 0,
      slowT: 0,
      freezeT: 0,
      shield: 0,
      dmgMul: 1,
      superArmor: false,
    };
    v.weapon = f.weapon.kind;
    v.x = f.x;
    return f;
  },

  reset(f, x, face) {
    f.x = x;
    f.y = 0;
    f.vy = 0;
    f.vx = 0;
    f.face = face;
    f.hp = f.maxHp;
    f.meter = Math.min(f.meter, 40);
    f.state = "idle";
    f.stateT = 0;
    f.anim = "idle";
    f.animFrame = 0;
    f.move = null;
    f.hitDone = false;
    f.hitstop = 0;
    f.hitstun = 0;
    f.invuln = 20;
    f.combo = 0;
    f.comboT = 0;
    f.buf = null;
    if (f.ai) { f.ai.seq = null; f.ai.attack = ""; f.ai.block = false; f.ai.think = 0; }
    f.grounded = true;
    f.superT = 0;
    f.flash = 0;
    f.koT = 0;
    f.winT = 0;
    f.trail.length = 0;
    f.animFrame = 0;
    f.dashCd = 0;
    f.specialCd = 0;
    f.v.weapon = f.weapon.kind;
  },

  step(f, opp, inp) {
    f.tick++;
    if (f.dashCd > 0) f.dashCd--;
    if (f.specialCd > 0) f.specialCd--;
    if (f.abilityCd > 0) f.abilityCd--;
    if (f.freezeT > 0) {
      f.freezeT--;
      f.state = "hitstun";
      f.anim = "hitL";
      return;
    }
    // overclocked targets only act on two ticks out of three
    if (f.slowT > 0) {
      f.slowT--;
      if (f.tick % 3 === 0) return;
    }
    if (f.flash > 0) f.flash = Math.max(0, f.flash - 0.09);
    if (f.hitstop > 0) {
      f.hitstop--;
      return;
    }
    f.stateT++;
    if (f.superT > 0) {
      f.superT++;
      if (f.superT > 96 || f.state !== "attack") f.superT = 0;
    }
    if (f.comboT > 0 && --f.comboT <= 0) f.combo = 0;
    if (f.bufT > 0) { f.bufT--; if (f.bufT === 0) f.buf = null; }
    if (f.invuln > 0) f.invuln--;

    const acting = f.state === "attack";
    if (!acting && f.grounded && f.state !== "down" && f.state !== "ko" && f.state !== "getup") {
      if (opp.x !== f.x) f.face = opp.x >= f.x ? 1 : -1;
    }

    /* ------------------------------ physics ----------------------------- */
    f.x += f.vx;
    f.vx *= f.grounded ? 0.8 : 0.955;
    if (Math.abs(f.vx) < 0.003) f.vx = 0;
    f.x = clamp(f.x, -ARENA_X, ARENA_X);

    if (!f.grounded || f.y > 0.0001) {
      f.vy -= GRAV;
      f.y += f.vy;
      if (f.y <= 0) {
        f.y = 0;
        const impact = -f.vy;
        f.vy = 0;
        f.grounded = true;
        if (f.state === "juggle" || (f.state === "hitstun" && f.hitstun > 4)) {
          this.enterDown(f);
        } else if (f.state === "attack" && MOVES[f.move] && MOVES[f.move].air) {
          f.state = "idle";
          f.stateT = 0;
          f.anim = "idle";
          f.animFrame = 0;
          f.move = null;
        } else if (f.state === "jump") {
          f.state = "idle";
          f.anim = "idle";
          f.animFrame = 0;
        }
        if (impact > 0.1) {
          if (typeof FX !== "undefined") FX.landPuff(f, impact);
          if (typeof AUDIO !== "undefined") AUDIO.play(impact > 0.16 ? "landH" : "land");
        }
      }
    }

    /* -------------------------- start-of-action ------------------------- */
    const canAct =
      f.grounded &&
      f.stateT > 2 &&
      (f.state === "idle" || f.state === "walk" || f.state === "crouch" || f.state === "block");

    if (canAct) {
      if (inp.super && f.meter >= 100) {
        this.startMove(f, "super");
      } else if (inp.special && f.meter >= 35) {
        if (f.state !== "attack") {
          f.meter -= 35;
          this.startMove(f, "special");
          if (typeof FX !== "undefined") FX.specialCharge(f);
          if (typeof GAME !== "undefined") GAME.shake(2.2, 0.7);
        }
      } else if (inp.dash && f.dashCd <= 0 && inp.down) {
        this.startDash(f, inp.left ? -1 : inp.right ? 1 : -f.face);
      } else if (inp.dash && f.dashCd <= 0) {
        this.startDash(f, inp.left ? -1 : inp.right ? 1 : f.face);
      } else if (inp.punch) {
        this.startMove(f, inp.down ? "uppercut" : "jab");
      } else if (inp.heavy) {
        this.startMove(f, "heavy");
      } else if (inp.kick) {
        this.startMove(f, inp.down ? "lowkick" : "kick");
      } else if (inp.up) {
        f.state = "jump";
        f.anim = "jump";
        f.animFrame = 0;
        f.grounded = false;
        f.vy = JUMP_V;
        f.vx = (inp.left ? -1 : inp.right ? 1 : 0) * WALK * 1.1;
        if (typeof FX !== "undefined") FX.jumpPuff(f);
      }
    }

    /* ---------------------------- state tick ---------------------------- */
    switch (f.state) {
      case "idle":
      case "walk":
      case "crouch":
      case "block": {
        if (f.state === "idle" && canAct) f.anim = "idle";
        if (f.state === "idle" || f.state === "walk") {
          let mv = 0;
          if (inp.left && !inp.right) mv = -1;
          else if (inp.right && !inp.left) mv = 1;
          // walking away from the opponent is slower, like a real fighter
          const away = mv !== 0 && mv !== f.face;
          const spd = (away ? BACK : WALK) * (f.speedMul || 1);
          // start-up frames must not stutter the walk: move every tick a
          // direction is held, otherwise the fighter crawls at 1/4 speed
          if (mv !== 0) {
            f.x += mv * spd;
            f.walkPhase += (away ? 6.5 : 8.5) * (1 + (f.char.speed - 1) * 2);
            if (f.state !== "walk") {
              f.state = "walk";
              f.stateT = 0;
            }
          } else if (f.state === "walk") {
            f.state = "idle";
            f.stateT = 0;
          }
          if (canAct && inp.block) {
            f.state = "block";
            f.stateT = 0;
            f.anim = "block";
          } else if (canAct && inp.down) {
            f.state = "crouch";
            f.stateT = 0;
          }
        } else if (f.state === "crouch") {
          if (!inp.down && f.stateT > 2) {
            f.state = "idle";
            f.stateT = 0;
          }
          if (inp.block) {
            f.state = "block";
            f.stateT = 0;
            f.anim = "block";
          }
        } else if (f.state === "block") {
          if (!inp.block && f.stateT > 6) {
            f.state = "idle";
            f.stateT = 0;
            f.anim = "idle";
          }
        }
        break;
      }
      case "jump": {
        if (!f.hitDone && inp.punch) this.startMove(f, "airP");
        else if (!f.hitDone && inp.kick) this.startMove(f, "airK");
        break;
      }
      case "dashF":
      case "dashB": {
        f.animFrame++;
        f.vx *= 0.9;
        if (f.animFrame >= ANIM[f.anim].dur || f.stateT > 24) {
          f.state = f.grounded ? "idle" : "jump";
          f.stateT = 0;
          f.anim = f.grounded ? "idle" : "jump";
          f.animFrame = 0;
        }
        if (f.animFrame % 4 === 0 && typeof FX !== "undefined") FX.dashPuff(f, f.state === "dashB");
        break;
      }
      case "attack": {
        const m = MOVES[f.move];
        if (!m) {
          f.state = "idle";
          break;
        }
        const anim = ANIM[m.anim];
        f.animFrame++;
        if (m.adv && f.animFrame < anim.hit[1] + 3) f.x += f.face * m.adv * 0.5;
        if (!f.hitDone && f.animFrame >= anim.hit[0] && f.animFrame <= anim.hit[1]) {
          if (f.animFrame === anim.hit[0]) {
            if (typeof FX !== "undefined") FX.whoosh(f, m);
            if (typeof AUDIO !== "undefined" && m.whoosh) AUDIO.play(m.whoosh);
          }
          if (m.projectile) {
            f.hitDone = true;
            this.spawnShot(f, m);
          } else if (this.inRange(f, opp, m)) {
            this.applyHit(f, opp, m);
            f.hitDone = true;
            if (m.cancel) f.cancelT = 12;
          }
        }
        if (m.super && typeof FX !== "undefined") FX.superTick(f, f.animFrame);
        // chain: every normal has a follow-up list, buffered so the input never
        // has to be frame-perfect, and a full meter can cancel any hit into super
        if (m.chain && f.hitDone) {
          const want = inp.super && f.meter >= 100 ? "super"
            : inp.punch ? (!f.grounded ? "airP" : inp.down ? "uppercut" : "jab")
            : inp.heavy ? "heavy"
            : inp.kick ? (!f.grounded ? "airK" : inp.down ? "lowkick" : "kick")
            : null;
          if (want) { f.buf = want; f.bufT = 18; }
          if (f.buf && f.animFrame >= anim.hit[0]) {
            const next = f.buf;
            if (next === "super" ? f.meter >= 100 : m.chain.indexOf(next) >= 0) {
              f.buf = null;
              f.bufT = 0;
              this.startMove(f, next);
              break;
            }
          }
        }
        if (f.cancelT > 0) f.cancelT--;
        if (f.state === "attack" && f.animFrame >= anim.dur) {
          f.state = f.grounded ? "idle" : "jump";
          f.stateT = 0;
          f.anim = f.grounded ? "idle" : "jump";
          f.animFrame = 0;
          f.move = null;
          f.buf = null;
        }
        break;
      }
      case "hitstun": {
        if (f.hitstun > 0) f.hitstun--;
        if (f.hitstun <= 0 && f.grounded) {
          f.state = "idle";
          f.stateT = 0;
          f.anim = "idle";
          f.animFrame = 0;
        }
        if (f.grounded) f.x += f.face * 0.006;
        break;
      }
      case "juggle": {
        break;
      }
      case "down": {
        f.downT--;
        if (f.downT <= 0) {
          f.state = "getup";
          f.stateT = 0;
          f.anim = "getup";
          f.animFrame = 0;
          f.invuln = 16;
        }
        break;
      }
      case "getup": {
        f.animFrame++;
        if (f.animFrame >= ANIM.getup.dur) {
          f.state = "idle";
          f.stateT = 0;
          f.anim = "idle";
          f.animFrame = 0;
        }
        break;
      }
      case "ko": {
        f.koT++;
        break;
      }
      case "win": {
        f.winT++;
        break;
      }
    }

    // keep the fighters from standing inside each other
    const dx = opp.x - f.x;
    if (f.grounded && opp.grounded && Math.abs(dx) < 0.98) {
      const push = (0.98 - Math.abs(dx)) * 0.5;
      const dir = dx >= 0 ? 1 : -1;
      f.x -= dir * push * 0.5;
      opp.x += dir * push * 0.5;
      f.x = clamp(f.x, -ARENA_X, ARENA_X);
      opp.x = clamp(opp.x, -ARENA_X, ARENA_X);
    }

    // visual sync + ribbon trail
    f.v.x = f.x;
    f.v.y = f.y;
    f.v.face = f.face;
    f.v.glow = clamp(f.meter / 100, 0, 1) * (f.meter >= 100 ? 1 : 0.5) + (f.superT > 0 ? 1 : 0);
    const ax = f.x - f.face * 0.16;
    const ay = f.y + 1.34 + f.v.pose.hy;
    const az = -0.18;
    f.trail.push([ax, ay, az]);
    if (f.trail.length > 22) f.trail.shift();
  },

  startDash(f, dir) {
    f.state = dir === f.face ? "dashF" : "dashB";
    f.stateT = 0;
    f.anim = dir === f.face ? "dash" : "backdash";
    f.animFrame = 0;
    f.move = null;
    f.vx = dir * (dir === f.face ? 0.235 : 0.185);
    f.dashCd = 26;
    if (dir !== f.face) f.invuln = Math.max(f.invuln, 12);
    if (typeof FX !== "undefined") FX.dashPuff(f, dir !== f.face);
    if (typeof AUDIO !== "undefined") AUDIO.play("dash");
  },

  /* ------------------------------------------------------------- abilities */
  useAbility(f, opp) {
    const ab = typeof abilityById === "function" ? abilityById(SAVE.data.ability) : null;
    if (!ab) return false;
    if ((f.abilityCd || 0) > 0) return false;
    if (f.state === "ko" || f.state === "down" || f.state === "win" || f.state === "lose") return false;
    f.abilityCd = Math.round(ab.cd * 72 * (f.cdMul || 1));
    if (typeof QUEST !== "undefined") QUEST.event("ability", { id: ab.id });
    if (typeof FX !== "undefined") FX.specialCharge(f);
    if (typeof AUDIO !== "undefined") AUDIO.play("special");
    const near = Math.abs(opp.x - f.x) < 3.2;
    switch (ab.id) {
      case "surge":
        f.meter = Math.min(100, f.meter + 50);
        if (typeof FX !== "undefined") FX.fighterGlow && FX.fighterGlow(f);
        break;
      case "quake":
        if (typeof GAME !== "undefined") { GAME.shake(7, 1.4); GAME.hitFlash(0.3); }
        if (near) this.abilityHit(f, opp, 13, 2.4, 26, true);
        break;
      case "mend":
        if (typeof GAME !== "undefined" && GAME.noHeal) {
          if (typeof GAME.toast === "function") GAME.toast("NO HEALING IN THIS COURT");
        } else {
          f.hp = Math.min(f.maxHp, f.hp + 24);
          if (typeof FX !== "undefined") FX.fighterGlow && FX.fighterGlow(f);
        }
        break;
      case "warp":
        f.x = opp.x - opp.face * 0.95;
        f.face = opp.face * -1;
        f.invuln = Math.max(f.invuln, 14);
        if (typeof FX !== "undefined") FX.dashPuff(f, false);
        this.abilityHit(f, opp, 7, 1.1, 14, false);
        break;
      case "frostbind":
        opp.freezeT = 108;
        opp.state = "hitstun";
        opp.anim = "hitL";
        opp.animFrame = 0;
        opp.flash = 0.4;
        if (typeof FX !== "undefined") FX.specialHit({ x: opp.x, y: opp.y + 1.1, col: "#a98bff", kind: "frost" }, opp);
        break;
      case "ward":
        f.shield = 30;
        if (typeof FX !== "undefined") FX.blockSpark(f, MOVES.jab, f.face);
        break;
      case "meteor":
        if (typeof GAME !== "undefined") { GAME.shake(6, 1.2); GAME.hitFlash(0.25); }
        this.abilityHit(f, opp, 8, 1.6, 18, false);
        this.abilityHit(f, opp, 8, 1.6, 18, false);
        break;
      case "overclock":
        opp.slowT = 144;
        if (typeof FX !== "undefined") FX.specialHit({ x: opp.x, y: opp.y + 1.1, col: "#7dffb0", kind: "gale" }, opp);
        break;
      /* ---- relic techniques: boss drops ---- */
      case "thunderclap":
        this.abilityHit(f, opp, 8, 0.8, 14, false);
        this.abilityHit(f, opp, 8, 1.0, 16, false);
        this.abilityHit(f, opp, 8, 1.8, 22, false);
        if (typeof GAME !== "undefined") { GAME.shake(6, 1.2); GAME.hitFlash(0.24); }
        break;
      case "solarjudge":
        this.abilityHit(f, opp, 26, 2.2, 26, true);
        if (typeof GAME !== "undefined") { GAME.shake(8, 1.5); GAME.hitFlash(0.45); }
        break;
      case "glaciertomb":
        this.abilityHit(f, opp, 14, 0.6, 18, false);
        opp.freezeT = 144;
        if (typeof GAME !== "undefined") { GAME.shake(5, 1); GAME.hitFlash(0.3); }
        break;
      case "voidrend":
        this.abilityHit(f, opp, 34, 3.2, 40, true);
        if (typeof GAME !== "undefined") { GAME.shake(10, 1.7); GAME.hitFlash(0.55); GAME.slowmo(0.3, 24); }
        break;
      default:
        break;
    }
    if (typeof GAME !== "undefined" && GAME.banner) GAME.banner(ab.name, "go", 700);
    return true;
  },

  abilityHit(f, o, dmg, kb, stun, launch) {
    if (!o || o.state === "down" || o.state === "ko" || o.invuln > 0) return;
    const d = dmg * (f.dmgMul || 1);
    o.hp = Math.max(0, o.hp - d);
    o.flash = 1;
    o.hitstop = 8;
    o.hitstun = stun;
    o.state = "hitstun";
    o.stateT = 0;
    o.anim = "hitH";
    o.animFrame = 0;
    o.vx = f.face * kb * 0.02;
    if (launch) {
      o.state = "juggle";
      o.anim = "juggle";
      o.vy = 0.2;
      o.grounded = false;
      o.y = Math.max(0.02, o.y);
    }
    if (typeof FX !== "undefined") FX.hit(f, o, MOVES.heavy);
    if (typeof GAME !== "undefined") {
      if (GAME.onDamage) GAME.onDamage(f, d);
      GAME.shake(5, 1);
      GAME.camKick(f.face, 1);
    }
    if (o.hp <= 0) this.applyKO(o, f.face);
  },

  spawnShot(f, m) {
    const spec = SPECIALS[f.char.special] || SPECIALS.bolt;
    this.shots.push({
      x: f.x + f.face * 0.55,
      y: f.y + 1.12,
      dir: f.face,
      owner: f,
      t: 0,
      life: 70,
      dmg: m.dmg * (f.char.power || 1) * (f.weapon ? f.weapon.dmg : 1) * (f.dmgMul || 1),
      col: spec.col,
      kind: spec.kind,
      speed: spec.speed,
      dead: false,
    });
    if (typeof FX !== "undefined") FX.muzzle(f, spec.col);
  },

  updateShots(opp1, opp2) {
    const S = this.shots;
    for (let i = S.length - 1; i >= 0; i--) {
      const s = S[i];
      s.t++;
      s.x += s.dir * s.speed;
      const target = s.owner === opp1 ? opp2 : opp1;
      const hit = Math.abs(target.x - s.x) < 0.62 && s.t > 3 && target.y < 1.6 && target.state !== "ko";
      if (hit) {
        if (typeof FX !== "undefined") FX.specialHit(s, target);
        if (target.invuln <= 0 && target.state !== "down") {
          const m = MOVES.special;
          target.hp = Math.max(0, target.hp - s.dmg);
          target.hitstun = m.hitstun;
          target.hitstop = m.stop;
          target.flash = 1;
          target.vx = s.dir * 0.09;
          target.state = "hitstun";
          target.stateT = 0;
          target.anim = "hitL";
          target.animFrame = 0;
          target.meter = Math.min(100, target.meter + 6);
          s.owner.meter = Math.min(100, s.owner.meter + 4);
          if (typeof GAME !== "undefined" && GAME.onDamage) GAME.onDamage(s.owner, s.dmg);
          if (typeof AUDIO !== "undefined") AUDIO.play("specialHit");
          if (typeof GAME !== "undefined") {
            GAME.shake(3.4, 1);
            GAME.hitFlash(0.25);
            if (GAME.camKick) GAME.camKick(s.dir, 1.1);
          }
          if (target.hp <= 0) this.applyKO(target, s.dir);
        }
        s.dead = true;
      }
      if (s.t > s.life || Math.abs(s.x) > ARENA_X + 1 || s.dead) S.splice(i, 1);
    }
  },

  startMove(f, id) {
    const m = MOVES[id];
    if (!m) return;
    if (m.air && f.grounded) return;
    if (m.super) {
      if (f.meter < 100) return;
      f.meter = 0;
      f.superT = 1;
      f.invuln = 22;
      if (typeof FX !== "undefined") FX.superStart(f);
      if (typeof GAME !== "undefined" && GAME.onSuper) GAME.onSuper(f);
    }
    f.state = "attack";
    f.stateT = 0;
    f.move = id;
    f.anim = m.anim;
    f.animFrame = 0;
    f.hitDone = false;
    f.cancelT = 0;
    f.v.glow = 1;
  },

  enterDown(f) {
    f.state = "down";
    f.stateT = 0;
    f.anim = "down";
    f.animFrame = 0;
    f.downT = 34;
    f.hitstun = 0;
    f.vx = 0;
    if (typeof FX !== "undefined") FX.dustBurst(f);
  },

  inRange(a, v, m) {
    if (v.state === "ko" || v.state === "down") return false;
    const d = Math.abs(v.x - a.x);
    const facingOk = (v.x - a.x) * a.face > -0.25;
    if (!facingOk) return false;
    const reach = m.range * (a.char.reach || 1) * (a.weapon ? a.weapon.reach : 1) * (m.low ? 1.02 : 1);
    if (d > reach) return false;
    if (m.low && v.y > 0.3) return false;
    if (!m.low && v.y > 1.5) return false;
    return true;
  },

  applyHit(a, v, m) {
    if (v.invuln > 0 || v.state === "down" || v.state === "ko") return;
    const blocking = v.state === "block" && v.grounded;
    a.combo++;
    a.comboT = 70;
    const dir = a.face;

    if (blocking) {
      const dmg = m.dmg * a.char.power * 0.13;
      v.hp = Math.max(0, v.hp - dmg);
      v.vx = dir * 0.055;
      v.meter = Math.min(100, v.meter + 4);
      a.meter = Math.min(100, a.meter + 2);
      v.hitstop = Math.round(m.stop * 0.5);
      a.hitstop = Math.round(m.stop * 0.55);
      a.combo = 0;
      if (typeof FX !== "undefined") FX.blockSpark(v, m, dir);
      if (typeof AUDIO !== "undefined") AUDIO.play("block");
      if (typeof GAME !== "undefined") GAME.shake(2.4, m.power * 0.5);
      if (v.hp <= 0) this.applyKO(v, dir);
      return;
    }

    let scaled = m.dmg * a.char.power * (a.weapon ? a.weapon.dmg : 1) * (a.dmgMul || 1) * Math.pow(0.86, Math.max(0, a.combo - 1));
    // AEGIS shield eats the incoming damage before it reaches the body
    if (v.shield > 0) {
      const absorbed = Math.min(v.shield, scaled);
      v.shield -= absorbed;
      scaled -= absorbed;
      if (typeof FX !== "undefined") FX.blockSpark(v, m, dir);
      if (scaled <= 0.01) {
        v.hitstop = 6;
        a.hitstop = 6;
        v.meter = Math.min(100, v.meter + 5);
        if (typeof GAME !== "undefined") GAME.shake(3.2, 0.5);
        return;
      }
    }
    scaled *= v.armor || 1;
    v.hp = Math.max(0, v.hp - scaled);
    if (a.leech) a.hp = Math.min(a.maxHp, a.hp + scaled * a.leech);
    if (typeof GAME !== "undefined" && GAME.onDamage) GAME.onDamage(a, scaled);
    v.hitstop = m.stop;
    a.hitstop = m.stop;
    v.hitstun = v.superArmor ? Math.round(m.hitstun * 0.45) : m.hitstun;
    v.flash = 1;
    v.vx = dir * m.kb * 0.021;
    if (!v.superArmor) {
      v.state = "hitstun";
      v.stateT = 0;
    }
    v.anim = m.power > 0.9 ? "hitH" : "hitL";
    v.animFrame = 0;
    v.move = null;
    if (m.launch) {
      v.state = "juggle";
      v.anim = "juggle";
      v.animFrame = 0;
      v.vy = 0.2;
      v.grounded = false;
      v.y = 0.02;
    }
    v.meter = Math.min(100, v.meter + 6 * (v.meterMul || 1));
    a.meter = Math.min(100, a.meter + m.meter * (a.meterMul || 1));
    if (typeof FX !== "undefined") FX.hit(a, v, m);
    if (typeof AUDIO !== "undefined") AUDIO.play(m.sfx);
    if (typeof GAME !== "undefined") {
      GAME.shake(m.power * 6.4, m.power);
      GAME.hitFlash(m.power * (m.super ? 0.9 : 0.3));
      GAME.camKick(dir, m.power);
      if (m.super) GAME.slowmo(0.32, 26);
    }
    // corner slam: heavy knockback into the rim bounces the body back
    if (Math.abs(v.x) > ARENA_X - 0.35 && m.power > 0.9) {
      v.vx = -Math.sign(v.x) * Math.abs(v.vx) * 0.7;
      v.vy = Math.max(v.vy, 0.09);
      v.grounded = false;
      if (typeof FX !== "undefined") FX.wallSlam(v);
      if (typeof GAME !== "undefined") GAME.shake(7, 1.1);
    }
    if (v.hp <= 0) this.applyKO(v, dir);
  },

  applyKO(v, dir) {
    v.state = "ko";
    v.koT = 0;
    v.anim = "down";
    v.animFrame = 0;
    v.vy = 0.16;
    v.vx = dir * 0.14;
    v.grounded = false;
    v.invuln = 999;
    if (typeof GAME !== "undefined") GAME.onKO(v);
    if (typeof FX !== "undefined") FX.koBurst(v);
  },

  /* ------------------------------- posing ------------------------------- */
  animate(f, dt) {
    const v = f.v;
    const anim = ANIM[f.anim] || ANIM.idle;
    let frame = f.animFrame;
    if (anim.loop && anim.dur < 900) frame = frame % anim.dur;
    else if (anim.loop) frame = frame % 240;
    sampleAnim(anim, frame, v.target);

    const t = v.target;
    if (f.state === "walk") {
      const s = Math.sin(f.walkPhase);
      const c = Math.cos(f.walkPhase);
      const dir = 1;
      t.lLx = STANCE.lLx + s * 26 * dir;
      t.lRx = STANCE.lRx - s * 26 * dir;
      t.kL = STANCE.kL + Math.max(0, -s * dir) * 34;
      t.kR = STANCE.kR + Math.max(0, s * dir) * 34;
      t.aLx = STANCE.aLx - s * 12;
      t.aRx = STANCE.aRx + s * 12;
      t.hy += Math.abs(c) * 0.022;
      t.s1 += 2 + Math.abs(s) * 2;
      t.c2 += s * 4;
    } else if (f.state === "idle" || f.state === "block" || f.state === "crouch") {
      addLife(t, performance.now() * 0.001 + f.side * 1.7, false, false);
    } else if (f.state === "hitstun" || f.state === "juggle") {
      t.hrz += Math.sin(f.tick * 0.7) * 1.5;
    } else if (f.state === "ko") {
      t.hrx = -86;
      t.hy = -0.66 + Math.max(0, 0.12 - f.koT * 0.01);
    }

    // pose smoothing: snappy in combat, soft in neutral
    const snap = f.state === "attack" ? 0.62 : f.state === "hitstun" ? 0.5 : f.state === "ko" ? 0.2 : 0.24;
    const k = 1 - Math.pow(1 - snap, Math.max(dt, 0.4) * 1.6);
    blendPose(v.pose, v.pose, t, clamp(k, 0, 1));

    // scarf follows the last positions of the shoulders
    const R = v.ribbon;
    const tr = f.trail;
    if (tr.length > 2) {
      const idx = [0, 3, 7, 11, 15, 19];
      const offs = [0, -0.03, -0.08, -0.15, -0.23, -0.32];
      for (let i = 0; i < R.length; i++) {
        const p = tr[Math.min(tr.length - 1, Math.max(0, tr.length - 1 - idx[i]))];
        R[i][0] = p[0];
        R[i][1] = p[1] + offs[i];
        R[i][2] = p[2] - 0.02 * i;
      }
    }
  },

  /* --------------------------------- AI --------------------------------- */
  aiInput(f, opp, level) {
    const ai = f.ai;
    const inp = {
      left: false, right: false, up: false, down: false,
      punch: false, kick: false, heavy: false, block: false,
      super: false, special: false, dash: false,
    };
    if (!ai) return inp;
    if (f.state === "ko" || f.state === "win") return inp;
    const P = aiProfile(ai.skill === undefined ? level : ai.skill);
    const dist = Math.abs(opp.x - f.x);
    const toward = opp.x > f.x ? 1 : -1;
    ai.think--;
    ai.hold--;

    // queued string: fire one button at a time so the chain system can see it
    if (ai.seq && ai.seq.length && f.state !== "attack") {
      const next = ai.seq.shift();
      if (dist > 1.3) {
        if (toward > 0) inp.right = true;
        else inp.left = true;
        return inp;
      }
      if (next === "jab") inp.punch = true;
      else if (next === "heavy") inp.heavy = true;
      else if (next === "kick") inp.kick = true;
      else if (next === "lowkick") { inp.down = true; inp.kick = true; }
      else if (next === "uppercut") { inp.down = true; inp.punch = true; }
      else if (next === "super") inp.super = true;
      ai.think = Math.max(ai.think, 1);
      return inp;
    }

    if (ai.think <= 0) {
      ai.think = Math.max(2, Math.round(P.think + Math.random() * 4));
      const r = Math.random();
      const oppThreat = opp.state === "attack" && !opp.hitDone && dist < 2.8;
      const oppRecovery = opp.state === "attack" && opp.hitDone && dist < 2.7 && opp.animFrame > 5;
      const oppAir = opp.y > 0.55;
      ai.attack = "";
      ai.block = false;

      if (oppThreat && r < P.block) {
        ai.block = true;
        ai.intent = 0;
      } else if (oppAir && dist < 2.35 && Math.random() < P.antiAir) {
        ai.attack = "uppercut";
        ai.intent = 0;
      } else if (oppRecovery && Math.random() < P.punish) {
        ai.attack = dist < 1.55 ? "heavy" : "kick";
        ai.intent = 1;
      } else if (opp.state === "down" || opp.state === "getup") {
        ai.intent = Math.random() < 0.6 ? 1 : 0;   // press the knockdown
        ai.hold = ai.intent === 0 ? 14 : 0;
      } else if (f.meter >= 100 && dist < 2.65 && r < P.super) {
        ai.attack = "super";
        ai.intent = 2;
      } else if (f.meter >= 35 && dist > 2.2 && dist < 5.9 && r < P.special) {
        ai.attack = "special";
        ai.intent = 0;
      } else if (dist > 2.45 && f.dashCd <= 0 && r < P.dash) {
        ai.attack = "dash";
        ai.intent = 1;
      } else if (dist > 1.28) {
        ai.intent = 1;
        if (dist < 2.25 && r < P.attack * 0.6) ai.attack = Math.random() < 0.55 ? "kick" : "heavy";
      } else if (r < P.attack) {
        const pick = Math.random();
        ai.attack = pick < 0.34 ? "jab" : pick < 0.56 ? "lowkick" : pick < 0.8 ? "heavy" : "kick";
        ai.intent = 0;
        // skilled fighters extend the string instead of resetting to neutral
        if (Math.random() < P.chain) {
          if (ai.attack === "jab") ai.seq = Math.random() < 0.45 ? ["jab", "heavy"] : Math.random() < 0.55 ? ["jab", "uppercut"] : ["heavy"];
          else if (ai.attack === "lowkick") ai.seq = ["heavy"];
          else ai.seq = ["uppercut"];
        }
      } else if (r > 1 - P.spacing) {
        ai.intent = -1;
      } else {
        ai.intent = Math.random() < 0.3 ? -1 : 0;
      }
      // read a held guard and break it low or heavy
      if (opp.state === "block" && dist < 1.6 && Math.random() < P.chain) {
        ai.attack = Math.random() < 0.5 ? "lowkick" : "heavy";
        ai.seq = null;
        ai.intent = 0;
      }
    }

    if (ai.hold > 0) return inp;
    if (ai.block) {
      inp.block = true;
      return inp;
    }
    if (ai.attack === "super") {
      inp.super = true;
      ai.attack = "";
      return inp;
    }
    if (ai.attack === "special") {
      inp.special = true;
      ai.attack = "";
      return inp;
    }
    if (ai.attack === "dash") {
      inp.dash = true;
      inp.down = false;
      if (toward > 0) inp.right = true;
      else inp.left = true;
      ai.attack = "";
      return inp;
    }
    if (!f.grounded) {
      if (dist < 1.8 && Math.random() < 0.3) inp.kick = true;
      else if (dist < 1.55 && Math.random() < 0.22) inp.punch = true;
    }
    if (dist > 1.02) {
      if (toward > 0) inp.right = true;
      else inp.left = true;
    } else if (ai.intent === -1) {
      if (toward > 0) inp.left = true;
      else inp.right = true;
    }
    if (ai.attack) {
      const a = ai.attack;
      ai.attack = "";
      if (dist < MOVES[a].range * 0.96) {
        if (a === "jab") inp.punch = true;
        else if (a === "kick") inp.kick = true;
        else if (a === "lowkick") { inp.down = true; inp.kick = true; }
        else if (a === "uppercut") { inp.down = true; inp.punch = true; }
        else inp.heavy = true;
      }
    }
    if (f.grounded && opp.y > 1.1 && Math.random() < 0.02) inp.up = true;
    // read a super and guard, the higher the skill the more often
    if (opp.superT > 0 && Math.random() < P.block * 0.7) {
      inp.block = true;
      inp.left = false;
      inp.right = false;
    }
    return inp;
  },

  neutralInput() {
    return {
      left: false, right: false, up: false, down: false,
      punch: false, kick: false, heavy: false, block: false,
      super: false, special: false, dash: false,
    };
  },
};

/* Four archetypes; story levels blend between them by chapter, rank and mode. */
const AI_LEVELS = [
  { think: 18, attack: 0.24, block: 0.16, super: 0.2, special: 0.06, dash: 0.08, antiAir: 0.05, punish: 0.08, chain: 0.08, spacing: 0.12, name: "ROOKIE" },
  { think: 11, attack: 0.48, block: 0.34, super: 0.45, special: 0.2, dash: 0.24, antiAir: 0.2, punish: 0.28, chain: 0.34, spacing: 0.32, name: "CHALLENGER" },
  { think: 7, attack: 0.7, block: 0.55, super: 0.8, special: 0.38, dash: 0.42, antiAir: 0.4, punish: 0.52, chain: 0.6, spacing: 0.5, name: "ELITE" },
  { think: 4, attack: 0.88, block: 0.72, super: 0.95, special: 0.52, dash: 0.56, antiAir: 0.62, punish: 0.76, chain: 0.84, spacing: 0.66, name: "MASTER" },
];

function aiProfile(skill) {
  const s = clamp(skill, 0, AI_LEVELS.length - 1);
  const lo = AI_LEVELS[Math.floor(s)];
  const hi = AI_LEVELS[Math.min(AI_LEVELS.length - 1, Math.ceil(s))];
  const t = s - Math.floor(s);
  const mix = (k) => lo[k] + (hi[k] - lo[k]) * t;
  return {
    think: mix("think"), attack: mix("attack"), block: mix("block"), super: mix("super"),
    special: mix("special"), dash: mix("dash"), antiAir: mix("antiAir"), punish: mix("punish"),
    chain: mix("chain"), spacing: mix("spacing"),
    name: t < 0.35 ? lo.name : hi.name,
  };
}
