// What every effect shares, drawn or worked out per pixel: the grid it sits on, how light turns into colour, how thin
// light breaks up into single pixels, and the steps of its glow. After PixelFX: white heat, the full colour, a deeper
// neighbour of it, and almost nothing in between.
export const TONE = /* glsl */ `
  const float PX = .088;
  vec3 hue(vec3 c) { return max(c, 0.)/max(max(c.r, c.g), max(c.b, .001)); }
  /** the shadow side of a colour, warmer or colder than itself */
  vec3 shade(vec3 h) {
    float lo = min(h.r, min(h.g, h.b));
    vec3 f = max(h-lo*.8, 0.)/(1.-lo*.8);
    if (lo>.75) return vec3(.05, .07, .2);
    if (h.r>=h.b && h.r>=h.g*.98) return vec3(.42*f.r, .17*f.g*f.g, .12*f.b+.02);
    if (h.g>h.b) return vec3(.03+.05*f.r, .24*f.g, .1+.2*f.b);
    return vec3(.2*f.r, .13*f.g*f.g, .45*f.b);
  }
  /** v 0 to 1: from the shadow side D over the colour to white heat */
  vec3 heat(float v, vec3 c, vec3 D) {
    // a dark stuff stays dark: earth, bark, ink
    float m = pow(min(1., max(c.r, max(c.g, c.b))+.02), 1.25);
    vec3 h = hue(c);
    vec3 S = pow(h, vec3(1.45))*.92;
    vec3 L = pow(h, vec3(.7))*1.06;
    vec3 P = pow(h, vec3(.4))*1.12;
    return m*(v<.17 ? mix(D*.15, D*.55, v/.17)
      : v<.31 ? mix(D*.55, D*1.1, (v-.17)/.14)
      : v<.47 ? mix(D*1.1, mix(D, S, .55), (v-.31)/.16)
      : v<.63 ? mix(mix(D, S, .55), S, (v-.47)/.16)
      : v<.78 ? mix(S, L, (v-.63)/.15)
      : v<.91 ? mix(L, P, (v-.78)/.13)
      : mix(P, vec3(1.3, 1.28, 1.26), min(1., (v-.91)/.09)));
  }
  /** the light it throws round itself: gold and white dazzle sooner than red or blue. Earth and dust throw none */
  vec3 shine(vec3 c) {
    vec3 h = pow(hue(c), vec3(1.15));
    return h*min(1., .62/(dot(h, vec3(.3, .59, .11))+.12))*smoothstep(.45, .85, max(c.r, max(c.g, c.b)));
  }
  /** stone, bone, wood and smoke: lit by the effect, not made of it. An earthy colour is the thing's own */
  vec3 body(float v, vec3 c) {
    float m = max(c.r, max(c.g, c.b));
    vec3 h = hue(c);
    return pow(v, 1.7)*mix(h*1.05+.03, vec3(.72, .68, .76)*(.8+h*.35), smoothstep(.62, .85, m));
  }
  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx)*.1031);
    q += dot(q, q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f*f*(3.-2.*f);
    return mix(mix(hash(i), hash(i+vec2(1, 0)), f.x), mix(hash(i+vec2(0, 1)), hash(i+1.), f.x), f.y);
  }
  float fbm(vec2 p) {
    return noise(p)*.54+noise(p*2.1+7.3)*.29+noise(p*4.3+3.1)*.17;
  }
  /** 4 by 4 pattern, 0 to 1: p in whole pixels */
  float weave(vec2 p) {
    vec2 a = mod(p, 4.);
    vec2 b = mod(a, 2.), c = floor(a*.5);
    float f = mod(b.x*2.+b.y*3., 4.)*4.+mod(c.x*2.+c.y*3., 4.);
    return (f+.5)/16.;
  }
  /** light falling off from r 0 to 1, in n steps whose borders are broken by the pattern */
  float fall(float r, float n, float w) {
    float k = max(0., 1.-r);
    return min(1., floor(k*k*n+.35+w*.3)/n);
  }
`;
