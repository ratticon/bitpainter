// Bitpainter sound: a 1990s desk, synthesized live with the Web Audio API. The only sample files are
// the announcer's (audio/), heard when you click the logo.
// The boot sequence (AT power switch, PSU fan, HDD spin-up, POST beep, floppy check, IDE chatter),
// the Model M key and space bar, the IntelliMouse click, the hard disk write and the info/warning/error chimes
// were designed by ratticon; the floppy write and disk read are built from the same parts.
// Browsers only allow audio after a click or key press, so nothing plays before that.
'use strict';

const BP_SOUND = (() => {
    const log = (...a) => (typeof BP_LOG === 'function' ? BP_LOG(...a) : undefined);   // js/debug.js, if loaded
    let ctx = null, master = null;
    // Volume 0..1 scales the mix; 1 is the original level, and Ben's pick (0.8) is the default.
    const FULL = 0.6;
    // The mix: one gain per kind of sound, times the effect's own level. Set by ear.
    const LEVELS = { boot: 0.64, ambience: 1.69, voice: 0.75, mouse: 1, keys: 1, drives: 1, info: 0.65, alerts: 1.6 };
    // Sound starts OFF for a first visit; once you turn it on (or off) that choice sticks.
    let enabled = false, volume = 0.8, ambience = true;
    try {
        enabled = localStorage.getItem('bitpainter.sound') === '1';
        ambience = localStorage.getItem('bitpainter.ambience') !== '0';
        const v = parseFloat(localStorage.getItem('bitpainter.volume'));
        if (v >= 0 && v <= 1) volume = v;
    } catch (e) { /* ignore */ }
    let clickBuf = null, keyBuf = null, mouseBuf = null, spaceBuf = null;

    function audio() {
        if (!ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            ctx = new AC();
            master = ctx.createGain();
            master.gain.value = FULL * volume;
            master.connect(ctx.destination);
            clickBuf = createNoiseBuffer(ctx, 0.015, 'white');
            keyBuf = createNoiseBuffer(ctx, 0.04, 'white');
            mouseBuf = createNoiseBuffer(ctx, 0.025, 'white');
            spaceBuf = createNoiseBuffer(ctx, 0.065, 'white');
        }
        if (ctx.state === 'suspended') ctx.resume();
        return ctx;
    }

    function createNoiseBuffer(ctx, dur, type = 'white') {
        const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = buf.getChannelData(0);
        if (type === 'white') {
            for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        } else if (type === 'pink') {
            let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
            for (let i = 0; i < len; i++) {
                const w = Math.random() * 2 - 1;
                b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759;
                b2 = 0.96900 * b2 + w * 0.1538520; b3 = 0.86650 * b3 + w * 0.3104856;
                b4 = 0.55000 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.0168980;
                d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
            }
        } else {
            let last = 0;
            for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
        }
        return buf;
    }

    /** A short band-passed noise burst: the building block of every click, snap and tick. */
    function burst(dest, hz, q, peak, attack, decay, t, buf = clickBuf) {
        const s = ctx.createBufferSource(); s.buffer = buf;
        const bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
        bp.frequency.setValueAtTime(hz, t); bp.Q.value = q;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(peak, t + attack);
        g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
        s.connect(bp).connect(g).connect(dest);
        s.start(t);
    }

    /** A gain stage into the master, for effects that should sit quieter than the boot. */
    function bus(kind, level = 1) { const g = ctx.createGain(); g.gain.value = LEVELS[kind] * level; g.connect(master); return g; }

    /** A short pitched thump: an oscillator gliding down and dying away. */
    function sweep(dest, type, from, to, peak, t, len) {
        const o = ctx.createOscillator(); o.type = type;
        o.frequency.setValueAtTime(from, t);
        o.frequency.exponentialRampToValueAtTime(to, t + len * 0.85);
        const g = ctx.createGain();
        g.gain.setValueAtTime(peak, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + len);
        o.connect(g).connect(dest);
        o.start(t); o.stop(t + len + 0.002);
    }

    /** A PC-speaker style tone (square wave, slightly softened). */
    function beep(dest, hz, t, len, vol = 0.12, type = 'square') {
        const o = ctx.createOscillator(); o.type = type;
        o.frequency.setValueAtTime(hz, t);
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3600;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.004);
        g.gain.setValueAtTime(vol, t + Math.max(0.005, len - 0.01));
        g.gain.linearRampToValueAtTime(0.0001, t + len);
        o.connect(lp).connect(g).connect(dest);
        o.start(t); o.stop(t + len + 0.02);
    }

    function triggerDryHddTick(ctx, dest, clickBuf, tickPitch, velocity, t) {
        // Layer A (Actuator Snap): 3-6ms high-bandpassed noise burst
        burst(dest, Math.min(7800, tickPitch * 2.2), 3.2, 0.58 * velocity, 0.0008, 0.004, t);
        // Layer B (Woody-Metallic Cage Knock): dual bandpass-filtered noise impulses
        burst(dest, tickPitch, 5.0, 0.75 * velocity, 0.0012, 0.0093, t);
        burst(dest, Math.min(6200, tickPitch * 1.48), 6.0, 0.46 * velocity, 0.001, 0.0072, t);
        // Layer C (Subtle Drive-Bay Thump): 10ms damped triangle weight
        const thumpOsc = ctx.createOscillator();
        thumpOsc.type = 'triangle';
        thumpOsc.frequency.setValueAtTime(Math.max(140, tickPitch * 0.45), t);
        thumpOsc.frequency.exponentialRampToValueAtTime(Math.max(70, tickPitch * 0.22), t + 0.0095);
        const thumpG = ctx.createGain();
        thumpG.gain.setValueAtTime(0.15 * velocity, t);
        thumpG.gain.exponentialRampToValueAtTime(0.0001, t + 0.010);
        thumpOsc.connect(thumpG).connect(dest);
        thumpOsc.start(t);
        thumpOsc.stop(t + 0.011);
    }

    function triggerFloppyPulse(ctx, dest, clickBuf, crispHz, bodyHz, velocity, t) {
        burst(dest, crispHz, 2.6, 0.55 * velocity, 0.0006, 0.003, t);
        burst(dest, bodyHz, 3.8, 0.62 * velocity, 0.0008, 0.0047, t);
    }

    const PARAMS_BOOT = {
        biosPitch: 1000, biosDelay: 1.1, hddWhine: 55, hddTargetFreq: 3200,
        fanSurge: 75, chatterIntensity: 70, duration: 6,
    };

    function synthBoot(ctx, dest, p, t0 = ctx.currentTime) {
        const dur = p.duration;
        const fanAmt = p.fanSurge / 100, whineAmt = p.hddWhine / 100, chatterAmt = p.chatterIntensity / 100;
        const brownBuf = createNoiseBuffer(ctx, dur + 0.2, 'brown');

        // Stage 1 (0.00s & 0.045s): chunky AT mechanical power switch
        [0.0, 0.045].forEach((offset, idx) => {
            const st = t0 + offset;
            burst(dest, idx === 0 ? 520 : 680, 3.2, idx === 0 ? 0.85 : 0.95, 0.0015, 0.0125, st);
            burst(dest, idx === 0 ? 2200 : 2850, 2.0, idx === 0 ? 0.55 : 0.72, 0.0008, 0.0052, st);
        });

        // Stage 2: PSU & case fan surge, fading cleanly to 0
        const fanStart = t0 + 0.06, fanPeak = t0 + 0.85;
        const fanFadeStart = Math.max(fanPeak + 0.6, t0 + dur - 1.8), fanEnd = t0 + dur;
        const fanSrc = ctx.createBufferSource(); fanSrc.buffer = brownBuf;
        const fanLP = ctx.createBiquadFilter(); fanLP.type = 'lowpass';
        fanLP.frequency.setValueAtTime(160, fanStart);
        fanLP.frequency.exponentialRampToValueAtTime(520, fanPeak);
        fanLP.frequency.setValueAtTime(480, fanFadeStart);
        fanLP.frequency.exponentialRampToValueAtTime(220, fanEnd);
        fanLP.Q.value = 0.8;
        const fanG = ctx.createGain();
        fanG.gain.setValueAtTime(0.0001, fanStart);
        fanG.gain.linearRampToValueAtTime(0.55 * fanAmt, fanPeak);
        fanG.gain.setValueAtTime(0.48 * fanAmt, fanFadeStart);
        fanG.gain.linearRampToValueAtTime(0.0001, fanEnd);
        fanSrc.connect(fanLP).connect(fanG).connect(dest);
        fanSrc.start(fanStart); fanSrc.stop(fanEnd + 0.02);

        const motorOsc = ctx.createOscillator(); motorOsc.type = 'triangle';
        motorOsc.frequency.setValueAtTime(75, fanStart);
        motorOsc.frequency.exponentialRampToValueAtTime(125, fanPeak);
        motorOsc.frequency.setValueAtTime(120, fanFadeStart);
        motorOsc.frequency.exponentialRampToValueAtTime(95, fanEnd);
        const motorG = ctx.createGain();
        motorG.gain.setValueAtTime(0.0001, fanStart);
        motorG.gain.linearRampToValueAtTime(0.045 * fanAmt, fanPeak);
        motorG.gain.setValueAtTime(0.038 * fanAmt, fanFadeStart);
        motorG.gain.linearRampToValueAtTime(0.0001, fanEnd);
        motorOsc.connect(motorG).connect(dest);
        motorOsc.start(fanStart); motorOsc.stop(fanEnd + 0.02);

        // Stage 3: 90s ball-bearing HDD spindle spin-up (4 mechanical layers)
        if (whineAmt > 0.01) {
            const wStart = t0 + 0.10, wTau = 0.65;
            const wFadeStart = Math.max(wStart + 2.3, fanFadeStart), wFadeEnd = fanEnd;
            const targetFreq = p.hddTargetFreq || 3200;
            const spinBus = ctx.createGain();
            spinBus.gain.setValueAtTime(0.0001, wStart);
            spinBus.gain.linearRampToValueAtTime(whineAmt, wStart + 0.45);
            spinBus.gain.setValueAtTime(whineAmt, wFadeStart);
            spinBus.gain.linearRampToValueAtTime(0.0001, wFadeEnd);
            spinBus.connect(dest);

            // 3A: brushless motor commutation whirr
            const mSaw = ctx.createOscillator(); mSaw.type = 'sawtooth';
            mSaw.frequency.setValueAtTime(55, wStart); mSaw.frequency.setTargetAtTime(180, wStart, wTau);
            const mTri = ctx.createOscillator(); mTri.type = 'triangle';
            mTri.frequency.setValueAtTime(110, wStart); mTri.frequency.setTargetAtTime(360, wStart, wTau);
            const mBP = ctx.createBiquadFilter(); mBP.type = 'bandpass'; mBP.frequency.value = 280; mBP.Q.value = 1.8;
            const mGain = ctx.createGain(); mGain.gain.value = 0.11;
            mSaw.connect(mBP); mTri.connect(mBP); mBP.connect(mGain).connect(spinBus);
            mSaw.start(wStart); mTri.start(wStart); mSaw.stop(wFadeEnd + 0.02); mTri.stop(wFadeEnd + 0.02);

            // 3B: understated ball-bearing friction whine
            const bTri = ctx.createOscillator(); bTri.type = 'triangle';
            bTri.frequency.setValueAtTime(targetFreq * 0.14, wStart); bTri.frequency.setTargetAtTime(targetFreq, wStart, wTau);
            const bHarm = ctx.createOscillator(); bHarm.type = 'sine';
            bHarm.frequency.setValueAtTime(targetFreq * 0.28, wStart);
            bHarm.frequency.setTargetAtTime(Math.min(11000, targetFreq * 2.0), wStart, wTau);
            const bHarmG = ctx.createGain(); bHarmG.gain.value = 0.22;
            const bHP = ctx.createBiquadFilter(); bHP.type = 'highpass'; bHP.frequency.value = 800;
            const bGain = ctx.createGain(); bGain.gain.value = 0.032;
            bTri.connect(bHP); bHarm.connect(bHarmG).connect(bHP); bHP.connect(bGain).connect(spinBus);
            bTri.start(wStart); bHarm.start(wStart); bTri.stop(wFadeEnd + 0.02); bHarm.stop(wFadeEnd + 0.02);

            // 3C: platter air-shear hiss tracking the spin-up
            const shearSrc = ctx.createBufferSource(); shearSrc.buffer = createNoiseBuffer(ctx, dur + 0.1, 'white');
            const shearBP = ctx.createBiquadFilter(); shearBP.type = 'bandpass';
            shearBP.frequency.setValueAtTime(350, wStart); shearBP.frequency.setTargetAtTime(targetFreq * 1.05, wStart, wTau);
            shearBP.Q.value = 7.5;
            const shearG = ctx.createGain(); shearG.gain.value = 0.16;
            shearSrc.connect(shearBP).connect(shearG).connect(spinBus);
            shearSrc.start(wStart); shearSrc.stop(wFadeEnd + 0.02);

            // 3D: head unpark click when the platter reaches speed
            if (t0 + 2.05 < wFadeEnd - 0.15) triggerDryHddTick(ctx, dest, clickBuf, 1350, 0.35 * whineAmt, t0 + 2.05);
        }

        // Stage 4: BIOS POST beep
        const beepT = t0 + Math.min(p.biosDelay, dur - 0.5);
        beep(dest, p.biosPitch, beepT, 0.155, 0.18);

        // Stage 5: floppy POST check + dry IDE OS-load chatter
        if (chatterAmt > 0.01) {
            const caseLP = ctx.createBiquadFilter(); caseLP.type = 'lowpass'; caseLP.frequency.value = 3400; caseLP.Q.value = 0.8;
            caseLP.connect(dest);
            const floppyT = Math.max(t0 + 1.45, beepT + 0.35);
            if (floppyT < t0 + dur - 0.9) {
                for (let i = 0; i < 6; i++) triggerFloppyPulse(ctx, caseLP, clickBuf, 1850, 310, 0.52 * chatterAmt, floppyT + i * 0.015);
            }
            chatter(caseLP, Math.max(t0 + 1.85, floppyT + 0.28), Math.min(t0 + dur - 0.65, t0 + 4.9), chatterAmt);
        }
        return dur + 0.15;
    }

    /** Bursts of dry IDE head seeks between t and end. */
    function chatter(dest, t, end, amt) {
        const burstCounts = [7, 2, 11, 1, 8, 5, 12, 2, 6];
        const pauseDurs = [0.065, 0.11, 0.055, 0.14, 0.075, 0.095, 0.12, 0.06, 0.13];
        let b = Math.floor(Math.random() * burstCounts.length);
        while (t < end) {
            const count = burstCounts[b % burstCounts.length], baseFreq = 680 + ((b * 173) % 340);
            for (let i = 0; i < count && t < end; i++) {
                const pitch = Math.max(380, Math.min(1800, baseFreq + (Math.random() * 2 - 1) * 160));
                triggerDryHddTick(ctx, dest, clickBuf, pitch, (0.48 + Math.random() * 0.34) * amt, t);
                t += 0.018 + Math.random() * 0.014;
            }
            t += pauseDurs[b % pauseDurs.length];
            b++;
        }
    }

    // ---------------------------------------------------------------- the effects

    /** One half of a mouse click: a bright tick over a duller body. ps = pitch scale, gs = gain scale. */
    function mouseClick(t, ps, gs) {
        const dest = bus('mouse'), body = 0.65, pitch = 1500;
        burst(dest, pitch * ps, 3.0, 0.85 * gs, 0.0008, 0.0077, t, mouseBuf);
        burst(dest, 480 * ps, 3.5, 0.58 * body * gs, 0.0012, 0.0128, t, mouseBuf);
    }

    const fx = {
        /** A coin drops through the slot and the credit counts up. */
        coin(t0) {
            const b = bus('info', 1);
            [[3900, 0], [3300, 0.07], [4300, 0.12]].forEach(([hz, at]) => beep(b, hz, t0 + at, 0.035, 0.05, 'triangle'));
            beep(b, 660, t0 + 0.2, 0.06, 0.1); beep(b, 990, t0 + 0.26, 0.14, 0.1);
        },
        boot(t) { synthBoot(ctx, bus('boot'), PARAMS_BOOT, t); },

        /** 90s IntelliMouse button (ratticon): the press, and the lighter, higher release. The editor plays
         *  them on the real mouse down and mouse up, so a held button stays held. */
        clickDown(t) { mouseClick(t, 1.0, 1.0); },
        clickUp(t) { mouseClick(t, 1.18, 0.65); },
        click(t) { mouseClick(t, 1.0, 1.0); mouseClick(t + 0.055, 1.18, 0.65); },   // both at once

        /** IBM Model M buckling spring key: snap, spring ping, stabilizer rattle, case thock,
         *  upstroke clack (ratticon). A little random pitch so fast typing isn't a machine gun. */
        key(t) {
            const dest = bus('keys', 0.75), pm = 1 + (Math.random() - 0.5) * 0.08;
            const ping = 0.35, thock = 0.75, stab = 0.40;
            burst(dest, Math.min(9500, 4400 * pm), 2.4, 0.95, 0.0007, 0.0053, t, keyBuf);          // buckling snap
            [3100, 4350].forEach((f, i) =>                                                       // damped spring ping
                burst(dest, f * pm, 12, (i === 0 ? 0.16 : 0.11) * ping, 0.0012, 0.0248, t + 0.002, keyBuf));
            burst(dest, 2200 * pm, 4.2, 0.42 * stab, 0.0008, 0.0057, t + 0.0045, keyBuf);            // stabilizer rattle
            const tt = t + 0.008;                                                                // hollow case thock
            burst(dest, 950 * pm, 2.8, 0.78 * thock, 0.0015, 0.0225, tt, keyBuf);
            sweep(dest, 'triangle', 220 * pm, 110 * pm, 0.32 * thock, tt, 0.026);
            const up = t + 0.068;                                                                // upstroke release clack
            burst(dest, 1450 * pm, 2.6, 0.45, 0.001, 0.014, up, keyBuf);
            sweep(dest, 'triangle', 310 * pm, 160 * pm, 0.14, up, 0.014);
        },

        /** IBM Model M space bar: snap, hollow beam "thunk", desk thump, stabilizer wire rattle,
         *  and a heavy release (ratticon). */
        space(t0, pm = 1, press = 101) {
            const p = { barHollowness: 480 * pm, stabRattle: 91, bucklingSnap: 88, deskThump: 45, caseWarmth: 4300, pressDuration: press };
            const snapAmt = p.bucklingSnap / 100, stabAmt = p.stabRattle / 100, thumpAmt = p.deskThump / 100;
            const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
            lp.frequency.setValueAtTime(p.caseWarmth, t0); lp.Q.value = 0.7;
            lp.connect(bus('keys', 0.6));
            // buckling spring snap + damped steel ping
            burst(lp, (3850 + (Math.random() * 2 - 1) * 200) * pm, 2.6, 0.75 * snapAmt, 0.0008, 0.006, t0, spaceBuf);
            [2900, 4100].forEach((f, i) => burst(lp, f * pm, 11.5, (i === 0 ? 0.13 : 0.09) * snapAmt, 0.0012, 0.0238, t0 + 0.002, spaceBuf));
            // hollow beam cavity resonance (two modes) + desk thump
            const cavT = t0 + 0.003;
            burst(lp, p.barHollowness, 4.5, 0.95, 0.0025, 0.0455, cavT, spaceBuf);
            burst(lp, p.barHollowness * 1.85, 3.5, 0.62, 0.002, 0.034, cavT, spaceBuf);
            const thOsc = ctx.createOscillator(); thOsc.type = 'triangle';
            thOsc.frequency.setValueAtTime(135 * pm, cavT);
            thOsc.frequency.exponentialRampToValueAtTime(62 * pm, cavT + 0.038);
            const thG = ctx.createGain();
            thG.gain.setValueAtTime(0.0001, cavT);
            thG.gain.linearRampToValueAtTime(0.46 * thumpAmt, cavT + 0.003);
            thG.gain.exponentialRampToValueAtTime(0.0001, cavT + 0.046);
            thOsc.connect(thG).connect(lp); thOsc.start(cavT); thOsc.stop(cavT + 0.05);
            // stabilizer wire and insert rattle: three micro-taps
            for (const tap of [{ dt: 0.004, f: 2150, g: 0.56, d: 0.007 }, { dt: 0.0095, f: 2680, g: 0.44, d: 0.0065 }, { dt: 0.015, f: 1950, g: 0.34, d: 0.008 }]) {
                burst(lp, tap.f * pm, 4.2, tap.g * stabAmt, 0.0008, tap.d - 0.0008, t0 + tap.dt, spaceBuf);
            }
            // upstroke: heavy hollow release + two-tap wire settle
            const upT = t0 + p.pressDuration / 1000;
            burst(lp, p.barHollowness * 1.55, 3.8, 0.62, 0.0018, 0.0262, upT, spaceBuf);
            sweep(lp, 'triangle', 210 * pm, 115 * pm, 0.16 * Math.max(0.3, thumpAmt), upT, 0.022);
            burst(lp, 2450 * pm, 4.4, 0.42 * stabAmt, 0.0008, 0.0067, upT, spaceBuf);
            burst(lp, 2050 * pm, 4.4, 0.28 * stabAmt, 0.0008, 0.0067, upT + 0.007, spaceBuf);
        },

        /** Enter: the space bar's big stabilized key, a little lower and a little quicker. */
        enter(t0) { fx.space(t0, 0.84, 88); },

        /** Backspace: the same family of big key, pitched a little above space and Enter. */
        backspace(t0) { fx.space(t0, 1.16, 80); },

        /** Hard disk write (save): block chatter over a faint platter hum (ratticon). */
        hddWrite(t0) {
            const p = { startPitch: 780, pitchVariation: 30, duration: 1.6, chatterDensity: 70, caseWarmth: 3400, platterHum: 5 };
            const effDur = p.duration, varAmt = p.pitchVariation / 100, dens = p.chatterDensity / 100, humAmt = p.platterHum / 100;
            const caseLP = ctx.createBiquadFilter(); caseLP.type = 'lowpass';
            caseLP.frequency.setValueAtTime(p.caseWarmth, t0); caseLP.Q.value = 0.8;
            caseLP.connect(bus('drives', 1.4));

            const humOsc = ctx.createOscillator(); humOsc.type = 'sine'; humOsc.frequency.value = 90;
            const humOsc2 = ctx.createOscillator(); humOsc2.type = 'sine'; humOsc2.frequency.value = 180;
            const hum2G = ctx.createGain(); hum2G.gain.value = 0.35;
            const humG = ctx.createGain();
            humG.gain.setValueAtTime(0.0001, t0);
            humG.gain.linearRampToValueAtTime(0.042 * humAmt, t0 + 0.04);
            humG.gain.setValueAtTime(0.042 * humAmt, t0 + Math.max(0.06, effDur - 0.05));
            humG.gain.exponentialRampToValueAtTime(0.0001, t0 + effDur + 0.04);
            humOsc.connect(humG); humOsc2.connect(hum2G).connect(humG); humG.connect(caseLP);
            humOsc.start(t0); humOsc2.start(t0); humOsc.stop(t0 + effDur + 0.06); humOsc2.stop(t0 + effDur + 0.06);

            const minStep = 0.028 - dens * 0.012, stepSpan = 0.017 - dens * 0.007;
            const blockPlan = [9, 2, 12, 1, 6, 14, 2, 7, 1, 10];
            let cur = 0.005, tickIdx = 0, bIdx = 0;
            while (cur < effDur - 0.02) {
                const count = blockPlan[bIdx % blockPlan.length];
                const bOff = bIdx > 0 ? (Math.random() * 2 - 1) * varAmt * 0.32 : 0;   // the first burst keeps the start pitch
                for (let i = 0; i < count && cur < effDur - 0.015; i++) {
                    const pitch = tickIdx === 0 ? p.startPitch
                        : Math.max(260, Math.min(3200, p.startPitch * (1 + bOff + (Math.random() * 2 - 1) * varAmt * 0.22)));
                    const vel = tickIdx === 0 ? 0.92 : (0.55 + Math.random() * 0.37);
                    triggerDryHddTick(ctx, caseLP, clickBuf, pitch, vel, t0 + cur);
                    tickIdx++;
                    cur += count <= 2 ? (0.028 + Math.random() * 0.014) : (minStep + Math.random() * stepSpan);
                }
                cur += (0.055 + Math.random() * 0.105) * (1.2 - dens * 0.35);
                bIdx++;
            }
        },

        /** Floppy write (exports): head load clunk, stepper seeks, then the write buzz. */
        floppy(t) {
            const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3600; lp.connect(bus('drives', 1.8));
            burst(lp, 420, 2.5, 0.55, 0.0015, 0.02, t);                       // head load solenoid
            let s = t + 0.06;
            for (const steps of [5, 9, 3]) {                                 // track seeks: a step per ~12ms
                for (let i = 0; i < steps; i++, s += 0.012) triggerFloppyPulse(ctx, lp, clickBuf, 1850, 310, 0.45, s);
                s += 0.07;
            }
            // the motor-and-data buzz of a sector write
            const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(96, s);
            const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = 2;
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(0.06, s + 0.03);
            g.gain.setValueAtTime(0.06, s + 0.34); g.gain.linearRampToValueAtTime(0.0001, s + 0.4);
            o.connect(bp).connect(g).connect(lp); o.start(s); o.stop(s + 0.42);
            for (let i = 0; i < 3; i++) triggerFloppyPulse(ctx, lp, clickBuf, 1850, 310, 0.4, s + 0.42 + i * 0.012);
        },

        /** Hard disk read (open, load a demo): a short burst of seek chatter. */
        disk(t) {
            const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3400; lp.connect(bus('drives', 1.6));
            chatter(lp, t, t + 0.45, 0.8);
        },

        /** OS info chime: a soft FM major triad, rolled (ratticon). */
        info(t0) {
            const p = { basePitch: 660, chordSpread: 60, decay: 0.65, warmth: 2800 };
            const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
            lp.frequency.setValueAtTime(p.warmth, t0); lp.connect(bus('info', 0.45));
            const spread = (p.chordSpread / 100) * 0.055;
            [1.0, 1.25, 1.5].forEach((ratio, idx) => {
                const st = t0 + idx * spread;
                const osc = ctx.createOscillator(); osc.type = 'sine';
                osc.frequency.setValueAtTime(p.basePitch * ratio, st);
                const mod = ctx.createOscillator(); mod.type = 'sine';
                mod.frequency.setValueAtTime(p.basePitch * ratio * 2, st);
                const modG = ctx.createGain();
                modG.gain.setValueAtTime(p.basePitch * 0.22, st);
                modG.gain.exponentialRampToValueAtTime(0.01, st + p.decay * 0.6);
                mod.connect(modG).connect(osc.frequency);
                const g = ctx.createGain();
                g.gain.setValueAtTime(0.0001, st);
                g.gain.linearRampToValueAtTime(0.24 / (1 + idx * 0.15), st + 0.008);
                g.gain.exponentialRampToValueAtTime(0.0001, st + p.decay);
                osc.connect(g).connect(lp);
                osc.start(st); mod.start(st);
                osc.stop(st + p.decay + 0.03); mod.stop(st + p.decay + 0.03);
            });
        },

        /** OS warning alert: two rising notes, triangle with a square edge (ratticon). */
        warning(t0) {
            const p = { basePitch: 520, interval: 50, decay: 0.45, brightness: 3200 };
            const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
            lp.frequency.setValueAtTime(p.brightness, t0); lp.connect(bus('alerts', 0.4));
            const ratio2 = 1.15 + (p.interval / 100) * 0.35;
            [{ freq: p.basePitch, offset: 0.0, dur: 0.11 }, { freq: p.basePitch * ratio2, offset: 0.115, dur: p.decay }].forEach(note => {
                const st = t0 + note.offset;
                const osc1 = ctx.createOscillator(); osc1.type = 'triangle'; osc1.frequency.setValueAtTime(note.freq, st);
                const osc2 = ctx.createOscillator(); osc2.type = 'square'; osc2.frequency.setValueAtTime(note.freq * 2, st);
                const o2G = ctx.createGain(); o2G.gain.value = 0.12;
                const g = ctx.createGain();
                g.gain.setValueAtTime(0.0001, st);
                g.gain.linearRampToValueAtTime(0.32, st + 0.006);
                g.gain.exponentialRampToValueAtTime(0.0001, st + note.dur);
                osc1.connect(g); osc2.connect(o2G).connect(g); g.connect(lp);
                osc1.start(st); osc2.start(st);
                osc1.stop(st + note.dur + 0.02); osc2.stop(st + note.dur + 0.02);
            });
        },

        /** OS error chord: a dissonant low cluster with a punchy sub drop (ratticon). */
        error(t0) {
            const p = { basePitch: 210, dissonance: 55, decay: 0.55, punch: 70 };
            const diss = p.dissonance / 100, punchAmt = p.punch / 100, out = bus('alerts', 0.4);
            const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
            lp.frequency.setValueAtTime(1400 + punchAmt * 1800, t0);
            lp.frequency.exponentialRampToValueAtTime(420, t0 + p.decay);
            lp.connect(out);
            [1.0, 1.0 + 0.06 + diss * 0.12, 1.414].forEach((r, idx) => {
                const osc = ctx.createOscillator(); osc.type = idx === 0 ? 'sawtooth' : 'triangle';
                osc.frequency.setValueAtTime(p.basePitch * r, t0);
                osc.frequency.exponentialRampToValueAtTime(p.basePitch * r * 0.96, t0 + p.decay);
                const g = ctx.createGain();
                g.gain.setValueAtTime(0.0001, t0);
                g.gain.linearRampToValueAtTime(idx === 0 ? 0.28 : 0.18 * (0.4 + diss * 0.6), t0 + 0.006);
                g.gain.exponentialRampToValueAtTime(0.0001, t0 + p.decay);
                osc.connect(g).connect(lp);
                osc.start(t0); osc.stop(t0 + p.decay + 0.03);
            });
            const sub = ctx.createOscillator(); sub.type = 'sine';
            sub.frequency.setValueAtTime(p.basePitch * 0.75, t0);
            sub.frequency.exponentialRampToValueAtTime(55, t0 + 0.09);
            const sg = ctx.createGain();
            sg.gain.setValueAtTime(0.42 * punchAmt, t0);
            sg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
            sub.connect(sg).connect(out);
            sub.start(t0); sub.stop(t0 + 0.14);
        },
    };

    // ---------------------------------------------------------------- ambience
    // After the boot the machine keeps running, heard through the case: a soft fan, a faint
    // spindle, and now and then a muffled seek. It fades in as the boot's fan surge fades out.
    let amb = null, seekTimer = null;
    let fanListener = () => {};
    const fanSpin = on => fanListener(on);
    function startAmbience(t) {
        if (amb || !enabled || !ambience || !audio()) return;
        log('sound', 'ambience on');
        t = Math.max(t ?? ctx.currentTime, ctx.currentTime);
        const out = ctx.createGain();
        out.gain.setValueAtTime(0.0001, t);
        out.gain.linearRampToValueAtTime(LEVELS.ambience, t + 1.8);   // fan, spindle and seeks together
        out.connect(master);
        const caseLP = ctx.createBiquadFilter(); caseLP.type = 'lowpass'; caseLP.frequency.value = 1100; caseLP.Q.value = 0.7;
        caseLP.connect(out);
        // case fan: looped brown noise, low-passed, with a slow drift so it isn't a flat drone
        const fan = ctx.createBufferSource(); fan.buffer = createNoiseBuffer(ctx, 4, 'brown'); fan.loop = true;
        const fanLP = ctx.createBiquadFilter(); fanLP.type = 'lowpass'; fanLP.frequency.value = 320; fanLP.Q.value = 0.8;
        const fanG = ctx.createGain(); fanG.gain.value = 0.07;
        const drift = ctx.createOscillator(); drift.frequency.value = 0.13;
        const driftG = ctx.createGain(); driftG.gain.value = 0.012;
        drift.connect(driftG).connect(fanG.gain);
        fan.connect(fanLP).connect(fanG).connect(caseLP);
        // fan motor and spindle: two very faint tones
        const motor = ctx.createOscillator(); motor.type = 'triangle'; motor.frequency.value = 118;
        const motorG = ctx.createGain(); motorG.gain.value = 0.006;
        motor.connect(motorG).connect(caseLP);
        const spindle = ctx.createOscillator(); spindle.type = 'sine'; spindle.frequency.value = 180;
        const spindleG = ctx.createGain(); spindleG.gain.value = 0.004;
        spindle.connect(spindleG).connect(caseLP);
        [fan, drift, motor, spindle].forEach(n => n.start(t));
        amb = { out, caseLP, nodes: [fan, drift, motor, spindle] };
        fanSpin(true);
        scheduleSeek(4 + Math.random() * 6);
    }
    function scheduleSeek(sec) {
        clearTimeout(seekTimer);
        seekTimer = setTimeout(() => {
            if (!amb || document.hidden) { if (amb) scheduleSeek(5); return; }
            // a short, muffled burst of head seeks: the OS doing something in the background
            log('sound', 'disk seek');
            let t = ctx.currentTime + 0.02;
            const n = 2 + Math.floor(Math.random() * 7);
            for (let i = 0; i < n; i++) {
                triggerDryHddTick(ctx, amb.caseLP, clickBuf, 700 + Math.random() * 400, 0.25 + Math.random() * 0.2, t);
                t += 0.02 + Math.random() * 0.02;
            }
            scheduleSeek(6 + Math.random() * 18);
        }, sec * 1000);
    }
    function stopAmbience() {
        clearTimeout(seekTimer);
        if (amb) log('sound', 'ambience off');
        fanSpin(false);
        if (!amb) return;
        const a = amb, now = ctx.currentTime;
        amb = null;
        a.out.gain.cancelScheduledValues(now);
        a.out.gain.setValueAtTime(a.out.gain.value, now);
        a.out.gain.linearRampToValueAtTime(0.0001, now + 0.4);
        a.nodes.forEach(n => n.stop(now + 0.45));
    }
    // a hidden tab goes quiet (and stops using the CPU); coming back picks up where it was
    document.addEventListener('visibilitychange', () => {
        if (!ctx) return;
        log('sound', document.hidden ? 'suspend (tab hidden)' : 'resume');
        if (document.hidden) ctx.suspend(); else if (enabled) ctx.resume();
    });

    // The announcer: a random take on each click, never the same one twice running, and a new one cuts
    // off the last. Plain <audio> elements, because fetch() can't read files when index.html is opened from disk.
    const TAKES = [1, 2, 3, 4].map(n => `audio/announcer-${n}.mp3`);
    // When he says bit, pain and terr in each of them, in ms: the title lights up on those beats (js/sheen.js).
    const BEATS = [[160, 900, 1240], [140, 790, 1120], [110, 800, 1200], [140, 840, 1180]].map(([bit, pain, terr]) => ({ bit, pain, terr }));
    let voices = null, voice = null;
    const voiceLevel = () => Math.min(1, FULL * volume * LEVELS.voice);
    function loadVoices() {
        if (!voices) voices = TAKES.map(src => { const a = new Audio(src); a.preload = 'auto'; return a; });
        return voices;
    }
    function hushVoice() { if (voice) { voice.pause(); voice.currentTime = 0; } }

    let booted = false, last = {};
    function play(name) {
        if (!enabled || !fx[name]) return;
        if (!audio()) return;
        const now = ctx.currentTime;
        // don't stack the same effect on itself (held keys, double clicks)
        const gap = { click: 0.03, clickDown: 0.03, clickUp: 0.03, key: 0.025, space: 0.05, enter: 0.05, backspace: 0.05 }[name] ?? 0.12;
        if (last[name] && now - last[name] < gap) return;
        last[name] = now;
        fx[name](now + 0.005);
    }

    return {
        play,
        /** Fetches the announcer's takes ahead of the click, so the voice comes without a delay. */
        warmAnnouncer() { if (enabled) loadVoices(); },
        /** "BIT PAINTERR!" Returns false, and stays silent, when the sound is off. onStart gets the take's BEATS as the voice begins. */
        announce(onStart) {
            if (!enabled || volume === 0) return false;
            const others = loadVoices().filter(a => a !== voice);
            hushVoice();
            voice = others[Math.floor(Math.random() * others.length)];
            voice.volume = voiceLevel();
            const beats = BEATS[voices.indexOf(voice)];
            log('sound', 'announcer', voice.src);
            voice.play().then(() => { if (onStart) onStart(beats); }).catch(e => log('sound', 'announcer failed', String(e)));
            return true;
        },
        /** The power-on sequence, once per page load, at the first click or key press. */
        boot() {
            log('sound', 'boot');
            if (booted || !enabled) return;
            booted = true;
            play('boot');
            fanSpin(true);
            startAmbience(ctx.currentTime + PARAMS_BOOT.duration - 1.8);   // hand off as the boot fan fades
            // with ambience off, the fan winds down as the boot's fan surge fades
            setTimeout(() => { if (!amb) fanSpin(false); }, (PARAMS_BOOT.duration - 1.8) * 1000);
        },
        /** Tries to power on as the page loads. Browsers often hold audio until the first click or key
         *  press; then the boot simply waits for that, as before. Muted means silent, always. */
        bootOnLoad() {
            if (booted || !enabled || !audio()) return;
            const go = () => { if (ctx.state === 'running' && enabled) this.boot(); };
            go();
            if (!booted) ctx.resume().then(go).catch(() => {});
        },
        get booted() { return booted; },
        /** fn(true) when the case fan spins up, fn(false) when it winds down (for the header icon). */
        onFan(fn) { fanListener = fn; },
        get ambience() { return ambience; },
        set ambience(on) {
            ambience = on;
            try { localStorage.setItem('bitpainter.ambience', on ? '1' : '0'); } catch (e) { /* ignore */ }
            if (on && booted) startAmbience(); else if (!on) stopAmbience();
        },
        get volume() { return volume; },
        set volume(v) {
            volume = Math.max(0, Math.min(1, v));
            try { localStorage.setItem('bitpainter.volume', String(volume)); } catch (e) { /* ignore */ }
            if (master) master.gain.setTargetAtTime(FULL * volume, ctx.currentTime, 0.02);
            if (voice) voice.volume = voiceLevel();
        },
        get enabled() { return enabled; },
        set enabled(on) {
            enabled = on;
            try { localStorage.setItem('bitpainter.sound', on ? '1' : '0'); } catch (e) { /* ignore */ }
            if (!on) { hushVoice(); if (ctx) { stopAmbience(); ctx.suspend(); } return; }
            if (ctx) ctx.resume();
            if (!booted) this.boot();          // the first time you switch it on, the machine powers up
            else startAmbience();
        },
    };
})();
