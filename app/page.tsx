// app/page.tsx
'use client'

import { useState } from 'react'

type GenParams = {
  prompt: string
  negativePrompt?: string
  width?: number
  height?: number
  numInferenceSteps?: number
  guidanceScale?: number
  seed?: number
  format?: 'png' | 'jpeg'
  model?: string
}

const recommendedModels = [
  { id: 'black-forest-labs/FLUX.1-Krea-dev', label: 'FLUX.1 Krea (quality)' },
  { id: 'Qwen/Qwen-Image', label: 'Qwen-Image' },
  { id: 'ByteDance/SDXL-Lightning', label: 'SDXL-Lightning (fast)' },
  { id: 'ByteDance/Hyper-SD', label: 'Hyper-SD' },
]

export default function Home() {
  const [prompt, setPrompt] = useState('A cinematic photo of a cyborg cat in neon city, ultra-detailed')
  const [negativePrompt, setNegativePrompt] = useState('low quality, blurry, watermark')
  const [model, setModel] = useState(recommendedModels.id)
  const [width, setWidth] = useState(768)
  const [height, setHeight] = useState(768)
  const [steps, setSteps] = useState(30)
  const [guidance, setGuidance] = useState(7.5)
  const [seed, setSeed] = useState<number | undefined>(undefined)
  const [format, setFormat] = useState<'png' | 'jpeg'>('png')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [imageUrl, setImageUrl] = useState<string | null>(null)

  async function generate() {
    setLoading(true)
    setError(null)
    setImageUrl(null)
    try {
      const payload: GenParams = {
        prompt,
        negativePrompt,
        width,
        height,
        numInferenceSteps: steps,
        guidanceScale: guidance,
        seed,
        format,
        model,
      }
      const res = await fetch('/api/text-to-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => null)
        throw new Error(data?.detail || data?.error || `HTTP ${res.status}`)
      }

      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      setImageUrl(url)
    } catch (e: any) {
      setError(e.message || 'Generation failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main style={{ maxWidth: 900, margin: '40px auto', padding: 16 }}>
      <h1>AI Image Generator (Hugging Face)</h1>

      <div style={{ display: 'grid', gap: 12 }}>
        <label>
          Prompt
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={3}
            style={{ width: '100%' }}
          />
        </label>

        <label>
          Negative prompt
          <input
            value={negativePrompt}
            onChange={(e) => setNegativePrompt(e.target.value)}
            style={{ width: '100%' }}
            placeholder="e.g., low quality, blurry, watermark"
          />
        </label>

        <label>
          Model
          <select value={model} onChange={(e) => setModel(e.target.value)} style={{ width: '100%' }}>
            {recommendedModels.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label} ({m.id})
              </option>
            ))}
          </select>
        </label>

        <div style={{ display: 'flex', gap: 12 }}>
          <label style={{ flex: 1 }}>
            Width
            <input
              type="number"
              min={256}
              max={1536}
              step={64}
              value={width}
              onChange={(e) => setWidth(parseInt(e.target.value, 10))}
              style={{ width: '100%' }}
            />
          </label>
          <label style={{ flex: 1 }}>
            Height
            <input
              type="number"
              min={256}
              max={1536}
              step={64}
              value={height}
              onChange={(e) => setHeight(parseInt(e.target.value, 10))}
              style={{ width: '100%' }}
            />
          </label>
        </div>

        <div style={{ display: 'flex', gap: 12 }}>
          <label style={{ flex: 1 }}>
            Steps
            <input
              type="number"
              min={5}
              max={75}
              value={steps}
              onChange={(e) => setSteps(parseInt(e.target.value, 10))}
              style={{ width: '100%' }}
            />
          </label>
          <label style={{ flex: 1 }}>
            Guidance
            <input
              type="number"
              step="0.5"
              min={1}
              max={20}
              value={guidance}
              onChange={(e) => setGuidance(parseFloat(e.target.value))}
              style={{ width: '100%' }}
            />
          </label>
          <label style={{ flex: 1 }}>
            Seed (optional)
            <input
              type="number"
              value={seed ?? ''}
              onChange={(e) => {
                const v = e.target.value.trim()
                setSeed(v === '' ? undefined : parseInt(v, 10))
              }}
              style={{ width: '100%' }}
            />
          </label>
        </div>

        <label>
          Format
          <select value={format} onChange={(e) => setFormat(e.target.value as 'png' | 'jpeg')}>
            <option value="png">PNG</option>
            <option value="jpeg">JPEG</option>
          </select>
        </label>

        <button onClick={generate} disabled={loading} style={{ padding: '10px 16px' }}>
          {loading ? 'Generating…' : 'Generate'}
        </button>

        {error && <div style={{ color: 'red' }}>Error: {error}</div>}

        {imageUrl && (
          <section style={{ marginTop: 16 }}>
            <h3>Result</h3>
            <img
              src={imageUrl}
              alt="Generated"
              style={{ maxWidth: '100%', border: '1px solid #ddd', borderRadius: 8 }}
            />
            <div style={{ marginTop: 8 }}>
              <a href={imageUrl} download={`result.${format}`}>
                Download image
              </a>
            </div>
          </section>
        )}
      </div>
    </main>
  )
}
