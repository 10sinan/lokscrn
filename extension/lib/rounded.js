// Rounds the corners of a square picture; St only does that for backgrounds, which it loads in a blocking way.
import Cogl from 'gi://Cogl';
import GObject from 'gi://GObject';
import Shell from 'gi://Shell';

// Clutter draws the actor into a texture with 2 px to spare on the left and top, 1 px on the right and bottom.
const DECL = `
uniform float side;     // of the picture, px
`;
const SRC = `
float radius = side * 0.24;
vec2 from_middle = abs(cogl_tex_coord_in[0].st * (side + 3.0) - 2.0 - side / 2.0);
float outside = length(max(from_middle - (side / 2.0 - radius), 0.0)) - radius;
cogl_color_out *= 1.0 - smoothstep(-0.5, 0.5, outside);
`;

export const RoundedEffect = GObject.registerClass(
class LokscrnRoundedEffect extends Shell.GLSLEffect {
    constructor(side) {
        super();
        this.set_uniform_float(this.get_uniform_location('side'), 1, [side]);
    }

    vfunc_build_pipeline() {
        this.add_glsl_snippet(Cogl.SnippetHook.FRAGMENT, DECL, SRC, false);
    }
});
