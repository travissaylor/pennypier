/** How shadows are looked up: by the graphics chip, by hand, or not at all. */
export type Shade = 'chip' | 'hand' | 'none';
/** What the two ways of asking said, for bug reports: three answers each, and 101 is right. */
export const heard: Record<string, string> = {};

/**
 * Some graphics chips and drivers say they can compare a depth picture and then answer that everything is in the shade, which turns a sunny pier grey.
 * So before anything is drawn, a board is put over half of a tiny scene and three points are asked about: above the board, under it, and beside it.
 */
function ask(gl: WebGL2RenderingContext, chip: boolean): boolean {
  const S = 64, made = (type: number, src: string): WebGLShader => { const s = gl.createShader(type)!; gl.shaderSource(s, `#version 300 es\nprecision highp float; ${src}`); gl.compileShader(s); return s; };
  const program = (v: string, f: string): WebGLProgram => { const p = gl.createProgram()!; gl.attachShader(p, made(gl.VERTEX_SHADER, v)); gl.attachShader(p, made(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); return p; };
  const picture = (inner: number, format: number, type: number, filter: number): WebGLTexture => { const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, inner, S, S); void format; void type; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter); return t; };
  const depth = picture(gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, chip ? gl.LINEAR : gl.NEAREST); if (chip) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); }
  const tint = picture(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST), out = picture(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST), a = gl.createFramebuffer(), b = gl.createFramebuffer(); gl.viewport(0, 0, S, S);
  gl.bindFramebuffer(gl.FRAMEBUFFER, a); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tint, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  // A board half way down, over the left half.
  const corner = 'vec2 c=vec2(float(gl_VertexID&1),float(gl_VertexID>>1));'; gl.useProgram(program(`void main(){ ${corner} gl_Position=vec4(c.x-1.,c.y*2.-1.,0.,1.); }`, 'out vec4 o; void main(){ o=vec4(1.); }')); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, out, 0); gl.disable(gl.DEPTH_TEST); const look = chip ? 'texture(t,vec3(x,.5,z))' : 'step(z,texelFetch(t,ivec2(x*64.,32),0).r)';
  const p = program(`void main(){ ${corner} gl_Position=vec4(c*2.-1.,0.,1.); }`, `uniform highp ${chip ? 'sampler2DShadow' : 'sampler2D'} t; out vec4 o; float at(float x,float z){ return ${look}; } void main(){ o=vec4(at(.25,.3),at(.25,.7),at(.75,.7),1.); }`); gl.useProgram(p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, depth); gl.uniform1i(gl.getUniformLocation(p, 't'), 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  const q = new Uint8Array(4); gl.readPixels(8, 8, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, q); heard[chip ? 'chip' : 'hand'] = [q[0], q[1], q[2]].map((v) => (v > 200 ? 1 : v < 50 ? 0 : 'x')).join(''); return q[0] > 200 && q[1] < 50 && q[2] > 200;
}
function probe(): Shade {
  if (typeof document === 'undefined') return 'chip'; try { const gl = document.createElement('canvas').getContext('webgl2', { antialias: false }); if (!gl) return 'chip'; const kind: Shade = ask(gl, true) && !/[?&]shade=hand/.test(location.search) ? 'chip' : ask(gl, false) ? 'hand' : 'none'; gl.getExtension('WEBGL_lose_context')?.loseContext(); return kind; } catch { return 'chip'; }
}
export const SHADE: Shade = probe();
