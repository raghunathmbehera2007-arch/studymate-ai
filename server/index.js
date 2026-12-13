import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { GoogleGenAI } from '@google/genai'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()
const PORT = Number(process.env.PORT || 3001)
const MODEL = 'gemini-4-hydrogen'

app.use(cors())
app.use(express.json({ limit: '10mb' }))

function hasValidGeminiKey() {
  const key = process.env.GEMINI_API_KEY?.trim()
  return Boolean(key && key !== 'your_gemini_api_key_here')
}

function getGeminiClient() {
  if (!hasValidGeminiKey()) return null
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY.trim() })
}

function safeJsonParse(text) {
  if (!text) return null
  const cleaned = text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim()
  return JSON.parse(cleaned)
}

function buildFallbackDoubt({ question, subject, depth }) {
  const depthLabel =
    depth === 'simple'
      ? 'Simple & Intuitive'
      : depth === 'deep'
        ? 'Deep Conceptual'
        : 'Step-by-Step Exam Ready'

  return {
    answer: [
      `### Quick Answer (${subject || 'General'} · ${depthLabel})`,
      `Great question on **"${question.trim()}"**. Here is a structured breakdown to help you master this concept:`,
      '',
      '### 1. Simple Explanation',
      `At its core, this topic in **${subject || 'your coursework'}** connects a fundamental principle to a measurable outcome. Think of it as breaking a complex system into inputs, a governing rule or mechanism, and the resulting behavior.`,
      '',
      '### 2. Step-by-Step Breakdown',
      '1. **Identify the knowns and goal:** Write down the core definitions, variables, or constraints given in the problem.',
      '2. **Apply the governing principle:** Connect the definitions using the standard theorem, law, or framework from this unit.',
      '3. **Work through an example:** Substitute simple values or trace one concrete case from start to finish.',
      '4. **Verify edge cases:** Check units, boundary conditions, or assumptions to confirm the result makes intuitive sense.',
      '',
      '### 3. Key Takeaway',
      '> Always anchor abstract definitions to one concrete example and check units/assumptions before finalizing your answer.',
      '',
      '*Note: Running in offline preview mode because `GEMINI_API_KEY` is not yet configured in `.env`. Add your server-side `GEMINI_API_KEY` to unlock live Gemini 4 Hydrogen responses.*',
    ].join('\n'),
    interactionId: null,
    mode: 'preview',
  }
}

function buildFallbackNotes({ text, title, subject }) {
  const rawSentences = (text || '')
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 25)

  const summarySentences = rawSentences.slice(0, 4)
  const summary =
    summarySentences.length > 0
      ? summarySentences.join(' ')
      : `Structured study notes for ${title || 'uploaded document'} in ${subject || 'General Studies'}. Add GEMINI_API_KEY in .env for deep AI synthesis.`

  const importantPoints =
    rawSentences.slice(0, 6).length > 0
      ? rawSentences.slice(0, 6).map((s) => (s.length > 180 ? `${s.slice(0, 177)}...` : s))
      : [
          `Core concepts introduced in ${title || 'this chapter'}`,
          'Primary relationships, rules, and problem-solving patterns',
          'Key formulas and practical applications to review before exams',
        ]

  const words = (text || '')
    .match(/\b[A-Z][a-zA-Z]{3,}\b/g)
    ?.filter((w, i, arr) => arr.indexOf(w) === i)
    .slice(0, 5) || ['Concept', 'Principle', 'Framework']

  const keyDefinitions = words.map((term) => {
    const match = rawSentences.find((s) => s.includes(term))
    return {
      term,
      definition: match
        ? match.slice(0, 180)
        : `Important concept referenced in ${title || 'the study material'} (${subject || 'General'}).`,
    }
  })

  return {
    summary,
    importantPoints,
    keyDefinitions,
    studyTips: [
      'Review each key definition and restate it in your own words without looking.',
      'Convert the important points above into 5–10 practice questions using the AI Quiz Generator.',
    ],
    mode: 'preview',
  }
}

