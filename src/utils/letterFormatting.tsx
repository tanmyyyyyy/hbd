import React from 'react';

export interface TextSegment {
  text: string;
  bold: boolean;
}

export function parseBoldSegments(paragraph: string): TextSegment[] {
  const parts = paragraph.split(/(\*\*[^*]+\*\*)/g);
  const segments: TextSegment[] = [];
  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      segments.push({ text: part.slice(2, -2), bold: true });
    } else {
      segments.push({ text: part, bold: false });
    }
  }
  return segments;
}

export function getCleanLetterLength(body: string): number {
  const paragraphs = body.split('\n');
  let total = 0;
  for (const p of paragraphs) {
    for (const seg of parseBoldSegments(p)) {
      total += seg.text.length;
    }
  }
  return total;
}

interface RenderLetterBodyOptions {
  body: string;
  visibleCleanChars?: number;
  showCursor?: boolean;
  paragraphClassName?: string;
  boldClassName?: string;
}

export function renderLetterBody({
  body,
  visibleCleanChars,
  showCursor = false,
  paragraphClassName = '',
  boldClassName = 'font-bold text-[#3B2314]',
}: RenderLetterBodyOptions): React.ReactNode {
  const rawParagraphs = body.split(/\n{2,}/);
  let remaining =
    visibleCleanChars !== undefined ? visibleCleanChars : Number.MAX_SAFE_INTEGER;
  let cursorPlaced = false;

  return rawParagraphs.map((rawPara, pIdx) => {
    const lines = rawPara.split('\n');
    const renderedLines: React.ReactNode[] = [];
    let paraHasContent = false;

    lines.forEach((line, lIdx) => {
      if (remaining <= 0) return;
      const segments = parseBoldSegments(line);
      const lineNodes: React.ReactNode[] = [];

      segments.forEach((seg, sIdx) => {
        if (remaining <= 0) return;
        const take = Math.min(remaining, seg.text.length);
        const slice = seg.text.slice(0, take);
        remaining -= take;
        if (slice.length > 0) {
          paraHasContent = true;
          lineNodes.push(
            seg.bold ? (
              <strong key={`${pIdx}-${lIdx}-${sIdx}`} className={boldClassName}>
                {slice}
              </strong>
            ) : (
              <React.Fragment key={`${pIdx}-${lIdx}-${sIdx}`}>
                {slice}
              </React.Fragment>
            )
          );
        }
      });

      if (lineNodes.length > 0 || (lIdx === 0 && line === '')) {
        if (lIdx > 0) {
          renderedLines.push(<br key={`br-${pIdx}-${lIdx}`} />);
        }
        renderedLines.push(...lineNodes);
      }
    });

    if (!paraHasContent) return null;

    const shouldPlaceCursorHere =
      showCursor && !cursorPlaced && remaining <= 0;
    if (shouldPlaceCursorHere) {
      cursorPlaced = true;
    }

    return (
      <p key={`para-${pIdx}`} className={paragraphClassName}>
        {renderedLines}
        {shouldPlaceCursorHere && (
          <span className="inline-block w-0.5 h-5 bg-amber-700 animate-pulse ml-0.5 align-middle" />
        )}
      </p>
    );
  });
}

export interface LetterCanvasInput {
  title: string;
  heading: string;
  body: string;
  signature: string;
  date: string;
  paperBg: string;
  paperStyle: string;
  borderColor: string;
  borderStyle: string;
  fontCss: string;
  fontSize: 'sm' | 'md' | 'lg';
  textColor: string;
  textAlign: 'left' | 'center';
  decorSymbols: string[];
  attachedPhotoUrl?: string | null;
}

interface StyledWord {
  text: string;
  bold: boolean;
}

