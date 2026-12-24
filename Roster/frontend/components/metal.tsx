import { useEffect, useRef, useState } from "react";

// A closed tube around a trefoil. The GPU sweeps the ring through the curve,
// so both the silhouette and the reflections change with the viewer's angle.
const vertex = `
precision highp float;
attribute vec2 uv;
uniform float time;
uniform vec2 tilt;
uniform vec3 bead;
varying vec3 normal;
varying vec3 point;
varying float shade;
mat2 turn(float a){float c=cos(a), s=sin(a);return mat2(c,s,-s,c);}
vec3 path(float a) {
  float radius=1.28+.58*cos(3.*a+time*.22);
  return vec3(radius*cos(2.*a),radius*sin(2.*a),.70*sin(3.*a+time*.22));
}
vec3 rotateModel(vec3 p){
  p.yz=turn(.29+sin(time*.36)*.28+tilt.y)*p.yz;
  p.xz=turn(-.23+.34*cos(time*.29)+tilt.x)*p.xz;
  p.xy=turn(.32+time*.12)*p.xy;
  return p;
}
void main(){
  float u=uv.x*6.2831853, v=uv.y*6.2831853;
  if(bead.z>0.){
    float a=u*.5;
    normal=vec3(sin(a)*cos(v),sin(a)*sin(v),cos(a));
    point=normal*bead.z+vec3(bead.xy,.2);
    shade=1.;
  } else {
    vec3 c=path(u);
    vec3 dir=normalize(path(u+.002)-path(u-.002));
    vec3 x=normalize(cross(dir,vec3(0.,0.,1.)));
    vec3 y=cross(x,dir);
    vec3 n=x*cos(v)+y*sin(v);
    float r=.49+.062*cos(3.*u+time*.22)+.046*sin(4.*u-time*.66);
    vec3 p=c+r*n;
    normal=rotateModel(normalize(n-dir*((-.186*sin(3.*u+time*.22)+.184*cos(4.*u-time*.66))/3.4)));
    point=rotateModel(p);
    float occ=0.;
    for(int i=1;i<14;i++){
      vec3 d=path(u+float(i)*.448799)-p;
      occ+=max(0.,dot(n,normalize(d)))*(1.-smoothstep(0.,1.8,length(d)));
    }
    shade=(1.-.63*min(occ,1.))*(.87+.13*point.z);
  }
  gl_Position=vec4(point.xy/2.64,-point.z/4.,1.);
}`;
const fragment = `
precision highp float;
varying vec3 point;
varying vec3 normal;
varying float shade;
float strip(float distance, float width, float fade) {
  return 1.-smoothstep(width,width+fade,abs(distance));
}
void main(){
  vec3 n=normalize(normal);
  vec3 r=reflect(normalize(vec3(point.xy*.082,-1.)),n);
  float horizon=r.y+.28*r.x+.23*r.z*r.z-.08;
  float sky=smoothstep(-.38,.48,horizon);
  float silver=.044+.43*sky+.32*pow(1.-abs(r.z),3.);
  silver+=strip(horizon-.28,.037,.21)*.48;
  silver+=strip(horizon+.37,.012,.09)*.67*smoothstep(-.45,.75,r.x);
  silver+=strip(r.x+.52*r.y+.67,.024,.13)*.8;
  silver+=strip(r.x+.52*r.y+.46,.007,.02)*.42;
  silver*=1.-.94*strip(horizon-.58,.091,.19)*smoothstep(-.56,.2,r.z);
  silver*=1.-.92*strip(r.x-.32*r.y-.3,.126,.23)*sky;
  silver+=.96*strip(r.y+.69,.011,.05)*smoothstep(-.3,.65,-r.z);
  silver+=.62*strip(r.z+.49,.022,.13)*smoothstep(.1,.65,r.y);
  silver+=.31*pow(1.-abs(n.z),4.);
  vec3 tint=mix(vec3(.89,.92,1.03),vec3(1.),smoothstep(.07,1.,silver));
  gl_FragColor=vec4(silver*shade*tint+vec3(.014,.015,.019),1.);
}`;

