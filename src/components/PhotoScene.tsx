import { useMemo, useRef } from 'react'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { Mesh, ShaderMaterial, TextureLoader } from 'three'
import { photos } from '../photos'

const columns = 108
const rows = 144
const count = columns * rows
const smooth = (value: number) => { const t = Math.max(0, Math.min(1, value)); return t * t * (3 - 2 * t) }

const vertexShader = `
  attribute vec3 sphere;
  attribute float seed;
  uniform float morph;
  uniform float turn;
  uniform float radius;
  uniform vec2 photoSize;
  uniform float pixelScale;
  varying vec2 vUv;
  varying float vSeed;
  varying float vDepth;
  void main() {
    vUv = uv;
    vSeed = seed;
    vec3 globe = sphere * radius;
    float angle = turn;
    globe.xz = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * globe.xz;
    globe.y += sin(turn * 1.5 + seed * 20.0) * 0.025;
    vec3 photo = vec3(position.xy * photoSize, 0.0);
    vec3 p = mix(photo, globe, morph);
    vDepth = globe.z / radius * 0.5 + 0.5;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    float photoPoint = photoSize.x / ${columns.toFixed(1)} * pixelScale * 1.06;
    float spherePoint = (0.012 + seed * 0.024) * pixelScale;
    gl_PointSize = mix(photoPoint, spherePoint, morph);
  }
`
const fragmentShader = `
  uniform sampler2D photoFrom;
  uniform sampler2D photoTo;
  uniform float blend;
  uniform float morph;
  uniform float photoOpacity;
  varying vec2 vUv;
  varying float vSeed;
  varying float vDepth;
  void main() {
    float dist = length(gl_PointCoord - 0.5);
    float circle = 1.0 - smoothstep(0.36, 0.5, dist);
    vec3 photo = mix(texture2D(photoFrom, vUv).rgb, texture2D(photoTo, vUv).rgb, blend);
    vec3 ink = mix(vec3(0.88, 0.57, 0.74), vec3(0.96, 0.81, 0.91), step(0.85, vSeed));
    float alpha = mix(1.0, circle * mix(0.2, 0.85, vDepth), morph);
    gl_FragColor = vec4(mix(photo, ink, morph), alpha * (1.0 - photoOpacity));
    #include <colorspace_fragment>
  }
`

const photoVertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const photoFragmentShader = `
  uniform sampler2D photoFrom;
  uniform sampler2D photoTo;
  uniform float blend;
  uniform float photoOpacity;
  varying vec2 vUv;
  void main() {
    vec3 color = mix(texture2D(photoFrom, vUv).rgb, texture2D(photoTo, vUv).rgb, blend);
    gl_FragColor = vec4(color, photoOpacity);
    #include <colorspace_fragment>
  }
`

export default function PhotoScene({ current, previous, direction, onComplete, reducedMotion }: {
  current: number; previous: number | null; direction: number; onComplete: () => void; reducedMotion: boolean
}) {
  const textures = useLoader(TextureLoader, photos.map(photo => photo.src))
  const { viewport, gl } = useThree()
  const elapsed = useRef(0)
  const finished = useRef(false)
  const material = useRef<ShaderMaterial>(null)
  const photoPlane = useRef<Mesh>(null)
  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 3)
    const sphere = new Float32Array(count * 3)
    const uvs = new Float32Array(count * 2)
    const seeds = new Float32Array(count)
    const goldenAngle = Math.PI * (3 - Math.sqrt(5))
    for (let i = 0; i < count; i++) {
      const u = (i % columns + 0.5) / columns
      const v = (Math.floor(i / columns) + 0.5) / rows
      positions.set([u - 0.5, v - 0.5, 0], i * 3)
      uvs.set([u, v], i * 2)
      const y = 1 - 2 * (i + 0.5) / count
      const r = Math.sqrt(1 - y * y)
      const angle = goldenAngle * i
      sphere.set([Math.cos(angle) * r, y, Math.sin(angle) * r], i * 3)
      seeds[i] = (Math.sin(i * 127.1 + 311.7) * 43758.5453) % 1 * 0.5 + 0.5
    }
    return { positions, sphere, uvs, seeds }
  }, [])
  const uniforms = useMemo(() => ({
    photoFrom: { value: textures[previous ?? current] }, photoTo: { value: textures[current] },
    photoOpacity: { value: 0 },
    blend: { value: 0 }, morph: { value: previous === null ? 1 : 0 },
    turn: { value: 0 }, radius: { value: 1 }, photoSize: { value: [1, 1] }, pixelScale: { value: 100 },
  }), [textures, current, previous])

  useFrame((_, delta) => {
    elapsed.current += Math.min(delta, 0.05)
    const t = elapsed.current
    const shader = material.current
    if (!shader) return
    const image = textures[current].image
    const aspect = image.width / image.height
    const height = Math.min(viewport.height * 0.88, viewport.width * 0.86 / aspect)
    shader.uniforms.photoSize.value = [height * aspect, height]
    photoPlane.current?.scale.set(height * aspect, height, 1)
    shader.uniforms.radius.value = Math.min(viewport.width, viewport.height) * 0.36
    shader.uniforms.pixelScale.value = gl.domElement.width / viewport.width
    if (reducedMotion) {
      shader.uniforms.morph.value = 0
      shader.uniforms.blend.value = smooth(t / 0.4)
    } else {
      // Collapse the photo to a globe, let it turn, then resolve into the next photo.
      shader.uniforms.morph.value = previous === null
        ? 1 - smooth((t - 1.25) / 1.25)
        : smooth(t / 1.05) * (1 - smooth((t - 2.2) / 1.25))
      shader.uniforms.blend.value = smooth((t - 1.1) / 0.9)
      shader.uniforms.turn.value = direction * t * 0.38
    }
    // Resolve the dots into the original texture as they reach the photo plane.
    // The particle grid controls the effect, never the resting photo resolution.
    shader.uniforms.photoOpacity.value = 1 - smooth(shader.uniforms.morph.value / 0.18)
    if (!finished.current && t >= (reducedMotion ? 0.45 : previous === null ? 2.6 : 3.55)) {
      finished.current = true
      onComplete()
    }
  })

  return <group>
    <points frustumCulled={false}>
    <bufferGeometry>
      <bufferAttribute attach="attributes-position" args={[geometry.positions, 3]} />
      <bufferAttribute attach="attributes-sphere" args={[geometry.sphere, 3]} />
      <bufferAttribute attach="attributes-uv" args={[geometry.uvs, 2]} />
      <bufferAttribute attach="attributes-seed" args={[geometry.seeds, 1]} />
    </bufferGeometry>
    <shaderMaterial ref={material} uniforms={uniforms} vertexShader={vertexShader} fragmentShader={fragmentShader} transparent depthWrite={false} depthTest={false} toneMapped={false} />
    </points>
    <mesh ref={photoPlane} renderOrder={2} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial uniforms={uniforms} vertexShader={photoVertexShader} fragmentShader={photoFragmentShader} transparent depthWrite={false} depthTest={false} toneMapped={false} />
    </mesh>
  </group>
}