export async function exportLetterAsPng(input: LetterCanvasInput): Promise<void> {
  const canvas = document.createElement('canvas');
  const width = 1000;
  const maxWidth = 810;
  const fontPx =
    input.fontSize === 'lg' ? 30 : input.fontSize === 'sm' ? 22 : 26;
  const lineHeight = fontPx * 1.5;

  const measureCtx = canvas.getContext('2d');
  if (!measureCtx) return;

  // Measure heading & wrapped paragraphs first to compute full height
  measureCtx.font = `${fontPx}px ${input.fontCss}`;
  const paragraphs = input.body.split('\n');
  const wrappedLines: { words: StyledWord[]; isSpacer: boolean }[] = [];

  for (const para of paragraphs) {
    if (para.trim() === '') {
      wrappedLines.push({ words: [], isSpacer: true });
      continue;
    }
    const segments = parseBoldSegments(para);
    const allWords: StyledWord[] = [];
    for (const seg of segments) {
      const tokens = seg.text.split(/(\s+)/);
      for (const tok of tokens) {
        if (!tok) continue;
        allWords.push({ text: tok, bold: seg.bold });
      }
    }

    let currentLine: StyledWord[] = [];
    let currentWidth = 0;

    for (const w of allWords) {
      if (currentLine.length === 0 && /^\s+$/.test(w.text)) continue;
      measureCtx.font = `${w.bold ? 'bold ' : ''}${fontPx}px ${input.fontCss}`;
      const wWidth = measureCtx.measureText(w.text).width;
      if (currentWidth + wWidth > maxWidth && currentLine.length > 0) {
        wrappedLines.push({ words: currentLine, isSpacer: false });
        currentLine = /^\s+$/.test(w.text) ? [] : [w];
        currentWidth = /^\s+$/.test(w.text) ? 0 : wWidth;
      } else {
        currentLine.push(w);
        currentWidth += wWidth;
      }
    }
    if (currentLine.length > 0) {
      wrappedLines.push({ words: currentLine, isSpacer: false });
    }
  }

  let bodyHeight = 0;
  for (const item of wrappedLines) {
    bodyHeight += item.isSpacer ? fontPx * 0.85 : lineHeight;
  }

  const photoExtra = input.attachedPhotoUrl ? 230 : 0;
  const neededHeight = Math.max(1320, Math.ceil(360 + bodyHeight + photoExtra + 180));

  canvas.width = width;
  canvas.height = neededHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  if (input.paperStyle === 'sunflower') {
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, '#FFFDF5');
    grad.addColorStop(0.55, '#FEF8DC');
    grad.addColorStop(1, '#FEF3C7');
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = input.paperBg;
  }
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (input.paperStyle === 'vintage-handwritten') {
    ctx.strokeStyle = 'rgba(180, 120, 60, 0.14)';
    ctx.lineWidth = 1;
    for (let y = 180; y < canvas.height - 90; y += 44) {
      ctx.beginPath();
      ctx.moveTo(75, y);
      ctx.lineTo(925, y);
      ctx.stroke();
    }
  }

  ctx.strokeStyle = input.borderColor;
  ctx.lineWidth = input.borderStyle === 'none' ? 2 : 6;
  ctx.strokeRect(36, 36, canvas.width - 72, canvas.height - 72);
  if (input.borderStyle === 'gold-double') {
    ctx.lineWidth = 2;
    ctx.strokeRect(50, 50, canvas.width - 100, canvas.height - 100);
  }

  const decorStr = input.decorSymbols.filter(Boolean).join('   ');
  if (decorStr) {
    ctx.font = '32px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(decorStr, 500, 100);
  }

  ctx.fillStyle = '#7A5E47';
  ctx.font = '24px Lora, serif';
  ctx.textAlign = input.textAlign === 'center' ? 'center' : 'right';
  ctx.fillText(input.date, input.textAlign === 'center' ? 500 : 900, 145);

  ctx.fillStyle = input.textColor || '#4A3525';
  ctx.font = `bold 38px ${input.fontCss}`;
  ctx.textAlign = input.textAlign;
  const textX = input.textAlign === 'center' ? 500 : 95;
  ctx.fillText(input.heading, textX, 215, maxWidth);

  let cursorY = 285;
  for (const item of wrappedLines) {
    if (item.isSpacer) {
      cursorY += fontPx * 0.85;
      continue;
    }
    let lineTotalWidth = 0;
    for (const w of item.words) {
      ctx.font = `${w.bold ? 'bold ' : ''}${fontPx}px ${input.fontCss}`;
      lineTotalWidth += ctx.measureText(w.text).width;
    }
    let drawX =
      input.textAlign === 'center' ? 500 - lineTotalWidth / 2 : textX;
    ctx.textAlign = 'left';
    for (const w of item.words) {
      ctx.font = `${w.bold ? 'bold ' : ''}${fontPx}px ${input.fontCss}`;
      ctx.fillStyle = w.bold ? '#3B2314' : input.textColor || '#4A3525';
      ctx.fillText(w.text, drawX, cursorY);
      drawX += ctx.measureText(w.text).width;
    }
    cursorY += lineHeight;
  }

  if (input.attachedPhotoUrl) {
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve) => {
        img.onload = () => resolve();
        img.onerror = () => resolve();
        img.src = input.attachedPhotoUrl as string;
      });
      if (img.width > 0) {
        const drawW = 240;
        const drawH = 180;
        const imgX = input.textAlign === 'center' ? 380 : 95;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(imgX, cursorY + 18, drawW + 16, drawH + 16);
        ctx.drawImage(img, imgX + 8, cursorY + 26, drawW, drawH);
        cursorY += drawH + 54;
      }
    } catch {
      // ignore image errors
    }
  }

  ctx.textAlign = input.textAlign;
  ctx.font = `italic 34px 'Caveat', cursive`;
  ctx.fillStyle = '#7C2D12';
  ctx.fillText(input.signature, textX, cursorY + 48, maxWidth);

  const link = document.createElement('a');
  link.download = `${input.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'birthday-letter'}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
