import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  const { instruction, selectedText } = await req.json()

  if (!instruction || !selectedText) {
    return NextResponse.json({ error: 'Missing input' }, { status: 400 })
  }

  if (!process.env.GROQ_API_KEY) {
    return NextResponse.json(
      { error: 'GROQ_API_KEY is not set. Add it to .env.local and restart the dev server.' },
      { status: 500 }
    )
  }

  try {
    console.log('Calling Groq with:', instruction, selectedText)

    const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          {
            role: 'system',
            content: 'You are a text rewriter. Your task is to replace selected text based on user instruction. Return ONLY the revised text. Do NOT include quotation marks, extra context, suggestions, or questions.',
          },
          {
            role: 'user',
            content: `Rewrite the following text based on this instruction: "${instruction}"\n\nText: "${selectedText}"`,
          },
        ],
        temperature: 0.7,
        max_tokens: 100,
      }),
    })

    if (!groqRes.ok) {
      console.error('Groq error:', groqRes.status, await groqRes.text())
      return NextResponse.json({ error: 'AI failed' }, { status: 500 })
    }

    const data = await groqRes.json()
    let revisedText = data.choices?.[0]?.message?.content?.trim()

    if (!revisedText) return new NextResponse(null, { status: 204 })

    if (revisedText.startsWith('"') && revisedText.endsWith('"')) {
      revisedText = revisedText.slice(1, -1).trim()
    }

    return NextResponse.json({ revisedText })
  } catch (error) {
    console.error('AI error:', error)
    return NextResponse.json({ error: 'AI failed' }, { status: 500 })
  }
}
