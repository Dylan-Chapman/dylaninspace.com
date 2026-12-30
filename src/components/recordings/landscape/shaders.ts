/** The shaders that draw the landscape: its shape, and the light on it. */
import { LOOK } from "./look";
import { RISE_SECONDS, WHOLE_SLOPE } from "./rise";
import {
  COOL_BETWEEN,
  CREST_BESIDE,
  CREST_CONTRAST,
  DROP,
  EDGE_DIRECTIONS,
  EDGE_STRENGTH,
  FULLY_HEARD,
  HAZE_BETWEEN,
  HIGHS_LIFT,
  LEVELS_OFF,
  OVERHEAD_CURVE,
  QUIET_CURVE,
  RIM,
  RIM_CURVE,
  SHINE_FROM_ABOVE,
} from "./shading";
import {
  HEIGHT_CURVE,
  LEFT_OUT_LIGHT,
  LIGHT_AT_ENDS,
  SLOPES_ABOVE,
  SLOPES_BELOW,
  SOLID_ENDS,
} from "./surface";

export const POINTS_ACROSS = 401;
export const CORNERS_PER_PIECE = 6;
const PLAYING_LINE_NEARER = 0.0003;
const PLAYING_LINE_FADES_BY = 1.02;

/** A number as a shader writes it, always with a decimal point. */
const float = (value: number) => value.toFixed(5);

const SHAPE = `
vec2 soundIn(sampler2D grid, float columnTime, vec2 at) {
  float across = (at.y / columnTime + 0.5) / float(textureSize(grid, 0).x);
  return texture(grid, vec2(across, 1.0 - at.x)).rg;
}
// How loud it is at a frequency and time, and how loud it is around there.
vec2 soundAt(vec2 at) {
  return mix(soundIn(finer, columnSeconds.x, at),
    soundIn(coarser, columnSeconds.y, at), fading);
}
float endsAt(float frequency) {
  return smoothstep(0.0, ${float(SLOPES_BELOW)}, frequency)
    * smoothstep(1.0, ${float(SLOPES_ABOVE)}, frequency);
}
// Sounds rise from the ground at the front edge, and at the start of a whole
// recording.
float risenAt(float time) {
  float slope = ${float(WHOLE_SLOPE)} * span;
  float rise = mix(slope, ${float(RISE_SECONDS)}, running);
  return smoothstep(0.0, rise, edge - time)
    * mix(smoothstep(0.0, slope, time), 1.0, running);
}
vec3 spotAt(vec2 at) {
  float risen = risenAt(at.y) * endsAt(at.x);
  float height = pow(soundAt(at).r, ${float(HEIGHT_CURVE)}) * risen * size.y;
  return vec3((at.x * 2.0 - 1.0) * size.x, height,
    size.z * (1.0 - 2.0 * (edge - at.y) / span));
}`;

export const VERTEX = `#version 300 es
precision highp float;
uniform sampler2D finer, coarser;
uniform vec2 columnSeconds, pixels;
uniform mat4 camera;
uniform vec3 size;
uniform float seconds, edge, span, running, fading, playing, reach;
uniform float columnStep, firstColumn;
uniform highp int isPlayingLine;
out vec2 here; // the frequency and the time
out float fromLine;

${SHAPE}
vec4 placeOf(vec2 at) { return camera * vec4(spotAt(at), 1.0); }

void main() {
  fromLine = 0.0;
  if (isPlayingLine == 0) {
    float time = (firstColumn + float(gl_InstanceID + gl_VertexID % 2)) * columnStep;
    here = vec2(float(gl_VertexID / 2) / ${float(POINTS_ACROSS - 1)},
      clamp(time, max(0.0, edge - span), min(edge, seconds)));
    gl_Position = placeOf(here);
    return;
  }
  // Each piece of the line is two triangles between neighboring points.
  int corner = gl_VertexID % ${CORNERS_PER_PIECE};
  bool atEnd = corner == 1 || corner == 2 || corner == 4;
  float point = float(gl_VertexID / ${CORNERS_PER_PIECE} + (atEnd ? 1 : 0));
  float apart = 1.0 / ${float(POINTS_ACROSS - 1)};
  here = vec2(point * apart, playing);
  gl_Position = placeOf(here);
  vec4 next = placeOf(here + vec2(atEnd ? -apart : apart, 0.0));
  vec2 along = normalize((next.xy / next.w - gl_Position.xy / gl_Position.w) * pixels);
  if (atEnd) along = -along;
  fromLine = corner == 2 || corner == 4 || corner == 5 ? reach : -reach;
  gl_Position.xy += vec2(-along.y, along.x) * fromLine * 2.0 / pixels * gl_Position.w;
  // The line would otherwise break up where it goes over a crest.
  gl_Position.z -= ${float(PLAYING_LINE_NEARER)} * gl_Position.w;
}`;

export const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D finer, coarser;
uniform highp sampler2D depths;
uniform vec2 columnSeconds;
uniform vec2 frequencies; // the lowest and highest chosen
uniform vec3 size, bright, dim, quiet, shadow, haze, playingLine;
uniform vec3 lampWay, readerWay;
uniform float mostHaze;
uniform vec2 distances; // to the landscape's nearest and farthest corner
uniform float edge, span, running, fading, softness, outlineWidth, depthScale;
uniform highp int isPlayingLine;
in vec2 here;
in float fromLine;
out vec4 result;

${SHAPE}

