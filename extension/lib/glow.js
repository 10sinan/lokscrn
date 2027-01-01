// Light from the music: the main colour of the cover tints the whole blurred desktop. It spreads
// out of the island, over the colour before it; without music the plain picture spreads the same way.
//
// Each point keeps its brightness and takes the hue of the cover, so the clock and the island stay
// as readable as they are without it.
import Cogl from 'gi://Cogl';
import GdkPixbuf from 'gi://GdkPixbuf';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import GObject from 'gi://GObject';
import Shell from 'gi://Shell';
import St from 'gi://St';

import {mainColour} from './content.js';
import {easeInOut} from './motion.js';
import {coverIcon, Glide} from './parts.js';

const SPREAD_MS = 1100;
const LOAD_MS = 1500;       // a cover that takes longer to load than this is not waited for
const BETWEEN_MS = 800;     // some players stop for a moment on the way to the next song
const PROBE = 32;           // the cover is looked at in this size

const DECL = `
uniform vec2 area;      // actor size, px
uniform vec2 center;    // of the island, px
uniform float radius;   // px, how far the new colour has come
uniform float soft;     // px, width of its edge
uniform vec2 hue;       // of the old colour, and the way from there to the new one, 1 is all around
uniform vec2 strength;  // of the old and the new colour, 0: none
uniform vec2 light;     // px, how far the light around the island reaches to the side and down

const vec3 LUMINANCE = vec3(0.2126, 0.7152, 0.0722);

vec3 pure(float h) {
    return 0.2375 + 0.7125 * clamp(abs(fract(h + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);
}

// the hue h at the luminance Y, both in linear light
vec3 toned(float h, float Y) {
    vec3 c = pow(pure(h), vec3(2.2));
    c *= Y / dot(c, LUMINANCE);
    float top = max(c.r, max(c.g, c.b));
    return top > 1.0 ? Y + (c - Y) * (1.0 - Y) / (top - Y) : c;
}
`;
// In linear light, where the luminance that counts for contrast can be kept exactly. At the edge the hue
// turns from the old colour to the new one, as a mixture of the two would be grey in between; and no
// more colourful than those two, or the hues on the way would glare.
const SRC = `
vec2 px = cogl_tex_coord_in[0].st * area;
float there = 1.0 - smoothstep(radius - soft, radius, distance(px, center));
float much = mix(strength.x, strength.y, there);

vec3 plain = pow(cogl_color_out.rgb, vec3(2.2));
float Y = dot(plain, LUMINANCE);
vec3 tinted = toned(hue.x + hue.y * there, Y);
float chroma = mix(distance(toned(hue.x, Y), vec3(Y)), distance(toned(hue.x + hue.y, Y), vec3(Y)), there);
tinted = Y + (tinted - Y) * min(1.0, chroma / max(distance(tinted, vec3(Y)), 0.00001));
vec3 result = pow(mix(plain, tinted, 0.7 * much), vec3(1.0 / 2.2));

// a little light around the island, gone before it reaches the clock
vec3 color = pure(hue.x + hue.y * there);
float glow = 0.22 * much * (1.0 - smoothstep(0.0, 1.0, length((px - center) / light))) * cogl_color_out.a;
result = 1.0 - (1.0 - result) * (1.0 - color * glow);
// grain, or the soft edges would show as rings
result += (fract(sin(dot(px, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0 * step(0.001, much);
cogl_color_out.rgb = result;
`;

const TintEffect = GObject.registerClass(
class LokscrnTintEffect extends Shell.GLSLEffect {
    vfunc_build_pipeline() {
        this.add_glsl_snippet(Cogl.SnippetHook.FRAGMENT, DECL, SRC, false);
    }

    setUniform(name, ...values) {
        this.set_uniform_float(this.get_uniform_location(name), values.length, values);
        this.queue_repaint();
    }
});

const NONE = {hue: 0, strength: 0};
const same = (a, b) => a.strength === b.strength && (!a.strength || a.hue === b.hue);

export class Glow {
    /**
     * `picture` is the actor to tint, `area` its size; `center`, `reach` and `soft` as for the blur that
     * spreads. `host` is an actor that is on screen all the time. `when` says what to do with a new colour:
     * 'move', 'now' (nobody would see it move) or 'later' (the screen is still locking: ready() will tell).
     */
    constructor({picture, area, center, reach, soft, light, host, speed, when}) {
        this._picture = picture;
        this._uniforms = {area: [area.width, area.height], center: [center.x, center.y], soft: [soft], light: [light.x, light.y]};
        this._reach = reach;
        this._host = host;
        this._when = when;
        this._glide = new Glide(host, speed);
        this._under = NONE;             // the colour on the picture
        this._over = null;              // the one that is spreading over it
        this._next = null;              // the one that waits, only the latest
        this._radius = 0;
        this._url = '';
        this._atOnce = 0;               // until then the first colour is not to spread
        this._betweenId = this._lateId = 0;
    }

    /** Everything runs through here: whatever goes wrong only takes the light away. */
    _try(work) {
        if (this._off)
            return;
        try {
            work();
        } catch (e) {
            logError(e, '[lokscrn] no light from the music');
            this.stop();
            try {
                if (this._effect)
                    this._picture.remove_effect(this._effect);
            } catch (again) {
                logError(again, '[lokscrn]');
            }
        }
    }

    _after(ms, work) {
        return GLib.timeout_add(GLib.PRIORITY_DEFAULT, ms, () => {
            this._try(work);
            return GLib.SOURCE_REMOVE;
        });
    }

