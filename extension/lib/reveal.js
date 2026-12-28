// Shows an actor only inside a soft-edged circle: the blur spreading out of the island.
import Cogl from 'gi://Cogl';
import GObject from 'gi://GObject';
import Shell from 'gi://Shell';

const DECL = `
uniform vec2 area;      // actor size, px
uniform vec2 center;    // px
uniform float radius;   // px, fully transparent from here on
uniform float soft;     // px, width of the soft edge
`;
const SRC = `
float d = distance(cogl_tex_coord_in[0].st * area, center);
cogl_color_out *= 1.0 - smoothstep(radius - soft, radius, d);
`;

export const RevealEffect = GObject.registerClass(
class LokscrnRevealEffect extends Shell.GLSLEffect {
    vfunc_build_pipeline() {
        this.add_glsl_snippet(Cogl.SnippetHook.FRAGMENT, DECL, SRC, false);
    }

    setUniform(name, ...values) {
        this.set_uniform_float(this.get_uniform_location(name), values.length, values);
        this.queue_repaint();
    }
});