function buildFallbackQuiz({ text, topic, difficulty, count }) {
  const total = Math.min(Math.max(Number(count) || 5, 3), 15)
  const label = topic || 'Core Concepts'
  const sentences = (text || '')
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 30)

  const templates = [
    {
      q: (idx) => `Which best describes a primary focus of ${label} (Question ${idx + 1})?`,
      opts: [
        sentences[0]?.slice(0, 95) || `Understanding the foundational principles and applications of ${label}`,
        `Ignoring experimental constraints and boundary conditions in ${label}`,
        `Memorizing isolated numbers without connecting underlying concepts`,
        `Replacing structured problem-solving with unverified assumptions`,
      ],
      correctIndex: 0,
      exp: `Effective mastery of ${label} relies on understanding foundational principles and applying them systematically.`,
    },
    {
      q: () => `When solving a ${difficulty || 'Medium'} problem in ${label}, what is the recommended first step?`,
      opts: [
        `Skip reading constraints and guess the final unit`,
        `Identify given variables, core assumptions, and the target outcome`,
        `Discard definitions and rely only on visual intuition`,
        `Assume all systems operate under zero-loss ideal conditions`,
      ],
      correctIndex: 1,
      exp: `Listing known variables, constraints, and the target outcome prevents common setup errors.`,
    },
    {
      q: () => `Which study strategy reinforces long-term retention for ${label}?`,
      opts: [
        `Passive re-reading once right before the exam`,
        `Copying definitions verbatim without testing recall`,
        `Active recall paired with spaced repetition and worked examples`,
        `Avoiding practice questions until the final hour`,
      ],
      correctIndex: 2,
      exp: `Active recall and worked examples strengthen conceptual transfer and exam readiness.`,
    },
  ]

  const questions = Array.from({ length: total }, (_, idx) => {
    const tpl = templates[idx % templates.length]
    const snippet = sentences[idx % Math.max(sentences.length, 1)]
    return {
      id: `q-${idx + 1}`,
      question: snippet && idx >= 3
        ? `Based on the study material ("${snippet.slice(0, 85)}..."), which takeaway is most accurate?`
        : tpl.q(idx),
      options: tpl.opts,
      correctIndex: tpl.correctIndex,
      explanation: `${tpl.exp} (Preview mode — configure GEMINI_API_KEY in .env for custom document-grounded MCQs.)`,
      difficulty: difficulty || 'Medium',
    }
  })

  return { questions, mode: 'preview' }
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    geminiConfigured: hasValidGeminiKey(),
    model: MODEL,
    timestamp: new Date().toISOString(),
  })
})

app.post('/api/ai/doubt', async (req, res) => {
  try {
    const { question, subject = 'General', depth = 'step-by-step', previousInteractionId } = req.body || {}

    if (!question || typeof question !== 'string' || !question.trim()) {
      return res.status(400).json({ error: 'Please enter a valid question.' })
    }

    const ai = getGeminiClient()
    if (!ai) {
      return res.json(buildFallbackDoubt({ question, subject, depth }))
    }

    const depthInstruction =
      depth === 'simple'
        ? 'Keep explanations simple, intuitive, and beginner-friendly with everyday analogies.'
        : depth === 'deep'
          ? 'Provide deep conceptual rigor, underlying intuition, edge cases, and formal notation where helpful.'
          : 'Provide a clear Simple Explanation followed by a numbered Step-by-Step Breakdown and a concise Key Takeaway.'

    const systemInstruction = `You are STUDYMATE AI, an encouraging and crystal-clear personal tutor for ${subject}. ${depthInstruction} Format responses cleanly in Markdown with headings and numbered steps.`

    const params = {
      model: MODEL,
      system_instruction: systemInstruction,
      input: question.trim(),
      store: true,
    }
    if (previousInteractionId) {
      params.previous_interaction_id = previousInteractionId
    }

    const interaction = await ai.interactions.create(params)
    return res.json({
      answer: interaction.output_text || 'I could not generate a response. Please try rephrasing your question.',
      interactionId: interaction.id || null,
      mode: 'gemini',
    })
  } catch (err) {
    console.error('AI Doubt error:', err)
    return res.status(500).json({
      error: err?.message || 'Failed to generate AI explanation.',
    })
  }
})

