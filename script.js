// --- CUSTOM CURSOR ---
const cursorDot = document.getElementById('cursor-dot');
const cursorOutline = document.getElementById('cursor-outline');

window.addEventListener('mousemove', (e) => {
    const posX = e.clientX;
    const posY = e.clientY;
    
    // Dot follows immediately
    cursorDot.style.left = `${posX}px`;
    cursorDot.style.top = `${posY}px`;
    
    // Outline follows with slight delay
    cursorOutline.animate({
        left: `${posX}px`,
        top: `${posY}px`
    }, { duration: 500, fill: "forwards" });
});

// Hover effect for links and buttons
const interactables = document.querySelectorAll('a, button, .project-card, .nav-brand');

interactables.forEach(el => {
    el.addEventListener('mouseenter', () => {
        cursorOutline.style.width = '60px';
        cursorOutline.style.height = '60px';
        cursorOutline.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
        cursorDot.style.transform = 'translate(-50%, -50%) scale(0.5)';
    });
    
    el.addEventListener('mouseleave', () => {
        cursorOutline.style.width = '40px';
        cursorOutline.style.height = '40px';
        cursorOutline.style.backgroundColor = 'transparent';
        cursorDot.style.transform = 'translate(-50%, -50%) scale(1)';
    });
});


// --- THREE.JS LIQUID BACKGROUND ---
const initThreeJS = () => {
    const canvas = document.getElementById('liquid-canvas');
    
    // Use WebGLRenderer with alpha for transparency
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    
    const scene = new THREE.Scene();
    
    // Camera
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = 5;
    
    // Create a smooth plane geometry that we will distort
    const geometry = new THREE.PlaneGeometry(15, 15, 128, 128);
    
    // Material using custom uniforms for a liquid/glass displacement shader
    const material = new THREE.ShaderMaterial({
        uniforms: {
            uTime: { value: 0 },
            uColor1: { value: new THREE.Color('#100E1C') },
            uColor2: { value: new THREE.Color('#1B1636') },
            uColor3: { value: new THREE.Color('#0A1428') }
        },
        vertexShader: `
            uniform float uTime;
            varying vec2 vUv;
            varying vec3 vPosition;
            
            // Simplex noise function (lite)
            vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
            vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
            vec3 permute(vec3 x) { return mod289(((x*34.0)+1.0)*x); }
            float snoise(vec2 v) {
                const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
                vec2 i  = floor(v + dot(v, C.yy) );
                vec2 x0 = v -   i + dot(i, C.xx);
                vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
                vec4 x12 = x0.xyxy + C.xxzz;
                x12.xy -= i1;
                i = mod289(i);
                vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0 )) + i.x + vec3(0.0, i1.x, 1.0 ));
                vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
                m = m*m;
                m = m*m;
                vec3 x = 2.0 * fract(p * C.www) - 1.0;
                vec3 h = abs(x) - 0.5;
                vec3 ox = floor(x + 0.5);
                vec3 a0 = x - ox;
                m *= 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h );
                vec3 g;
                g.x  = a0.x  * x0.x  + h.x  * x0.y;
                g.yz = a0.yz * x12.xz + h.yz * x12.yw;
                return 130.0 * dot(m, g);
            }

            void main() {
                vUv = uv;
                vPosition = position;
                
                // Displacement
                vec3 pos = position;
                float noiseFreq = 0.5;
                float noiseAmp = 0.8;
                vec2 noisePos = vec2(pos.x * noiseFreq + uTime * 0.2, pos.y * noiseFreq + uTime * 0.2);
                pos.z += snoise(noisePos) * noiseAmp;
                
                gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
            }
        `,
        fragmentShader: `
            uniform float uTime;
            uniform vec3 uColor1;
            uniform vec3 uColor2;
            uniform vec3 uColor3;
            varying vec2 vUv;
            varying vec3 vPosition;
            
            void main() {
                vec3 color = mix(uColor1, uColor2, vUv.x + sin(uTime * 0.5) * 0.2);
                color = mix(color, uColor3, vUv.y + cos(uTime * 0.3) * 0.2);
                
                // Add highlight based on height (z)
                float highlight = smoothstep(0.1, 0.8, vPosition.z + 0.2);
                color += vec3(0.1, 0.2, 0.4) * highlight;
                
                gl_FragColor = vec4(color, 1.0);
            }
        `,
        transparent: true
    });
    
    const plane = new THREE.Mesh(geometry, material);
    // Tilt plane to look like a fluid floor / background
    plane.rotation.x = -Math.PI / 6;
    scene.add(plane);
    
    // Animation Loop
    const clock = new THREE.Clock();
    
    const tick = () => {
        const elapsedTime = clock.getElapsedTime();
        material.uniforms.uTime.value = elapsedTime;
        
        // Gentle rotation
        plane.rotation.z = Math.sin(elapsedTime * 0.1) * 0.1;
        
        renderer.render(scene, camera);
        window.requestAnimationFrame(tick);
    };
    
    tick();
    
    // Responsive Resize
    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    });
};

initThreeJS();


// --- GSAP ANIMATIONS ---
gsap.registerPlugin(ScrollTrigger);

// Initial Hero Load Animation
const tl = gsap.timeline();

tl.from('.glass-nav', {
    y: -50,
    opacity: 0,
    duration: 1,
    ease: 'power3.out',
    delay: 0.2
})
.from('.hero-content .badge', {
    y: 30,
    opacity: 0,
    duration: 0.8,
    ease: 'power3.out'
}, "-=0.6")
.from('.hero-content .hero-title', {
    y: 30,
    opacity: 0,
    duration: 1,
    ease: 'power3.out'
}, "-=0.6")
.from('.hero-content .hero-subtitle', {
    y: 30,
    opacity: 0,
    duration: 0.8,
    ease: 'power3.out'
}, "-=0.6")
.from('.hero-content .hero-actions', {
    y: 30,
    opacity: 0,
    duration: 0.8,
    ease: 'power3.out'
}, "-=0.6");

// Scroll Animations for Sections
document.querySelectorAll('.reveal-up').forEach(el => {
    gsap.from(el, {
        scrollTrigger: {
            trigger: el,
            start: "top 85%",
            toggleActions: "play none none reverse"
        },
        y: 60,
        opacity: 0,
        duration: 1,
        ease: "power3.out"
    });
});

document.querySelectorAll('.reveal-left').forEach(el => {
    gsap.from(el, {
        scrollTrigger: {
            trigger: el,
            start: "top 85%",
            toggleActions: "play none none reverse"
        },
        x: -60,
        opacity: 0,
        duration: 1,
        ease: "power3.out"
    });
});

document.querySelectorAll('.reveal-right').forEach(el => {
    gsap.from(el, {
        scrollTrigger: {
            trigger: el,
            start: "top 85%",
            toggleActions: "play none none reverse"
        },
        x: 60,
        opacity: 0,
        duration: 1,
        ease: "power3.out"
    });
});
