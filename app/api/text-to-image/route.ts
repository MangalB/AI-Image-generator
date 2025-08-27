// app/api/text-to-image/route.ts
import { NextRequest } from 'next/server'
import { HfInference } from '@huggingface/inference'

type TextToImageBody = {
  prompt: string
  negativePrompt?: string
  width?: number
  height?: number
  numInferenceSteps?: number
  guidanceScale?: number
  seed?: number
  format?: 'png' | 'jpeg' // for response content-type
  model?: string
}

const inference = new HfInference(process.env.HF_ACCESS_TOKEN)

export const runtime = 'nodejs' // edge also works, but Node.js is safer for large buffers

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as TextToImageBody
    const {
      prompt,
      negativePrompt,
      width = 768,
      height = 768,
      numInferenceSteps = 30,
      guidanceScale = 7.5,
      seed,
      format = 'png',
      model,
    } = body

    if (!prompt || prompt.trim().length === 0) {
      return new Response(
        JSON.stringify({ error: 'Prompt is required' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      )
    }

    const chosenModel = model || process.env.HF_IMAGE_MODEL || 'black-forest-labs/FLUX.1-Krea-dev'

    // Hugging Face Inference API for text-to-image: returns a Blob/bytes
    // Parameters align with providers docs: inputs (prompt) + parameters object.
    // Note: Some models ignore certain params; consult model card. [6]
    const imageBlob = await inference.textToImage({
      model: chosenModel,
      inputs: prompt,
      parameters: {
        negative_prompt: negativePrompt,
        width,
        height,
        num_inference_steps: numInferenceSteps,
        guidance_scale: guidanceScale,
        seed,
      },
      // Disable cache for variability (optional):
      options: { use_cache: process.env.HF_USE_CACHE === 'true' },
    })

    // Return image bytes with appropriate content-type
    const arrayBuffer = await imageBlob.arrayBuffer()
    const contentType = format === 'jpeg' ? 'image/jpeg' : 'image/png'
    return new Response(Buffer.from(arrayBuffer), {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'no-store',
      },
    })
  } catch (err: any) {
    console.error('text-to-image error:', err)
    return new Response(
      JSON.stringify({ error: 'Generation failed', detail: err?.message }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
}