// Frequencies the reader has left out are dim, fading over a short way at each end.
float chosenAt(float frequency) {
  return smoothstep(frequencies.x - 0.012, frequencies.x, frequency)
    * (1.0 - smoothstep(frequencies.y, frequencies.y + 0.012, frequency));
}
// While closed in, the landscape fades out toward its oldest sounds.
float reachAt(float time) {
  float age = (edge - time) / span;
  return mix(1.0, smoothstep(1.0, 0.55, age), running);
}
float lightAt(vec2 at) {
  return reachAt(at.y)
    * mix(${float(LEFT_OUT_LIGHT)}, 1.0, chosenAt(at.x));
}
// How much of what surrounds this pixel drops away behind it, and how much
// stands in front of it, each from 0 to 1. On a flat slope, however steep, the
// depths on opposite sides cancel out.
vec2 edgesAt() {
  ivec2 last = textureSize(depths, 0) - 1;
  ivec2 middle = ivec2(gl_FragCoord.xy);
  // A pixel only partly on a ridge would otherwise take the depth behind it.
  float depth = min(texelFetch(depths, middle, 0).r, gl_FragCoord.z);
  float toDistance = depthScale / (gl_FragCoord.w * gl_FragCoord.w);
  vec2 edges = vec2(0.0);
  for (int i = 0; i < ${EDGE_DIRECTIONS}; i++) {
    float turn = float(i) * ${float(Math.PI / EDGE_DIRECTIONS)};
    vec2 way = vec2(cos(turn), sin(turn)) * outlineWidth;
    ivec2 away = ivec2(round(i % 2 == 0 ? way : way * 0.5));
    float one = texelFetch(depths, clamp(middle + away, ivec2(0), last), 0).r;
    float other = texelFetch(depths, clamp(middle - away, ivec2(0), last), 0).r;
    float drop = (one + other - 2.0 * depth) * toDistance;
    edges += smoothstep(vec2(${float(DROP.faint)}), vec2(${float(DROP.full)}), vec2(drop, -drop));
  }
  return min(vec2(1.0), ${float(EDGE_STRENGTH)} * edges / ${float(EDGE_DIRECTIONS)});
}
float hazeAt(float away) {
  return smoothstep(${HAZE_BETWEEN.map(float).join(", ")}, away);
}
vec3 facingAt(vec2 at) {
  vec2 apart = vec2(1.0 / float(textureSize(finer, 0).y), columnSeconds.x);
  vec3 across = spotAt(at + vec2(apart.x, 0.0)) - spotAt(at - vec2(apart.x, 0.0));
  vec3 along = spotAt(at + vec2(0.0, apart.y)) - spotAt(at - vec2(0.0, apart.y));
  return normalize(cross(along, across));
}

void main() {
  float light = lightAt(here);
  if (isPlayingLine == 1) {
    // A hard-edged line this thin would flicker as it moves between pixels.
    float across = fromLine / softness;
    // While the view closes in, the landscape may not reach back as far as the
    // time being played.
    float age = (edge - here.y) / span;
    float within = 1.0 - smoothstep(1.0, ${float(PLAYING_LINE_FADES_BY)}, age);
    float alpha = 0.9 * light * within * exp(-0.5 * across * across);
    result = vec4(playingLine * alpha, alpha);
    return;
  }
  vec2 sound = soundAt(here);
  float ends = endsAt(here.x);
  float risen = risenAt(here.y) * ends;
  float heard = smoothstep(0.0, ${float(FULLY_HEARD)}, sound.r);
  float strength = heard
    * pow(sound.r, ${float(QUIET_CURVE)} * (1.0 - ${float(HIGHS_LIFT)} * here.x));
  // Compared with how loud it is around it, a quiet sound stands out as much as
  // a loud one does.
  float beside = min(1.0, sound.g * ${float(CREST_BESIDE.share)} + ${float(CREST_BESIDE.least)});
  float crest = 1.0 - exp(-${float(CREST_CONTRAST)} * max(0.0, sound.r - sound.g) / beside);
  float shown = risen * strength * (${float(LOOK.glow)} + ${float(LOOK.crests)} * crest);
  vec3 facing = facingAt(here);
  float shine = max(0.0, (dot(facing, lampWay) - lampWay.y) / (1.0 - lampWay.y));
  shine = mix(shine, ${float(SHINE_FROM_ABOVE)}, pow(readerWay.y, ${float(OVERHEAD_CURVE)}));
  float rim = pow(1.0 - max(0.0, dot(facing, readerWay)), ${float(RIM_CURVE)});
  shown += ${float(LOOK.lamp)} * (strength * shine + ${float(RIM)} * rim)
    + ${float(LOOK.ground)} * (1.0 - heard);
  vec2 edges = edgesAt();
  float body = (1.0 - exp(-${float(LEVELS_OFF)} * shown)) * (1.0 - ${float(LOOK.gap)} * edges.y);
  float outline = min(1.0, edges.x * ${float(LOOK.outline)} * strength * risen);
  float lit = mix(${float(LIGHT_AT_ENDS)}, 1.0, ends) * mix(body, 1.0, outline);
  float alpha = light * lit;
  float quietness = (1.0 - smoothstep(${COOL_BETWEEN.map(float).join(", ")}, sound.r)) * (1.0 - outline);
  // Dark parts are solid, so no star shows through them, except where the
  // landscape fades out.
  float solid = max(alpha, reachAt(here.y) * smoothstep(${SOLID_ENDS.map(float).join(", ")}, ends));
  vec3 tint = mix(mix(dim, bright, lit * lit), quiet, ${float(LOOK.coolness)} * quietness);
  vec3 seen = tint * alpha + shadow * (solid - alpha);
  float away = (1.0 / gl_FragCoord.w - distances.x) / (distances.y - distances.x);
  result = vec4(mix(seen, haze * solid, mostHaze * hazeAt(away)), solid);
}`;
