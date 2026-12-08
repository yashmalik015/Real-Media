import{n as e,r as t,t as n}from"./index-Ds09bUnb.js";import{T as r,_ as i,b as a,d as o,f as s,g as c,k as l,l as u,m as d,n as f,r as p,t as m,u as h,x as g}from"./ThreeCanvasShell-D--OiEXC.js";import{a as _}from"./textures-DnrnwvEn.js";import{i as v,t as y}from"./MicrochipAssembly3D-BQCdLJWA.js";var b=t(e(),1);function x(e=`#9164FF`,t=`#00D5FF`){let n=new a(14,14,48,48),i=new r({transparent:!0,depthWrite:!1,side:2,uniforms:{uTime:{value:0},uColorA:{value:new u(e)},uColorB:{value:new u(t)}},vertexShader:`
      uniform float uTime;
      varying vec2 vUv;
      varying float vElev;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float wave = sin(pos.x * 1.15 + uTime * 1.2) * cos(pos.y * 1.15 - uTime * 0.9) * 0.18;
        pos.z += wave;
        vElev = wave;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,fragmentShader:`
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      varying float vElev;
      void main() {
        float gx = abs(fract(vUv.x * 24.0 - 0.5) - 0.5) / fwidth(vUv.x * 24.0);
        float gy = abs(fract(vUv.y * 24.0 - 0.5) - 0.5) / fwidth(vUv.y * 24.0);
        float line = 1.0 - min(min(gx, gy), 1.0);
        float radial = 1.0 - smoothstep(0.15, 0.52, distance(vUv, vec2(0.5)));
        vec3 col = mix(uColorA, uColorB, clamp(vElev * 2.8 + 0.5, 0.0, 1.0));
        float alpha = line * radial * 0.38;
        gl_FragColor = vec4(col, alpha);
      }
    `}),o=new d(n,i);return o.rotation.x=-Math.PI/2,o.position.y=-2.1,{mesh:o,uniforms:i.uniforms}}function S({scene:e,isMobile:t,alignLeft:n=!0}){e.add(new f(14213880,.72));let r=new o(16777215,2.2);r.position.set(4,6,5),e.add(r);let a=new g(9528575,7,18,1.4);a.position.set(-3.5,2,2.5),e.add(a);let m=new g(54783,5.5,16,1.4);m.position.set(3.2,-1.5,3),e.add(m);let b=x(`#9164FF`,`#00D5FF`);e.add(b.mesh);let S=new s;S.position.set(t?0:n?-1.45:0,t?.1:-.05,0),e.add(S);let C=new s;S.add(C);let w=_(`#9164FF`,`AW-NPU // TENSOR`),T=new c({map:w.map,emissiveMap:w.emissiveMap,emissive:new u(9528575),emissiveIntensity:.78,metalness:.85,roughness:.22,clearcoat:.75}),E=new i({color:12766169,metalness:.92,roughness:.22}),D=[];[-.56,0,.56].forEach((e,t)=>{let n=new s,r=new d(new p(1.55-t*.08,.08,1.55-t*.08),T),i=new d(new p(1.62-t*.08,.03,1.62-t*.08),E);i.position.y=-.02,n.add(r,i),n.position.y=e,n.rotation.y=t*.35,C.add(n),D.push(n)}),[-.64,.64].forEach(e=>{[-.64,.64].forEach(t=>{let n=new d(new h(.038,.038,1.44,12),E);n.position.set(e,0,t),C.add(n)})});let O=[54783,9528575,3438838,4576387,16750141],k=[`#00D5FF`,`#9164FF`,`#3478F6`,`#45D483`,`#FF963D`],A=[`INPUT // MSG`,`AI // AGENT`,`DECIDE // LLM`,`AUTO // CRM`,`EXEC // READY`],j=[],M=[],N=t?2.3:2.65;for(let e=0;e<5;e++){let t=e/5*Math.PI*2-Math.PI/2,n=Math.cos(t)*N,r=Math.sin(t)*N*.62,i=Math.sin(t*2)*.55,a=v({scale:.44,accentColor:O[e],accentHex:k[e],pinsPerSide:5,label:A[e]});a.position.set(n,r,i),a.lookAt(0,0,0),S.add(a),j.push({mesh:a,basePos:new l(n,r,i),index:e});let o=y([[0,0,0],[n*.5,r*.5+.25,i*.5+.35],[n,r,i]],{color:O[e],radius:.013});S.add(o.tube,o.pulse),M.push({...o,speed:.4,offset:e*.2})}return{root:S,matrixGroup:C,wafers:D,nodes:j,conduits:M,waveFloor:b,isMobile:t,alignLeft:n}}function C({elapsed:e,pointer:t,camera:n,built:r,reducedMotion:i,activeStage:a=0}){r?.root&&(n.position.set(t.x*.4,.28+t.y*.28,r.isMobile?9:8),n.lookAt(r.isMobile?0:r.alignLeft?-.55:0,0,0),i||(r.waveFloor.uniforms.uTime.value=e,r.matrixGroup.rotation.y=e*.24,r.matrixGroup.rotation.x=Math.sin(e*.35)*.12+.22,r.wafers.forEach((t,n)=>{t.position.y=(n-1)*.56+Math.sin(e*1.1+n)*.06})),r.nodes.forEach((t,n)=>{let o=n===a,s=o?1.24:.94;t.mesh.scale.lerp(new l(s,s,s),.1),i||(t.mesh.position.y=t.basePos.y+Math.sin(e*1.1+n)*.08);let c=r.conduits[n]?.tube?.material;if(c&&(c.opacity=o?.9:.28),!i&&r.conduits[n]){let t=r.conduits[n],i=(e*(o?.68:.3)+t.offset)%1;t.pulse.position.copy(t.curve.getPointAt(i)),t.pulse.scale.setScalar(o?1.55:.85)}}))}var w=n();function T(){return(0,w.jsx)(`div`,{style:{width:`100%`,height:`100%`,display:`grid`,placeItems:`center`,background:`radial-gradient(circle, rgba(145,100,255,0.14) 0%, transparent 65%)`},children:(0,w.jsxs)(`svg`,{viewBox:`0 0 320 300`,style:{width:`78%`,maxWidth:280},children:[(0,w.jsx)(`rect`,{x:`85`,y:`70`,width:`150`,height:`36`,rx:`4`,fill:`#141724`,stroke:`#9164FF`,strokeWidth:`1.5`}),(0,w.jsx)(`rect`,{x:`95`,y:`132`,width:`130`,height:`36`,rx:`4`,fill:`#141724`,stroke:`#00D5FF`,strokeWidth:`1.5`}),(0,w.jsx)(`rect`,{x:`105`,y:`194`,width:`110`,height:`36`,rx:`4`,fill:`#141724`,stroke:`#45D483`,strokeWidth:`1.5`}),(0,w.jsx)(`text`,{x:`160`,y:`154`,textAnchor:`middle`,fill:`#FFFFFF`,fontFamily:`monospace`,fontSize:`10`,letterSpacing:`1.5`,children:`AW // NPU MATRIX`})]})})}function E({activeStage:e=0,alignLeft:t=!0}){let n=(0,b.useRef)(e);return(0,b.useEffect)(()=>{n.current=e},[e]),(0,w.jsx)(m,{onBuildScene:(0,b.useCallback)(e=>S({...e,alignLeft:t}),[t]),onTick:(0,b.useCallback)(e=>C({...e,activeStage:n.current}),[]),pointerParallax:!0,fallback:(0,w.jsx)(T,{}),ariaLabel:`Interactive 3D AI tensor processing blades and automation network`})}export{E as default};