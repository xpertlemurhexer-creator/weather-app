import{$ as e,A as t,B as n,C as r,D as i,E as a,F as o,I as s,L as c,N as l,O as u,P as d,Q as f,R as p,T as m,X as h,Z as g,a as _,b as v,c as y,ct as b,d as x,dt as S,ft as C,ht as w,j as T,l as E,mt as ee,ot as te,p as ne,pt as D,st as re,t as ie}from"./om-protocol.mjs";var O=(e,t,n,r=`gpu`)=>{let i=(t,n)=>{let i=e.createShader(t);if(!i)throw Error(`${r}: could not create shader`);if(e.shaderSource(i,n),e.compileShader(i),!e.getShaderParameter(i,e.COMPILE_STATUS)){let t=e.getShaderInfoLog(i);throw e.deleteShader(i),Error(`${r}: shader compile failed: ${t}\n${n}`)}return i},a=e.createProgram();if(!a)throw Error(`${r}: could not create program`);if(e.attachShader(a,i(e.VERTEX_SHADER,t)),e.attachShader(a,i(e.FRAGMENT_SHADER,n)),e.linkProgram(a),!e.getProgramParameter(a,e.LINK_STATUS)){let t=e.getProgramInfoLog(a);throw e.deleteProgram(a),Error(`${r}: program link failed: ${t}`)}let o=new Map,s=e.getProgramParameter(a,e.ACTIVE_UNIFORMS);for(let t=0;t<s;t++){let n=e.getActiveUniform(a,t);if(!n)continue;let r=e.getUniformLocation(a,n.name);r&&o.set(n.name.replace(/\[0\]$/,``),r)}return{program:a,uniforms:o}},k=`#version 300 es
out vec2 v_uv;
void main() {
	vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
	v_uv = p;
	gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
`,A=(e,t,n)=>{e.uniformMatrix4fv(t(`u_projection_matrix`),!1,n.mainMatrix),e.uniformMatrix4fv(t(`u_projection_fallback_matrix`),!1,n.fallbackMatrix),e.uniform4f(t(`u_projection_tile_mercator_coords`),...n.tileMercatorCoords),e.uniform4f(t(`u_projection_clipping_plane`),...n.clippingPlane),e.uniform1f(t(`u_projection_transition`),n.projectionTransition)},j=(e,t)=>`${e.variantName}${t?`|elev`:``}`,ae=2048,oe=64,se=128,ce=512,le=`#version 300 es
precision highp float;
in vec2 a_uv;
// Tile rectangle in the elevation map's clip space: (x0, y0, x1, y1).
uniform vec4 u_tileClip;
out vec2 v_local;
void main() {
	v_local = a_uv * 8192.0;
	gl_Position = vec4(mix(u_tileClip.xy, u_tileClip.zw, a_uv), 0.0, 1.0);
}
`,ue=`#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 v_local;
uniform sampler2D u_terrain;
uniform float u_terrain_dim;
uniform mat4 u_terrain_matrix;
uniform vec4 u_terrain_unpack;
uniform float u_terrain_exaggeration;
out float outElevation;

float ele(ivec2 pos) {
	vec4 rgb = (texelFetch(u_terrain, pos, 0) * 255.0) * u_terrain_unpack;
	return rgb.r + rgb.g + rgb.b - u_terrain_unpack.a;
}

void main() {
	vec2 coord = (u_terrain_matrix * vec4(v_local, 0.0, 1.0)).xy * u_terrain_dim + 1.0;
	vec2 f = fract(coord);
	ivec2 c = ivec2(floor(coord));
	ivec2 hi = textureSize(u_terrain, 0) - 1;
	float tl = ele(clamp(c, ivec2(0), hi));
	float tr = ele(clamp(c + ivec2(1, 0), ivec2(0), hi));
	float bl = ele(clamp(c + ivec2(0, 1), ivec2(0), hi));
	float br = ele(clamp(c + ivec2(1, 1), ivec2(0), hi));
	outElevation = mix(mix(tl, tr, f.x), mix(bl, br, f.x), f.y) * u_terrain_exaggeration;
}
`,de=class{gl;supported;program;vao=null;quadBuffer=null;texture=null;fbo=null;width=0;height=0;current;key=``;constructor(e){this.gl=e,this.supported=e.getExtension(`EXT_color_buffer_float`)!==null}update(e){if(!this.supported)return;let t=this.gl,n=e.tileManager.getRenderableTiles();if(n.length===0)return;let r=[],i=0,a=[];for(let t of n){let{z:n,x:o,y:s}=t.tileID.canonical,c=t.tileID.wrap,l=2**n,u=e.getTerrainData(t.tileID);r.push({x0:o/l+c,y0:s/l,x1:(o+1)/l+c,y1:(s+1)/l,data:u}),i=Math.max(i,n),a.push(`${n}/${o}/${s}/${c}:${u.tile?.tileID.key??`-`}:${u.u_terrain_exaggeration}`)}let o=a.join(`,`);if(this.current&&o===this.key)return this.current;let s=1/0,c=1/0,l=-1/0,u=-1/0;for(let e of r)s=Math.min(s,e.x0),c=Math.min(c,e.y0),l=Math.max(l,e.x1),u=Math.max(u,e.y1);let d=512*2**i,f=Math.ceil((l-s)*d),p=Math.ceil((u-c)*d),m=Math.min(1,ae/Math.max(f,p));f=Math.max(1,Math.round(f*m)),p=Math.max(1,Math.round(p*m));let h=Math.max(l-s,u-c)*2**i,g=Math.min(ce,Math.max(se,2**Math.ceil(Math.log2(h*oe)))),_=t.getParameter(t.FRAMEBUFFER_BINDING),v=t.getParameter(t.VIEWPORT),y=t.isEnabled(t.BLEND),b=t.isEnabled(t.DEPTH_TEST),x=t.isEnabled(t.STENCIL_TEST),S=t.isEnabled(t.SCISSOR_TEST);t.disable(t.BLEND),t.disable(t.DEPTH_TEST),t.disable(t.STENCIL_TEST),t.disable(t.SCISSOR_TEST),this.ensureTarget(f,p);let C=this.getProgram();t.useProgram(C.program),t.bindVertexArray(this.vao),t.bindFramebuffer(t.FRAMEBUFFER,this.fbo),t.viewport(0,0,f,p),t.clearColor(0,0,0,0),t.clear(t.COLOR_BUFFER_BIT);let w=e=>C.uniforms.get(e)??null;t.activeTexture(t.TEXTURE0),t.uniform1i(w(`u_terrain`),0);let T=2/(l-s),E=2/(u-c);for(let e of r){let n=e.data;t.bindTexture(t.TEXTURE_2D,n.texture),t.uniform1f(w(`u_terrain_dim`),n.u_terrain_dim),t.uniformMatrix4fv(w(`u_terrain_matrix`),!1,n.u_terrain_matrix),t.uniform4f(w(`u_terrain_unpack`),n.u_terrain_unpack[0],n.u_terrain_unpack[1],n.u_terrain_unpack[2],n.u_terrain_unpack[3]),t.uniform1f(w(`u_terrain_exaggeration`),n.u_terrain_exaggeration),t.uniform4f(w(`u_tileClip`),(e.x0-s)*T-1,(e.y0-c)*E-1,(e.x1-s)*T-1,(e.y1-c)*E-1),t.drawArrays(t.TRIANGLE_STRIP,0,4)}return t.bindVertexArray(null),t.bindFramebuffer(t.FRAMEBUFFER,_),t.viewport(v[0],v[1],v[2],v[3]),y&&t.enable(t.BLEND),b&&t.enable(t.DEPTH_TEST),x&&t.enable(t.STENCIL_TEST),S&&t.enable(t.SCISSOR_TEST),this.key=o,this.current={texture:this.texture,rect:[s,c,1/(l-s),1/(u-c)],bounds:[s,c,l,u],meshN:g,scale:1},this.current}dispose(){let e=this.gl;this.program&&e.deleteProgram(this.program.program),this.program=void 0,this.vao&&e.deleteVertexArray(this.vao),this.vao=null,this.quadBuffer&&e.deleteBuffer(this.quadBuffer),this.quadBuffer=null,this.texture&&e.deleteTexture(this.texture),this.texture=null,this.fbo&&e.deleteFramebuffer(this.fbo),this.fbo=null,this.width=0,this.height=0,this.current=void 0,this.key=``}ensureTarget(e,t){let n=this.gl;if(this.texture&&this.fbo&&this.width===e&&this.height===t)return;this.texture&&n.deleteTexture(this.texture),this.fbo&&n.deleteFramebuffer(this.fbo);let r=n.createTexture(),i=n.createFramebuffer();if(!r||!i)throw Error(`gpu: could not create elevation target`);n.bindTexture(n.TEXTURE_2D,r),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.NEAREST),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MAG_FILTER,n.NEAREST),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE),n.texImage2D(n.TEXTURE_2D,0,n.R32F,e,t,0,n.RED,n.FLOAT,null),n.bindFramebuffer(n.FRAMEBUFFER,i),n.framebufferTexture2D(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,r,0),this.texture=r,this.fbo=i,this.width=e,this.height=t,this.current=void 0}getProgram(){if(this.program)return this.program;let e=this.gl,t=O(e,le,ue,`gpu: elevation`),n=e.createBuffer(),r=e.createVertexArray();if(!n||!r)throw Error(`gpu: could not create elevation quad`);e.bindVertexArray(r),e.bindBuffer(e.ARRAY_BUFFER,n),e.bufferData(e.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),e.STATIC_DRAW);let i=e.getAttribLocation(t.program,`a_uv`);return e.enableVertexAttribArray(i),e.vertexAttribPointer(i,2,e.FLOAT,!1,0,0),e.bindVertexArray(null),this.quadBuffer=n,this.vao=r,this.program=t,t}},M=e=>e?`
precision highp sampler2D;
// The depth pre-pass and the colour passes rasterize the same mesh from
// different programs; their depths must match bit for bit (LEQUAL test).
invariant gl_Position;
uniform sampler2D u_elevation;
// (x0, y0, 1/w, 1/h) of the elevation map in mercator [0..1] space.
uniform vec4 u_elevationRect;
// Metres to the prelude's elevation unit (see GpuElevationMap.scale).
uniform float u_elevationScale;
uniform float u_worldOffset;

float elevationAt(vec2 merc) {
	vec2 p = (merc - u_elevationRect.xy) * u_elevationRect.zw;
	// The map may sit in a neighbouring world copy (antimeridian views).
	if (p.x < 0.0) p.x += u_elevationRect.z;
	else if (p.x > 1.0) p.x -= u_elevationRect.z;
	if (p.x < 0.0 || p.y < 0.0 || p.x > 1.0 || p.y > 1.0) return 0.0;
	vec2 size = vec2(textureSize(u_elevation, 0));
	vec2 c = p * size - 0.5;
	vec2 f = fract(c);
	ivec2 i0 = ivec2(floor(c));
	ivec2 hi = ivec2(size) - 1;
	float tl = texelFetch(u_elevation, clamp(i0, ivec2(0), hi), 0).r;
	float tr = texelFetch(u_elevation, clamp(i0 + ivec2(1, 0), ivec2(0), hi), 0).r;
	float bl = texelFetch(u_elevation, clamp(i0 + ivec2(0, 1), ivec2(0), hi), 0).r;
	float br = texelFetch(u_elevation, clamp(i0 + ivec2(1, 1), ivec2(0), hi), 0).r;
	return mix(mix(tl, tr, f.x), mix(bl, br, f.x), f.y);
}

// pos carries the world offset; the elevation map is base-world.
vec4 projectPoint(vec2 pos) {
	return projectTileFor3D(pos, elevationAt(vec2(pos.x - u_worldOffset, pos.y)) * u_elevationScale);
}

// The raster mesh of the current world copy: its rectangle (base world) and
// cells per side, so points can be placed exactly on the rasterized surface.
uniform vec4 u_surfaceQuad;
uniform float u_surfaceN;

// Height of the drawn surface mesh at a base-world position. The mesh is
// linear across each triangle (cells split along the (i+1,j)-(i,j+1)
// diagonal, see the renderer's mesh), so a point at this height lies on the
// rasterized surface and passes its depth test; the mesh vertices compute
// their height the same way, from the same lattice positions.
float surfaceElevationAt(vec2 merc) {
	vec2 size = u_surfaceQuad.zw - u_surfaceQuad.xy;
	vec2 g = clamp((merc - u_surfaceQuad.xy) / size * u_surfaceN, 0.0, u_surfaceN);
	vec2 cell = min(floor(g), u_surfaceN - 1.0);
	vec2 f = g - cell;
	float ea = elevationAt(mix(u_surfaceQuad.xy, u_surfaceQuad.zw, cell / u_surfaceN));
	float eb = elevationAt(mix(u_surfaceQuad.xy, u_surfaceQuad.zw, (cell + vec2(1.0, 0.0)) / u_surfaceN));
	float ec = elevationAt(mix(u_surfaceQuad.xy, u_surfaceQuad.zw, (cell + vec2(0.0, 1.0)) / u_surfaceN));
	float ed = elevationAt(mix(u_surfaceQuad.xy, u_surfaceQuad.zw, (cell + 1.0) / u_surfaceN));
	if (f.x + f.y < 1.0) return ea + f.x * (eb - ea) + f.y * (ec - ea);
	return ed + (1.0 - f.x) * (ec - ed) + (1.0 - f.y) * (eb - ed);
}

// Depth nudge towards the camera (NDC) covering the rounding between this
// evaluation and the mesh rasterization; well below any ridge's parallax.
const float SURFACE_DEPTH_BIAS = 5e-5;

// A point on the drawn surface (arrows, particles): depth-tested against the
// raster mesh, it must not fight with the very surface it sits on.
vec4 projectSurfacePoint(vec2 pos) {
	vec4 clip = projectTileFor3D(pos, surfaceElevationAt(vec2(pos.x - u_worldOffset, pos.y)) * u_elevationScale);
	clip.z -= SURFACE_DEPTH_BIAS * clip.w;
	return clip;
}
`:`
uniform float u_worldOffset;

vec4 projectPoint(vec2 pos) {
	return projectTile(pos);
}

vec4 projectSurfacePoint(vec2 pos) {
	return projectTile(pos);
}
`,fe=`
in vec2 a_uv;
// Elevation map rectangle (x0, y0, x1, y1), in the view's world copies.
uniform vec4 u_quad;
out vec4 v_clip;

void main() {
	// u_quad already lies in the view's world copies: no world offset here.
	v_clip = projectPoint(mix(u_quad.xy, u_quad.zw, a_uv));
	gl_Position = vec4(a_uv * 2.0 - 1.0, 0.0, 1.0);
}
`,pe=`#version 300 es
precision highp float;
precision highp sampler2D;
in vec4 v_clip;
uniform sampler2D u_depth;
// glDepthRange (near, far) the surface depth was written with.
uniform vec2 u_depthRange;
out vec4 outColor;

// Tolerance between this evaluation and the rasterized surface depth, the
// same order as the point draws' bias.
const float VISIBILITY_EPS = 5e-5;

void main() {
	if (v_clip.w <= 0.0) {
		outColor = vec4(1.0);
		return;
	}
	vec3 ndc = v_clip.xyz / v_clip.w;
	if (abs(ndc.x) > 1.0 || abs(ndc.y) > 1.0 || abs(ndc.z) > 1.0) {
		outColor = vec4(1.0);
		return;
	}
	float depth = mix(u_depthRange.x, u_depthRange.y, ndc.z * 0.5 + 0.5);
	float stored = texture(u_depth, ndc.xy * 0.5 + 0.5).r;
	outColor = vec4(depth <= stored + VISIBILITY_EPS ? 1.0 : 0.0);
}
`,N=(e,t)=>[Math.max(0,e[0]-t),e[1],Math.min(1,e[2]-t),e[3]],P=(e,t,n,r)=>{e.uniform4f(t(`u_surfaceQuad`),...N(n.bounds,r))},F=(e,t,n,r)=>{e.activeTexture(e.TEXTURE0+r),e.bindTexture(e.TEXTURE_2D,n.texture),e.uniform1i(t(`u_elevation`),r),e.uniform4f(t(`u_elevationRect`),...n.rect),e.uniform1f(t(`u_elevationScale`),n.scale),e.uniform1f(t(`u_surfaceN`),n.meshN)},me=.13,he=.22,ge=e=>e<1?.5:e<2?.55:e<3?.6:e<5?.7:e<10?.75:e<20?.8:.85,_e=(e,t)=>{let n=e[0];for(let r of e)t>r.minSpeed&&(n=r);return n},ve=(e,t,n)=>t<n[1]||t>n[3]||b(e,n[0],n[2]),I=2e4,ye=(e,t,n,r,i,a=!1,o)=>{let s=Math.max(0,Math.floor(t))+1,c=n/(512*2**s);if(a)return be(e,s,c,r,i,o);let l=Math.max(0,e.minY),u=Math.min(1,e.maxY),d=Math.floor(e.minX/c),f=Math.ceil(e.maxX/c),p=Math.max(1,Math.floor(1/c));f-d>=p&&(d=0,f=p-1);let m=Math.floor(l/c),h=Math.ceil(u/c),g=`${s}|${c}|${d}|${f}|${m}|${h}|${r?.join(`,`)??``}${i?`|p`:``}`;if(o?.key===g)return o;let _=f-d+1,v=h-m+1,y=Math.min(_*v,I),b=new Float64Array(y*2),x=new Float32Array(y),S=0;e:for(let e=m;e<=h;e++){let t=e*c;if(t<0||t>1)continue;let n=w(t,0);for(let a=d;a<=f;a++){let o=a*c%1;if(o<0&&(o+=1),r||i){let e=o*360-180;if(r&&ve(e,n,r)||i&&!i(e,n))continue}if(S>=y)break e;b[S*2]=o,b[S*2+1]=t,x[S]=!(a&1)&&!(e&1)?0:a+e&1?.75:.25,S++}}return{positions:b,thresholds:x,count:S,key:g}},be=(e,t,n,r,i,a)=>{let o=Math.min(1,Math.max(0,(e.minY+e.maxY)/2)),s=Math.max(.05,Math.cos(w(o,0)*Math.PI/180)),c=Math.min(4,Math.max(0,Math.round(Math.log2(1/s)))),l=n/2**c*360,u=Math.ceil(-85.05/l),d=Math.floor(85.05/l),f=Math.max(0,e.minY)-n,p=Math.min(1,e.maxY)+n,m=Math.min(1,e.maxX-e.minX+2*n),h=`g${t}.${c}|${e.minX}|${e.maxX}|${e.minY}|${e.maxY}|${r?.join(`,`)??``}${i?`|p`:``}`;if(a?.key===h)return a;let g=new Float64Array(I*2),_=new Float32Array(I),v=0;e:for(let t=u;t<=d;t++){let a=t*l,o=C(a,0);if(o<f||o>p)continue;let s=Math.max(1,Math.round(360*Math.cos(a*Math.PI/180)/l)),c=1/s;for(let l=0;l<s;l++){let s=l*c;if(((s-e.minX-n)%1+1)%1>m)continue;let u=s*360-180;if(!(r&&ve(u,a,r))&&(!i||i(u,a))){if(v>=I)break e;g[v*2]=s,g[v*2+1]=o,_[v]=!(l&1)&&!(t&1)?0:l+t&1?.75:.25,v++}}}return{positions:g,thresholds:_,count:v,key:h}},xe=(e,t,n,r,i,a)=>{let o=n?.(r,i);if(!o||!isFinite(o.value)||!isFinite(o.direction))return e[t]=0,e[t+1]=1,e[t+2]=0,e[t+3]=0,0;let s=(o.direction+180)*Math.PI/180,c=_e(a,o.value);return e[t]=Math.sin(s),e[t+1]=Math.cos(s),e[t+2]=ge(o.value)/2,e[t+3]=c.width,c.alpha},Se=(e,t,n,r)=>{let i=new Float32Array(e.count*13);for(let a=0;a<e.count;a++){let o=e.positions[a*2],s=e.positions[a*2+1],c=o*360-180,l=w(s,0),u=a*13;i[u]=o,i[u+1]=s,i[u+10]=xe(i,u+2,n??t,l,c,r),i[u+11]=xe(i,u+6,t,l,c,r),i[u+12]=e.thresholds[a]}return i},Ce=new Float32Array((()=>{let e=[];for(let t=0;t<3;t++)e.push(t,0,-1,t,0,1,t,1,-1),e.push(t,1,-1,t,0,1,t,1,1);return e})()),we=`
precision highp float;

in vec3 a_template; // segment id, end (0|1), side (±1)
in vec2 a_anchor;   // base-world mercator
in vec4 a_prev;     // sin, cos, halfLen (box fraction), width (px)
in vec4 a_cur;
in vec2 a_alpha;    // prev, cur
in float a_threshold; // visible once frac(zoom) passes this (0 = always)

uniform float u_mix;
uniform float u_zoomFrac;
uniform float u_sizePx;
uniform vec2 u_viewport;
// Screen pixels a MERC_STEP mercator-y step spans on flat mercator: the
// reference against which globe foreshortening is measured.
uniform float u_refStepPx;

out float v_dist;
out float v_halfWidth;
out float v_alpha;

const float HEAD_HALF = ${me};
const float HEAD_DEPTH = ${he};
const float MERC_STEP = 0.0005;

void main() {
	// Direction blends as a vector so the 0°/360° seam never spins the arrow.
	vec2 dirv = mix(a_prev.xy, a_cur.xy, u_mix);
	float dirLen = length(dirv);
	dirv = dirLen > 1e-6 ? dirv / dirLen : vec2(0.0, 1.0);
	float h = mix(a_prev.z, a_cur.z, u_mix);
	float w = mix(a_prev.w, a_cur.w, u_mix);
	v_alpha = mix(a_alpha.x, a_alpha.y, u_mix);
	// Density gate, deliberately a hard step and not a fade: opacity encodes
	// wind speed, so in-between anchors pop in at full strength instead.
	v_alpha *= step(a_threshold, u_zoomFrac);

	// Segment endpoints in the unit box, y towards the arrow tip at +h.
	vec2 A, B = vec2(0.0, h);
	if (a_template.x < 0.5) {
		A = vec2(0.0, -h);
	} else if (a_template.x < 1.5) {
		A = vec2(-HEAD_HALF, h - HEAD_DEPTH);
	} else {
		A = vec2(HEAD_HALF, h - HEAD_DEPTH);
	}

	float halfW = 0.5 * w;
	float ext = halfW + 1.0; // 1px feather margin for anti-aliasing
	vec2 P = mix(A, B, a_template.y) * u_sizePx;
	vec2 seg = normalize(B - A);
	// Extend the ends by the half width so the three strokes meet at the tip.
	P += seg * (a_template.y * 2.0 - 1.0) * halfW;
	P += vec2(-seg.y, seg.x) * a_template.z * ext;

	// Rotate arrow space (y = flow bearing) into screen space (y down).
	float s = dirv.x;
	float c = dirv.y;
	vec2 screen = vec2(P.x * c + P.y * s, P.x * s - P.y * c);

	vec2 pos = vec2(a_anchor.x + u_worldOffset, a_anchor.y);
	vec4 clip = projectSurfacePoint(pos);

	// Fade arrows out where the surface turns away from the camera (the globe's
	// limb): anchors compress in screen space there and would pile up. Probe a
	// small step on both mercator axes — the limb compresses along different
	// axes around the silhouette — and compare the shorter one against its
	// flat-mercator length.
	vec4 clipStepY = projectSurfacePoint(vec2(pos.x, pos.y + MERC_STEP));
	vec4 clipStepX = projectSurfacePoint(vec2(pos.x + MERC_STEP, pos.y));
	vec2 sA = clip.xy / max(clip.w, 1e-6) * u_viewport;
	vec2 sY = clipStepY.xy / max(clipStepY.w, 1e-6) * u_viewport;
	vec2 sX = clipStepX.xy / max(clipStepX.w, 1e-6) * u_viewport;
	// This doubles as a crowding measure: the globe draws the (mercator-uniform)
	// lattice cos(lat) denser towards the poles, where all columns converge.
	// The thresholds only bite below ~45% compression, so face-on mid-latitudes
	// keep full strength while the limb and the polar convergence fade out.
	// On the globe a mercator-y step spans cos(lat) less angle, so the raw
	// probe reads high latitudes as foreshortened and fades face-on polar
	// arrows; normalising by cos(lat) leaves only true limb foreshortening.
	// (On flat mercator stepPx equals the reference, so this stays >= 1.)
	float nMerc = 3.141592653589793 - 6.283185307179586 * a_anchor.y;
	float cosLat = cos(atan(0.5 * (exp(nMerc) - exp(-nMerc))));
	float stepPx = min(length(sY - sA), length(sX - sA));
	float foreshorten = 0.5 * stepPx / (max(u_refStepPx, 1e-3) * max(cosLat, 0.05));
	v_alpha *= smoothstep(0.25, 0.5, min(foreshorten, 1.0));

	clip.xy += vec2(screen.x, -screen.y) * 2.0 / u_viewport * clip.w;
	gl_Position = clip;

	v_dist = a_template.z * ext;
	v_halfWidth = halfW;
}
`,Te=(e,t)=>`#version 300 es
${e.vertexShaderPrelude}
${e.define}
${M(t)}
${we}`,Ee=`#version 300 es
precision mediump float;

in float v_dist;
in float v_halfWidth;
in float v_alpha;

uniform vec3 u_color;
uniform float u_opacity;

out vec4 outColor;

void main() {
	float coverage = clamp(v_halfWidth + 1.0 - abs(v_dist), 0.0, 1.0);
	float a = v_alpha * coverage * u_opacity;
	outColor = vec4(u_color * a, a);
}
`,De=1024,Oe=`#version 300 es
precision mediump float;
in vec2 v_uv;
uniform sampler2D u_surface;
out vec4 outColor;
void main() {
	outColor = texture(u_surface, v_uv);
}
`,ke=class{gl;texture=null;depth=null;fbo=null;ground=null;groundFbo=null;width=0;height=0;visibility;visibilityMap;composite;vao=null;saved;constructor(e){this.gl=e}begin(e,t,n,r){let i=this.gl;this.saved={fbo:i.getParameter(i.FRAMEBUFFER_BINDING),viewport:i.getParameter(i.VIEWPORT),depthOn:i.isEnabled(i.DEPTH_TEST),depthMask:i.getParameter(i.DEPTH_WRITEMASK),depthFunc:i.getParameter(i.DEPTH_FUNC)},this.ensureTarget(i.drawingBufferWidth,i.drawingBufferHeight),i.viewport(0,0,this.width,this.height),i.clearColor(0,0,0,0),i.clearDepth(1),i.depthMask(!0),i.bindFramebuffer(i.FRAMEBUFFER,this.groundFbo),i.clear(i.COLOR_BUFFER_BIT|i.DEPTH_BUFFER_BIT),i.enable(i.DEPTH_TEST),i.depthFunc(i.LESS),e.drawSurfaceDepth(t,n),r?this.renderVisibility(e,t):this.visibilityMap=void 0,i.bindFramebuffer(i.FRAMEBUFFER,this.fbo),i.viewport(0,0,this.width,this.height),i.clear(i.COLOR_BUFFER_BIT),i.enable(i.DEPTH_TEST),i.depthFunc(i.LEQUAL),i.depthMask(!1)}renderVisibility(e,t){let n=this.gl,r=t.elevation,[i,a,o,s]=r.bounds,c=De/Math.max(o-i,s-a),l=Math.max(1,Math.round((o-i)*c)),u=Math.max(1,Math.round((s-a)*c)),d=this.ensureVisibility(l,u),f=n.getParameter(n.DEPTH_RANGE);n.bindFramebuffer(n.FRAMEBUFFER,d.fbo),n.viewport(0,0,l,u),n.disable(n.DEPTH_TEST),e.drawSurfaceVisibility(t,this.depth,[f[0],f[1]]),this.visibilityMap={texture:d.texture,rect:r.rect}}end(){let e=this.gl,t=this.saved;if(!t)return;this.saved=void 0,t.depthOn?e.enable(e.DEPTH_TEST):e.disable(e.DEPTH_TEST),e.depthMask(t.depthMask),e.depthFunc(t.depthFunc),e.bindFramebuffer(e.FRAMEBUFFER,t.fbo),e.viewport(t.viewport[0],t.viewport[1],t.viewport[2],t.viewport[3]);let n=this.getComposite();e.useProgram(n.program),this.vao??=e.createVertexArray(),e.bindVertexArray(this.vao),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,this.texture),e.uniform1i(n.uniforms.get(`u_surface`)??null,0),e.drawArrays(e.TRIANGLES,0,3),e.bindVertexArray(null)}get depthTexture(){return this.depth??void 0}get visibilityMapOfFrame(){return this.visibilityMap}get groundMap(){return this.ground??void 0}withoutDepth(e){let t=this.gl,n=t.isEnabled(t.DEPTH_TEST);t.disable(t.DEPTH_TEST),e(),n&&t.enable(t.DEPTH_TEST)}dispose(){let e=this.gl;this.deleteTargets(),this.visibility&&=(e.deleteTexture(this.visibility.texture),e.deleteFramebuffer(this.visibility.fbo),void 0),this.visibilityMap=void 0,this.composite&&e.deleteProgram(this.composite.program),this.composite=void 0,this.vao&&e.deleteVertexArray(this.vao),this.vao=null}deleteTargets(){let e=this.gl;this.texture&&e.deleteTexture(this.texture),this.depth&&e.deleteTexture(this.depth),this.ground&&e.deleteTexture(this.ground),this.fbo&&e.deleteFramebuffer(this.fbo),this.groundFbo&&e.deleteFramebuffer(this.groundFbo),this.texture=null,this.depth=null,this.ground=null,this.fbo=null,this.groundFbo=null,this.width=0,this.height=0}ensureTarget(e,t){let n=this.gl;if(this.fbo&&this.width===e&&this.height===t)return;this.deleteTargets();let r=this.createTexture(e,t,n.RGBA8,n.RGBA,n.UNSIGNED_BYTE),i=this.createTexture(e,t,n.DEPTH_COMPONENT24,n.DEPTH_COMPONENT,n.UNSIGNED_INT),a=this.createTexture(e,t,n.RG32F,n.RG,n.FLOAT),o=n.createFramebuffer(),s=n.createFramebuffer();if(!o||!s)throw Error(`gpu: could not create surface target`);n.bindFramebuffer(n.FRAMEBUFFER,o),n.framebufferTexture2D(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,r,0),n.framebufferTexture2D(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.TEXTURE_2D,i,0),n.bindFramebuffer(n.FRAMEBUFFER,s),n.framebufferTexture2D(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,a,0),n.framebufferTexture2D(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.TEXTURE_2D,i,0),this.ground=a,this.groundFbo=s,this.texture=r,this.depth=i,this.fbo=o,this.width=e,this.height=t}ensureVisibility(e,t){let n=this.gl,r=this.visibility;if(r&&r.width===e&&r.height===t)return r;r&&(n.deleteTexture(r.texture),n.deleteFramebuffer(r.fbo));let i=this.createTexture(e,t,n.RGBA8,n.RGBA,n.UNSIGNED_BYTE),a=n.createFramebuffer();if(!a)throw Error(`gpu: could not create visibility target`);return n.bindFramebuffer(n.FRAMEBUFFER,a),n.framebufferTexture2D(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,i,0),this.visibility={texture:i,fbo:a,width:e,height:t},this.visibility}createTexture(e,t,n,r,i){let a=this.gl,o=a.createTexture();if(!o)throw Error(`gpu: could not create texture`);return a.bindTexture(a.TEXTURE_2D,o),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_MIN_FILTER,a.NEAREST),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_MAG_FILTER,a.NEAREST),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_WRAP_S,a.CLAMP_TO_EDGE),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_WRAP_T,a.CLAMP_TO_EDGE),a.texImage2D(a.TEXTURE_2D,0,n,e,t,0,r,i,null),o}getComposite(){return this.composite??=O(this.gl,k,Oe,`gpu: surface composite`),this.composite}},Ae=class{gl;texture=null;fbo=null;width=0;height=0;composite;vao=null;saved;constructor(e){this.gl=e}begin(e){let t=this.gl;this.saved={fbo:t.getParameter(t.FRAMEBUFFER_BINDING),viewport:t.getParameter(t.VIEWPORT),blend:[t.getParameter(t.BLEND_SRC_RGB),t.getParameter(t.BLEND_DST_RGB),t.getParameter(t.BLEND_SRC_ALPHA),t.getParameter(t.BLEND_DST_ALPHA)],blendColor:t.getParameter(t.BLEND_COLOR)},this.ensureTarget(t.drawingBufferWidth,t.drawingBufferHeight),t.bindFramebuffer(t.FRAMEBUFFER,this.fbo),t.framebufferTexture2D(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.TEXTURE_2D,e??null,0),t.viewport(0,0,this.width,this.height),t.clearColor(0,0,0,0),t.clear(t.COLOR_BUFFER_BIT)}replaceBy(e){let t=this.gl;t.blendColor(0,0,0,e),t.blendFunc(t.CONSTANT_ALPHA,t.ONE_MINUS_CONSTANT_ALPHA)}end(){let e=this.gl,t=this.saved;if(!t)return;this.saved=void 0,e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,null,0),e.bindFramebuffer(e.FRAMEBUFFER,t.fbo),e.viewport(t.viewport[0],t.viewport[1],t.viewport[2],t.viewport[3]),e.blendFuncSeparate(...t.blend),e.blendColor(t.blendColor[0],t.blendColor[1],t.blendColor[2],t.blendColor[3]);let n=e.isEnabled(e.DEPTH_TEST);e.disable(e.DEPTH_TEST),this.composite??=O(e,k,Oe,`gpu: layer composite`),e.useProgram(this.composite.program),this.vao??=e.createVertexArray(),e.bindVertexArray(this.vao),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,this.texture),e.uniform1i(this.composite.uniforms.get(`u_surface`)??null,0),e.drawArrays(e.TRIANGLES,0,3),e.bindVertexArray(null),n&&e.enable(e.DEPTH_TEST)}dispose(){let e=this.gl;this.texture&&e.deleteTexture(this.texture),this.fbo&&e.deleteFramebuffer(this.fbo),this.composite&&e.deleteProgram(this.composite.program),this.vao&&e.deleteVertexArray(this.vao),this.texture=null,this.fbo=null,this.composite=void 0,this.vao=null,this.width=0,this.height=0}ensureTarget(e,t){let n=this.gl;if(this.fbo&&this.width===e&&this.height===t)return;this.texture&&n.deleteTexture(this.texture),this.fbo&&n.deleteFramebuffer(this.fbo);let r=n.createTexture(),i=n.createFramebuffer();if(!r||!i)throw Error(`gpu: could not create composite target`);n.bindTexture(n.TEXTURE_2D,r),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.NEAREST),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MAG_FILTER,n.NEAREST),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE),n.texImage2D(n.TEXTURE_2D,0,n.RGBA8,e,t,0,n.RGBA,n.UNSIGNED_BYTE,null);let a=n.getParameter(n.FRAMEBUFFER_BINDING);n.bindFramebuffer(n.FRAMEBUFFER,i),n.framebufferTexture2D(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,r,0),n.bindFramebuffer(n.FRAMEBUFFER,a),this.texture=r,this.fbo=i,this.width=e,this.height=t}},L=async(e,n=ie,r,i=!1)=>{let a=await m(e,n.domainOptions),o=v(a,n);if(t(o.dataOptions.domain))throw Error(`gpu: seamless domains load through loadSeamlessLayer`);await l.preload(o.dataOptions.domain.grid);let s=E(n),c=y(s.stateByKey,o.fileAndVariableKey,o.dataOptions,o.baseUrl,n.maxStatesWithData,i,n.maxStateBytes),u=await _(c,s.omFileReader,n.postReadCallback,r);return{request:o,domain:o.dataOptions.domain,data:u,ranges:c.ranges}},je=new WeakMap,R=(e,t,n,r,i=0,a=0)=>{let o=Math.floor((t-i)/r),s=Math.floor((n-a)/r);if(o<2||s<2)return;let c=je.get(e),l=`${r}:${i}:${a}`,u=c?.get(l);if(u)return u;let d=new Float32Array(o*s);for(let n=0;n<s;n++)for(let s=0;s<o;s++){let c=0,l=0,u=a+n*r,f=i+s*r;for(let n=0;n<r;n++){let i=(u+n)*t+f;for(let t=0;t<r;t++){let n=e[i+t];Number.isFinite(n)&&(c+=n,l++)}}d[n*o+s]=l>0?c/l:NaN}let f={values:d,nx:o,ny:s};return c||(c=new Map,je.set(e,c)),c.set(l,f),f},Me=(e,t,n)=>{if(!n)return[0,0];let r=Math.round((e.originX-n[0])/e.dx),i=Math.round((e.originY-n[1])/e.dy);return[(-r%t+t)%t,(-i%t+t)%t]},Ne=(e,t,n,r,i)=>{let a=e.dx*t;return{...e,nx:i.nx,ny:i.ny,originX:e.originX+e.dx*(n+(t-1)/2),originY:e.originY+e.dy*(r+(t-1)/2),dx:a,dy:e.dy*t,wrapLastCellDouble:e.lonWrap&&i.nx*Math.abs(a)<360-.5*Math.abs(a)}},Pe=new WeakMap,Fe=(e,t,n,r,i)=>{let[a,o]=Me(n,r,i),s=Math.floor((n.nx-a)/r),c=Math.floor((n.ny-o)/r);if(s<2||c<2)return;let l=Pe.get(e),u=`${r}:${a}:${o}`,d=l?.get(u);if(!d){let i=new Float32Array(s*c),f=new Float32Array(s*c);for(let l=0;l<c;l++)for(let c=0;c<s;c++){let u=0,d=0,p=0,m=o+l*r,h=a+c*r;for(let i=0;i<r;i++){let a=(m+i)*n.nx+h;for(let n=0;n<r;n++){let r=e[a+n],i=t[a+n];if(!Number.isFinite(r)||!Number.isFinite(i))continue;let o=(i+180)*Math.PI/180;u+=r*Math.sin(o),d+=r*Math.cos(o),p++}}let g=l*s+c;p===0?(i[g]=NaN,f[g]=NaN):(u/=p,d/=p,i[g]=Math.hypot(u,d),f[g]=(Math.atan2(u,d)*180/Math.PI+180)%360)}d={values:i,directions:f,nx:s,ny:c},l||(l=new Map,Pe.set(e,l)),l.set(u,d)}return{values:d.values,directions:d.directions,gridUniforms:Ne(n,r,a,o,d)}},Ie=85.051129,Le=4096,Re=4096,ze=e=>[{start:0,end:e.ny},{start:0,end:e.nx}],z=(e,t)=>{let n=t??ze(e),r=l.create(e,n),i=Be(r.getBounds());switch(e.type){case`latband`:return We(e,r.spacing,i);case`regular`:return Ve(e,n,i);case`projectedFromBounds`:case`projectedFromProjectedOrigin`:case`projectedFromGeographicOrigin`:return He(e,n,i);case`gaussian`:return Ue(e,n,i);default:throw Error(`Unknown grid type: ${e}`)}},Be=e=>{let[t,n,r,i]=e,a=Math.min(i,Ie),o=Math.max(n,-85.051129);return[D(t,0),C(a,0),D(r,0),C(o,0)]},B=e=>({projA:[0,0,0,0],projB:[0,0,0,0],gauss:[0,0,0,0],lonWrap:!1,wrapLastCellDouble:!1,quad:e}),Ve=(e,t,n)=>{let r,i,a,o;e.latitude&&e.longitude?(r=e.longitude[0],i=e.latitude[0],a=(e.longitude[1]-e.longitude[0])/(e.nx-1),o=(e.latitude[1]-e.latitude[0])/(e.ny-1)):(r=e.lonMin,i=e.latMin,a=e.dx,o=e.dy);let s=t[1].end-t[1].start,c=t[0].end-t[0].start,l=Math.abs(a),u=s*l,d=u>=360-1.5*l;return{...B(d?[n[0],n[1],n[0]+1,n[3]]:n),gridKind:`regular`,nx:s,ny:c,originX:r+a*t[1].start,originY:i+o*t[0].start,dx:a,dy:o,lonWrap:d,wrapLastCellDouble:d&&u<360-.5*l}},He=(e,t,n)=>{let r=p(e.projection),i,a,l;switch(e.type){case`projectedFromBounds`:{let t=r.forward(e.latitude[0],e.longitude[0]),n=r.forward(e.latitude[1],e.longitude[1]);i=t,a=(n[0]-t[0])/(e.nx-1),l=(n[1]-t[1])/(e.ny-1);break}case`projectedFromGeographicOrigin`:i=r.forward(e.latitude,e.longitude),a=e.dx,l=e.dy;break;case`projectedFromProjectedOrigin`:i=[e.longitudeProjectionOrigin,e.latitudeProjectionOrigin],a=e.dx,l=e.dy}let u=t[1].end-t[1].start,f=t[0].end-t[0].start,m,h=[0,0,0,0];if(r instanceof s)m=[r.cosθ,r.sinθ,r.cosϕ,r.sinϕ];else if(r instanceof o)m=[r.λ0,r.n,r.F,r.ρ0],h=[r.R,0,0,0];else if(r instanceof d)m=[r.λ0,r.sinϕ1,r.cosϕ1,r.R];else if(r instanceof c)m=[r.λ0,r.sinϕ1,r.cosϕ1,r.R];else throw Error(`gpu: unsupported projection '${e.projection.name}'`);return{...B(n),gridKind:`projected`,projectionName:e.projection.name,nx:u,ny:f,originX:i[0]+a*t[1].start,originY:i[1]+l*t[0].start,dx:a,dy:l,projA:m,projB:h}},Ue=(e,t,n)=>{let r=t[1].start,i=t[1].end-t[1].start,a=Le,o=Math.max(1,Math.ceil(i/a));return{...B(n),gridKind:`gaussian`,nx:a,ny:o,originX:0,originY:0,dx:0,dy:0,gauss:[e.gaussianGridLatitudeLines,r,a,a*o]}},We=(e,t,n)=>{let r=Math.max(1,Math.ceil(e.nx/Re)),i=t*180/Math.PI;return{...B(n),gridKind:`latband`,nx:Re,ny:r,originX:0,originY:0,dx:i,dy:i}},Ge=5e5,Ke=6,V=(e,t=Ge)=>{let[n,r,i,a]=e.getBounds(),o=Math.sqrt((i-n)*(a-r)/t);return Math.max(ee(e.spacing),o)},H=class e{gridUniforms;cells;fields=new WeakMap;constructor(e,t){this.cells=e,this.gridUniforms=t}field(e){let t=this.fields.get(e);if(!t){let n=this.cells;t=new Float32Array(n.length);for(let r=0;r<n.length;r++)t[r]=n[r]===0xffffffff?NaN:e[n[r]];this.fields.set(e,t)}return t}static async build(t,r=V(t)){let[i,a,o,s]=t.getBounds(),c=o-i>=360-1e-6,l=c?Math.round(360/r):Math.ceil((o-i)/r)+1,u=c?Math.round(180/r)+1:Math.ceil((s-a)/r)+1,d=c?360/l:r,f=c?180/(u-1):r,p=new Uint32Array(l*u),m=performance.now();for(let e=0;e<u;e++){let r=Math.min(90,a+e*f);for(let a=0;a<l;a++){let o=t.findCell(r,i+a*d);p[e*l+a]=o<0?n:o}performance.now()-m>Ke&&(await new Promise(e=>setTimeout(e)),m=performance.now())}let h=z({type:`regular`,nx:l,ny:u,lonMin:i,latMin:a,dx:d,dy:f},null);return new e(p,h)}},qe=new WeakMap,U=(e,t=Ge)=>{let n=qe.get(e);n||(n=new Map,qe.set(e,n));let r=V(e,t),i=n.get(r);return i||(i=H.build(e,r).then(e=>(n.set(r,e),e)),n.set(r,i)),i},W=4096,Je=(e,t)=>{let[n,r,i,a]=t,o=[];return e.forEachPolygonRange(r,n,a,i,(e,t)=>{let n=o.length-2;n>=0&&e-(o[n]+o[n+1])<=Math.max(o[n+1],t-e)?o[n+1]=t-o[n]:o.push(e,t-e)}),o},Ye=2048,Xe=2,Ze=t=>{let n=t.polygons,r=t.bounds;if(!n||!r||e(n)===0)return;let[i,a,o,s]=r,c=D(i,0),l=D(o,0);l<=c&&(l+=1);let u=C(s,0),d=C(a,0),p=l-c,m=d-u;if(!(p>0)||!(m>0))return;let h=Math.max(1,(t.maskMaxPx??Ye)-4)/Math.max(p,m),g=Math.max(1,Math.round(p*h)),_=Math.max(1,Math.round(m*h)),v=new OffscreenCanvas(g+4,_+4),y=v.getContext(`2d`);if(!y)return;let b=Xe/(g/p),x=Xe/(_/m),S=c-b,w=u-x,T=p+2*b,E=m+2*x;y.fillStyle=`#fff`,y.beginPath();let ee=e(n);for(let e=0;e<ee;e++){let t=f(n,e);for(let e=0;e<t.length;e++){let[n,r]=t[e],i=D(n,0);i<c-.5&&(i+=1);let a=(i-S)/T*v.width,o=(C(r,0)-w)/E*v.height;e===0?y.moveTo(a,o):y.lineTo(a,o)}y.closePath()}return y.fill(t.fillRule),{canvas:v,rect:[S,w,1/T,1/E]}},G=2048,Qe=e=>{if(e.type===`rgba`)return[e.min,e.max];let t=e.breakpoints;return[t[0],t[t.length-1]]},$e=(e,t)=>{let n=Qe(e),i=n[0],a=n[1];a>i||(a=i+1);let o=r(e,t),s=[0,0,0,0],c=new Uint8Array(G*4),l=(a-i)/2047;for(let e=0;e<G;e++){let t=o(i+e*l,s);c[4*e]=t[0],c[4*e+1]=t[1],c[4*e+2]=t[2],c[4*e+3]=Math.round(255*t[3])}if(c[3]===0){let e=0;for(;e<2048&&c[4*e+3]===0;)e++;if(e>0&&e<2048){let t=e;for(;t<2048&&c[4*t]===c[4*e]&&c[4*t+1]===c[4*e+1]&&c[4*t+2]===c[4*e+2]&&c[4*t+3]===c[4*e+3];)t++;let n=c[4*e+3];for(let r=e;r<t;r++)c[4*r+3]=Math.round(n*(r-e+1)/(t-e))}}return{data:c,min:i,max:a}},et=(e,t)=>e.type===`rgba`?`rgba|${t}|${e.min}|${e.max}|${JSON.stringify(e.colors)}`:`breakpoint|${t}|${JSON.stringify(e.breakpoints)}|${JSON.stringify(e.colors)}`,tt=3e38,nt=e=>e.layers.map(e=>`${e.gridKind}:${e.projectionName??``}`).join(`|`)+`|${e.interpolation}${e.temporal?`|t`:``}${e.contours?`|ct`:``}${e.clipMask?`|cm`:``}`,rt=`
in vec2 a_uv;

// Quad corners in mercator [0..1] space: (x0, y0) top-left, (x1, y1) bottom-right.
uniform vec4 u_quad;

out vec2 v_mercator;

void main() {
	vec2 pos = mix(u_quad.xy, u_quad.zw, a_uv);
	v_mercator = pos;
	// Whole-world offset for antimeridian copies (-1, 0, +1 worlds).
	gl_Position = projectPoint(vec2(pos.x + u_worldOffset, pos.y));
}
`,it=(e,t=!1)=>`#version 300 es
${e.vertexShaderPrelude}
${e.define}
${M(t)}
${rt}`,at=e=>`
precision highp int;
// Samplers default to lowp in the vertex stage too: positions and values
// read through them would lose their precision and the missing-value marker.
precision highp sampler2D;
precision highp usampler2D;
// The cells of every polygon's ring, six per polygon and four to a texel,
// 0xffffffff past a ring's last.
uniform usampler2D u_meshPolygons;
// Mercator x and y: per polygon of its centre, per cell of the cell's.
uniform sampler2D u_meshCentres;
uniform sampler2D u_meshPoints;${e?`
// The up to three cells next to every cell, three per cell and four to a
// texel, 0xffffffff past the last.
uniform usampler2D u_meshNeighbours;
// 0 while cells are too small on screen for a smooth patch to show: linear.
uniform float u_meshSmooth;`:``}
// Texels per row of the mesh textures.
uniform int u_meshWidth;
uniform int u_polygonOffset;
// Cell values in model order, rows of u_valuesWidth texels: the current and
// the previous timestep (same cells, so the temporal blend needs no lookup).
uniform sampler2D u_values0;
uniform sampler2D u_valuesPrev;
uniform int u_valuesWidth;
uniform float u_mix;

out vec2 v_mercator;
// Weights of the centre and the two cells.
out vec3 v_bary;
// Positions of the two cells, for the nearest one.
flat out vec4 v_corners;
// Values of the centre and the two cells.
flat out vec3 v_fan;
flat out vec3 v_fanPrev;${e?`
// The cubic patch: the control points along the edges leaving the centre
// (to a, to b) and cell a (to the centre, to b), then those leaving cell b
// and the middle one, and the range of the ring's values it is held within
// (low above high: no patch, linear).
flat out vec4 v_patchA;
flat out vec3 v_patchB;
flat out vec2 v_range;
flat out vec4 v_patchAPrev;
flat out vec3 v_patchBPrev;
flat out vec2 v_rangePrev;`:``}

const uint NO_CELL = 0xffffffffu;
const float NO_VALUE = 3.0e38;

ivec2 texelOf(int i, int width) {
	return ivec2(i % width, i / width);
}

// The copy of a cell's position nearest mercator x: a polygon across the
// antimeridian stays whole.
vec2 pointNear(uint cell, float x) {
	vec2 p = texelFetch(u_meshPoints, texelOf(int(cell), u_meshWidth), 0).xy;
	return vec2(p.x - floor(p.x - x + 0.5), p.y);
}

float valueOf(sampler2D tex, uint cell) {
	return texelFetch(tex, texelOf(int(cell), u_valuesWidth), 0).r;
}

bool noValue(float v) {
	return !(abs(v) < 1.0e36);
}
${e?`
// The slope of the field at a cell, per unit of mercator: that of the plane
// through its three neighbours (through the cell and two of them where one
// is missing), shortened until it stays within the neighbours' values halfway
// to each of them.
vec2 slopeAt(sampler2D tex, uint cell, vec2 p0, float v0) {
	int first = 3 * int(cell);
	uvec4 q0 = texelFetch(u_meshNeighbours, texelOf(first >> 2, u_meshWidth), 0);
	uvec4 q1 = texelFetch(u_meshNeighbours, texelOf((first >> 2) + 1, u_meshWidth), 0);
	int at = first & 3;
	uvec3 others = at == 0 ? q0.xyz : (at == 1 ? q0.yzw : (at == 2 ? uvec3(q0.zw, q1.x) : uvec3(q0.w, q1.xy)));
	vec2 ps[3];
	float vs[3];
	int n = 0;
	for (int j = 0; j < 3; j++) {
		uint other = others[j];
		if (other == NO_CELL) break;
		float value = valueOf(tex, other);
		if (noValue(value)) continue;
		ps[n] = pointNear(other, p0.x);
		vs[n] = value;
		n++;
	}
	if (n < 2) return vec2(0.0);
	if (n == 2) {
		ps[2] = p0;
		vs[2] = v0;
	}
	vec2 u = ps[1] - ps[0];
	vec2 w = ps[2] - ps[0];
	float det = u.x * w.y - u.y * w.x;
	if (det == 0.0) return vec2(0.0);
	vec2 g = vec2(
		(vs[1] - vs[0]) * w.y - (vs[2] - vs[0]) * u.y,
		(vs[2] - vs[0]) * u.x - (vs[1] - vs[0]) * w.x
	) / det;
	float low = min(min(v0, vs[0]), min(vs[1], vs[2]));
	float high = max(max(v0, vs[0]), max(vs[1], vs[2]));
	float keep = 1.0;
	for (int j = 0; j < n; j++) {
		float rise = dot(g, ps[j] - p0) / 2.0;
		if (rise > 0.0) keep = min(keep, (high - v0) / rise);
		else if (rise < 0.0) keep = min(keep, (low - v0) / rise);
	}
	return g * keep;
}
`:``}
// What fan triangle 'sector' of a polygon carries, for one timestep.
void fanOf(
	sampler2D tex, uint ring[6], int count, int sector, vec2 c,
	out vec3 fan${e?`, out vec4 patchA, out vec3 patchB, out vec2 range`:``}
) {
	float vs[6];
	float sum = 0.0;
	float valued = 0.0;
	float low = NO_VALUE;
	float high = -NO_VALUE;
	for (int i = 0; i < count; i++) {
		vs[i] = valueOf(tex, ring[i]);
		if (noValue(vs[i])) continue;
		sum += vs[i];
		valued += 1.0;
		low = min(low, vs[i]);
		high = max(high, vs[i]);
	}
	int next = sector + 1 == count ? 0 : sector + 1;
	// the centre carries the mean of the cells with a value
	float vc = valued >= 2.0 ? sum / valued : NO_VALUE;
	float va = vs[sector];
	float vb = vs[next];
	fan = vec3(vc, va, vb);${e?`
	patchA = vec4(0.0);
	patchB = vec3(0.0);
	range = vec2(1.0, 0.0);
	if (u_meshSmooth < 0.5 || noValue(vc) || noValue(va) || noValue(vb)) return;
	vec2 ps[6];
	for (int i = 0; i < count; i++) ps[i] = pointNear(ring[i], c.x);
	// the centre's slope: the area-weighted mean of the fan's linear triangles
	vec2 gc = vec2(0.0);
	float area = 0.0;
	for (int k = 0; k < count; k++) {
		int n = k + 1 == count ? 0 : k + 1;
		if (noValue(vs[k]) || noValue(vs[n])) continue;
		vec2 u = ps[k] - c;
		vec2 w = ps[n] - c;
		float det = u.x * w.y - u.y * w.x;
		if (det == 0.0) continue;
		gc += sign(det) * vec2(
			(vs[k] - vc) * w.y - (vs[n] - vc) * u.y,
			(vs[n] - vc) * u.x - (vs[k] - vc) * w.x
		);
		area += abs(det);
	}
	if (area > 0.0) gc /= area;
	vec2 a = ps[sector];
	vec2 b = ps[next];
	vec2 ga = slopeAt(tex, ring[sector], a, va);
	vec2 gb = slopeAt(tex, ring[next], b, vb);
	// Bezier control points: a corner's value plus a third of its slope along
	// each edge leaving it, and a middle point that keeps a quadratic exact
	float c01 = vc + dot(gc, a - c) / 3.0;
	float c02 = vc + dot(gc, b - c) / 3.0;
	float c10 = va + dot(ga, c - a) / 3.0;
	float c12 = va + dot(ga, b - a) / 3.0;
	float c20 = vb + dot(gb, c - b) / 3.0;
	float c21 = vb + dot(gb, a - b) / 3.0;
	patchA = vec4(c01, c02, c10, c12);
	patchB = vec3(c20, c21, (c01 + c02 + c10 + c12 + c20 + c21) / 4.0 - (vc + va + vb) / 6.0);
	range = vec2(low, high);`:``}
}

void main() {
	int polygon = u_polygonOffset + gl_VertexID / 18;
	int sector = (gl_VertexID % 18) / 3;
	int corner = gl_VertexID % 3;
	// six cells from two texels of four: they start at the first or the third
	int first = 6 * polygon;
	uvec4 q0 = texelFetch(u_meshPolygons, texelOf(first >> 2, u_meshWidth), 0);
	uvec4 q1 = texelFetch(u_meshPolygons, texelOf((first >> 2) + 1, u_meshWidth), 0);
	uint ring[6];
	if ((first & 2) == 0) ring = uint[6](q0.x, q0.y, q0.z, q0.w, q1.x, q1.y);
	else ring = uint[6](q0.z, q0.w, q1.x, q1.y, q1.z, q1.w);
	int count = 6;
	while (count > 0 && ring[count - 1] == NO_CELL) count--;

	v_mercator = vec2(0.0);
	v_bary = vec3(0.0);
	v_corners = vec4(0.0);
	v_fan = vec3(NO_VALUE);
	v_fanPrev = vec3(NO_VALUE);${e?`
	v_patchA = vec4(0.0);
	v_patchB = vec3(0.0);
	v_range = vec2(1.0, 0.0);
	v_patchAPrev = vec4(0.0);
	v_patchBPrev = vec3(0.0);
	v_rangePrev = vec2(1.0, 0.0);`:``}
	// a polygon of fewer cells has fewer fan triangles: the rest collapse
	if (sector >= count) {
		gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
		return;
	}
	int next = sector + 1 == count ? 0 : sector + 1;
	vec2 c = texelFetch(u_meshCentres, texelOf(polygon, u_meshWidth), 0).xy;
	vec2 a = pointNear(ring[sector], c.x);
	vec2 b = pointNear(ring[next], c.x);
	v_bary = vec3(corner == 0 ? 1.0 : 0.0, corner == 1 ? 1.0 : 0.0, corner == 2 ? 1.0 : 0.0);
	vec2 pos = corner == 0 ? c : (corner == 1 ? a : b);
	v_mercator = pos;
	// Over terrain the corners sit on the drawn surface (the depth pre-pass),
	// depth-tested against it like the arrows; flat maps just project.
	gl_Position = projectSurfacePoint(vec2(pos.x + u_worldOffset, pos.y));
	if (corner != 2) return;

	v_corners = vec4(a, b);
	vec3 fan;${e?`
	vec4 patchA;
	vec3 patchB;
	vec2 range;
	fanOf(u_values0, ring, count, sector, c, fan, patchA, patchB, range);
	v_fan = fan;
	v_patchA = patchA;
	v_patchB = patchB;
	v_range = range;
	if (u_mix < 1.0) fanOf(u_valuesPrev, ring, count, sector, c, fan, patchA, patchB, range);
	v_fanPrev = fan;
	v_patchAPrev = patchA;
	v_patchBPrev = patchB;
	v_rangePrev = range;`:`
	fanOf(u_values0, ring, count, sector, c, fan);
	v_fan = fan;
	if (u_mix < 1.0) fanOf(u_valuesPrev, ring, count, sector, c, fan);
	v_fanPrev = fan;`}
}
`,K=e=>e!==`nearest`&&e!==`linear`,ot=(e,t=!1,n=!1)=>`#version 300 es
${e.vertexShaderPrelude}
${e.define}
${M(t)}
${at(n)}`,st=(e,t)=>`v_fan${t}`+(K(e)?`, v_patchA${t}, v_patchB${t}, v_range${t}`:``),ct=e=>`
in vec3 v_bary;
flat in vec4 v_corners;
flat in vec3 v_fan;
flat in vec3 v_fanPrev;${K(e)?`
flat in vec4 v_patchA;
flat in vec3 v_patchB;
flat in vec2 v_range;
flat in vec4 v_patchAPrev;
flat in vec3 v_patchBPrev;
flat in vec2 v_rangePrev;`:``}

float latbandValue(vec3 fan${K(e)?`, vec4 patchA, vec3 patchB, vec2 range`:``}) {
	vec2 da = v_mercator - v_corners.xy;
	vec2 db = v_mercator - v_corners.zw;
	float nearest = dot(da, da) <= dot(db, db) ? fan.y : fan.z;${e===`nearest`?``:`
	if (isMissing(fan.x) || isMissing(fan.y) || isMissing(fan.z)) return nearest;${K(e)?`
	if (range.x <= range.y) {
		vec3 l = v_bary;
		vec3 l2 = l * l;
		float value = dot(fan, l2 * l)
			+ 3.0 * (patchA.x * l2.x * l.y + patchA.y * l2.x * l.z
				+ patchA.z * l2.y * l.x + patchA.w * l2.y * l.z
				+ patchB.x * l2.z * l.x + patchB.y * l2.z * l.y)
			+ 6.0 * patchB.z * l.x * l.y * l.z;
		return clamp(value, range.x, range.y);
	}`:``}
	return dot(v_bary, fan);`}
	return nearest;
}
`,lt=`
const float PI = 3.141592653589793;
const float MISSING = 3.0e38;
const float MISSING_THRESHOLD = 1.0e36;

// (sin, cos) of an angle in radians, from a polynomial instead of the
// built-ins. GLSL leaves the accuracy of sin/cos/tan to the driver (Vulkan
// only asks for 2^-11) and software renderers use that slack: SwiftShader is
// off by 2e-4. A projection scales the result by the earth radius, so with
// the built-ins a 2 km Lambert grid sits half a cell away from the CPU path
// there. The polynomial stays within 4e-7 on any driver.
vec2 sinCos(float x) {
	// Quarter turns q, remainder r in [-pi/4, pi/4].
	float q = floor(x * (2.0 / PI) + 0.5);
	float r = x - q * (0.5 * PI);
	float r2 = r * r;
	float s = r * (1.0 + r2 * (-1.0 / 6.0 + r2 * (1.0 / 120.0 + r2 * (-1.0 / 5040.0 + r2 / 362880.0))));
	float c = 1.0 + r2 * (-0.5 + r2 * (1.0 / 24.0 + r2 * (-1.0 / 720.0 + r2 * (1.0 / 40320.0 - r2 / 3628800.0))));
	float quadrant = q - 4.0 * floor(q * 0.25);
	if (quadrant < 0.5) return vec2(s, c);
	if (quadrant < 1.5) return vec2(c, -s);
	if (quadrant < 2.5) return vec2(-s, -c);
	return vec2(-c, s);
}

bool isMissing(float v) {
	// Catches the sentinel, infinities and (on drivers that preserve them) NaNs:
	// a NaN comparison is false, so "!(< threshold)" is true for NaN.
	return !(abs(v) < MISSING_THRESHOLD);
}

// Rectangular-grid metadata shared by the interpolators (regular + projected).
struct GridMeta {
	ivec2 n;
	bool lonWrap;
	// Row width of a value texture packed row-major (grid wider or taller than
	// MAX_TEXTURE_SIZE, see valueTextureLayout); 0 = one texel row per grid row.
	int pack;
};

float readValue(sampler2D tex, GridMeta m, int x, int y) {
	if (m.pack > 0) {
		int i = y * m.n.x + x;
		return texelFetch(tex, ivec2(i % m.pack, i / m.pack), 0).r;
	}
	return texelFetch(tex, ivec2(x, y), 0).r;
}

// Web-mercator y in [0..1] -> latitude in degrees (utils/math.ts tile2lat at z=0).
float mercToLat(float y) {
	float n = PI - 2.0 * PI * y;
	return degrees(atan(0.5 * (exp(n) - exp(-n))));
}

struct Cell {
	int x;
	int y;
	float xf;
	float yf;
	bool ok;
};
`,ut=`
float bilinearNaNAware(float p0, float p1, float p2, float p3, float xfL, float xfU, float yf) {
	float w0 = (1.0 - xfL) * (1.0 - yf);
	float w1 = xfL * (1.0 - yf);
	float w2 = (1.0 - xfU) * yf;
	float w3 = xfU * yf;

	bool n0 = isMissing(p0);
	bool n1 = isMissing(p1);
	bool n2 = isMissing(p2);
	bool n3 = isMissing(p3);

	if (!n0 && !n1 && !n2 && !n3) {
		return p0 * w0 + p1 * w1 + p2 * w2 + p3 * w3;
	}

	// Effective horizontal fraction at the sample's latitude.
	float xf = (1.0 - yf) * xfL + yf * xfU;

	if (n0 && !n1 && !n2 && !n3) {
		if (xfL < xfU || xf + yf < 1.0) return MISSING;
		return (p1 * w1 + p2 * w2 + p3 * w3) / (w1 + w2 + w3);
	}
	if (!n0 && n1 && !n2 && !n3) {
		if (xfL > xfU || xf - yf > 0.0) return MISSING;
		return (p0 * w0 + p2 * w2 + p3 * w3) / (w0 + w2 + w3);
	}
	if (!n0 && !n1 && n2 && !n3) {
		if (xfL > xfU || yf - xf > 0.0) return MISSING;
		return (p0 * w0 + p1 * w1 + p3 * w3) / (w0 + w1 + w3);
	}
	if (!n0 && !n1 && !n2 && n3) {
		if (xfL < xfU || xf + yf > 1.0) return MISSING;
		return (p0 * w0 + p1 * w1 + p2 * w2) / (w0 + w1 + w2);
	}

	return MISSING;
}
`,dt=`
float catmullRom1D(float t, float p0, float p1, float p2, float p3) {
	float t2 = t * t;
	float t3 = t2 * t;
	return 0.5 * (-t3 + 2.0 * t2 - t) * p0 +
		0.5 * (3.0 * t3 - 5.0 * t2 + 2.0) * p1 +
		0.5 * (-3.0 * t3 + 4.0 * t2 + t) * p2 +
		0.5 * (t3 - t2) * p3;
}

float monotoneHermite(float t, float p0, float p1, float p2, float p3) {
	float d0 = p1 - p0;
	float d1 = p2 - p1;
	float d2 = p3 - p2;

	float m1 = d0 * d1 <= 0.0 ? 0.0 : (2.0 * d0 * d1) / (d0 + d1);
	float m2 = d1 * d2 <= 0.0 ? 0.0 : (2.0 * d1 * d2) / (d1 + d2);

	float t2 = t * t;
	float t3 = t2 * t;
	return (2.0 * t3 - 3.0 * t2 + 1.0) * p1 + (t3 - 2.0 * t2 + t) * m1 +
		(-2.0 * t3 + 3.0 * t2) * p2 + (t3 - t2) * m2;
}
`,ft={type:`float`,suffix:``,samplers:`sampler2D tex`,missing:`MISSING`,blend:`bilinearNaNAware`,rectRead:(e,t)=>`readValue(tex, m, ${e}, ${t})`,gaussRead:e=>`gaussRead(tex, g, ${e})`},pt={type:`vec2`,suffix:`Vector`,samplers:`sampler2D magnitude, sampler2D direction`,missing:`vec2(MISSING)`,blend:`bilinearVector`,rectRead:(e,t)=>`componentsOf(readValue(magnitude, m, ${e}, ${t}), readValue(direction, m, ${e}, ${t}))`,gaussRead:e=>`componentsOf(gaussRead(magnitude, g, ${e}), gaussRead(direction, g, ${e}))`},mt=`
// East/north components from a magnitude and the direction the flow comes
// from, in degrees: the flow bearing is that direction turned by 180.
vec2 componentsOf(float magnitude, float direction) {
	if (isMissing(magnitude) || isMissing(direction)) return vec2(MISSING);
	float bearing = radians(direction + 180.0);
	return magnitude * vec2(sin(bearing), cos(bearing));
}

vec2 bilinearVector(vec2 p0, vec2 p1, vec2 p2, vec2 p3, float xfL, float xfU, float yf) {
	return vec2(
		bilinearNaNAware(p0.x, p1.x, p2.x, p3.x, xfL, xfU, yf),
		bilinearNaNAware(p0.y, p1.y, p2.y, p3.y, xfL, xfU, yf)
	);
}
`,ht=e=>`
${e.type} interpLinear${e.suffix}(${e.samplers}, GridMeta m, Cell c) {
	int x1;
	if (m.lonWrap) {
		x1 = (c.x + 1) % m.n.x;
	} else {
		x1 = c.x + 1;
		if (x1 >= m.n.x) return ${e.missing}; // right border
	}
	if (c.y + 1 >= m.n.y) return ${e.missing}; // bottom border

	${e.type} p0 = ${e.rectRead(`c.x`,`c.y`)};
	${e.type} p1 = ${e.rectRead(`x1`,`c.y`)};
	${e.type} p2 = ${e.rectRead(`c.x`,`c.y + 1`)};
	${e.type} p3 = ${e.rectRead(`x1`,`c.y + 1`)};
	return ${e.blend}(p0, p1, p2, p3, c.xf, c.xf, c.yf);
}
`,gt=`${ht(ft)}
float interpNearest(sampler2D tex, GridMeta m, Cell c) {
	int xi = c.xf >= 0.5 ? c.x + 1 : c.x;
	int yi = c.yf >= 0.5 ? min(c.y + 1, m.n.y - 1) : c.y;
	if (xi >= m.n.x) {
		xi = m.lonWrap ? xi % m.n.x : m.n.x - 1;
	}
	return readValue(tex, m, xi, yi);
}

// Returns false when the 4x4 stencil is unavailable and the caller must fall
// back to bilinear. Fills the four wrapped/clamped column indices.
bool stencilColumns(GridMeta m, Cell c, out int c0, out int c1, out int c2, out int c3) {
	c0 = 0; c1 = 0; c2 = 0; c3 = 0;
	if (c.y < 1 || c.y >= m.n.y - 2) return false;
	if (m.lonWrap) {
		c0 = (c.x - 1 + m.n.x) % m.n.x;
		c1 = c.x % m.n.x;
		c2 = (c.x + 1) % m.n.x;
		c3 = (c.x + 2) % m.n.x;
		return true;
	}
	if (c.x < 1 || c.x >= m.n.x - 2) return false;
	c0 = c.x - 1;
	c1 = c.x;
	c2 = c.x + 1;
	c3 = c.x + 2;
	return true;
}

float interpCubic(sampler2D tex, GridMeta m, Cell c) {
	int c0, c1, c2, c3;
	if (!stencilColumns(m, c, c0, c1, c2, c3)) return interpLinear(tex, m, c);

	// Catmull-Rom basis weights for the shared x fraction.
	float tx2 = c.xf * c.xf;
	float tx3 = tx2 * c.xf;
	float wx0 = 0.5 * (-tx3 + 2.0 * tx2 - c.xf);
	float wx1 = 0.5 * (3.0 * tx3 - 5.0 * tx2 + 2.0);
	float wx2 = 0.5 * (-3.0 * tx3 + 4.0 * tx2 + c.xf);
	float wx3 = 0.5 * (tx3 - tx2);

	float rows[4];
	float lo = 0.0;
	float hi = 0.0;
	for (int r = 0; r < 4; r++) {
		int yr = c.y - 1 + r;
		float p0 = readValue(tex, m, c0, yr);
		float p1 = readValue(tex, m, c1, yr);
		float p2 = readValue(tex, m, c2, yr);
		float p3 = readValue(tex, m, c3, yr);
		if (isMissing(p0) || isMissing(p1) || isMissing(p2) || isMissing(p3)) {
			return interpLinear(tex, m, c);
		}
		rows[r] = wx0 * p0 + wx1 * p1 + wx2 * p2 + wx3 * p3;
		// Track the inner 2x2 cell range (rows y and y+1, columns c1/c2) to clamp
		// Catmull-Rom overshoot, exactly like the CPU version.
		if (r == 1) {
			lo = min(p1, p2);
			hi = max(p1, p2);
		} else if (r == 2) {
			lo = min(lo, min(p1, p2));
			hi = max(hi, max(p1, p2));
		}
	}

	float result = catmullRom1D(c.yf, rows[0], rows[1], rows[2], rows[3]);
	return clamp(result, lo, hi);
}

float interpMonotone(sampler2D tex, GridMeta m, Cell c) {
	int c0, c1, c2, c3;
	if (!stencilColumns(m, c, c0, c1, c2, c3)) return interpLinear(tex, m, c);

	float rows[4];
	for (int r = 0; r < 4; r++) {
		int yr = c.y - 1 + r;
		float p0 = readValue(tex, m, c0, yr);
		float p1 = readValue(tex, m, c1, yr);
		float p2 = readValue(tex, m, c2, yr);
		float p3 = readValue(tex, m, c3, yr);
		if (isMissing(p0) || isMissing(p1) || isMissing(p2) || isMissing(p3)) {
			return interpLinear(tex, m, c);
		}
		rows[r] = monotoneHermite(c.xf, p0, p1, p2, p3);
	}
	return monotoneHermite(c.yf, rows[0], rows[1], rows[2], rows[3]);
}
`,_t=`
int gaussNxOf(int y, int L) {
	return y < L ? 20 + y * 4 : (2 * L - y - 1) * 4 + 20;
}

int gaussIntegral(int y, int L, int nxStart) {
	int count = 4 * L * (L + 9);
	return y < L
		? 2 * y * y + 18 * y - nxStart
		: count - (2 * (2 * L - y) * (2 * L - y) + 18 * (2 * L - y)) - nxStart;
}

float gaussRead(sampler2D tex, ivec4 g, int idx) {
	if (idx < 0 || idx >= g.w) return MISSING;
	return texelFetch(tex, ivec2(idx % g.z, idx / g.z), 0).r;
}

// Floored modulo without the % operator: GLSL ES leaves % undefined for
// negative operands, and some drivers return garbage for them (western
// hemisphere turned into per-row streaks on reduced-gaussian grids). The
// float round-trip is exact for the index magnitudes used here (< 2^24).
int modInt(int a, int b) {
	return a - b * int(floor(float(a) / float(b)));
}
`,vt=e=>`
${e.type} gaussSampleLinear${e.suffix}(${e.samplers}, ivec4 g, float lat, float lon) {
	int L = g.x;
	int rows = 2 * L;
	float dy = 180.0 / (float(rows) + 0.5);
	float yReal = float(L) - 1.0 - (lat - dy * 0.5) / dy;
	int yLower = modInt(int(floor(yReal)), rows);
	float yf = mod(yReal, 1.0);
	int yUpper = yLower + 1;

	int nxL = gaussNxOf(yLower, L);
	int nxU = gaussNxOf(yUpper, L);
	float dxL = 360.0 / float(nxL);
	float dxU = 360.0 / float(nxU);
	int xL0 = modInt(int(floor(lon / dxL)), nxL);
	int xU0 = modInt(int(floor(lon / dxU)), nxU);
	int iL = gaussIntegral(yLower, L, g.y);
	int iU = gaussIntegral(yUpper, L, g.y);
	float xfL = mod(lon / dxL, 1.0);
	float xfU = mod(lon / dxU, 1.0);

	${e.type} p0 = ${e.gaussRead(`iL + xL0`)};
	${e.type} p1 = ${e.gaussRead(`iL + (xL0 + 1) % nxL`)};
	${e.type} p2 = ${e.gaussRead(`iU + xU0`)};
	${e.type} p3 = ${e.gaussRead(`iU + (xU0 + 1) % nxU`)};
	// Rows differ in longitude points, so the cell is a trapezoid.
	return ${e.blend}(p0, p1, p2, p3, xfL, xfU, yf);
}
`,yt=`${vt(ft)}
float gaussSampleNearest(sampler2D tex, ivec4 g, float lat, float lon) {
	int L = g.x;
	int rows = 2 * L;
	float dy = 180.0 / (float(rows) + 0.5);
	int y = modInt(int(floor(float(L) - 1.0 - (lat - dy * 0.5) / dy + 0.5)), rows);
	int nx = gaussNxOf(y, L);
	float dx = 360.0 / float(nx);
	int x = modInt(int(floor(lon / dx + 0.5)), nx);
	return gaussRead(tex, g, gaussIntegral(y, L, g.y) + x);
}

// Interpolate lon within one latitude row using a wrapping 4-point stencil.
// Returns MISSING if any stencil sample is missing; p0/p1 are the bracketing
// raw samples used by the caller's overshoot clamp.
float gaussRowInterp(sampler2D tex, ivec4 g, int y, float lon, bool monotone, out float p0, out float p1) {
	int nx = gaussNxOf(y, g.x);
	float dx = 360.0 / float(nx);
	int x0 = modInt(int(floor(lon / dx)), nx);
	float t = mod(lon / dx, 1.0);
	int base = gaussIntegral(y, g.x, g.y);

	float pm1 = gaussRead(tex, g, base + modInt(x0 - 1, nx));
	p0 = gaussRead(tex, g, base + x0);
	p1 = gaussRead(tex, g, base + (x0 + 1) % nx);
	float p2 = gaussRead(tex, g, base + (x0 + 2) % nx);

	if (isMissing(pm1) || isMissing(p0) || isMissing(p1) || isMissing(p2)) {
		return MISSING;
	}
	return monotone ? monotoneHermite(t, pm1, p0, p1, p2) : catmullRom1D(t, pm1, p0, p1, p2);
}

float gaussSampleCubic(sampler2D tex, ivec4 g, float lat, float lon, bool monotone) {
	int L = g.x;
	int rows = 2 * L;
	float dy = 180.0 / (float(rows) + 0.5);
	float yReal = float(L) - 1.0 - (lat - dy * 0.5) / dy;
	int yLower = int(floor(yReal));
	float yf = yReal - float(yLower);

	// 4-row latitude stencil unavailable near the poles -> bilinear fallback.
	if (yLower < 1 || yLower >= rows - 2) {
		return gaussSampleLinear(tex, g, lat, lon);
	}

	float a0, a1, b0, b1, c0, c1, d0, d1;
	float r0 = gaussRowInterp(tex, g, yLower - 1, lon, monotone, a0, a1);
	float r1 = gaussRowInterp(tex, g, yLower, lon, monotone, b0, b1);
	float r2 = gaussRowInterp(tex, g, yLower + 1, lon, monotone, c0, c1);
	float r3 = gaussRowInterp(tex, g, yLower + 2, lon, monotone, d0, d1);
	if (isMissing(r0) || isMissing(r1) || isMissing(r2) || isMissing(r3)) {
		return gaussSampleLinear(tex, g, lat, lon);
	}

	if (monotone) {
		return monotoneHermite(yf, r0, r1, r2, r3);
	}

	// Clamp Catmull-Rom overshoot to the bracketing samples of the inner cell.
	float result = catmullRom1D(yf, r0, r1, r2, r3);
	float lo = min(min(b0, b1), min(c0, c1));
	float hi = max(max(b0, b1), max(c0, c1));
	return clamp(result, lo, hi);
}
`,bt={RotatedLatLonProjection:`
	// A = (cosTheta, sinTheta, cosPhi, sinPhi)
	vec2 scLon = sinCos(radians(lon));
	vec2 scLat = sinCos(radians(lat));
	float x1 = scLon.y * scLat.y;
	float y1 = scLon.x * scLat.y;
	float z1 = scLat.x;

	float x2 = A.x * A.z * x1 + A.x * A.w * y1 + A.y * z1;
	float y2 = -A.w * x1 + A.z * y1;
	float z2 = -A.y * A.z * x1 - A.y * A.w * y1 + A.x * z1;

	return vec2(-degrees(atan(y2, x2)), -degrees(asin(z2)));
`,LambertConformalConicProjection:`
	// A = (lambda0, n, F, rho0), B.x = R
	float phi = radians(lat);
	float lam = radians(lon);
	vec2 scTheta = sinCos(A.y * (lam - A.x));
	// tan(pi/4 + phi/2) > 0 for phi in (-90, 90), so pow() is well defined.
	vec2 scHalf = sinCos(PI * 0.25 + phi * 0.5);
	float p = A.z / pow(scHalf.x / scHalf.y, A.y);
	return vec2(B.x * p * scTheta.x, B.x * (A.w - p * scTheta.y));
`,LambertAzimuthalEqualAreaProjection:`
	// A = (lambda0, sinPhi1, cosPhi1, R)
	float phi = radians(lat);
	float lam = radians(lon);
	vec2 scPhi = sinCos(phi);
	vec2 scLam = sinCos(lam - A.x);
	float k = sqrt(2.0 / (1.0 + A.y * scPhi.x + A.z * scPhi.y * scLam.y));
	return vec2(A.w * k * scPhi.y * scLam.x, A.w * k * (A.z * scPhi.x - A.y * scPhi.y * scLam.y));
`,StereographicProjection:`
	// A = (lambda0, sinPhi1, cosPhi1, R)
	float phi = radians(lat);
	float lam = radians(lon);
	vec2 scPhi = sinCos(phi);
	vec2 scLam = sinCos(lam - A.x);
	float k = (2.0 * A.w) / (1.0 + A.y * scPhi.x + A.z * scPhi.y * scLam.y);
	return vec2(k * scPhi.y * scLam.x, k * (A.z * scPhi.x - A.y * scPhi.y * scLam.y));
`},xt={nearest:`interpNearest`,linear:`interpLinear`,cubic:`interpCubic`,monotone:`interpMonotone`},q=e=>({values:`u_values${e}`,n:`u_n${e}`,origin:`u_origin${e}`,delta:`u_delta${e}`,flags:`u_flags${e}`,projA:`u_projA${e}`,projB:`u_projB${e}`,gauss:`u_gauss${e}`,pack:`u_pack${e}`,reveal:`u_reveal${e}`}),St=(e,t,n,r)=>{let i=q(e),a=[];if(a.push(`uniform sampler2D ${i.values};`),t.gridKind===`gaussian`){a.push(`uniform ivec4 ${i.gauss};`);let t=n===`nearest`?`gaussSampleNearest(tex, ${i.gauss}, lat, lon)`:n===`linear`?`gaussSampleLinear(tex, ${i.gauss}, lat, lon)`:`gaussSampleCubic(tex, ${i.gauss}, lat, lon, ${n===`monotone`})`;a.push(`
float sampleValue${e}(sampler2D tex, float lat, float lon) {
	return ${t};
}`),r&&a.push(`
vec2 sampleVector${e}(sampler2D magnitude, sampler2D direction, float lat, float lon) {
	return gaussSampleLinearVector(magnitude, direction, ${i.gauss}, lat, lon);
}`)}else{if(a.push(`uniform ivec2 ${i.n};`),a.push(`uniform vec2 ${i.origin};`),a.push(`uniform vec2 ${i.delta};`),a.push(`uniform int ${i.pack};`),t.gridKind===`projected`){let n=t.projectionName&&bt[t.projectionName];if(!n)throw Error(`gpu: unsupported projection '${t.projectionName}'`);a.push(`uniform vec4 ${i.projA};`),a.push(`uniform vec4 ${i.projB};`),a.push(`
vec2 projForward${e}(float lat, float lon) {
	vec4 A = ${i.projA};
	vec4 B = ${i.projB};
${n}}
`),a.push(`
Cell locate${e}(float lat, float lon) {
	Cell c;
	c.ok = false;
	c.x = 0; c.y = 0; c.xf = 0.0; c.yf = 0.0;

	vec2 p = projForward${e}(lat, lon);
	float x = (p.x - ${i.origin}.x) / ${i.delta}.x;
	float y = (p.y - ${i.origin}.y) / ${i.delta}.y;

	if (x < 0.0 || x >= float(${i.n}.x) || y < 0.0 || y >= float(${i.n}.y)) return c;

	float xFloor = floor(x);
	float yFloor = floor(y);
	c.x = int(xFloor);
	c.y = int(yFloor);
	c.xf = x - xFloor;
	c.yf = y - yFloor;
	c.ok = true;
	return c;
}
GridMeta meta${e}() { GridMeta m; m.n = ${i.n}; m.lonWrap = false; m.pack = ${i.pack}; return m; }
`)}else a.push(`uniform ivec2 ${i.flags};`),a.push(`
Cell locate${e}(float lat, float lon) {
	Cell c;
	c.ok = false;
	c.x = 0; c.y = 0; c.xf = 0.0; c.yf = 0.0;

	float xRaw = (lon - ${i.origin}.x) / ${i.delta}.x;
	float yRaw = (lat - ${i.origin}.y) / ${i.delta}.y;

	if (yRaw < 0.0 || yRaw >= float(${i.n}.y)) return c;
	if (${i.flags}.x == 0 && (xRaw < 0.0 || xRaw >= float(${i.n}.x))) return c;
	// Wrap grids: longitudes just west of the origin (e.g. the half-block
	// shifted origin of the downsampled contour grid) land at negative xRaw;
	// they fold by the grid's period in steps (nx + 1 on ICON, whose seam
	// cell is double width). Only that side folds: xRaw at or past nx is the
	// second half of the seam cell and keeps interpolating towards column 0
	// instead of restarting at it.
	if (${i.flags}.x == 1 && xRaw < 0.0) xRaw += 360.0 / abs(${i.delta}.x);

	float yFloor = floor(yRaw);
	c.y = int(yFloor);
	c.yf = yRaw - yFloor;

	float xFloor = min(floor(xRaw), float(${i.n}.x) - 1.0);
	c.x = int(xFloor);
	// The seam cell spans two steps, so its fraction runs over both.
	float cellSteps = (${i.flags}.y == 1 && xRaw >= float(${i.n}.x) - 1.0) ? 2.0 : 1.0;
	c.xf = (xRaw - xFloor) / cellSteps;
	c.ok = true;
	return c;
}
GridMeta meta${e}() { GridMeta m; m.n = ${i.n}; m.lonWrap = ${i.flags}.x == 1; m.pack = ${i.pack}; return m; }
`);a.push(`
float sampleValue${e}(sampler2D tex, float lat, float lon) {
	Cell c = locate${e}(lat, lon);
	if (!c.ok) return MISSING;
	return ${xt[n]}(tex, meta${e}(), c);
}`),r&&a.push(`
vec2 sampleVector${e}(sampler2D magnitude, sampler2D direction, float lat, float lon) {
	Cell c = locate${e}(lat, lon);
	if (!c.ok) return vec2(MISSING);
	return interpLinearVector(magnitude, direction, meta${e}(), c);
}`)}return a.join(`
`)},Ct=e=>{let t=e.layers;if(t.length===0)throw Error(`gpu: at least one layer required`);let n=[lt,ut,dt],r=e.vector===!0,i=t.some(e=>e.gridKind!==`gaussian`),a=t.some(e=>e.gridKind===`gaussian`);i&&n.push(gt),a&&n.push(_t+yt),r&&(n.push(mt),i&&n.push(ht(pt)),a&&n.push(vt(pt)));for(let i=0;i<t.length;i++)n.push(St(i,t[i],e.interpolation,r));let o=t.slice(0,-1).map((e,t)=>`uniform float u_reveal${t};`).join(`
`);o&&n.push(o);let s=t.map((e,t)=>`, sampler2D tex${t}`).join(``),c=[];for(let e=t.length-1;e>=0;e--){let n=e===t.length-1?`1.0`:`u_reveal${e}`;c.push(`	{
		float v = sampleValue${e}(tex${e}, lat, lon);
		if (!isMissing(v)) {
			value = isMissing(value) ? v : mix(value, v, ${n});
		}
	}`)}if(n.push(`
float blendedValue(float lat, float lon${s}) {
	float value = MISSING;
${c.join(`
`)}
	return value;
}`),r){let e=t.map((e,t)=>`, sampler2D magnitude${t}, sampler2D direction${t}`).join(``),r=[];for(let e=t.length-1;e>=0;e--){let n=e===t.length-1?`1.0`:`u_reveal${e}`;r.push(`	{
		vec2 v = sampleVector${e}(magnitude${e}, direction${e}, lat, lon);
		if (!isMissing(v.x)) {
			value = isMissing(value.x) ? v : mix(value, v, ${n});
		}
	}`)}n.push(`
vec2 blendedVector(float lat, float lon${e}) {
	vec2 value = vec2(MISSING);
${r.join(`
`)}
	return value;
}`)}return n.join(`
`)},wt=e=>{let t=e.layers,n=t.length===1,r=t[0].gridKind===`latband`,i=[`#version 300 es`,`precision highp float;`,`precision highp int;`,`precision highp sampler2D;`];i.push(r?lt:Ct(e));let a=!n&&e.temporal===!0,o=t.map((e,t)=>`, u_values${t}`).join(``),s=n?`, u_valuesPrev`:t.map((e,t)=>`, u_valuesPrev${t}`).join(``),c=r?`latbandValue(${st(e.interpolation,``)})`:`blendedValue(lat, lon${o})`,l=r?`latbandValue(${st(e.interpolation,`Prev`)})`:`blendedValue(lat, lon${s})`,u=n||a?`
	if (u_mix < 1.0) {
		float vPrev = ${l};
		if (!isMissing(value) && !isMissing(vPrev)) {
			value = mix(vPrev, value, u_mix);
		} else if (isMissing(value)) {
			value = vPrev;
		}
	}`:``,d=n?(r?``:`uniform sampler2D u_valuesPrev;
`)+`uniform float u_mix; // 0 = previous, 1 = current`:a?t.map((e,t)=>`uniform sampler2D u_valuesPrev${t};`).join(`
`)+`
uniform float u_mix; // 0 = previous, 1 = current`:``,f=e.contours?`
uniform float u_contourStep;        // > 0: lines at every multiple of it
uniform float u_contourLevels[48];  // explicit levels when count > 0
uniform int u_contourCount;
uniform float u_contourMinGap;      // smallest level spacing, for crowding fade
uniform vec3 u_contourColor;
uniform vec4 u_contourAlpha;        // per class: other, xmod0, xmod1, xmod2
uniform vec4 u_contourWidth;        // line width in px per class
uniform vec3 u_contourMods;
uniform float u_contourOpacity;

bool isLevelMultiple(float level, float modulo) {
	return abs(level - modulo * floor(level / modulo + 0.5)) < 0.01;
}`:``,p=e.contours?`
	if (u_contourOpacity > 0.0) {
		float cv = value + u_halfQuantum;
		float level;
		float dist;
		if (u_contourCount > 0) {
			dist = 1.0e30;
			level = 0.0;
			for (int i = 0; i < 48; i++) {
				if (i >= u_contourCount) break;
				float d = abs(cv - u_contourLevels[i]);
				if (d < dist) { dist = d; level = u_contourLevels[i]; }
			}
		} else {
			level = u_contourStep * floor(cv / u_contourStep + 0.5);
			dist = abs(cv - level);
		}
		float lineAlpha = u_contourAlpha.x;
		float widthPx = u_contourWidth.x;
		if (isLevelMultiple(level, u_contourMods.z)) {
			lineAlpha = u_contourAlpha.w; widthPx = u_contourWidth.w;
		} else if (isLevelMultiple(level, u_contourMods.y)) {
			lineAlpha = u_contourAlpha.z; widthPx = u_contourWidth.z;
		} else if (isLevelMultiple(level, u_contourMods.x)) {
			lineAlpha = u_contourAlpha.y; widthPx = u_contourWidth.y;
		}
		float vw = max(contourVW, 1.0e-12);
		float coverage = clamp(widthPx * 0.5 + 0.75 - dist / vw, 0.0, 1.0);
		// Fade out as neighbouring lines crowd below ~7px apart (this also
		// suppresses the huge derivatives at missing-data edges, and rough
		// fields — e.g. orographic noise — where per-pixel gradients flicker).
		coverage *= smoothstep(3.0, 7.0, u_contourMinGap / vw);
		float lineA = coverage * lineAlpha * u_contourOpacity;
		fragColor = vec4(
			u_contourColor * lineA + fragColor.rgb * (1.0 - lineA),
			lineA + fragColor.a * (1.0 - lineA)
		);
	}`:``,m=e.clipMask?`
uniform sampler2D u_clipMask;
// (x0, y0, 1/w, 1/h) of the mask rectangle in mercator [0..1] space.
uniform vec4 u_clipMaskRect;`:``,h=e.clipMask?`
	float clipDx = v_mercator.x - u_clipMaskRect.x;
	clipDx -= floor(clipDx);
	vec2 clipUv = vec2(clipDx * u_clipMaskRect.z, (v_mercator.y - u_clipMaskRect.y) * u_clipMaskRect.w);
	float clipMaskA = (clipUv.x > 1.0 || clipUv.y < 0.0 || clipUv.y > 1.0)
		? 0.0
		: texture(u_clipMask, clipUv).a;
	if (clipMaskA <= 0.004) {
		fragColor = vec4(0.0);
		return;
	}`:``,g=e.clipMask?`
	fragColor *= clipMaskA;`:``;return i.push(`
${d}
${f}
${m}

uniform sampler2D u_lut;
// (min, 1 / (max - min), texcoord offset, texcoord scale) — the last two map
// the normalised position onto texel centres of the 1D LUT.
uniform vec4 u_lutRange;
uniform float u_halfQuantum;
uniform float u_opacity;
// Optional geographic clip: (west, south, east, north), west past east when
// the box crosses the antimeridian; disabled = +-1e9.
uniform vec4 u_clipBounds;

in vec2 v_mercator;
out vec4 fragColor;
${r?ct(e.interpolation):``}
void main() {
	float lat = mercToLat(v_mercator.y);
	// The quad carries natural-direction longitudes, so antimeridian-crossing
	// grids simply exceed 180 degrees here and stay continuous for the grid math.
	float lon = v_mercator.x * 360.0 - 180.0;

	// Longitude as the offset from the west edge folded into one world, so a
	// box with west past east crosses the antimeridian like the CPU tester's;
	// the disabled sentinel spans more than a world and passes everything.
	float clipSpan = u_clipBounds.z - u_clipBounds.x;
	if (clipSpan < 0.0) clipSpan += 360.0;
	if (lat < u_clipBounds.y || lat > u_clipBounds.w ||
		mod(lon - u_clipBounds.x, 360.0) > clipSpan) {
		fragColor = vec4(0.0);
		return;
	}
${h}
	float value = ${c};
${u}
${e.contours?`	// Sampled before the divergent return below, so quad derivatives are valid
	float contourVW = fwidth(value);`:``}
	// Left untouched rather than cleared: in a composite drawn layer by layer
	// (CompositeTarget) the coarser layer below shows where this one has no data.
	if (isMissing(value)) discard;

	float t = clamp((value + u_halfQuantum - u_lutRange.x) * u_lutRange.y, 0.0, 1.0);
	vec4 color = texture(u_lut, vec2(u_lutRange.z + t * u_lutRange.w, 0.5));
	float a = color.a * u_opacity;
	// Premultiplied output: matches both MapLibre's custom layer blend state and
	// the default premultiplied WebGL canvas compositing of a WebGL canvas.
	fragColor = vec4(color.rgb * a, a);
${p}${g}
}`),i.join(`
`)},Tt=()=>new Promise(e=>{let t=setTimeout(e,100);requestAnimationFrame(()=>{clearTimeout(t),e()})}),Et=new WeakMap,J=e=>{let t=Et.get(e);return t===void 0&&(t=e.getParameter(e.MAX_TEXTURE_SIZE),Et.set(e,t)),t},Y=(e,t,n)=>{if(e<=n&&t<=n)return{width:e,height:t,packed:!1};let r=Math.ceil(e*t/n);if(!(r>n))return{width:n,height:r,packed:!0}},Dt=e=>({gridKind:e.gridUniforms.gridKind,projectionName:e.gridUniforms.projectionName}),Ot=(e,t,n,r)=>{let i=r.gridUniforms,a=q(n);e.uniform1f(t(a.reveal),r.reveal??1);let o=Y(i.nx,i.ny,J(e)),s=o?.packed?o.width:0;i.gridKind===`gaussian`?e.uniform4i(t(a.gauss),i.gauss[0],i.gauss[1],s||i.gauss[2],i.gauss[3]):(e.uniform2i(t(a.n),i.nx,i.ny),e.uniform1i(t(a.pack),s),e.uniform2f(t(a.origin),i.originX,i.originY),e.uniform2f(t(a.delta),i.dx,i.dy),i.gridKind===`projected`?(e.uniform4f(t(a.projA),i.projA[0],i.projA[1],i.projA[2],i.projA[3]),e.uniform4f(t(a.projB),i.projB[0],i.projB[1],i.projB[2],i.projB[3])):e.uniform2i(t(a.flags),+!!i.lonWrap,+!!i.wrapLastCellDouble))},kt=`#version 300 es
precision highp float;
in vec2 v_mercator;
out vec4 outColor;
void main() {
	outColor = vec4(v_mercator, 1.0, 1.0);
}
`,At=class e{gl;programs=new Map;depthPrograms=new Map;visibilityPrograms=new Map;meshBuffers=new Map;arrowPrograms=new Map;arrowTemplateBuffer=null;valueTextures=new WeakMap;residentTextures=new Set;textureFinalizer=new FinalizationRegistry(e=>this.deleteValueTexture(e));textureLabels=new Map;valueTextureBytes=0;valueTextureBudget;static DEFAULT_TEXTURE_CACHE_MB=256;lutTextures=new Map;static LUT_CACHE_MAX=8;clipMasks=new Map;static CLIP_MASK_CACHE_MAX=2;latbandMeshes=new Map;static LATBAND_MESH_CACHE_MAX=4;emptyVao=null;contourLevelScratch=new Float32Array(48);constructor(t,n={}){this.gl=t,this.valueTextureBudget=(n.textureCacheMb??e.DEFAULT_TEXTURE_CACHE_MB)*1024*1024}getMemoryUsage(){return{bytes:this.valueTextureBytes,budgetBytes:this.valueTextureBudget,textures:this.residentTextures.size}}setTextureBudget(e){this.valueTextureBudget=Math.max(this.valueTextureBudget,e*1024*1024)}hasTextureForLabel(e){let t=this.textureLabels.get(e);return t!==void 0&&this.residentTextures.has(t)}residentEntry(e,t,n){let r=this.valueTextures.get(e);if(r&&this.residentTextures.has(r)&&r.nx===t&&r.ny===n)return this.residentTextures.delete(r),this.residentTextures.add(r),r}getValueTexture(e,t,n,r){let i=this.residentEntry(e,t,n);if(i){for(this.labelTexture(i,r);i.uploadedRows<i.height;)this.uploadValueRows(i,e);return i.texture}let a=J(this.gl),o=Y(t,n,a);if(!o)throw Error(`gpu: grid ${t}x${n} exceeds MAX_TEXTURE_SIZE ${a} even when packed`);let{width:s,height:c}=o,l=s*c*4;this.evictValueTextures(this.valueTextureBudget-l);let u=this.allocValueTextureStorage(s,c);if(!u&&(this.evictValueTextures(0),u=this.allocValueTextureStorage(s,c),!u))throw Error(`gpu: value texture allocation failed (${s}x${c})`);let d={texture:u,nx:t,ny:n,width:s,height:c,bytes:l,uploadedRows:0};for(this.addValueTexture(e,d,r);d.uploadedRows<c;)this.uploadValueRows(d,e);return u}static WARM_SYNC_TEXELS=1<<18;static WARM_CHUNK_TEXELS=1<<19;warmScratch=new Float32Array;async warmValueTexture(t,n,r,i){let a=this.residentEntry(t,n,r);if(a){this.labelTexture(a,i),a.upload&&await a.upload;return}let o=Y(n,r,J(this.gl));if(!o)return;let{width:s,height:c}=o,l=s*c;if(l<=e.WARM_SYNC_TEXELS||typeof requestAnimationFrame>`u`){try{this.getValueTexture(t,n,r,i)}catch{}return}let u=l*4;this.evictValueTextures(this.valueTextureBudget-u);let d=this.allocValueTextureStorage(s,c);if(!d&&(this.evictValueTextures(0),d=this.allocValueTextureStorage(s,c),!d))return;let f={texture:d,nx:n,ny:r,width:s,height:c,bytes:u,uploadedRows:0};this.addValueTexture(t,f,i),f.upload=(async()=>{try{for(;f.uploadedRows<c;){if(!this.residentTextures.has(f))return;this.uploadValueRows(f,t),f.uploadedRows<c&&await Tt()}}finally{f.upload=void 0}})(),await f.upload}uploadValueRows(t,n){let r=this.gl,i=t.width,a=Math.max(1,Math.floor(e.WARM_CHUNK_TEXELS/i));this.warmScratch.length<a*i&&(this.warmScratch=new Float32Array(a*i));let o=this.warmScratch,s=t.uploadedRows,c=Math.min(a,t.height-s),l=s*i,u=c*i;for(let e=0;e<u;e++){let t=n[l+e];o[e]=Number.isFinite(t)?t:tt}r.bindTexture(r.TEXTURE_2D,t.texture),r.texSubImage2D(r.TEXTURE_2D,0,0,s,i,c,r.RED,r.FLOAT,o.subarray(0,u)),t.uploadedRows=s+c}allocValueTextureStorage(e,t){let n=this.gl,r=n.createTexture();return r?(n.bindTexture(n.TEXTURE_2D,r),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.NEAREST),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MAG_FILTER,n.NEAREST),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE),n.getError(),n.texStorage2D(n.TEXTURE_2D,1,n.R32F,e,t),n.getError()===n.NO_ERROR?(this.initValueTextureStorage(r),r):(n.deleteTexture(r),null)):null}warmClearFbo=null;warmClearSupported;initValueTextureStorage(e){let t=this.gl;if(this.warmClearSupported??=t.getExtension(`EXT_color_buffer_float`)!==null,!this.warmClearSupported||(this.warmClearFbo??=t.createFramebuffer(),!this.warmClearFbo))return;let n=t.getParameter(t.FRAMEBUFFER_BINDING),r=t.isEnabled(t.SCISSOR_TEST),i=t.getParameter(t.COLOR_WRITEMASK);r&&t.disable(t.SCISSOR_TEST),t.colorMask(!0,!0,!0,!0),t.bindFramebuffer(t.FRAMEBUFFER,this.warmClearFbo),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,e,0),t.checkFramebufferStatus(t.FRAMEBUFFER)===t.FRAMEBUFFER_COMPLETE&&t.clearBufferfv(t.COLOR,0,[tt,0,0,0]),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,null,0),t.bindFramebuffer(t.FRAMEBUFFER,n),t.colorMask(i[0],i[1],i[2],i[3]),r&&t.enable(t.SCISSOR_TEST)}addValueTexture(e,t,n){this.valueTextures.set(e,t),this.residentTextures.add(t),this.valueTextureBytes+=t.bytes,this.textureFinalizer.register(e,t,t),this.labelTexture(t,n)}labelTexture(e,t){t&&e.label!==t&&(e.label=t,this.textureLabels.set(t,e))}static MIN_RESIDENT_TEXTURES=12;evictValueTextures(t){let n=t<=0?0:e.MIN_RESIDENT_TEXTURES;for(let e of this.residentTextures){if(this.valueTextureBytes<=Math.max(0,t)||this.residentTextures.size<=n)break;this.deleteValueTexture(e)}}deleteValueTexture(e){this.residentTextures.delete(e)&&(this.textureFinalizer.unregister(e),this.gl.deleteTexture(e.texture),this.valueTextureBytes-=e.bytes,e.label&&this.textureLabels.get(e.label)===e&&this.textureLabels.delete(e.label))}getClipMask(t){if(this.clipMasks.has(t))return this.clipMasks.get(t);let n=this.gl,r,i=Ze(t);if(i){let e=n.createTexture();e&&(n.bindTexture(n.TEXTURE_2D,e),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MAG_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE),n.texImage2D(n.TEXTURE_2D,0,n.RGBA,n.RGBA,n.UNSIGNED_BYTE,i.canvas),r={texture:e,rect:i.rect})}for(this.clipMasks.set(t,r);this.clipMasks.size>e.CLIP_MASK_CACHE_MAX;){let e=this.clipMasks.keys().next().value,t=this.clipMasks.get(e);t&&n.deleteTexture(t.texture),this.clipMasks.delete(e)}return r}getLatBandMesh(t){let n=this.latbandMeshes.get(t);if(n)return this.latbandMeshes.delete(t),this.latbandMeshes.set(t,n),n;let r=this.gl;if(J(r)<4096)throw Error(`gpu: a native grid needs MAX_TEXTURE_SIZE ${W}`);let{mercator:i,polygons:a,centres:o}=t,s={points:this.meshTexture(i,2,r.RG32F,r.RG,r.FLOAT),polygons:this.meshTexture(a,4,r.RGBA32UI,r.RGBA_INTEGER,r.UNSIGNED_INT),centres:this.meshTexture(o,2,r.RG32F,r.RG,r.FLOAT)};for(this.latbandMeshes.set(t,s);this.latbandMeshes.size>e.LATBAND_MESH_CACHE_MAX;){let[e,t]=this.latbandMeshes.entries().next().value;r.deleteTexture(t.points),r.deleteTexture(t.polygons),r.deleteTexture(t.centres),r.deleteTexture(t.neighbours??null),this.latbandMeshes.delete(e)}return s}meshTexture(e,t,n,r,i){let a=this.gl,o=a.createTexture();if(!o)throw Error(`gpu: could not create mesh texture`);a.bindTexture(a.TEXTURE_2D,o),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_MIN_FILTER,a.NEAREST),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_MAG_FILTER,a.NEAREST),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_WRAP_S,a.CLAMP_TO_EDGE),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_WRAP_T,a.CLAMP_TO_EDGE);let s=Math.ceil(e.length/t),c=Math.floor(s/W),l=s-c*W;if(a.texStorage2D(a.TEXTURE_2D,1,n,W,c+ +(l>0)),c>0&&a.texSubImage2D(a.TEXTURE_2D,0,0,0,W,c,r,i,e,0),l>0){let n=c*W*t;if(e.length-n===l*t)a.texSubImage2D(a.TEXTURE_2D,0,0,c,l,1,r,i,e,n);else{let o=new e.constructor(l*t);o.set(e.subarray(n)),a.texSubImage2D(a.TEXTURE_2D,0,0,c,l,1,r,i,o,0)}}return o}getLut(t,n){let r=et(t,n),i=this.lutTextures.get(r);if(i)return this.lutTextures.delete(r),this.lutTextures.set(r,i),i;let a=this.gl,o=$e(t,n),s=a.createTexture();if(!s)throw Error(`gpu: could not create LUT texture`);let c=n?a.LINEAR:a.NEAREST;a.bindTexture(a.TEXTURE_2D,s),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_MIN_FILTER,c),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_MAG_FILTER,c),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_WRAP_S,a.CLAMP_TO_EDGE),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_WRAP_T,a.CLAMP_TO_EDGE),a.texImage2D(a.TEXTURE_2D,0,a.RGBA,o.data.length/4,1,0,a.RGBA,a.UNSIGNED_BYTE,o.data);let l={texture:s,min:o.min,max:o.max};if(this.lutTextures.set(r,l),this.lutTextures.size>e.LUT_CACHE_MAX){let e=this.lutTextures.keys().next().value;a.deleteTexture(this.lutTextures.get(e).texture),this.lutTextures.delete(e)}return l}draw(t){let n=this.gl,r=t.layers,i=r.length>1&&r.every(e=>e.prevTexture),a={layers:r.map(Dt),interpolation:t.interpolation,temporal:i,contours:t.contours!==void 0,clipMask:t.clipMask!==void 0},o=t.projection,s=o.elevation,c=this.getProgram(a,o.shaderData,s!==void 0),l=e=>c.uniforms.get(e)??null,u=r[0].mesh,d=u?void 0:this.getGeometry(c,s?.meshN??e.MESH_N),f=u?this.getLatBandMesh(u.triangulation):void 0;u?.neighbours&&f&&(f.neighbours??=this.meshTexture(u.neighbours,4,n.RGBA32UI,n.RGBA_INTEGER,n.UNSIGNED_INT)),n.useProgram(c.program),this.emptyVao??=n.createVertexArray(),n.bindVertexArray(d?d.vao:this.emptyVao);let p=0,m=(e,t)=>{n.activeTexture(n.TEXTURE0+p),n.bindTexture(n.TEXTURE_2D,t),n.uniform1i(l(e),p),p++};for(let e=0;e<r.length;e++)m(q(e).values,r[e].valuesTexture),u||Ot(n,l,e,r[e]);if(u&&f&&(m(`u_meshPolygons`,f.polygons),m(`u_meshCentres`,f.centres),m(`u_meshPoints`,f.points),K(t.interpolation)&&(m(`u_meshNeighbours`,u.neighbours&&f.neighbours||f.polygons),n.uniform1f(l(`u_meshSmooth`),+!!u.neighbours)),n.uniform1i(l(`u_meshWidth`),W),n.uniform1i(l(`u_valuesWidth`),r[0].gridUniforms.nx)),m(`u_lut`,t.lut.texture),r.length===1){let e=t.prevTexture??r[0].prevTexture;m(`u_valuesPrev`,e??r[0].valuesTexture),n.uniform1f(l(`u_mix`),e?t.mix??1:1)}else if(i){for(let e=0;e<r.length;e++)m(`u_valuesPrev${e}`,r[e].prevTexture);n.uniform1f(l(`u_mix`),t.mix??1)}A(n,l,o.data),s&&F(n,l,s,p++);let h=jt(r.map(e=>e.gridUniforms.quad));n.uniform4f(l(`u_lutRange`),t.lut.min,1/(t.lut.max-t.lut.min),.5/G,1-1/G),n.uniform1f(l(`u_halfQuantum`),t.halfQuantum),n.uniform1f(l(`u_opacity`),t.opacity);let g=t.contours;g&&(this.contourLevelScratch.fill(0),this.contourLevelScratch.set(g.levels.slice(0,48)),n.uniform1fv(l(`u_contourLevels`),this.contourLevelScratch),n.uniform1i(l(`u_contourCount`),Math.min(g.levels.length,48)),n.uniform1f(l(`u_contourStep`),g.step),n.uniform1f(l(`u_contourMinGap`),g.minGap),n.uniform3f(l(`u_contourColor`),...g.color),n.uniform4f(l(`u_contourAlpha`),...g.classAlphas),n.uniform4f(l(`u_contourWidth`),...g.classWidths),n.uniform3f(l(`u_contourMods`),...g.moduli),n.uniform1f(l(`u_contourOpacity`),g.opacity));let _=t.clipBounds;if(_?n.uniform4f(l(`u_clipBounds`),_[0],_[1],_[2],_[3]):n.uniform4f(l(`u_clipBounds`),-1e9,-1e9,1e9,1e9),t.clipMask&&(m(`u_clipMask`,t.clipMask.texture),n.uniform4f(l(`u_clipMaskRect`),...t.clipMask.rect)),u&&f){for(let e of t.worldOffsets??[0]){n.uniform1f(l(`u_worldOffset`),e),s&&P(n,l,s,e);for(let e=0;e<u.ranges.length;e+=2)n.uniform1i(l(`u_polygonOffset`),u.ranges[e]),n.drawArrays(n.TRIANGLES,0,18*u.ranges[e+1])}n.bindVertexArray(null)}else{for(let e of t.worldOffsets??[0]){let t=h;s&&(t=N(s.bounds,e),t[2]<=t[0]+1e-9||t[3]<=t[1]+1e-9||t[2]<=h[0]||t[0]>=h[2]||t[3]<=h[1]||t[1]>=h[3])||(n.uniform4f(l(`u_quad`),t[0],t[1],t[2],t[3]),n.uniform1f(l(`u_worldOffset`),e),n.drawElements(n.TRIANGLES,d.indexCount,n.UNSIGNED_INT,0))}n.bindVertexArray(null)}}drawSurfaceDepth(e,t){let n=e.elevation;if(!n)return;let r=this.gl,i=this.getDepthProgram(e.shaderData),a=e=>i.uniforms.get(e)??null,o=this.getGeometry(i,n.meshN);r.useProgram(i.program),r.bindVertexArray(o.vao),A(r,a,e.data),F(r,a,n,0);for(let e of t){let t=N(n.bounds,e);t[2]<=t[0]+1e-9||t[3]<=t[1]+1e-9||(r.uniform4f(a(`u_quad`),t[0],t[1],t[2],t[3]),r.uniform1f(a(`u_worldOffset`),e),r.drawElements(r.TRIANGLES,o.indexCount,r.UNSIGNED_INT,0))}r.bindVertexArray(null)}drawSurfaceVisibility(e,t,n){let r=e.elevation;if(!r)return;let i=this.gl,a=this.getAuxProgram(this.visibilityPrograms,e.shaderData,`#version 300 es
${e.shaderData.vertexShaderPrelude}
${e.shaderData.define}
${M(!0)}
${fe}`,pe),o=e=>a.uniforms.get(e)??null,s=this.getGeometry(a,r.meshN);i.useProgram(a.program),i.bindVertexArray(s.vao),A(i,o,e.data),F(i,o,r,0),i.activeTexture(i.TEXTURE1),i.bindTexture(i.TEXTURE_2D,t),i.uniform1i(o(`u_depth`),1),i.uniform2f(o(`u_depthRange`),n[0],n[1]),i.uniform4f(o(`u_quad`),...r.bounds),i.drawElements(i.TRIANGLES,s.indexCount,i.UNSIGNED_INT,0),i.bindVertexArray(null)}getDepthProgram(e){return this.getAuxProgram(this.depthPrograms,e,it(e,!0),kt)}getAuxProgram(e,t,n,r){let i=j(t,!0),a=e.get(i);if(a)return a;let o={...O(this.gl,n,r),vaos:new Map};return e.set(i,o),o}createArrowInstances(){let e=this.gl.createBuffer();if(!e)throw Error(`gpu: could not create arrow instance buffer`);return{buffer:e,capacityBytes:0,count:0,vaos:new Map}}deleteArrowInstances(e){let t=this.gl;t.deleteBuffer(e.buffer);for(let n of e.vaos.values())t.deleteVertexArray(n);e.vaos.clear(),e.count=0}setArrowInstances(e,t){let n=this.gl;n.bindBuffer(n.ARRAY_BUFFER,e.buffer),t.byteLength>e.capacityBytes?(n.bufferData(n.ARRAY_BUFFER,t,n.DYNAMIC_DRAW),e.capacityBytes=t.byteLength):n.bufferSubData(n.ARRAY_BUFFER,0,t),e.count=t.length/13}drawArrows(e){let t=e.instances;if(t.count===0)return;let n=this.gl,{shaderData:r,data:i,elevation:a}=e.projection,o=this.getArrowProgram(r,a!==void 0),s=e=>o.uniforms.get(e)??null;n.useProgram(o.program),n.bindVertexArray(this.getArrowVao(t,r,a!==void 0)),A(n,s,i),a&&F(n,s,a,0),n.uniform1f(s(`u_mix`),e.mix),n.uniform1f(s(`u_zoomFrac`),e.zoomFrac),n.uniform1f(s(`u_sizePx`),e.sizePx),n.uniform2f(s(`u_viewport`),e.viewport[0],e.viewport[1]),n.uniform1f(s(`u_refStepPx`),e.refStepPx),n.uniform3f(s(`u_color`),e.color[0],e.color[1],e.color[2]),n.uniform1f(s(`u_opacity`),e.opacity);for(let r of e.worldOffsets??[0])n.uniform1f(s(`u_worldOffset`),r),a&&P(n,s,a,r),n.drawArraysInstanced(n.TRIANGLES,0,Ce.length/3,t.count);n.bindVertexArray(null)}dispose(){let e=this.gl;for(let e of this.residentTextures)this.deleteValueTexture(e);this.textureLabels.clear();for(let{texture:t}of this.lutTextures.values())e.deleteTexture(t);this.lutTextures.clear();for(let t of this.clipMasks.values())t&&e.deleteTexture(t.texture);this.clipMasks.clear();for(let{points:t,polygons:n,centres:r,neighbours:i}of this.latbandMeshes.values())e.deleteTexture(t),e.deleteTexture(n),e.deleteTexture(r),e.deleteTexture(i??null);this.latbandMeshes.clear(),this.emptyVao&&=(e.deleteVertexArray(this.emptyVao),null);for(let{program:t,vaos:n}of[...this.programs.values(),...this.depthPrograms.values(),...this.visibilityPrograms.values()]){e.deleteProgram(t);for(let{vao:t}of n.values())e.deleteVertexArray(t)}this.programs.clear(),this.depthPrograms.clear(),this.visibilityPrograms.clear();for(let{program:t}of this.arrowPrograms.values())e.deleteProgram(t);this.arrowPrograms.clear();for(let t of this.meshBuffers.values())e.deleteBuffer(t.vertices),e.deleteBuffer(t.indices);this.meshBuffers.clear(),this.arrowTemplateBuffer&&=(e.deleteBuffer(this.arrowTemplateBuffer),null),this.warmClearFbo&&=(e.deleteFramebuffer(this.warmClearFbo),null)}static MESH_N=128;getMeshBuffers(e){let t=this.meshBuffers.get(e);if(t)return t;let n=this.gl,r=new Float32Array((e+1)*(e+1)*2),i=0;for(let t=0;t<=e;t++)for(let n=0;n<=e;n++)r[i++]=n/e,r[i++]=t/e;let a=new Uint32Array(e*e*6);i=0;for(let t=0;t<e;t++)for(let n=0;n<e;n++){let r=t*(e+1)+n,o=r+1,s=r+e+1,c=s+1;a[i++]=r,a[i++]=s,a[i++]=o,a[i++]=o,a[i++]=s,a[i++]=c}let o=n.createBuffer(),s=n.createBuffer();if(!o||!s)throw Error(`gpu: could not create mesh buffers`);n.bindBuffer(n.ARRAY_BUFFER,o),n.bufferData(n.ARRAY_BUFFER,r,n.STATIC_DRAW),n.bindBuffer(n.ELEMENT_ARRAY_BUFFER,s),n.bufferData(n.ELEMENT_ARRAY_BUFFER,a,n.STATIC_DRAW),n.bindBuffer(n.ELEMENT_ARRAY_BUFFER,null);let c={vertices:o,indices:s,indexCount:i};return this.meshBuffers.set(e,c),c}getProgram(e,t,n){let r=`${nt(e)}|${j(t,n)}`,i=this.programs.get(r);if(i)return i;let a=e.layers[0].gridKind===`latband`?ot(t,n,K(e.interpolation)):it(t,n),o={...O(this.gl,a,wt(e)),vaos:new Map};return this.programs.set(r,o),o}getGeometry(e,t){let n=e.vaos.get(t);if(n)return n;let r=this.gl,i=r.createVertexArray();if(!i)throw Error(`gpu: could not create VAO`);r.bindVertexArray(i);let a=this.getMeshBuffers(t);r.bindBuffer(r.ARRAY_BUFFER,a.vertices),r.bindBuffer(r.ELEMENT_ARRAY_BUFFER,a.indices);let o=r.getAttribLocation(e.program,`a_uv`);r.enableVertexAttribArray(o),r.vertexAttribPointer(o,2,r.FLOAT,!1,0,0),r.bindVertexArray(null);let s={vao:i,indexCount:a.indexCount};return e.vaos.set(t,s),s}getArrowProgram(e,t){let n=j(e,t),r=this.arrowPrograms.get(n);if(r)return r;let i=O(this.gl,Te(e,t),Ee,`gpu arrows`);return this.arrowPrograms.set(n,i),i}getArrowVao(e,t,n){let r=j(t,n),i=e.vaos.get(r);if(i)return i;let a=this.gl,{program:o}=this.getArrowProgram(t,n);if(!this.arrowTemplateBuffer){let e=a.createBuffer();if(!e)throw Error(`gpu: could not create arrow template buffer`);a.bindBuffer(a.ARRAY_BUFFER,e),a.bufferData(a.ARRAY_BUFFER,Ce,a.STATIC_DRAW),this.arrowTemplateBuffer=e}let s=a.createVertexArray();if(!s)throw Error(`gpu: could not create arrow VAO`);a.bindVertexArray(s),a.bindBuffer(a.ARRAY_BUFFER,this.arrowTemplateBuffer);let c=a.getAttribLocation(o,`a_template`);a.enableVertexAttribArray(c),a.vertexAttribPointer(c,3,a.FLOAT,!1,0,0),a.bindBuffer(a.ARRAY_BUFFER,e.buffer);let l=(e,t,n)=>{let r=a.getAttribLocation(o,e);r<0||(a.enableVertexAttribArray(r),a.vertexAttribPointer(r,t,a.FLOAT,!1,52,n*4),a.vertexAttribDivisor(r,1))};return l(`a_anchor`,2,0),l(`a_prev`,4,2),l(`a_cur`,4,6),l(`a_alpha`,2,10),l(`a_threshold`,1,12),a.bindVertexArray(null),e.vaos.set(r,s),s}},jt=e=>{let t=1/0,n=1/0,r=-1/0,i=-1/0;for(let[a,o,s,c]of e)t=Math.min(t,a),n=Math.min(n,o),r=Math.max(r,s),i=Math.max(i,c);return[t,n,r,i]},Mt=`#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 v_uv;
uniform sampler2D u_trail;
uniform float u_fade;
// Homography mapping current screen NDC to the previous frame's NDC: the
// mercator plane -> screen mapping is projective, so a camera move (pan, zoom,
// rotate, pitch) reprojects the trail history instead of discarding it.
uniform mat3 u_reproject;
out vec4 outColor;
void main() {
	vec3 p = u_reproject * vec3(v_uv * 2.0 - 1.0, 1.0);
	if (p.z <= 0.0) {
		outColor = vec4(0.0);
		return;
	}
	vec2 uv = (p.xy / p.z) * 0.5 + 0.5;
	if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
		outColor = vec4(0.0);
		return;
	}
	// Quantised decay: a plain multiply stalls above zero in 8-bit rounding and
	// leaves permanent ghost trails; flooring guarantees every step decreases.
	outColor = floor(texture(u_trail, uv) * 255.0 * u_fade) / 255.0;
}
`,Nt=`#version 300 es
precision mediump float;
in vec2 v_uv;
uniform sampler2D u_trail;
uniform float u_opacity;
out vec4 outColor;
void main() {
	// The trail accumulates premultiplied colour; scale both parts together.
	outColor = texture(u_trail, v_uv) * u_opacity;
}
`,Pt=`
layout(location = 0) in vec2 a_uv;
// Mercator window of the intermediate texture: (x0, y0, x1, y1).
uniform vec4 u_window;
out vec4 v_prevClip;
void main() {
	vec2 merc = mix(u_window.xy, u_window.zw, a_uv);
	v_prevClip = projectPoint(merc);
	gl_Position = vec4(a_uv * 2.0 - 1.0, 0.0, 1.0);
}
`,Ft=`#version 300 es
precision highp float;
precision highp sampler2D;
in vec4 v_prevClip;
uniform sampler2D u_trail;
out vec4 outColor;
void main() {
	// Behind the camera or beyond the far plane (the globe's back side is
	// pushed there by the prelude's clipping plane): no usable history.
	if (v_prevClip.w <= 0.0 || abs(v_prevClip.z) > v_prevClip.w) {
		outColor = vec4(0.0);
		return;
	}
	vec2 uv = (v_prevClip.xy / v_prevClip.w) * 0.5 + 0.5;
	if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
		outColor = vec4(0.0);
		return;
	}
	outColor = texture(u_trail, uv);
}
`,It=`
layout(location = 0) in vec2 a_uv;
uniform vec4 u_window;
out vec2 v_wuv;
void main() {
	vec2 merc = mix(u_window.xy, u_window.zw, a_uv);
	v_wuv = a_uv;
	gl_Position = projectPoint(merc);
}
`,Lt=`#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 v_wuv;
uniform sampler2D u_warp;
uniform float u_fade;
out vec4 outColor;
void main() {
	// Same quantised decay as the flat fade pass.
	outColor = floor(texture(u_warp, v_wuv) * 255.0 * u_fade) / 255.0;
}
`,Rt=96,zt=e=>({mainMatrix:Float32Array.from(e.mainMatrix),fallbackMatrix:Float32Array.from(e.fallbackMatrix),tileMercatorCoords:[...e.tileMercatorCoords],clippingPlane:[...e.clippingPlane],projectionTransition:e.projectionTransition}),Bt=(e,t)=>{if(e.projectionTransition!==t.projectionTransition)return!1;for(let n=0;n<16;n++)if(e.mainMatrix[n]!==t.mainMatrix[n]||e.fallbackMatrix[n]!==t.fallbackMatrix[n])return!1;for(let n=0;n<4;n++)if(e.tileMercatorCoords[n]!==t.tileMercatorCoords[n]||e.clippingPlane[n]!==t.clippingPlane[n])return!1;return!0},Vt=(e,t)=>{let n=e.layers,r=n.map((e,t)=>`uniform sampler2D u_directions${t};`).join(`
`),i=`
	vec2 flow = blendedVector(lat, lon${n.map((e,t)=>`, u_values${t}, u_directions${t}`).join(``)});${t?`
	if (u_mix < 1.0) {
		vec2 flowPrev = blendedVector(lat, lon, u_valuesPrev0, u_directionsPrev0);
		if (!isMissing(flow.x) && !isMissing(flowPrev.x)) {
			flow = mix(flowPrev, flow, u_mix);
		}
	}`:``}
	float u = flow.x;
	float v = flow.y;

	bool missing = isMissing(u);
	float w = s.w;
	if (!missing) {
		// +u is east (+x); +v is north, which decreases mercator y. The globe
		// shows a mercator step cos(lat) smaller: compensate so high-latitude
		// particles keep their screen speed instead of freezing near the poles.
		float boost = mix(1.0, 1.0 / max(cos(radians(lat)), 0.05), u_globe);
		vec2 d = vec2(u, -v);
		pos += d * (u_speedMerc * boost);
		// Motion bearing for the dash rendering (y down the screen).
		if (length(d) > 1e-6) w = atan(d.x, d.y);
		// Calm thinning: near-static particles age faster, so their
		// steady-state density drops by the same factor — dead-air zones
		// don't fill up with idle clutter.
		if (u_calm.x > 0.0) {
			float aging = mix(u_calm.y, 1.0, smoothstep(0.0, u_calm.x, length(d)));
			age += u_dt * (aging - 1.0);
		}
	}`;return`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
${Ct({...e,vector:!0})}
${r}
${t?`uniform sampler2D u_valuesPrev0;
uniform sampler2D u_directionsPrev0;
uniform float u_mix;`:``}
// (calm magnitude threshold, aging factor below it); x <= 0 disables
uniform vec2 u_calm;

uniform sampler2D u_state;
uniform float u_dt;        // seconds of this step
uniform uint u_frame;      // frame counter, fresh randomness per step
uniform float u_speedMerc; // mercator displacement per (m/s) this step
uniform float u_maxAge;    // mean lifetime in seconds
uniform vec4 u_bounds;     // respawn window (x0, y0, x1, y1); x0 may be negative
// Shed probability this step: when the window grows (zoom-out) the surplus
// redistributes immediately instead of lingering as a dense cluster of the
// old viewport. 1 - oldArea/newArea keeps the density per screen constant.
uniform float u_shed;
uniform float u_budget;    // alive share 0..1 (limited-area domain zoomed out)
uniform float u_churn;     // aging multiplier; > 1 turns the population over
                           // quickly after a data-identity change
uniform float u_globe;     // projection transition: 0 flat mercator, 1 globe
// Terrain: ground visibility map (0 hidden behind a ridge, 1 visible) and
// its rectangle (x0, y0, 1/w, 1/h) in mercator, laid out in the view's world
// copies; enabled 0 leaves everything visible.
uniform float u_visibilityEnabled;
uniform sampler2D u_visibility;
uniform vec4 u_visibilityRect;
// Respawn distribution: 0 uniform over the mercator window; tilted views
// draw uniformly over the SCREEN instead — 1 flat map (screen -> mercator
// plane by the inverse homography), 2 terrain (screen-space ground map:
// mercator position per pixel; y stays 0 where nothing was drawn, and no
// ground lies on the mercator square's top edge).
uniform float u_spawnMode;
uniform mat3 u_spawnInv;
uniform sampler2D u_ground;

out vec4 outState;

bool hiddenGround(vec2 pos) {
	if (u_visibilityEnabled < 0.5) return false;
	vec2 p = (pos - u_visibilityRect.xy) * u_visibilityRect.zw;
	if (p.x < 0.0) p.x += u_visibilityRect.z;
	else if (p.x > 1.0) p.x -= u_visibilityRect.z;
	if (p.x < 0.0 || p.y < 0.0 || p.x > 1.0 || p.y > 1.0) return false;
	return texture(u_visibility, p).r < 0.5;
}

// Integer hash (lowbias32). NOT the classic fract(sin(dot)) hash: that one
// derives every draw from a single scalar, so a respawn's x and y are two
// offsets of the same 1-parameter curve — particles are born in collinear
// chains that then advect together as beaded streams.
uint hashU(uint x) {
	x ^= x >> 16u;
	x *= 0x7feb352du;
	x ^= x >> 15u;
	x *= 0x846ca68bu;
	x ^= x >> 16u;
	return x;
}

// Inverse of mercToLat; input stays within the mercator latitude clamp.
float latToMerc(float latDeg) {
	return 0.5 - log(tan(PI * 0.25 + radians(latDeg) * 0.5)) / (2.0 * PI);
}

void main() {
	vec4 s = texelFetch(u_state, ivec2(gl_FragCoord.xy), 0);

	// Budget gate: each slot has a fixed hash; slots above the budget park as
	// dead (age 0 hides them in the draw passes) and revive from where they
	// were once the budget rises again. Checked before the field sampling so
	// gated slots also skip that cost.
	if (u_budget < 1.0) {
		uint slot = hashU(uint(gl_FragCoord.y) * 8192u + uint(gl_FragCoord.x) + 1u);
		if (float(slot) * (1.0 / 4294967296.0) > u_budget) {
			outState = vec4(s.xy, 0.0, s.w);
			return;
		}
	}

	vec2 pos = s.xy;
	float age = s.z + u_dt * u_churn;

	float lat = mercToLat(pos.y);
	float lon = pos.x * 360.0 - 180.0;
${i}

	// Inside test, wrap-aware in x: the offset from the window's west edge,
	// wrapped into one world, must not exceed the window span.
	float spanX = u_bounds.z - u_bounds.x;
	float offX = fract(pos.x - u_bounds.x);
	bool outside = offX > spanX || pos.y < u_bounds.y || pos.y > u_bounds.w;

	// Independent draws from a per-particle, per-frame RNG stream.
	uint rng = hashU((uint(gl_FragCoord.y) * 8192u + uint(gl_FragCoord.x)) ^ hashU(u_frame));
	rng = hashU(rng);
	float life = u_maxAge * (0.3 + 1.4 * float(rng) * (1.0 / 4294967296.0));
	rng = hashU(rng);
	bool shed = float(rng) * (1.0 / 4294967296.0) < u_shed;
	// Hidden ground counts like missing data: the respawn retries until it
	// lands on visible ground, so the population lives where it can be seen.
	if (missing || outside || shed || age > life || hiddenGround(pos)) {
		rng = hashU(rng);
		float rx = float(rng) * (1.0 / 4294967296.0);
		rng = hashU(rng);
		float ry = float(rng) * (1.0 / 4294967296.0);
		if (u_spawnMode > 0.5) {
			bool sky;
			vec2 candidate;
			if (u_spawnMode > 1.5) {
				vec2 g = texture(u_ground, vec2(rx, ry)).xy;
				sky = g.y <= 0.0;
				candidate = g;
			} else {
				vec3 m = u_spawnInv * vec3(rx * 2.0 - 1.0, ry * 2.0 - 1.0, 1.0);
				sky = m.z <= 0.0;
				candidate = m.xy / m.z;
			}
			float offC = fract(candidate.x - u_bounds.x);
			if (sky || offC > spanX || candidate.y < u_bounds.y || candidate.y > u_bounds.w) {
				// No usable ground under this pixel: park at the window's far
				// edge (outside, age 0) and draw again next step.
				outState = vec4(0.0, 1.0, 0.0, w);
				return;
			}
			outState = vec4(fract(candidate.x), candidate.y, 0.0, w);
			return;
		}
		float y = mix(u_bounds.y, u_bounds.w, ry);
		if (u_globe > 0.0) {
			// Equal-area vertical draw (uniform in sin lat): a mercator-uniform
			// draw over-samples high latitudes and piles spawns onto the poles
			// when the globe shows true angular distances.
			float sinNorth = sin(radians(mercToLat(u_bounds.y)));
			float sinSouth = sin(radians(mercToLat(u_bounds.w)));
			float yArea = latToMerc(degrees(asin(mix(sinSouth, sinNorth, ry))));
			y = mix(y, yArea, u_globe);
		}
		pos = vec2(u_bounds.x + spanX * rx, y);
		// Age 0 marks a fresh spawn; the draw pass hides it for one frame so a
		// particle respawning on missing data never flashes anywhere.
		age = 0.0;
	}

	outState = vec4(fract(pos.x), clamp(pos.y, 0.0, 1.0), age, w);
}
`},Ht=`
uniform sampler2D u_state;
uniform int u_stateW;
uniform float u_sizePx;

out float v_alive;
out vec2 v_merc;

void main() {
	vec4 s = texelFetch(u_state, ivec2(gl_VertexID % u_stateW, gl_VertexID / u_stateW), 0);
	v_alive = s.z > 0.0 ? 1.0 : 0.0;
	v_merc = vec2(s.x, s.y);
	gl_Position = projectSurfacePoint(vec2(s.x + u_worldOffset, s.y));
	gl_PointSize = u_sizePx;
}
`,Ut=(e,t)=>`#version 300 es
${e.vertexShaderPrelude}
${e.define}
precision highp sampler2D;
${M(t)}
${Ht}`,Wt=`
uniform float u_clipMaskEnabled;
uniform sampler2D u_clipMask;
uniform vec4 u_clipMaskRect; // (x0, y0, 1/w, 1/h) in mercator [0..1]
in vec2 v_merc;
float clipMaskAlpha() {
	if (u_clipMaskEnabled < 0.5) return 1.0;
	float dx = v_merc.x - u_clipMaskRect.x;
	dx -= floor(dx);
	vec2 uv = vec2(dx * u_clipMaskRect.z, (v_merc.y - u_clipMaskRect.y) * u_clipMaskRect.w);
	return (uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) ? 0.0 : texture(u_clipMask, uv).a;
}
`,Gt=`#version 300 es
precision highp float;
precision highp sampler2D;
in float v_alive;
uniform vec3 u_color;
out vec4 outColor;
${Wt}
void main() {
	vec2 d = gl_PointCoord * 2.0 - 1.0;
	float a = v_alive * (1.0 - smoothstep(0.5, 1.0, length(d))) * clipMaskAlpha();
	outColor = vec4(u_color * a, a);
}
`,Kt=`
uniform sampler2D u_state;
uniform int u_stateW;
uniform vec2 u_viewport; // device px
uniform float u_sizePx;  // dash width, device px
uniform float u_dashLen; // dash length, device px

out vec2 v_uv;
out float v_alpha;
out vec2 v_merc;

void main() {
	vec4 s = texelFetch(u_state, ivec2(gl_InstanceID % u_stateW, gl_InstanceID / u_stateW), 0);
	v_merc = vec2(s.x, s.y);
	float alive = s.z > 0.0 ? 1.0 : 0.0;
	v_alpha = alive;
	float bearing = s.w;

	int vid = gl_VertexID;
	vec2 corner = vec2(
		vid == 1 || vid == 4 || vid == 5 ? 0.5 : -0.5,
		vid == 2 || vid == 3 || vid == 5 ? 0.5 : -0.5
	);
	v_uv = corner;

	// Bearing convention matches the update pass: y down the screen.
	vec2 dir = vec2(sin(bearing), cos(bearing));
	vec2 perp = vec2(-dir.y, dir.x);
	vec2 off = dir * (corner.y * u_dashLen) + perp * (corner.x * u_sizePx);
	vec4 clip = projectSurfacePoint(vec2(s.x + u_worldOffset, s.y));
	clip.xy += vec2(off.x, -off.y) * 2.0 / u_viewport * clip.w;
	gl_Position = clip;
}
`,qt=(e,t)=>`#version 300 es
${e.vertexShaderPrelude}
${e.define}
precision highp sampler2D;
${M(t)}
${Kt}`,Jt=`#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 v_uv;
in float v_alpha;
uniform vec3 u_color;
out vec4 outColor;
${Wt}
void main() {
	float ax = 1.0 - smoothstep(0.3, 0.5, abs(v_uv.x));
	float ay = 1.0 - smoothstep(0.3, 0.5, abs(v_uv.y));
	float a = v_alpha * ax * ay * clipMaskAlpha();
	outColor = vec4(u_color * a, a);
}
`,Yt=e=>{let t=[0,1,3],n=new Float64Array(9);for(let r=0;r<3;r++)for(let i=0;i<3;i++)n[r*3+i]=e[t[r]*4+t[i]];return n},Xt=e=>{let[t,n,r,i,a,o,s,c,l]=e,u=a*l-o*c,d=o*s-i*l,f=i*c-a*s,p=t*u+n*d+r*f;if(!isFinite(p)||Math.abs(p)<1e-24)return;let m=1/p;return new Float64Array([u*m,(r*c-n*l)*m,(n*o-r*a)*m,d*m,(t*l-r*s)*m,(r*i-t*o)*m,f*m,(n*s-t*c)*m,(t*a-n*i)*m])},Zt=(e,t)=>{let n=new Float64Array(9);for(let r=0;r<3;r++)for(let i=0;i<3;i++)n[r*3+i]=e[i]*t[r*3]+e[3+i]*t[r*3+1]+e[6+i]*t[r*3+2];return n},Qt=new Float32Array([1,0,0,0,1,0,0,0,1]),$t=(e,t)=>{for(let n=0;n<9;n++)if(e[n]!==t[n])return!1;return!0},en=class e{gl;supported;state;stateW=0;trail;trailW=0;trailH=0;trailDirty=!0;trailDepth;updatePrograms=new Map;static UPDATE_PROGRAM_CACHE_MAX=4;pointPrograms=new Map;dashPrograms=new Map;fadeProgram;compositeProgram;emptyVao=null;unwarpPrograms=new Map;rewarpPrograms=new Map;warp;warpMesh=null;prevProjection;frame=0;prevBoundsArea=0;prevHomography;constructor(e){this.gl=e,this.supported=e.getExtension(`EXT_color_buffer_float`)!==null}render(e){if(!this.supported||e.layers.length===0)return;let t=this.gl,n=t.getParameter(t.FRAMEBUFFER_BINDING),r=t.getParameter(t.VIEWPORT),i=t.isEnabled(t.BLEND),a=t.isEnabled(t.DEPTH_TEST),o=t.isEnabled(t.STENCIL_TEST),s=t.isEnabled(t.SCISSOR_TEST),c=t.getParameter(t.BLEND_SRC_RGB),l=t.getParameter(t.BLEND_DST_RGB),u=t.getParameter(t.BLEND_SRC_ALPHA),d=t.getParameter(t.BLEND_DST_ALPHA);t.disable(t.BLEND),t.disable(t.DEPTH_TEST),t.disable(t.STENCIL_TEST),t.disable(t.SCISSOR_TEST),this.emptyVao??=t.createVertexArray(),t.bindVertexArray(this.emptyVao),this.ensureState(e),this.ensureTrail(),this.attachTrailDepth(e.depthTexture),this.updateParticles(e),this.drawTrail(e),t.bindFramebuffer(t.FRAMEBUFFER,n),t.viewport(r[0],r[1],r[2],r[3]),i&&t.enable(t.BLEND),a&&t.enable(t.DEPTH_TEST),o&&t.enable(t.STENCIL_TEST),s&&t.enable(t.SCISSOR_TEST),t.blendFuncSeparate(c,l,u,d),this.composite(e.opacity),t.bindVertexArray(null)}static CHURN_AGE_FACTOR=4;churnStart=0;churn(){this.churnStart=performance.now()}churnFactor(t){if(this.churnStart<=0)return 1;let n=(t.maxAgeSec??5)*1.7/e.CHURN_AGE_FACTOR;return(performance.now()-this.churnStart)/1e3>=n?(this.churnStart=0,1):e.CHURN_AGE_FACTOR}dispose(){let e=this.gl;this.deletePingPong(this.state),this.state=void 0,this.deletePingPong(this.trail),this.trail=void 0;for(let{program:t}of this.updatePrograms.values())e.deleteProgram(t);this.updatePrograms.clear();for(let{program:t}of this.pointPrograms.values())e.deleteProgram(t);this.pointPrograms.clear();for(let{program:t}of this.dashPrograms.values())e.deleteProgram(t);this.dashPrograms.clear();for(let{program:t}of this.unwarpPrograms.values())e.deleteProgram(t);this.unwarpPrograms.clear();for(let{program:t}of this.rewarpPrograms.values())e.deleteProgram(t);this.rewarpPrograms.clear(),this.warp&&=(e.deleteTexture(this.warp.texture),e.deleteFramebuffer(this.warp.fbo),void 0),this.warpMesh&&=(e.deleteVertexArray(this.warpMesh.vao),e.deleteBuffer(this.warpMesh.vertices),e.deleteBuffer(this.warpMesh.indices),null),this.prevProjection=void 0,this.fadeProgram&&e.deleteProgram(this.fadeProgram.program),this.fadeProgram=void 0,this.compositeProgram&&e.deleteProgram(this.compositeProgram.program),this.compositeProgram=void 0,this.emptyVao&&=(e.deleteVertexArray(this.emptyVao),null)}deletePingPong(e){if(!e)return;let t=this.gl;for(let n of e.textures)t.deleteTexture(n);for(let n of e.fbos)t.deleteFramebuffer(n)}createTarget(e,t,n,r,i,a,o){let s=this.gl,c=s.createTexture(),l=s.createFramebuffer();if(!c||!l)throw Error(`gpu: could not create particle target`);return s.bindTexture(s.TEXTURE_2D,c),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MIN_FILTER,o),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MAG_FILTER,o),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_S,s.CLAMP_TO_EDGE),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_T,s.CLAMP_TO_EDGE),s.texImage2D(s.TEXTURE_2D,0,n,e,t,0,r,i,a),s.bindFramebuffer(s.FRAMEBUFFER,l),s.framebufferTexture2D(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0,s.TEXTURE_2D,c,0),{texture:c,fbo:l}}ensureState(e){let t=Math.max(2,Math.ceil(Math.sqrt(e.config.count)));if(this.state&&this.stateW===t)return;this.deletePingPong(this.state),this.stateW=t;let[n,r,i,a]=e.bounds,o=e.config.maxAgeSec??5,s=e=>Math.atan(Math.sinh(Math.PI*(1-2*e)))*180/Math.PI,c=e=>.5-Math.log(Math.tan(Math.PI/4+e*Math.PI/360))/(2*Math.PI),l=Math.sin(s(r)*Math.PI/180),u=Math.sin(s(a)*Math.PI/180),d=new Float32Array(t*t*4);for(let s=0;s<t*t;s++){let t=n+(i-n)*Math.random(),f=Math.random(),p=r+(a-r)*f,m=c(Math.asin(u+(l-u)*f)*180/Math.PI);d[s*4]=t-Math.floor(t),d[s*4+1]=Math.min(1,Math.max(0,p+(m-p)*e.globe)),d[s*4+2]=o*Math.random()}let f=this.gl,p=this.createTarget(t,t,f.RGBA32F,f.RGBA,f.FLOAT,d,f.NEAREST),m=this.createTarget(t,t,f.RGBA32F,f.RGBA,f.FLOAT,d,f.NEAREST);this.state={textures:[p.texture,m.texture],fbos:[p.fbo,m.fbo],head:0}}ensureTrail(){let e=this.gl,t=e.drawingBufferWidth,n=e.drawingBufferHeight;if(this.trail&&this.trailW===t&&this.trailH===n)return;this.deletePingPong(this.trail),this.trailW=t,this.trailH=n;let r=this.createTarget(t,n,e.RGBA8,e.RGBA,e.UNSIGNED_BYTE,null,e.LINEAR),i=this.createTarget(t,n,e.RGBA8,e.RGBA,e.UNSIGNED_BYTE,null,e.LINEAR);this.trail={textures:[r.texture,i.texture],fbos:[r.fbo,i.fbo],head:0},this.warp&&(e.deleteTexture(this.warp.texture),e.deleteFramebuffer(this.warp.fbo)),this.warp=this.createTarget(t,n,e.RGBA8,e.RGBA,e.UNSIGNED_BYTE,null,e.LINEAR),this.trailDirty=!0,this.trailDepth=void 0}attachTrailDepth(e){if(e===this.trailDepth)return;let t=this.gl;for(let n of this.trail.fbos)t.bindFramebuffer(t.FRAMEBUFFER,n),t.framebufferTexture2D(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.TEXTURE_2D,e??null,0);this.trailDepth=e}getWarpMesh(){if(this.warpMesh)return this.warpMesh;let e=this.gl,t=Rt,n=new Float32Array(18818),r=0;for(let e=0;e<=t;e++)for(let i=0;i<=t;i++)n[r++]=i/t,n[r++]=e/t;let i=new Uint16Array(55296);r=0;for(let e=0;e<t;e++)for(let n=0;n<t;n++){let a=e*97+n,o=a+1,s=a+t+1,c=s+1;i[r++]=a,i[r++]=s,i[r++]=o,i[r++]=o,i[r++]=s,i[r++]=c}let a=e.createBuffer(),o=e.createBuffer(),s=e.createVertexArray();if(!a||!o||!s)throw Error(`gpu: could not create warp mesh`);return e.bindVertexArray(s),e.bindBuffer(e.ARRAY_BUFFER,a),e.bufferData(e.ARRAY_BUFFER,n,e.STATIC_DRAW),e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,o),e.bufferData(e.ELEMENT_ARRAY_BUFFER,i,e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),e.bindVertexArray(null),this.warpMesh={vao:s,vertices:a,indices:o,indexCount:r},this.warpMesh}getWarpProgram(e,t,n,r,i){let a=j(t,i),o=e.get(a);if(!o){let s=`#version 300 es
${t.vertexShaderPrelude}
${t.define}
${M(i)}
${n}`;o=O(this.gl,s,r,`gpu: particle warp`),e.set(a,o)}return o}warpTrail(e,t,n){let r=this.gl,i=this.trail,a=e.projection.shaderData,o=e.projection.elevation,s=this.getWarpMesh();r.bindVertexArray(s.vao);let c=this.getWarpProgram(this.unwarpPrograms,a,Pt,Ft,o!==void 0),l=e=>c.uniforms.get(e)??null;r.useProgram(c.program),r.bindFramebuffer(r.FRAMEBUFFER,this.warp.fbo),r.viewport(0,0,this.trailW,this.trailH),A(r,l,t),o&&F(r,l,o,1),r.uniform4f(l(`u_window`),...e.bounds),r.activeTexture(r.TEXTURE0),r.bindTexture(r.TEXTURE_2D,i.textures[i.head]),r.uniform1i(l(`u_trail`),0),r.drawElements(r.TRIANGLES,s.indexCount,r.UNSIGNED_SHORT,0);let u=this.getWarpProgram(this.rewarpPrograms,a,It,Lt,o!==void 0);l=e=>u.uniforms.get(e)??null,r.useProgram(u.program),r.bindFramebuffer(r.FRAMEBUFFER,i.fbos[1-i.head]),r.clearColor(0,0,0,0),r.clear(r.COLOR_BUFFER_BIT),A(r,l,e.projection.data),o&&F(r,l,o,1),r.uniform4f(l(`u_window`),...e.bounds),r.uniform1f(l(`u_fade`),n),r.activeTexture(r.TEXTURE0),r.bindTexture(r.TEXTURE_2D,this.warp.texture),r.uniform1i(l(`u_warp`),0),r.drawElements(r.TRIANGLES,s.indexCount,r.UNSIGNED_SHORT,0),r.bindVertexArray(this.emptyVao)}getUpdateProgram(t){let n={layers:t.layers.map(e=>Dt(e)),interpolation:`linear`},r=t.prev!==void 0&&t.layers.length===1,i=nt({...n,temporal:r}),a=this.updatePrograms.get(i);if(a)return this.updatePrograms.delete(i),this.updatePrograms.set(i,a),a;let o=O(this.gl,k,Vt(n,r),`gpu: particle update`);if(this.updatePrograms.set(i,o),this.updatePrograms.size>e.UPDATE_PROGRAM_CACHE_MAX){let e=this.updatePrograms.keys().next().value;this.gl.deleteProgram(this.updatePrograms.get(e).program),this.updatePrograms.delete(e)}return o}getPointProgram(e,t){let n=j(e,t),r=this.pointPrograms.get(n);return r||(r=O(this.gl,Ut(e,t),Gt,`gpu: particle points`),this.pointPrograms.set(n,r)),r}getDashProgram(e,t){let n=j(e,t),r=this.dashPrograms.get(n);return r||(r=O(this.gl,qt(e,t),Jt,`gpu: particle dashes`),this.dashPrograms.set(n,r)),r}updateParticles(e){let t=this.gl,n=this.state,r=this.getUpdateProgram(e),i=e=>r.uniforms.get(e)??null,a=e.prev!==void 0&&e.layers.length===1;t.useProgram(r.program),t.bindFramebuffer(t.FRAMEBUFFER,n.fbos[1-n.head]),t.viewport(0,0,this.stateW,this.stateW);let o=0,s=(e,n)=>{t.activeTexture(t.TEXTURE0+o),t.bindTexture(t.TEXTURE_2D,n),t.uniform1i(i(e),o),o++};s(`u_state`,n.textures[n.head]);for(let n=0;n<e.layers.length;n++){let r=e.layers[n];s(`u_values${n}`,r.valuesTexture),s(`u_directions${n}`,r.directionsTexture),Ot(t,i,n,r)}a&&e.prev&&(s(`u_valuesPrev0`,e.prev.valuesTexture),s(`u_directionsPrev0`,e.prev.directionsTexture),t.uniform1f(i(`u_mix`),e.mix)),t.uniform2f(i(`u_calm`),e.config.calmThreshold??0,e.config.calmThinning??3),t.uniform1f(i(`u_dt`),e.dtSeconds),this.frame=this.frame+1>>>0,t.uniform1ui(i(`u_frame`),this.frame),t.uniform1f(i(`u_speedMerc`),e.mercPerMps),t.uniform1f(i(`u_maxAge`),e.config.maxAgeSec??5),t.uniform4f(i(`u_bounds`),...e.bounds),t.uniform1f(i(`u_globe`),e.globe);let c=(e.bounds[2]-e.bounds[0])*(e.bounds[3]-e.bounds[1]),l=this.prevBoundsArea>0&&c>this.prevBoundsArea?1-this.prevBoundsArea/c:0;this.prevBoundsArea=c,t.uniform1f(i(`u_shed`),l),t.uniform1f(i(`u_budget`),Math.min(1,Math.max(0,e.budget??1))),t.uniform1f(i(`u_churn`),this.churnFactor(e.config));let u=e.visibility;t.uniform1f(i(`u_visibilityEnabled`),+!!u),u&&(s(`u_visibility`,u.texture),t.uniform4f(i(`u_visibilityRect`),...u.rect));let d=0;if(e.screenSpawn&&e.globe<=0){if(e.screenSpawn.groundMap)d=2,s(`u_ground`,e.screenSpawn.groundMap);else{let n=Xt(Yt(e.projection.data.mainMatrix));n&&(d=1,t.uniformMatrix3fv(i(`u_spawnInv`),!1,Float32Array.from(n)))}}t.uniform1f(i(`u_spawnMode`),d),t.drawArrays(t.TRIANGLES,0,3),n.head=1-n.head}drawTrail(e){let t=this.gl,n=this.trail,r=this.state,i=e.projection.data,a=e.projection.elevation,o=a!==void 0,s=i.projectionTransition>0,c=Qt,l;if(s||o){this.prevHomography=void 0;let t=j(e.projection.shaderData,o),n=zt(i),r=this.prevProjection;!r||r.variant!==t?this.trailDirty=!0:Bt(r.data,n)||(l=r.data),this.prevProjection={variant:t,data:n}}else{this.prevProjection=void 0;let e=Yt(i.mainMatrix),t=this.prevHomography;if(t&&!$t(t,e)){let n=Xt(e);n?c=Float32Array.from(Zt(t,n)):this.trailDirty=!0}else t||(this.trailDirty=!0);this.prevHomography=e}if(this.trailDirty){this.trailDirty=!1,t.clearColor(0,0,0,0);for(let e of n.fbos)t.bindFramebuffer(t.FRAMEBUFFER,e),t.clear(t.COLOR_BUFFER_BIT)}t.viewport(0,0,this.trailW,this.trailH);let u=Math.min(1,Math.max(0,e.config.fadeOpacity??.96))**(e.dtSeconds*60);if(l)this.warpTrail(e,l,u);else{t.bindFramebuffer(t.FRAMEBUFFER,n.fbos[1-n.head]),this.fadeProgram??=O(t,k,Mt,`gpu: trail fade`);let e=this.fadeProgram;t.useProgram(e.program),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,n.textures[n.head]),t.uniform1i(e.uniforms.get(`u_trail`)??null,0),t.uniform1f(e.uniforms.get(`u_fade`)??null,u),t.uniformMatrix3fv(e.uniforms.get(`u_reproject`)??null,!1,c),t.drawArrays(t.TRIANGLES,0,3)}let d=e.config.shape===`dash`,f=d?this.getDashProgram(e.projection.shaderData,o):this.getPointProgram(e.projection.shaderData,o),p=e=>f.uniforms.get(e)??null;t.useProgram(f.program),A(t,p,i),a&&F(t,p,a,2),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,r.textures[r.head]),t.uniform1i(p(`u_state`),0),t.uniform1i(p(`u_stateW`),this.stateW),t.uniform1f(p(`u_sizePx`),e.sizeDevicePx),t.uniform3f(p(`u_color`),...e.config.color),t.uniform1f(p(`u_clipMaskEnabled`),+!!e.clipMask),e.clipMask&&(t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,e.clipMask.texture),t.uniform1i(p(`u_clipMask`),1),t.uniform4f(p(`u_clipMaskRect`),...e.clipMask.rect)),d&&(t.uniform2f(p(`u_viewport`),this.trailW,this.trailH),t.uniform1f(p(`u_dashLen`),e.dashLenDevicePx)),t.enable(t.BLEND),t.blendFuncSeparate(t.ONE,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA);let m=e.depthTexture!==void 0;m&&(t.enable(t.DEPTH_TEST),t.depthFunc(t.LEQUAL),t.depthMask(!1));for(let n of e.worldOffsets)t.uniform1f(p(`u_worldOffset`),n),a&&P(t,p,a,n),d?t.drawArraysInstanced(t.TRIANGLES,0,6,this.stateW*this.stateW):t.drawArrays(t.POINTS,0,this.stateW*this.stateW);m&&t.disable(t.DEPTH_TEST),t.disable(t.BLEND),n.head=1-n.head}composite(e){let t=this.gl,n=this.trail;this.compositeProgram??=O(t,k,Nt,`gpu: trail composite`);let r=this.compositeProgram;t.useProgram(r.program),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,n.textures[n.head]),t.uniform1i(r.uniforms.get(`u_trail`)??null,0),t.uniform1f(r.uniforms.get(`u_opacity`)??null,e),t.drawArrays(t.TRIANGLES,0,3)}},X=(e,t)=>e.layers.filter(e=>e.minZoom<=t),tn=(e,t,n,r,i)=>{if(t)return!1;if(i&&!re(r,i))return!0;if(e.maxForecastHours!==void 0){let t=a(n);if(t!==void 0&&t>e.maxForecastHours)return!0}return!1},nn=async(e,t,n,r,i,a,o,s=!1)=>{let c=T(n.domainValue,i.domainOptions);if(!c)return console.warn(`[seamless] Domain not found: ${n.domainValue}`),null;let d=l.bounds(c.grid),f=u(e.baseUrl,t.value,c.value);if(tn(n,r,f,d,e.dataOptions.bounds))return null;let p=u(e.fileAndVariableKey,t.value,c.value),m={domain:c,variable:e.dataOptions.variable,bounds:e.dataOptions.bounds,deltaTimeHours:e.dataOptions.deltaTimeHours},h=E(i),g=y(h.stateByKey,p,m,f,(i.maxStatesWithData??2)*a,s,i.maxStateBytes);try{let[e]=await Promise.all([_(g,h.omFileReader,i.postReadCallback,o),l.preload(c.grid)]),t=e.values;if(!t)return null;let n=z(c.grid,g.ranges),r=n.gridKind!==`gaussian`&&n.gridKind!==`latband`?z(c.grid,null):void 0;return{domain:c,values:t,data:e,ranges:g.ranges,stateKey:p,scaleFactor:e.scaleFactor,gridUniforms:n,fullOrigin:r?[r.originX,r.originY]:void 0,latband:c.grid.type===`latband`?l.create(c.grid,null):void 0}}catch(e){if(e instanceof Error&&e.name===`AbortError`)throw e;return null}},rn=2,an=3e6,on=2.5,Z=new Map,Q=e=>JSON.stringify({...e,quad:void 0}),sn=e=>e instanceof Error&&e.name===`AbortError`,cn=e=>{if(e?.aborted)throw new DOMException(`Aborted`,`AbortError`)},ln=(e,t)=>e.values===t.values||e.stateKey===t.stateKey&&Q(e.gridUniforms)===Q(t.gridUniforms),un=(e,t,n,r)=>{let i=(e+180)/360,a=(t+180)/360;a<i&&(a+=1);let o;for(let e=Math.floor(n-a);e<=Math.ceil(r-i);e++){let t=Math.max(n,i+e),s=Math.min(r,a+e);s>t&&(!o||s-t>o[1]-o[0])&&(o=[t,s])}return o},dn=(e,t)=>{let n=Z.get(e);return n?t!==void 0&&n.renderer.setTextureBudget(t):(n={renderer:new At(e,{textureCacheMb:t}),refs:0},Z.set(e,n)),n.refs++,n.renderer},fn=e=>{let t=Z.get(e);t&&(t.refs--,t.refs<=0&&(t.renderer.dispose(),Z.delete(e)))},pn=class e{id;type=`custom`;renderingMode=`2d`;settings;opacity;fadeMs;drawRaster;textureCacheMb;map;renderer;rendererGl;arrowInstances;onFatalError;failed=!1;current;previous;fadeStart=0;heldMix;seamless;pendingSeamless;seamlessPrev;seamlessReveal=new Map;seamlessRevealKey;seamlessRevealTime=0;static SEAMLESS_REVEAL_MS=500;outgoing;crossfadeStart=0;arrows;contours;particles;particleSystem;elevationBuilder;surface;layerwise;latticeWaits=new WeakSet;particleLastTime=0;onFocus=()=>{this.particles&&this.map?.triggerRepaint()};particleDataKey;particlePrev;arrowPrevSampler;arrowGeneration=0;arrowInstanceKey=``;arrowAnchors;arrowAnchorTester;loadSequence=0;constructor(e={}){this.id=e.id??`weather-gpu-layer`,this.settings=e.settings??ie,this.opacity=e.opacity??1,this.fadeMs=e.fadeMs??250,this.drawRaster=e.drawRaster??!0,this.textureCacheMb=e.textureCacheMb,this.onFatalError=e.onFatalError}getMemoryUsage(){return this.renderer?.getMemoryUsage()??{bytes:0,budgetBytes:0,textures:0}}hasTextureForUrl(e){if(!this.renderer)return!1;try{let t=e.startsWith(`om://`)?e:`om://`+e;return this.renderer.hasTextureForLabel(i(t).fileAndVariableKey)}catch{return!1}}setFadeMs(e){this.fadeMs=e}setSettings(e){this.settings=e}setClipping(e,t){let n=g(e);n&&t!==void 0&&(n.maskMaxPx=t);let r=e=>{e&&(e.clipping=n,e.clipBounds=n?.bounds,e.clipTester=void 0)};r(this.current),r(this.seamless),r(this.pendingSeamless),this.map?.triggerRepaint()}async setUrl(e,t){(await this.prepareUrl(e,t))?.()}async prepareUrl(e,t){return this.prepare(e,t)}async setUrlPair(e,t,n,r){(await this.prepare(t,r,{fromUrl:e,factor:n}))?.()}setBlendFactor(e){this.heldMix!==void 0&&(this.heldMix=Math.min(1,Math.max(0,e)),this.map?.triggerRepaint())}async prepare(n,r,i){let a=++this.loadSequence,o=await m(n,this.settings.domainOptions),s=v(o,this.settings);if(a!==this.loadSequence)return null;if(t(s.dataOptions.domain)){let e;if(i){let t=await m(i.fromUrl,this.settings.domainOptions);if(a!==this.loadSequence)return null;let n=v(t,this.settings);if(n.dataOptions.domain.value!==s.dataOptions.domain.value||n.dataOptions.variable!==s.dataOptions.variable)throw Error(`gpu: setUrlPair needs two timesteps of the same variable on the same grid`);e={request:n,factor:Math.min(1,Math.max(0,i.factor))}}let t=s.renderOptions,n={domain:s.dataOptions.domain,request:s,from:e,entries:new Map,interpolation:t.interpolation,colorScale:t.colorScale,colorBlend:t.colorBlend,clipBounds:s.clippingOptions?.bounds,clipping:s.clippingOptions,intervals:t.intervals};this.seamless||this.current?this.pendingSeamless=n:this.seamless=n;let o;try{if(await this.ensureSeamlessLoads(n,this.map?.getZoom()??0,r),a!==this.loadSequence||(o=await this.recropSeamlessPrev(n,r),a!==this.loadSequence))return null;cn(r)}catch(e){throw this.seamless===n&&(this.seamless=void 0),this.pendingSeamless===n&&(this.pendingSeamless=void 0),e}return()=>{if(a!==this.loadSequence)return;let e=this.seamless;if(e&&this.sameSeamlessData(e,n))this.seamless=n,this.pendingSeamless===n&&(this.pendingSeamless=void 0),this.heldMix=n.from?.factor,this.map?.triggerRepaint();else{if(n.from)(e?.domain.value!==n.domain.value||e.request.dataOptions.variable!==n.request.dataOptions.variable)&&this.beginCrossfade(),this.seamlessPrev=void 0;else{let t=this.seamlessBlendSnapshot(e);this.seamlessPrev=this.seamlessPrevOf(e,n,t,o),this.seamlessPrev?this.fadeStart=performance.now():this.beginCrossfade()}this.arrowPrevSampler=this.seamlessPrev?e?.sampler:void 0,this.particlePrev=void 0,this.current=void 0,this.previous=void 0,this.heldMix=n.from?.factor,this.seamless=n,this.pendingSeamless===n&&(this.pendingSeamless=void 0),this.arrowGeneration++,this.map?.triggerRepaint()}}}let[c,u]=await Promise.all([L(n,this.settings,r,i!==void 0),i?L(i.fromUrl,this.settings,r,!0):void 0]);if(a!==this.loadSequence)return null;let d=c.data.values;if(!d)throw Error(`gpu: URL resolved to data without scalar values`);let f=z(c.domain.grid,c.ranges),p=c.domain.grid,h=p.type===`latband`?l.create(p,null):void 0,g=e.frameSignature(f,c.request.dataOptions.variable,c.domain.value),_=c.request.renderOptions,y;if(u){let t=e.frameSignature(z(u.domain.grid,u.ranges),u.request.dataOptions.variable,u.domain.value);if(!u.data.values||t!==g)throw Error(`gpu: setUrlPair needs two timesteps of the same variable on the same grid`);y={values:u.data.values,directions:u.data.directions}}let b=c.data.directions,x;if(b){let e=l.create(c.domain.grid,c.ranges),t=_.interpolation,n=(n,r)=>(i,a)=>({value:e.getInterpolatedValue(n,i,a,t),direction:e.getLinearInterpolatedDirection(r,i,a)});x=n(d,b),y?.directions&&(y.sampler=n(y.values,y.directions))}let C={values:d,directions:b,gridUniforms:f,latband:h,gridSignature:g,interpolation:_.interpolation,colorScale:_.colorScale,colorBlend:_.colorBlend,halfQuantum:S(c.data.scaleFactor),clipBounds:c.request.clippingOptions?.bounds,clipping:c.request.clippingOptions,sampler:x,stateKey:c.request.fileAndVariableKey,dataKey:`${c.domain.value}|${c.request.dataOptions.variable}`,domainBounds:l.create(c.domain.grid,null).getBounds(),cropBounds:c.request.dataOptions.bounds,intervals:_.intervals,url:o,fullOrigin:e.fullOriginOf(c.domain.grid,f)};if(this.renderer){let e=f;if(await this.warmRasterTexture(h,d,e,C.stateKey),a!==this.loadSequence||b&&this.particlesReadDirections(e)&&(await this.renderer.warmValueTexture(b,e.nx,e.ny),a!==this.loadSequence)||h&&(await this.warmLatbandParticleField(h,d,b),a!==this.loadSequence)||y&&(await this.warmRasterTexture(h,y.values,e),a!==this.loadSequence))return null}let w,T=this.current;if(!y&&T&&this.fadeMs>0&&T.gridSignature!==C.gridSignature)try{let t=await L(T.url,this.settings,r,!0);if(a!==this.loadSequence)return null;let n=z(t.domain.grid,t.ranges);if(e.frameSignature(n,t.request.dataOptions.variable,t.domain.value)===C.gridSignature&&t.data.values&&(w=t.data.values,await this.renderer?.warmValueTexture(w,n.nx,n.ny),a!==this.loadSequence))return null}catch(e){if(sn(e))throw e}return cn(r),()=>{if(a===this.loadSequence){if(y)this.current?.dataKey!==C.dataKey&&this.beginCrossfade(),this.previous={values:y.values,gridUniforms:C.gridUniforms},this.arrowPrevSampler=y.sampler,this.particlePrev=y.directions?{values:y.values,directions:y.directions}:void 0;else if(this.current&&this.fadeMs>0&&this.current.gridSignature===C.gridSignature){if((C.values===this.current.values||C.stateKey===this.current.stateKey)&&this.heldMix===void 0){C.values!==this.current.values&&this.arrowGeneration++,this.seamless=void 0,this.pendingSeamless=void 0,this.current=C,this.map?.triggerRepaint();return}this.previous={values:this.blendSnapshot()??this.current.values,gridUniforms:this.current.gridUniforms},this.arrowPrevSampler=this.current.sampler,this.particlePrev=this.current.directions?{values:this.current.values,directions:this.current.directions}:void 0,this.fadeStart=performance.now()}else this.current&&this.fadeMs>0&&w?(this.particlePrev=void 0,w===C.values?(this.previous=void 0,this.arrowPrevSampler=void 0):(this.previous={values:w,gridUniforms:C.gridUniforms},this.arrowPrevSampler=this.current.sampler,this.fadeStart=performance.now())):(this.previous=void 0,this.arrowPrevSampler=void 0,this.particlePrev=void 0,this.beginCrossfade());this.heldMix=i?Math.min(1,Math.max(0,i.factor)):void 0,this.seamless=void 0,this.pendingSeamless=void 0,this.current=C,this.arrowGeneration++,this.map?.triggerRepaint()}}}static fullOriginOf(e,t){if(t.gridKind===`gaussian`||t.gridKind===`latband`)return;let n=z(e,null);return[n.originX,n.originY]}static frameSignature(e,t,n){return`${Q(e)}|${JSON.stringify(t)}|${n}`}blendMix(){return this.heldMix??Math.min(1,(performance.now()-this.fadeStart)/this.fadeMs)}blendSnapshot(){if(!this.previous||!this.current||this.fadeMs<=0)return;let t=this.blendMix();if(t>=1||t<=0&&this.heldMix===void 0)return;let n=this.previous.values,r=this.current.values;if(n.length===r.length)return e.lerpValues(n,r,t)}static lerpValues(e,t,n){let r=new Float32Array(e.length);for(let i=0;i<e.length;i++){let a=e[i],o=t[i];r[i]=Number.isFinite(a)?Number.isFinite(o)?a+(o-a)*n:a:o}return r}sameSeamlessData(e,t){if(e.domain.value!==t.domain.value||e.request.dataOptions.variable!==t.request.dataOptions.variable)return!1;let n=0;for(let[r,i]of t.entries){if(i.status!==`loaded`||!i.data)continue;n++;let t=e.entries.get(r);if(t?.status!==`loaded`||!t.data||!ln(t.data,i.data)||t.from?.values!==i.from?.values&&(!t.from||!i.from||!ln(t.from,i.from)))return!1}return n>0}seamlessBlendSnapshot(t){if(!t||this.fadeMs<=0||!t.from&&!this.seamlessPrev)return;let n=this.seamlessMix(t);if(n>=1||n<=0&&!t.from)return;let r=new Map;for(let[i,a]of t.entries){let o=this.seamlessPrevValues(t,i),s=a.status===`loaded`?a.data?.values:void 0;o&&s&&s.length===o.values.length&&r.set(i,e.lerpValues(o.values,s,n))}return r.size>0?r:void 0}seamlessMix(e){return e.from?this.heldMix??e.from.factor:Math.min(1,(performance.now()-this.fadeStart)/this.fadeMs)}seamlessPrevValues(e,t){if(!e.from)return this.seamlessPrev?.get(t);let n=e.entries.get(t)?.from;return n&&{values:n.values,nx:n.gridUniforms.nx,ny:n.gridUniforms.ny}}beginCrossfade(){this.fadeMs<=0||!this.current&&!this.seamless||(this.outgoing={plain:this.current,seamless:this.seamless},this.crossfadeStart=performance.now())}setOpacity(e){this.opacity=e,this.map?.triggerRepaint()}setArrows(e){this.arrows=e,this.arrowGeneration++,this.map?.triggerRepaint()}setParticles(e){this.particles=e,e||(this.particleSystem?.dispose(),this.particleSystem=void 0,this.particleLastTime=0),this.map?.triggerRepaint()}setContours(e){this.contours=e,this.map?.triggerRepaint()}static cellSizeDeg(e){return e.gridKind===`gaussian`?360/(4*e.gauss[0]+16):e.gridKind===`projected`?e.dx/111e3:e.dx}cellPxOf(t){return e.cellSizeDeg(t)/360*512*2**(this.map?.getZoom()??0)}contourStyleDraw(e,t){let n=this.contours;if(!n||e.length===0||t<=0)return;let r=this.map?.getPixelRatio()??1,i=n.classWidths.map(e=>e*r);if(e.length===1)return{...n,classWidths:i,step:e[0],levels:[],minGap:e[0],opacity:t};let a=[...e].sort((e,t)=>e-t).slice(0,48),o=1/0;for(let e=1;e<a.length;e++)o=Math.min(o,a[e]-a[e-1]);return{...n,classWidths:i,step:0,levels:a,minGap:isFinite(o)?o:1,opacity:t}}contourDrawOf(e,t,n){let r=Math.min(1,Math.max(0,(this.cellPxOf(n)-3)/2)),i=r*r*(3-2*r);if(!(i<=0))return this.contourStyleDraw(e,t*i)}static CONTOUR_TARGET_CELL_PX=4;contourDownsampledDraw(t,n,r){let i=t.gridUniforms;if(i.gridKind===`gaussian`||i.gridKind===`latband`)return;let a=this.cellPxOf(i);if(a>=e.CONTOUR_TARGET_CELL_PX)return;let o=this.contourStyleDraw(t.intervals,n);if(!o)return;o.minGap*=2.5;let s=Math.min(32,2**Math.ceil(Math.log2(e.CONTOUR_TARGET_CELL_PX/a))),c=0,l=0;if(t.fullOrigin){let e=Math.round((i.originX-t.fullOrigin[0])/i.dx),n=Math.round((i.originY-t.fullOrigin[1])/i.dy);c=(-e%s+s)%s,l=(-n%s+s)%s}let u=R(t.values,i.nx,i.ny,s,c,l);if(!u)return;let d=this.renderer,f={...i,nx:u.nx,ny:u.ny,originX:i.originX+i.dx*(c+(s-1)/2),originY:i.originY+i.dy*(l+(s-1)/2),dx:i.dx*s,dy:i.dy*s,wrapLastCellDouble:i.lonWrap},p={gridUniforms:f,valuesTexture:d.getValueTexture(u.values,f.nx,f.ny,`${t.stateKey}#ds${s}`)},m;if(r<1&&this.previous){let e=R(this.previous.values,i.nx,i.ny,s,c,l);e&&(m=d.getValueTexture(e.values,f.nx,f.ny))}return{layer:p,draw:o,prevTexture:m}}seamlessContourLayers(t,n,r,i,a){let o=this.contourStyleDraw(t.intervals,i);if(!o)return;o.minGap*=2.5;let s=this.renderer,c=r.map((r,i)=>{let o=r.gridUniforms,c=this.cellPxOf(o);if(c>=e.CONTOUR_TARGET_CELL_PX||o.gridKind===`gaussian`)return n[i];let l=Math.min(32,2**Math.ceil(Math.log2(e.CONTOUR_TARGET_CELL_PX/c))),u=0,d=0;if(r.fullOrigin){let e=Math.round((o.originX-r.fullOrigin[0])/o.dx),t=Math.round((o.originY-r.fullOrigin[1])/o.dy);u=(-e%l+l)%l,d=(-t%l+l)%l}let f=R(r.values,o.nx,o.ny,l,u,d);if(!f)return n[i];let p={...o,nx:f.nx,ny:f.ny,originX:o.originX+o.dx*(u+(l-1)/2),originY:o.originY+o.dy*(d+(l-1)/2),dx:o.dx*l,dy:o.dy*l,wrapLastCellDouble:o.lonWrap},m,h=a<1?this.seamlessPrevValues(t,r.domain.value):void 0;if(h&&h.nx===o.nx&&h.ny===o.ny){let e=R(h.values,o.nx,o.ny,l,u,d);e&&(m=s.getValueTexture(e.values,e.nx,e.ny))}return{gridUniforms:p,valuesTexture:s.getValueTexture(f.values,f.nx,f.ny,`${r.stateKey}#ds${l}`),prevTexture:m,reveal:n[i].reveal}});if(a<1)for(let e of c)e.prevTexture??=e.valuesTexture;return{layers:c,draw:o}}onAdd(e,t){if(!(t instanceof WebGL2RenderingContext))throw Error(`gpu: WeatherGpuLayer requires a WebGL2 map context`);this.map=e,this.rendererGl=t,this.renderer=dn(t,this.textureCacheMb),window.addEventListener(`focus`,this.onFocus)}onRemove(){window.removeEventListener(`focus`,this.onFocus),this.particleSystem?.dispose(),this.particleSystem=void 0,this.elevationBuilder?.dispose(),this.elevationBuilder=void 0,this.surface?.dispose(),this.surface=void 0,this.layerwise?.dispose(),this.layerwise=void 0,this.renderer&&this.arrowInstances&&(this.renderer.deleteArrowInstances(this.arrowInstances),this.arrowInstances=void 0),this.rendererGl&&=(fn(this.rendererGl),void 0),this.renderer=void 0,this.map=void 0}render(e,t){if(this.renderer&&this.map&&!this.failed)try{this.renderFrame(e,t)}catch(e){this.failed=!0;let t=e instanceof Error?e:Error(String(e));console.error(t),queueMicrotask(()=>this.onFatalError?.(t))}}renderFrame(e,t){if(!this.renderer||!this.map)return;let n=this.map.terrain,r;if(n){this.elevationBuilder??=new de(e);let i=this.elevationBuilder.update(n);if(i){let e=t.defaultProjectionData.projectionTransition,n=this.map.getCenter().lat*Math.PI/180,a=1/(2*Math.PI*6371008.8*Math.cos(n));r={...i,scale:a+(1-a)*e}}}let i={shaderData:t.shaderData,data:t.defaultProjectionData,elevation:r};r&&(this.surface??=new ke(e),this.surface.begin(this.renderer,i,this.worldOffsets(i),this.particles!==void 0));let a=this.opacity;if(this.outgoing){let t=Math.min(1,(performance.now()-this.crossfadeStart)/this.fadeMs);if(t>=1)this.outgoing=void 0;else{let n=t*t*(3-2*t),r=this.opacity,o=r*(1-n)/Math.max(.001,1-r*n),s=this.outgoing;s.seamless?this.renderSeamless(e,i,s.seamless,o,!0):s.plain&&this.renderPlain(e,i,s.plain,o,!0),a=r*n,this.map.triggerRepaint()}}this.seamless?this.renderSeamless(e,i,this.seamless,a,!1):this.current&&this.renderPlain(e,i,this.current,a,!1),r&&this.surface.end()}renderPlain(t,n,r,i,a){let o=this.renderer,s=r.latband&&this.latbandDrawLattice(r.latband),c=1,l;if(!a&&this.previous){c=this.blendMix();let e=this.heldMix!==void 0;c<1?(l=this.rasterTexture(s,this.previous.values,this.previous.gridUniforms),e||this.map.triggerRepaint()):e||(this.previous=void 0,this.arrowPrevSampler=void 0,this.particlePrev=void 0)}let u,d;this.cellPxOf(r.gridUniforms)>=e.CONTOUR_TARGET_CELL_PX?u=this.contourStyleDraw(r.intervals,i):(d=this.contourDownsampledDraw(r,i,c),d||(u=this.contourDrawOf(r.intervals,i,r.gridUniforms)));let f=r.clipping?.polygons?o.getClipMask(r.clipping):void 0;if(this.drawRaster||u){let e=r.gridUniforms,t=s?void 0:r.latband;o.draw({projection:n,layers:[{gridUniforms:s?.gridUniforms??e,valuesTexture:this.rasterTexture(s,r.values,e,r.stateKey),mesh:t&&this.latbandMeshDraw(t,r.interpolation)}],interpolation:r.interpolation,prevTexture:l,mix:c,lut:o.getLut(r.colorScale,r.colorBlend),halfQuantum:r.halfQuantum,opacity:this.drawRaster?i:0,clipBounds:r.clipBounds,clipMask:f,worldOffsets:t?this.meshWorldOffsets(n):this.worldOffsets(n),contours:u})}d&&o.draw({projection:n,layers:[d.layer],interpolation:`monotone`,prevTexture:d.prevTexture,mix:d.prevTexture?c:1,lut:o.getLut(r.colorScale,r.colorBlend),halfQuantum:r.halfQuantum,opacity:0,clipBounds:r.clipBounds,clipMask:f,worldOffsets:this.worldOffsets(n),contours:d.draw}),a||(this.drawArrowPass(t,n,r.sampler,c,i,r),this.churnParticlesOnDataChange(r.dataKey+(r.clipping?.polygons?`|clip`:``),r.cropBounds),this.drawParticlePass(n,this.plainParticleLayers(r),this.plainParticlePrev(r,c),c,i,r.clipBounds,f,this.particleBudget(r.domainBounds)))}static PARTICLE_BUDGET_FALLOFF=.25;static PARTICLE_DENSITY_MAX=16;particleBudget(t){if(!t||!this.map)return 1;let{minX:n,maxX:r,minY:i,maxY:a}=this.viewMercatorBounds(),o=Math.min(1,r-n),s=o*(a-i);if(!(s>0))return 1;let c=C(Math.min(85.051129,t[3]),0),l=C(Math.max(-85.051129,t[1]),0),u=Math.min(a,l)-Math.max(i,c);if(u<=0)return 1;let d=(t[0]+180)/360,f=(t[2]+180)/360;f<=d&&(f+=1);let p=o>=1?f-d:0;if(o<1)for(let e=Math.floor(n-d);e<=Math.ceil(r-d);e++)p=Math.max(p,Math.min(r,f+e)-Math.max(n,d+e));if(p<=0)return 1;let m=Math.min(1,p*u/s);return m>.95?1:Math.min(1,m**+e.PARTICLE_BUDGET_FALLOFF,e.PARTICLE_DENSITY_MAX*m)}particleCropBounds;churnParticlesOnDataChange(e,t){let n=this.particleCropBounds!==void 0&&t!==void 0&&!te(t,this.particleCropBounds);this.particleDataKey===e&&!n?this.particleCropBounds=t??this.particleCropBounds:(this.particleDataKey!==void 0&&this.particleSystem?.churn(),this.particleDataKey=e,this.particleCropBounds=t)}particlesReadDirections(e){return!this.particles||e.gridKind===`latband`?!1:Math.round(this.particles.fieldDownsample??1)<=1||e.gridKind===`gaussian`}plainParticleLayers(e){if(!this.particles||!e.directions)return[];if(e.latband){let t=this.latbandParticleField(e.latband,e.values,e.directions);return t?[t]:[]}return[this.particleFieldOf(e.values,e.directions,e.gridUniforms,e.fullOrigin,e.stateKey)]}plainParticlePrev(e,t){if(t>=1||!this.particlePrev||!this.particles)return;if(e.latband){let t=this.latbandParticleField(e.latband,this.particlePrev.values,this.particlePrev.directions);return t&&{valuesTexture:t.valuesTexture,directionsTexture:t.directionsTexture}}let{valuesTexture:n,directionsTexture:r}=this.particleFieldOf(this.particlePrev.values,this.particlePrev.directions,e.gridUniforms,e.fullOrigin);return{valuesTexture:n,directionsTexture:r}}particleFieldOf(e,t,n,r,i){let a=this.renderer,o=Math.round(this.particles?.fieldDownsample??1);if(o>1&&(n.gridKind===`regular`||n.gridKind===`projected`)){let i=Fe(e,t,n,o,r);if(i){let e=i.gridUniforms;return{gridUniforms:e,valuesTexture:a.getValueTexture(i.values,e.nx,e.ny),directionsTexture:a.getValueTexture(i.directions,e.nx,e.ny)}}}return{gridUniforms:n,valuesTexture:a.getValueTexture(e,n.nx,n.ny,i),directionsTexture:a.getValueTexture(t,n.nx,n.ny)}}latbandParticleField(e,t,n){let r=U(e);if(!(r instanceof H)){this.repaintOnceBuilt(r);return}let i=r.gridUniforms,a=this.renderer;return{gridUniforms:i,valuesTexture:a.getValueTexture(r.field(t),i.nx,i.ny),directionsTexture:a.getValueTexture(r.field(n),i.nx,i.ny)}}async warmLatbandParticleField(e,t,n){if(!this.particles||!n||!this.renderer)return;let r=await U(e),i=r.gridUniforms;await this.renderer?.warmValueTexture(r.field(t),i.nx,i.ny),await this.renderer?.warmValueTexture(r.field(n),i.nx,i.ny)}renderSeamless(t,n,r,i,a){let o=this.renderer,s=this.map.getZoom();a||this.ensureSeamlessLoads(r,s);let c=1;!a&&r.from?c=this.seamlessMix(r):!a&&this.seamlessPrev&&(c=this.seamlessMix(r),c<1?this.map.triggerRepaint():(this.seamlessPrev=void 0,this.arrowPrevSampler=void 0));let l=new Set(X(r.domain,s).map(e=>e.domainValue)),u=r.domain.layers[r.domain.layers.length-1],d=!1;if(!a){let t=`${r.domain.value}|${String(r.request.dataOptions.variable)}`,n=performance.now(),i=this.seamlessRevealKey===t&&this.fadeMs>0?Math.min(100,n-this.seamlessRevealTime)/e.SEAMLESS_REVEAL_MS:1;this.seamlessRevealKey!==t&&this.seamlessReveal.clear(),this.seamlessRevealKey=t,this.seamlessRevealTime=n;for(let e of r.domain.layers){let t=r.entries.get(e.domainValue),n=l.has(e.domainValue)&&t?.status===`loaded`&&t.data?1:0,a=this.seamlessReveal.get(e.domainValue)??0,o=n>a?Math.min(n,a+i):Math.max(n,a-i);o!==a&&(d=!0),this.seamlessReveal.set(e.domainValue,o)}d&&this.map.triggerRepaint()}let f=[],p=[],m=[],h;for(let e of r.domain.layers){let t=r.entries.get(e.domainValue);if(t?.status!==`loaded`||!t.data)continue;let n=e===u,i=n?1:this.seamlessReveal.get(e.domainValue)??+!!l.has(e.domainValue);if(i<=.001)continue;let a=t.data,o=a.gridUniforms,s=a.latband&&this.latbandDrawLattice(a.latband),d=c<1?this.seamlessPrevValues(r,e.domainValue):void 0;f.push({gridUniforms:s?.gridUniforms??o,valuesTexture:this.rasterTexture(s,a.values,o,a.stateKey),prevTexture:d?this.rasterTexture(s,d.values,d):void 0,reveal:n?void 0:i}),p.push(a),t.from&&m.push(t.from),h??=a.scaleFactor}if(f.length===0)return;if(c<1)for(let e of f)e.prevTexture??=e.valuesTexture;let g=r.clipping?.polygons?o.getClipMask(r.clipping):void 0,_,v,y=p.some(e=>e.latband);y?this.drawSeamlessLayerwise(t,n,r,f,p,i,c):p.every(t=>this.cellPxOf(t.gridUniforms)>=e.CONTOUR_TARGET_CELL_PX)?_=this.contourStyleDraw(r.intervals,i):v=this.seamlessContourLayers(r,f,p,i,c),!y&&(this.drawRaster||_)&&o.draw({projection:n,layers:f,interpolation:r.interpolation,mix:c,lut:o.getLut(r.colorScale,r.colorBlend),halfQuantum:S(h),opacity:this.drawRaster?i:0,clipBounds:r.clipBounds,clipMask:g,worldOffsets:this.worldOffsets(n),contours:_}),v&&o.draw({projection:n,layers:v.layers,interpolation:`monotone`,mix:c,lut:o.getLut(r.colorScale,r.colorBlend),halfQuantum:S(h),opacity:0,clipBounds:r.clipBounds,clipMask:g,worldOffsets:this.worldOffsets(n),contours:v.draw}),!a&&this.arrows&&(this.updateSeamlessSampler(r,p,m),r.from&&(this.arrowPrevSampler=r.fromSampler),this.drawArrowPass(t,n,r.sampler,c,i,r)),a||(this.churnParticlesOnDataChange(`${String(r.request.dataOptions.variable)}|${p.map(e=>e.domain.value).join(`|`)}${r.clipping?.polygons?`|clip`:``}`,r.request.dataOptions.bounds),this.drawParticlePass(n,this.seamlessParticleLayers(p,f),void 0,1,i,r.clipBounds,g))}drawSeamlessLayerwise(t,n,r,i,a,o,s){let c=this.renderer,l=r.clipping?.polygons?c.getClipMask(r.clipping):void 0,u=c.getLut(r.colorScale,r.colorBlend);this.layerwise??=new Ae(t),this.layerwise.begin(n.elevation?this.surface?.depthTexture:void 0);try{for(let t=i.length-1;t>=0;t--){let d=i[t],f=a[t],p=f.gridUniforms,m=this.cellPxOf(p)>=e.CONTOUR_TARGET_CELL_PX?this.contourStyleDraw(r.intervals,o):this.contourDrawOf(r.intervals,o,p),h=t===i.length-1;if(!this.drawRaster&&!m&&h)continue;h||this.layerwise.replaceBy(d.reveal??1);let g=d.gridUniforms.gridKind===`latband`?f.latband:void 0;c.draw({projection:n,layers:[{gridUniforms:d.gridUniforms,valuesTexture:d.valuesTexture,mesh:g&&this.latbandMeshDraw(g,r.interpolation)}],interpolation:r.interpolation,prevTexture:s<1?d.prevTexture:void 0,mix:s,lut:u,halfQuantum:S(f.scaleFactor),opacity:this.drawRaster?o:0,clipBounds:r.clipBounds,clipMask:l,worldOffsets:g?this.meshWorldOffsets(n):this.worldOffsets(n),contours:m})}}finally{this.layerwise.end()}}seamlessParticleLayers(e,t){if(!this.particles||e.length===0||e.some(e=>!e.data.directions))return[];let n=[];for(let[r,i]of e.entries()){let e=i.latband?this.latbandParticleField(i.latband,i.values,i.data.directions):this.particleFieldOf(i.values,i.data.directions,i.gridUniforms,i.fullOrigin,i.stateKey);if(!e)return[];n.push({...e,reveal:t[r].reveal})}return n}seamlessPrevOf(e,t,n,r){if(!e||this.fadeMs<=0||e.domain.value!==t.domain.value||e.request.dataOptions.variable!==t.request.dataOptions.variable)return;let i=new Map;for(let[a,o]of t.entries){if(o.status!==`loaded`||!o.data)continue;let t=e.entries.get(a);if(t?.status!==`loaded`||!t.data)continue;let s=t.data.gridUniforms;if(Q(o.data.gridUniforms)!==Q(s)){let e=r?.get(a);e&&i.set(a,e)}else i.set(a,{values:n?.get(a)??t.data.values,nx:s.nx,ny:s.ny})}return i.size>0?i:void 0}async recropSeamlessPrev(e,t){let n=this.seamless;if(!n||n===e||e.from||this.fadeMs<=0||n.domain.value!==e.domain.value||n.request.dataOptions.variable!==e.request.dataOptions.variable)return;let r=X(e.domain,this.map?.getZoom()??0),i=e.domain.layers[e.domain.layers.length-1],a=new Map;for(let o of r){let s=e.entries.get(o.domainValue);if(s?.status!==`loaded`||!s.data)continue;let c=n.entries.get(o.domainValue);if(c?.status!==`loaded`||!c.data)continue;let l=s.data.gridUniforms;if(Q(c.data.gridUniforms)!==Q(l))try{let s=await nn({...n.request,dataOptions:{...n.request.dataOptions,bounds:e.request.dataOptions.bounds}},e.domain,o,o===i,this.settings,r.length,t,!0);if(!s||Q(s.gridUniforms)!==Q(l))continue;await this.renderer?.warmValueTexture(s.values,l.nx,l.ny),a.set(o.domainValue,{values:s.values,nx:l.nx,ny:l.ny})}catch(e){if(sn(e))throw e}}return a.size>0?a:void 0}updateSeamlessSampler(e,t,n){let r=t.map(e=>e.domain.value).join(`|`);if(e.samplerKey===r)return;e.samplerKey=r,this.arrowGeneration++;let i=t=>{if(t.length===0||!t.some(e=>e.data.directions))return;let n=t.map(e=>({domain:e.domain,data:e.data,ranges:e.ranges}));return ne(n,e.interpolation).sampleVector};e.sampler=i(t),e.fromSampler=i(n)}drawArrowPass(e,t,n,r,i,a){let o=this.arrows;if(!o||!n)return;let s=this.renderer,c=this.map,l=c.getZoom(),u=a.clipBounds,d=this.viewMercatorBounds();a.clipTester??=h(a.clipping)??null,this.arrowAnchorTester!==a.clipTester&&(this.arrowAnchorTester=a.clipTester,this.arrowAnchors=void 0);let f=ye(d,c.getZoom(),o.spacingPx,u,a.clipTester??void 0,t.data.projectionTransition>0,this.arrowAnchors);this.arrowAnchors=f;let p=`${f.key}#${this.arrowGeneration}#${r<1?`blend`:`still`}`;this.arrowInstances??=s.createArrowInstances(),p!==this.arrowInstanceKey&&(this.arrowInstanceKey=p,s.setArrowInstances(this.arrowInstances,Se(f,n,this.arrowPrevSampler,o.levels)));let m=c.getPixelRatio();s.drawArrows({instances:this.arrowInstances,projection:t,sizePx:o.sizePx,color:o.color,opacity:i,mix:r,zoomFrac:l-Math.floor(l),viewport:[e.drawingBufferWidth/m,e.drawingBufferHeight/m],refStepPx:.256*2**c.getZoom(),worldOffsets:this.worldOffsets(t)})}drawParticlePass(e,t,n,r,i,a,o,s=1){let c=this.particles;if(!c||t.length===0||!this.rendererGl)return;let l=this.map,u=l.getZoom(),d=Math.min(1,Math.max(0,u-((c.minZoom??0)-1)));if(d<=0){this.particleLastTime=0;return}if(this.particleSystem??=new en(this.rendererGl),!this.particleSystem.supported)return;let{minX:f,maxX:p,minY:m,maxY:h}=this.viewMercatorBounds(),g=.02*Math.max(p-f,h-m);if(f-=g,p+=g,m=Math.max(0,m-g),h=Math.min(1,h+g),a){let e=un(a[0],a[2],f,p);if(!e)return;[f,p]=e,m=Math.max(m,C(Math.min(85.051129,a[3]),0)),h=Math.min(h,C(Math.max(-85.051129,a[1]),0))}if(p-f>=1&&(f=0,p=1),p<=f||h<=m)return;let _=performance.now(),v=this.particleLastTime>0?Math.min(.05,(_-this.particleLastTime)/1e3):0;this.particleLastTime=_;let y=(c.speedPxPerSec??1.4)*(1+(c.zoomSpeedGain??0)*Math.max(0,u-8))*v/(512*2**u),b=l.getPitch()>.5,x=e.elevation?this.surface:void 0,S=()=>this.particleSystem.render({layers:t,prev:n,mix:r,projection:e,config:c,clipMask:o,budget:s,dtSeconds:v,mercPerMps:y,bounds:[f,m,p,h],globe:e.data.projectionTransition,opacity:i*(c.opacity??.8)*d,sizeDevicePx:c.sizePx*l.getPixelRatio(),dashLenDevicePx:(c.dashLengthPx??8)*l.getPixelRatio(),worldOffsets:this.worldOffsets(e),depthTexture:x?.depthTexture,visibility:x?.visibilityMapOfFrame,screenSpawn:b?{groundMap:x?.groundMap}:void 0});x?x.withoutDepth(S):S(),document.hasFocus()&&l.triggerRepaint()}async ensureSeamlessLoads(e,t,n){let r=X(e.domain,t),i=e.domain.layers[e.domain.layers.length-1],a=e.domain.layers.filter(e=>r.includes(e)||(this.seamlessReveal.get(e.domainValue)??0)>0),o=[];for(let t of a)e.entries.has(t.domainValue)||(e.entries.set(t.domainValue,{status:`loading`}),o.push(this.loadSeamlessEntry(e,t,t===i,a.length,n)));await Promise.all(o)}async loadSeamlessEntry(e,t,n,r,i){let a=e.from&&{...e.from.request,dataOptions:{...e.from.request.dataOptions,bounds:e.request.dataOptions.bounds}},o=o=>nn(o,e.domain,t,n,this.settings,r,i,a!==void 0),s,c=null;try{[s,c]=await Promise.all([o(e.request),a?o(a):null])}catch(n){throw e.entries.get(t.domainValue)?.status===`loading`&&e.entries.delete(t.domainValue),n}if(this.seamless===e||this.pendingSeamless===e){if(!a||s&&c&&Q(c.gridUniforms)===Q(s.gridUniforms)||(s=null),s){if(this.renderer){let e=s.gridUniforms;await this.warmRasterTexture(s.latband,s.values,e,s.stateKey);let t=s.data.directions;t&&this.particlesReadDirections(e)&&await this.renderer.warmValueTexture(t,e.nx,e.ny),s.latband&&await this.warmLatbandParticleField(s.latband,s.values,t),c&&await this.warmRasterTexture(s.latband,c.values,e,c.stateKey)}if(this.seamless!==e&&this.pendingSeamless!==e)return}e.entries.set(t.domainValue,s?{status:`loaded`,data:s,from:c??void 0}:{status:`skipped`}),this.map?.triggerRepaint()}}latticeDraws(e){let t=this.map;if(!t)return!1;let n=512*2**t.getZoom(),r=Math.cos(t.getCenter().lat*Math.PI/180);return V(e,an)/360*n/Math.max(r,1e-6)<=on}latbandDrawLattice(e){if(!this.latticeDraws(e))return;let t=U(e,an);if(t instanceof H)return t;this.repaintOnceBuilt(t)}repaintOnceBuilt(e){this.latticeWaits.has(e)||(this.latticeWaits.add(e),e.then(()=>this.map?.triggerRepaint()))}rasterTexture(e,t,n,r){let i=this.renderer;if(!e)return i.getValueTexture(t,n.nx,n.ny,r);let a=e.gridUniforms;return i.getValueTexture(e.field(t),a.nx,a.ny,r)}async warmRasterTexture(e,t,n,r){if(e&&this.latticeDraws(e)){let n=await U(e,an),i=n.gridUniforms;await this.renderer?.warmValueTexture(n.field(t),i.nx,i.ny,r)}else await this.renderer?.warmValueTexture(t,n.nx,n.ny,r)}latbandMeshDraw(e,t){let n=this.map,r=n.getBounds(),i=512*2**n.getZoom(),a=Math.cos(n.getCenter().lat*Math.PI/180),o=e.spacing*i/(2*Math.PI)/Math.max(a,1e-6);return{triangulation:e.triangulation,ranges:Je(e,[r.getWest(),r.getSouth(),r.getEast(),r.getNorth()]),neighbours:K(t)&&o>=rn?e.cellNeighbours:void 0}}meshWorldOffsets(e){if(e.data.projectionTransition>0)return[0];let{minX:t,maxX:n}=this.viewMercatorBounds(),r=[];for(let e=Math.floor(t-.001);e<=Math.floor(n+.001);e++)r.push(e);return r}viewMercatorBounds(){let e=this.map.getBounds();return{minX:(e.getWest()+180)/360,maxX:(e.getEast()+180)/360,minY:C(Math.min(85.051129,e.getNorth()),0),maxY:C(Math.max(-85.051129,e.getSouth()),0)}}worldOffsets(e){if(e.data.projectionTransition>0||!this.map)return[0];let t=this.map.getBounds(),n=Math.floor((t.getWest()+180)/360),r=Math.floor((t.getEast()+180)/360),i=[];for(let e=n;e<=r;e++)i.push(e);return i.length>0?i:[0]}},mn=/swiftshader|llvmpipe|softpipe|software rasterizer|software renderer|basic render driver|\bwarp\b/i,$,hn=()=>{if($)return $;let e={webgl2:!1,particles:!1,software:!1,maxTextureSize:0};if(typeof document>`u`)return e;let t=document.createElement(`canvas`),n=t.getContext(`webgl2`,{failIfMajorPerformanceCaveat:!0}),r=!1;if(n||(n=t.getContext(`webgl2`),r=n!==null),!n)return $=e;let i=n.getParameter(n.RENDERER);if(/webkit webgl/i.test(i)){let e=n.getExtension(`WEBGL_debug_renderer_info`);e&&(i=n.getParameter(e.UNMASKED_RENDERER_WEBGL))}return $={webgl2:!0,particles:n.getExtension(`EXT_color_buffer_float`)!==null,software:r||mn.test(i),maxTextureSize:n.getParameter(n.MAX_TEXTURE_SIZE),renderer:i},n.getExtension(`WEBGL_lose_context`)?.loseContext(),$};export{pn as WeatherGpuLayer,hn as detectGpuSupport,x as getStateValues};