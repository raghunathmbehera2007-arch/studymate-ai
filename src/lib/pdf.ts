import * as pdfjsLib from 'pdfjs-dist'

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString()

export interface ExtractedPdfResult {
  text: string
  pageCount: number
}

export async function extractTextFromPdf(file: File): Promise<ExtractedPdfResult> {
  if (!file) {
    throw new Error('No PDF file provided.')
  }

  const isPdf =
    file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')

  if (!isPdf) {
    throw new Error('Please upload a valid .pdf file.')
  }

  const arrayBuffer = await file.arrayBuffer()
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer })

  let pdf: pdfjsLib.PDFDocumentProxy
  try {
    pdf = await loadingTask.promise
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to parse PDF file.'
    throw new Error(`Could not read PDF: ${message}`)
  }

  const pageTexts: string[] = []
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum)
    const content = await page.getTextContent()
    const strings = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .filter(Boolean)
    const pageText = strings.join(' ').replace(/\s+/g, ' ').trim()
    if (pageText) {
      pageTexts.push(pageText)
    }
  }

  const combined = pageTexts.join('\n\n').trim()
  if (!combined) {
    throw new Error(
      'No selectable text was found in this PDF. It may be a scanned image PDF—try pasting the text manually instead.'
    )
  }

  return {
    text: combined,
    pageCount: pdf.numPages,
  }
}
