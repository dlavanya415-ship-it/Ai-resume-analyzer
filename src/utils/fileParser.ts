import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import mammoth from 'mammoth';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ParsedResumeFile {
  text: string;
  fileName: string;
  fileSize: number;
  pageCount?: number;
}

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export async function parseResumeFile(file: File): Promise<ParsedResumeFile> {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('File exceeds the 10 MB size limit. Please upload a smaller resume.');
  }

  const lowerName = file.name.toLowerCase();

  if (lowerName.endsWith('.pdf') || file.type === 'application/pdf') {
    const buffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
    const pdf = await loadingTask.promise;

    const pages: string[] = [];
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();

      let currentY: number | null = null;
      let lineTokens: string[] = [];
      const pageLines: string[] = [];

      for (const item of content.items) {
        if (!('str' in item)) continue;
        const text = item.str;
        const transform = item.transform;
        const y = Array.isArray(transform) ? Math.round(transform[5]) : null;

        if (currentY !== null && y !== null && Math.abs(y - currentY) > 4) {
          const joined = lineTokens.join(' ').replace(/\s+/g, ' ').trim();
          if (joined) pageLines.push(joined);
          lineTokens = [];
        }

        if (y !== null) currentY = y;
        if (text.trim()) {
          lineTokens.push(text.trim());
        }
      }

      if (lineTokens.length > 0) {
        const joined = lineTokens.join(' ').replace(/\s+/g, ' ').trim();
        if (joined) pageLines.push(joined);
      }

      pages.push(pageLines.join('\n'));
    }

    const combinedText = pages.join('\n\n').trim();
    if (combinedText.length < 30) {
      throw new Error(
        'Could not extract selectable text from this PDF (it may be a scanned image). Please export as text-based PDF or paste your resume text.'
      );
    }

    return {
      text: combinedText,
      fileName: file.name,
      fileSize: file.size,
      pageCount: pdf.numPages,
    };
  }

  if (
    lowerName.endsWith('.docx') ||
    file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    const buffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer: buffer });
    const text = result.value.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();

    if (text.length < 30) {
      throw new Error(
        'The uploaded DOCX file appears empty or contains only embedded images. Please check the file or paste text directly.'
      );
    }

    return {
      text,
      fileName: file.name,
      fileSize: file.size,
    };
  }

  if (lowerName.endsWith('.txt') || file.type === 'text/plain') {
    const text = (await file.text()).trim();
    if (text.length < 30) {
      throw new Error('The uploaded text file is too short to analyze.');
    }
    return {
      text,
      fileName: file.name,
      fileSize: file.size,
    };
  }

  throw new Error('Unsupported file format. Please upload a .pdf or .docx resume.');
}