    /** `music` and `between` as in status.js. */
    follow(music, between) {
        this._try(() => {
            if (!music && between) {
                this._betweenId ||= this._after(BETWEEN_MS, () => {
                    this._betweenId = 0;
                    this._load('');
                });
                return;
            }
            this._clearBetween();
            this._load(music?.cover || '');
        });
    }

    _clearBetween() {
        if (this._betweenId)
            GLib.source_remove(this._betweenId);
        this._betweenId = 0;
    }

    // ---- the colour of a cover ----

    _load(url) {
        if (url === this._url)
            return;
        this._url = url;
        this._dropProbe();
        if (!url) {
            this._want(null);
            return;
        }
        this._lateId = this._after(LOAD_MS, () => {
            this._lateId = 0;
            this._want(null);       // the probe stays: it may still come
        });
        // St loads the cover without holding up the shell; it has to be on the stage for that, not to be seen
        const probe = this._probe = new St.Icon({gicon: coverIcon(url), icon_size: PROBE, opacity: 0});
        const look = () => this._try(() => {
            const picture = probe.get_first_child();
            if (this._probe !== probe || !picture)
                return;
            if (picture.content)
                this._read(probe, picture.content);
            else
                picture.connectObject('notify::content', look, probe);
        });
        probe.connect('child-added', look);
        this._host.add_child(probe);
        look();
    }

    /** Shrunk and packed by the graphics card and another thread; only a tiny PNG is left to look at here. */
    _read(probe, content) {
        if (probe.reading)
            return;
        probe.reading = true;
        const out = Gio.MemoryOutputStream.new_resizable();
        Shell.Screenshot.composite_to_stream(content.get_texture(), 0, 0, -1, -1, 1, null, 0, 0, 1, out, (_o, result) => {
            this._try(() => {
                Shell.Screenshot.composite_to_stream_finish(result);
                out.close(null);
                if (this._probe !== probe)
                    return;
                const pix = GdkPixbuf.Pixbuf.new_from_stream(Gio.MemoryInputStream.new_from_bytes(out.steal_as_bytes()), null);
                const hue = mainColour(pix.get_pixels(), pix.width, pix.height, pix.rowstride, pix.n_channels);
                this._dropProbe();
                this._want(hue);
            });
        });
    }

    _dropProbe() {
        if (this._lateId)
            GLib.source_remove(this._lateId);
        this._lateId = 0;
        this._probe?.destroy();
        this._probe = null;
    }

    // ---- showing it ----

    /** `hue` 0..1, or null for none. */
    _want(hue) {
        const target = hue === null ? NONE : {hue, strength: 1}, when = this._when();
        if (when === 'later') {
            this._next = target;
        } else if (when === 'now' || GLib.get_monotonic_time() < this._atOnce) {
            this._set(target);
        } else if (this._glide.running) {
            this._next = same(target, this._over) ? null : target;
        } else {
            this._spread(target);
        }
    }

    _set(target) {
        this._glide.stop();
        this._under = target;
        this._over = this._next = null;
        this._radius = 0;
        this._atOnce = 0;
        this._draw();
    }

    _spread(target) {
        if (same(target, this._under))
            return;
        this._over = target;
        this._glide.run(SPREAD_MS, p => this._try(() => {
            if (p < 1) {
                this._radius = easeInOut(p) * this._reach;
                this._draw();
                return;
            }
            const next = this._next;
            this._set(this._over);
            if (next)
                this._spread(next);
        }));
    }

    _draw() {
        const under = this._under, over = this._over ?? under;
        if (!under.strength && !over.strength) {
            if (this._effect)
                this._picture.remove_effect(this._effect);     // without music nothing is changed
            this._effect = null;
            return;
        }
        if (!this._effect) {
            this._effect = new TintEffect();
            this._picture.add_effect(this._effect);
            for (const [name, values] of Object.entries(this._uniforms))
                this._effect.setUniform(name, ...values);
        }
        // one without colour takes the other's hue: then only the strength changes
        const from = under.strength ? under.hue : over.hue, to = over.strength ? over.hue : under.hue;
        this._effect.setUniform('hue', from, (to - from + 1.5) % 1 - 0.5);     // the short way round
        this._effect.setUniform('strength', under.strength, over.strength);
        this._effect.setUniform('radius', this._radius);
    }

    // ---- the scene's moments ----

    /** The screen has finished locking: what came meanwhile spreads now. */
    ready() {
        this._try(() => {
            const next = this._next;
            this._next = null;
            if (next)
                this._want(next.strength ? next.hue : null);
        });
    }

    /**
     * Locked without an animation: the first colour is simply there, even if it takes a moment. The
     * players of a new lock screen are not known at once.
     */
    appear() {
        this._try(() => {
            this._atOnce = GLib.get_monotonic_time() + LOAD_MS * 1000;
            if (this._next)
                this._set(this._next);
        });
    }

    /** What moves or waits jumps to its end. */
    finish() {
        this._try(() => {
            const next = this._when() === 'later' ? null : this._next;
            if (next)
                this._next = null;      // or finishing would set it moving
            this._glide.finish();
            if (next)
                this._set(next);
        });
    }

    /** The picture stays as it is from now on. */
    freeze() {
        this.finish();
        this.stop();
    }

    /** Let go of everything, without touching actors: they may be gone already. */
    stop() {
        this._off = true;
        this._glide.stop();
        this._clearBetween();
        if (this._lateId)
            GLib.source_remove(this._lateId);
        this._lateId = 0;
        this._probe = this._next = null;
    }
}
