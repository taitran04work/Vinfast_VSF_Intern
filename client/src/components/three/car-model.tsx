import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Color, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, type Material, type Object3D } from 'three'
import { DRACO_PATH, type PaintSelection } from './types'

type PaintMaterial = MeshStandardMaterial | MeshPhysicalMaterial

const FINISH = {
  Gloss: { metalness: 0.12, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.03 },
  Metallic: { metalness: 0.62, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06 },
  Matte: { metalness: 0.25, roughness: 0.64, clearcoat: 0, clearcoatRoughness: 0.4 },
} as const

interface Props {
  url: string
  bodyMaterialName: string
  accentMaterialName: string
  paint: PaintSelection
}

/**
 * Model xe: nhân bản scene và vật liệu sơn cho từng instance (không ảnh hưởng viewer khác),
 * rồi chuyển màu/độ bóng từ từ tới lựa chọn mới mỗi frame.
 */
export function CarModel({ url, bodyMaterialName, accentMaterialName, paint }: Props) {
  const { scene } = useGLTF(url, DRACO_PATH)

  const { root, body, accent } = useMemo(() => {
    const root = scene.clone(true)
    const cache = new Map<string, PaintMaterial>()
    const body: PaintMaterial[] = []
    const accent: PaintMaterial[] = []

    const swap = (m: Material): Material => {
      const isBody = m.name === bodyMaterialName
      const isAccent = m.name === accentMaterialName
      if (!(isBody || isAccent) || !(m instanceof MeshStandardMaterial)) return m
      let copy = cache.get(m.uuid)
      if (!copy) {
        copy = m.clone()
        cache.set(m.uuid, copy)
        ;(isBody ? body : accent).push(copy)
      }
      return copy
    }

    root.traverse((o: Object3D) => {
      if (o instanceof Mesh) {
        o.castShadow = true
        o.receiveShadow = true
        o.material = Array.isArray(o.material) ? o.material.map(swap) : swap(o.material)
      }
    })
    return { root, body, accent }
  }, [scene, bodyMaterialName, accentMaterialName])

  useEffect(
    () => () => {
      for (const m of [...body, ...accent]) m.dispose()
    },
    [body, accent],
  )

  const target = useRef({ body: new Color(paint.hex), accent: new Color(paint.accentHex ?? paint.hex) })
  const finish = FINISH[paint.finish]

  useEffect(() => {
    target.current.body.set(paint.hex)
    target.current.accent.set(paint.accentHex ?? paint.hex)
  }, [paint.hex, paint.accentHex])

  // Lần đầu: áp màu ngay, không cần chuyển
  const initialised = useRef(false)
  useEffect(() => {
    if (initialised.current) return
    initialised.current = true
    for (const m of body) applyInstant(m, target.current.body, finish)
    for (const m of accent) applyInstant(m, target.current.accent, finish)
  }, [body, accent, finish])

  useFrame((_, delta) => {
    const k = 1 - Math.exp(-delta * 5.5) // làm mượt không phụ thuộc FPS
    for (const m of body) approach(m, target.current.body, finish, k)
    for (const m of accent) approach(m, target.current.accent, finish, k)
  })

  return <primitive object={root} />
}

function applyInstant(m: PaintMaterial, color: Color, f: (typeof FINISH)[keyof typeof FINISH]) {
  m.color.copy(color)
  m.metalness = f.metalness
  m.roughness = f.roughness
  if (m instanceof MeshPhysicalMaterial) {
    m.clearcoat = f.clearcoat
    m.clearcoatRoughness = f.clearcoatRoughness
  }
}

function approach(m: PaintMaterial, color: Color, f: (typeof FINISH)[keyof typeof FINISH], k: number) {
  m.color.lerp(color, k)
  m.metalness += (f.metalness - m.metalness) * k
  m.roughness += (f.roughness - m.roughness) * k
  if (m instanceof MeshPhysicalMaterial) {
    m.clearcoat += (f.clearcoat - m.clearcoat) * k
    m.clearcoatRoughness += (f.clearcoatRoughness - m.clearcoatRoughness) * k
  }
}