function createSurface(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  if (!gl) return;
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  const index = gl.getAttribLocation(program, "uv");
  gl.enableVertexAttribArray(index);
  const clock = gl.getUniformLocation(program, "time");
  const tilt = gl.getUniformLocation(program, "tilt");
  const bead = gl.getUniformLocation(program, "bead");
  function grid(w: number, h: number) {
    const coords: number[] = [],
      faces: number[] = [];
    for (let i = 0; i <= w; i++)
      for (let j = 0; j <= h; j++) {
        coords.push(i / w, j / h);
        const a = i * (h + 1) + j,
          b = a + h + 1;
        if (i < w && j < h) faces.push(a, b, a + 1, a + 1, b, b + 1);
      }
    const points = gl!.createBuffer(),
      triangles = gl!.createBuffer();
    gl!.bindBuffer(gl!.ARRAY_BUFFER, points);
    gl!.bufferData(gl!.ARRAY_BUFFER, new Float32Array(coords), gl!.STATIC_DRAW);
    gl!.bindBuffer(gl!.ELEMENT_ARRAY_BUFFER, triangles);
    gl!.bufferData(
      gl!.ELEMENT_ARRAY_BUFFER,
      new Uint16Array(faces),
      gl!.STATIC_DRAW,
    );
    return {
      draw(x = 0, y = 0, r = 0) {
        gl!.bindBuffer(gl!.ARRAY_BUFFER, points);
        gl!.vertexAttribPointer(index, 2, gl!.FLOAT, false, 0, 0);
        gl!.bindBuffer(gl!.ELEMENT_ARRAY_BUFFER, triangles);
        gl!.uniform3f(bead, x, y, r);
        gl!.drawElements(gl!.TRIANGLES, faces.length, gl!.UNSIGNED_SHORT, 0);
      },
      dispose() {
        gl!.deleteBuffer(points);
        gl!.deleteBuffer(triangles);
      },
    };
  }
  const tube = grid(240, 60),
    drop = grid(28, 40);
  return {
    draw(t: number, x: number, y: number) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(clock, t);
      gl.uniform2f(tilt, x, y);
      tube.draw();
      drop.draw(
        -1.86 + 0.09 * Math.sin(t),
        1.74 + 0.17 * Math.cos(t * 0.62),
        0.188,
      );
      drop.draw(
        1.93 + 0.13 * Math.sin(t * 0.66),
        -1.55 + 0.11 * Math.cos(t),
        0.26,
      );
      drop.draw(1.52, -1.97 + 0.06 * Math.sin(t), 0.074);
      drop.draw(
        1.69 + 0.08 * Math.cos(t),
        1.97 + 0.13 * Math.sin(t * 0.85),
        0.09,
      );
    },
    dispose() {
      tube.dispose();
      drop.dispose();
      gl.deleteProgram(program);
    },
  };
}

export function Metal({ paused }: { paused: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);
  const stop = useRef(paused);
  const wake = useRef(() => {});
  useEffect(() => {
    stop.current = paused;
    wake.current();
  }, [paused]);
  useEffect(() => {
    const canvas = ref.current!;
    const surface = createSurface(canvas);
    if (!surface) {
      setFallback(true);
      return;
    }
    let time = 0,
      prev = 0,
      frame = 0,
      x = 0,
      y = 0,
      tx = 0,
      ty = 0,
      visible = true;
    function schedule() {
      if (!frame && visible && !document.hidden)
        frame = requestAnimationFrame(render);
    }
    function render(now: number) {
      frame = 0;
      if (!visible) return;
      const delta = Math.min(60, now - prev);
      if (!stop.current && delta < 28) {
        schedule();
        return;
      }
      prev = now;
      if (!stop.current) {
        time += delta * 0.001;
        x += (tx - x) * 0.082;
        y += (ty - y) * 0.082;
        schedule();
      }
      surface!.draw(time, x, y);
    }
    function resize() {
      const size = Math.round(
        Math.min(canvas.clientWidth * devicePixelRatio, 1100),
      );
      if (canvas.width !== size) canvas.width = canvas.height = size;
      schedule();
    }
    function move(e: PointerEvent) {
      tx = (e.clientX / innerWidth - 0.5) * 0.72;
      ty = (e.clientY / innerHeight - 0.5) * 0.5;
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    });
    observer.observe(canvas);
    const bounds = new ResizeObserver(resize);
    bounds.observe(canvas);
    function lost() {
      setFallback(true);
    }
    canvas.addEventListener("webglcontextlost", lost);
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("visibilitychange", schedule);
    wake.current = schedule;
    resize();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      document.removeEventListener("visibilitychange", schedule);
      canvas.removeEventListener("webglcontextlost", lost);
      bounds.disconnect();
      observer.disconnect();
      surface.dispose();
    };
  }, []);
  return (
    <div className={"liquid-art" + (fallback ? " no-gpu" : "")} aria-hidden>
      <canvas ref={ref} width="700" height="700" />
      {fallback && <img width="930" height="930" src="/mercury.webp" alt="" />}
    </div>
  );
}