app.post('/api/ai/notes', async (req, res) => {
  try {
    const { text, title = 'Study Document', subject = 'General' } = req.body || {}

    if (!text || typeof text !== 'string' || text.trim().length < 20) {
      return res.status(400).json({ error: 'Please upload a PDF or provide at least 20 characters of study text.' })
    }

    const clippedText = text.trim().slice(0, 30000)
    const ai = getGeminiClient()
    if (!ai) {
      return res.json(buildFallbackNotes({ text: clippedText, title, subject }))
    }

    const notesSchema = {
      type: 'object',
      properties: {
        summary: { type: 'string', description: 'Concise 2-4 sentence executive summary of the material.' },
        importantPoints: {
          type: 'array',
          items: { type: 'string' },
          description: '6 to 10 high-yield bullet points capturing essential concepts and formulas.',
        },
        keyDefinitions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              term: { type: 'string' },
              definition: { type: 'string' },
            },
            required: ['term', 'definition'],
          },
          description: '5 to 8 critical terms and crisp definitions.',
        },
        studyTips: {
          type: 'array',
          items: { type: 'string' },
          description: '2 to 4 actionable exam or revision tips.',
        },
      },
      required: ['summary', 'importantPoints', 'keyDefinitions', 'studyTips'],
    }

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: `You are STUDYMATE AI's Smart Notes synthesizer. Analyze the provided ${subject} study material titled "${title}" and extract high-yield structured study notes.`,
      input: `Summarize the following study material into executive summary, important points, key definitions, and study tips:\n\n${clippedText}`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: notesSchema,
      },
    })

    const parsed = safeJsonParse(interaction.output_text)
    return res.json({
      ...parsed,
      mode: 'gemini',
    })
  } catch (err) {
    console.error('AI Notes error:', err)
    return res.status(500).json({
      error: err?.message || 'Failed to summarize study material.',
    })
  }
})

app.post('/api/ai/quiz', async (req, res) => {
  try {
    const { text = '', topic = 'General Study', difficulty = 'Medium', count = 5 } = req.body || {}
    const safeCount = Math.min(Math.max(Number(count) || 5, 3), 15)

    if (!text.trim() && !topic.trim()) {
      return res.status(400).json({ error: 'Please provide study material text or a topic.' })
    }

    const ai = getGeminiClient()
    if (!ai) {
      return res.json(buildFallbackQuiz({ text, topic, difficulty, count: safeCount }))
    }

    const quizSchema = {
      type: 'object',
      properties: {
        questions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              question: { type: 'string' },
              options: {
                type: 'array',
                items: { type: 'string' },
                minItems: 4,
                maxItems: 4,
              },
              correctIndex: { type: 'integer', minimum: 0, maximum: 3 },
              explanation: { type: 'string' },
              difficulty: { type: 'string' },
            },
            required: ['id', 'question', 'options', 'correctIndex', 'explanation', 'difficulty'],
          },
        },
      },
      required: ['questions'],
    }

    const sourceContent = text.trim()
      ? `Source Material:\n${text.trim().slice(0, 28000)}`
      : `Topic: ${topic.trim()}`

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: `You are STUDYMATE AI's Assessment Engine. Generate exactly ${safeCount} ${difficulty}-difficulty multiple-choice questions (4 options each, 1 correct answer, clear explanation).`,
      input: `Create ${safeCount} ${difficulty} MCQs for "${topic || 'Study Material'}".\n\n${sourceContent}`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: quizSchema,
      },
    })

    const parsed = safeJsonParse(interaction.output_text)
    return res.json({
      questions: parsed?.questions || [],
      mode: 'gemini',
    })
  } catch (err) {
    console.error('AI Quiz error:', err)
    return res.status(500).json({
      error: err?.message || 'Failed to generate quiz questions.',
    })
  }
})

app.post('/api/ai/question-hint', async (req, res) => {
  try {
    const { question, subject = 'General', marks = 5 } = req.body || {}
    if (!question || !question.trim()) {
      return res.status(400).json({ error: 'Question text is required.' })
    }

    const ai = getGeminiClient()
    if (!ai) {
      return res.json({
        answer: `Model Answer Guide (${marks} Marks · ${subject}):\n1. State the core definition or principle clearly (1–2 marks).\n2. Present the step-by-step derivation, diagram explanation, or structured reasoning (${Math.max(1, marks - 2)} marks).\n3. Conclude with a real-world example or boundary condition (1 mark).\n\n(Preview mode — add GEMINI_API_KEY in .env for tailored Gemini 4 Hydrogen model answers.)`,
        mode: 'preview',
      })
    }

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: `You are an expert examiner for ${subject}. Write a concise, high-scoring model answer suitable for a ${marks}-mark exam question.`,
      input: question.trim(),
    })

    return res.json({
      answer: interaction.output_text,
      mode: 'gemini',
    })
  } catch (err) {
    console.error('AI Question Hint error:', err)
    return res.status(500).json({ error: err?.message || 'Failed to generate model answer.' })
  }
})

const distPath = path.resolve(__dirname, '../dist')
app.use(express.static(distPath))
app.get('/{*splat}', (req, res, next) => {
  if (req.path.startsWith('/api')) return next()
  res.sendFile(path.join(distPath, 'index.html'), (err) => {
    if (err) next()
  })
})

app.listen(PORT, () => {
  console.log(`STUDYMATE AI backend running on http://localhost:${PORT} (Gemini configured: ${hasValidGeminiKey()})`)
})
