import type { PDFFont, PDFPage } from 'pdf-lib';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

export interface PdfInvoice {
  number: string;
  recipientName: string;
  recipientAddressLines: string[];
  amountPence: number;
  businessName: string;
  addressLines: string[];
  email: string | null;
  issuedOn: string;
  dueOn: string;
  periodStart: string;
  periodEnd: string;
  lines: Array<{
    description: string;
    occurredOn: string;
    amountPence: number;
  }>;
}

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 40;
const RIGHT = PAGE_WIDTH - MARGIN;
const CONTENT_WIDTH = RIGHT - MARGIN;
const FOOTER_TOP = 52;

const periwinkle = rgb(91 / 255, 106 / 255, 208 / 255);
const apricot = rgb(251 / 255, 146 / 255, 60 / 255);
const ink = rgb(30 / 255, 41 / 255, 59 / 255);
const muted = rgb(71 / 255, 85 / 255, 105 / 255);
const line = rgb(226 / 255, 232 / 255, 240 / 255);
const mist = rgb(238 / 255, 240 / 255, 251 / 255);
const white = rgb(1, 1, 1);
const headerSoft = rgb(0.9, 0.93, 0.99);

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export function pounds(amountPence: number): string {
  const negative = amountPence < 0;
  const absolute = Math.abs(amountPence);
  const whole = Math.floor(absolute / 100);
  const fraction = String(absolute % 100).padStart(2, '0');
  return `${negative ? '-' : ''}£${whole}.${fraction}`;
}

export function addressLines(parts: {
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  postcode: string | null;
}): string[] {
  const lines: string[] = [];
  const line1 = parts.addressLine1?.trim();
  const line2 = parts.addressLine2?.trim();
  const city = parts.city?.trim();
  const postcode = parts.postcode?.trim();
  if (line1) {
    lines.push(line1);
  }
  if (line2) {
    lines.push(line2);
  }
  const locality = [city, postcode]
    .filter((part): part is string => Boolean(part))
    .join(' ');
  if (locality.length > 0) {
    lines.push(locality);
  }
  return lines;
}

export function invoiceHeader(user: {
  name: string;
  businessName: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  postcode: string | null;
}): { businessName: string; addressLines: string[] } {
  const businessName = user.businessName?.trim();
  return {
    businessName: businessName ? businessName : user.name,
    addressLines: addressLines(user),
  };
}

type Cursor = {
  page: PDFPage;
  y: number;
};

export async function renderInvoicePdf(
  invoice: PdfInvoice,
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`Invoice ${pdfSafe(invoice.number)}`);
  doc.setAuthor(pdfSafe(invoice.businessName));
  doc.setSubject(`Invoice for ${pdfSafe(invoice.recipientName)}`);
  doc.setCreator('TheraTax');
  doc.setProducer('TheraTax');

  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const pages: PDFPage[] = [];

  const openPage = (): Cursor => {
    const page = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    pages.push(page);
    return { page, y: PAGE_HEIGHT };
  };

  let cursor = openPage();
  cursor = drawLetterhead(cursor, invoice, regular, bold);
  cursor = drawParties(cursor, invoice, regular, bold);
  cursor = drawTableHeader(cursor, regular);

  for (const row of invoice.lines) {
    const description = wrap(regular, row.description, 10, 300);
    const rowHeight = Math.max(26, description.length * 13 + 12);
    cursor = ensure(cursor, rowHeight + 8, () => {
      const next = drawContinuedBanner(openPage(), invoice, bold);
      return drawTableHeader(next, regular);
    });
    drawRule(cursor.page, cursor.y, line);
    const textY = cursor.y - 16;
    draw(
      cursor.page,
      ukNumeric(row.occurredOn),
      regular,
      10,
      MARGIN + 8,
      textY,
      ink,
    );
    description.forEach((part, index) => {
      draw(
        cursor.page,
        part,
        regular,
        10,
        MARGIN + 96,
        textY - index * 13,
        ink,
      );
    });
    drawRight(
      cursor.page,
      pounds(row.amountPence),
      regular,
      10,
      RIGHT - 8,
      textY,
      ink,
    );
    cursor.y -= rowHeight;
  }

  cursor = ensure(cursor, 230, () =>
    drawContinuedBanner(openPage(), invoice, bold),
  );
  cursor.y -= 16;
  drawTotal(cursor, invoice, regular, bold);
  cursor.y -= 72;
  drawNotes(cursor, invoice, regular, bold);

  const total = pages.length;
  pages.forEach((page, index) => {
    page.drawLine({
      start: { x: MARGIN, y: 40 },
      end: { x: RIGHT, y: 40 },
      thickness: 0.6,
      color: line,
    });
    draw(page, invoice.businessName, regular, 8, MARGIN, 26, muted);
    drawRight(
      page,
      `Page ${index + 1} of ${total}`,
      regular,
      8,
      RIGHT,
      26,
      muted,
    );
  });

  return doc.save({ useObjectStreams: false });
}

function drawLetterhead(
  cursor: Cursor,
  invoice: PdfInvoice,
  regular: PDFFont,
  bold: PDFFont,
): Cursor {
  const nameLines = wrap(bold, invoice.businessName, 12, 240);
  const detailSource = [
    ...invoice.addressLines,
    ...(invoice.addressLines.length > 0 ? ['United Kingdom'] : []),
    ...(invoice.email ? [invoice.email] : []),
  ];
  const detailLines = detailSource.flatMap((part) =>
    wrap(regular, part, 9, 240),
  );
  const headerHeight = Math.max(
    112,
    36 + (nameLines.length + detailLines.length) * 13,
  );

  cursor.page.drawRectangle({
    x: 0,
    y: PAGE_HEIGHT - headerHeight,
    width: PAGE_WIDTH,
    height: headerHeight,
    color: periwinkle,
  });
  cursor.page.drawRectangle({
    x: 0,
    y: PAGE_HEIGHT - headerHeight - 4,
    width: PAGE_WIDTH,
    height: 4,
    color: apricot,
  });

  draw(cursor.page, 'INVOICE', bold, 26, MARGIN, PAGE_HEIGHT - 52, white);
  draw(
    cursor.page,
    'Request for payment',
    regular,
    10,
    MARGIN,
    PAGE_HEIGHT - 70,
    headerSoft,
  );

  let supplierY = PAGE_HEIGHT - 42;
  for (const part of nameLines) {
    drawRight(cursor.page, part, bold, 12, RIGHT, supplierY, white);
    supplierY -= 15;
  }
  for (const part of detailLines) {
    drawRight(cursor.page, part, regular, 9, RIGHT, supplierY, headerSoft);
    supplierY -= 12;
  }

  return { page: cursor.page, y: PAGE_HEIGHT - headerHeight - 28 };
}

function drawParties(
  cursor: Cursor,
  invoice: PdfInvoice,
  regular: PDFFont,
  bold: PDFFont,
): Cursor {
  const nameLines = wrap(bold, invoice.recipientName, 13, 220);
  const recipientAddress = invoice.recipientAddressLines.flatMap((part) =>
    wrap(regular, part, 9, 220),
  );
  const nameBlock = Math.max(nameLines.length, 1) * 16;
  const addressBlock = recipientAddress.length * 12;
  const height = Math.max(128, 36 + nameBlock + addressBlock + 28);
  const bottom = cursor.y - height;
  cursor.page.drawRectangle({
    x: MARGIN,
    y: bottom,
    width: CONTENT_WIDTH,
    height,
    color: mist,
  });

  draw(cursor.page, 'INVOICE TO', bold, 8, MARGIN + 16, cursor.y - 22, muted);
  nameLines.forEach((part, index) => {
    draw(
      cursor.page,
      part,
      bold,
      13,
      MARGIN + 16,
      cursor.y - 44 - index * 16,
      ink,
    );
  });
  recipientAddress.forEach((part, index) => {
    draw(
      cursor.page,
      part,
      regular,
      9,
      MARGIN + 16,
      cursor.y - 44 - nameBlock - 4 - index * 12,
      muted,
    );
  });

  const facts: Array<[string, string]> = [
    ['Invoice number', invoice.number],
    ['Invoice date', ukLong(invoice.issuedOn)],
    ['Date of supply', supplyLabel(invoice.periodStart, invoice.periodEnd)],
    ['Payment due', ukLong(invoice.dueOn)],
  ];
  facts.forEach(([label, value], index) => {
    const y = cursor.y - 22 - index * 24;
    draw(cursor.page, label, regular, 8, MARGIN + 268, y, muted);
    draw(cursor.page, value, bold, 10, MARGIN + 268, y - 13, ink);
  });

  return { page: cursor.page, y: bottom - 22 };
}

function drawTableHeader(cursor: Cursor, regular: PDFFont): Cursor {
  const height = 24;
  cursor.page.drawRectangle({
    x: MARGIN,
    y: cursor.y - height,
    width: CONTENT_WIDTH,
    height,
    color: periwinkle,
  });
  const y = cursor.y - 16;
  draw(cursor.page, 'Date', regular, 9, MARGIN + 8, y, white);
  draw(cursor.page, 'Description', regular, 9, MARGIN + 96, y, white);
  drawRight(cursor.page, 'Amount', regular, 9, RIGHT - 8, y, white);
  return { page: cursor.page, y: cursor.y - height };
}

function drawContinuedBanner(
  cursor: Cursor,
  invoice: PdfInvoice,
  bold: PDFFont,
): Cursor {
  cursor.page.drawRectangle({
    x: 0,
    y: PAGE_HEIGHT - 46,
    width: PAGE_WIDTH,
    height: 46,
    color: periwinkle,
  });
  cursor.page.drawRectangle({
    x: 0,
    y: PAGE_HEIGHT - 50,
    width: PAGE_WIDTH,
    height: 4,
    color: apricot,
  });
  draw(cursor.page, 'INVOICE', bold, 14, MARGIN, PAGE_HEIGHT - 30, white);
  drawRight(
    cursor.page,
    invoice.number,
    bold,
    11,
    RIGHT,
    PAGE_HEIGHT - 28,
    white,
  );
  return { page: cursor.page, y: PAGE_HEIGHT - 74 };
}

function drawTotal(
  cursor: Cursor,
  invoice: PdfInvoice,
  regular: PDFFont,
  bold: PDFFont,
): void {
  const width = 230;
  const height = 52;
  const x = RIGHT - width;
  const bottom = cursor.y - height;
  cursor.page.drawRectangle({
    x,
    y: bottom,
    width,
    height,
    color: mist,
  });
  cursor.page.drawRectangle({
    x,
    y: bottom,
    width: 4,
    height,
    color: apricot,
  });
  draw(cursor.page, 'TOTAL DUE', regular, 8, x + 16, cursor.y - 16, muted);
  drawRight(
    cursor.page,
    pounds(invoice.amountPence),
    bold,
    16,
    RIGHT - 12,
    cursor.y - 36,
    ink,
  );
}

function drawNotes(
  cursor: Cursor,
  invoice: PdfInvoice,
  regular: PDFFont,
  bold: PDFFont,
): void {
  const paragraphs = [
    [
      'Payment',
      `Please pay by ${ukLong(invoice.dueOn)}. Quote invoice number ${invoice.number} with your payment.`,
    ],
    ['VAT', 'No VAT has been charged. This is not a VAT invoice.'],
    ['Currency', 'All amounts are in pounds sterling (GBP).'],
  ] as const;

  let y = cursor.y;
  for (const [heading, body] of paragraphs) {
    const bodyLines = wrap(regular, body, 9, CONTENT_WIDTH);
    draw(cursor.page, heading, bold, 9, MARGIN, y, ink);
    y -= 14;
    for (const part of bodyLines) {
      draw(cursor.page, part, regular, 9, MARGIN, y, muted);
      y -= 12;
    }
    y -= 8;
  }
}

function ensure(
  cursor: Cursor,
  needed: number,
  nextPage: () => Cursor,
): Cursor {
  if (cursor.y - needed >= FOOTER_TOP) return cursor;
  return nextPage();
}

function drawRule(
  page: PDFPage,
  y: number,
  color: ReturnType<typeof rgb>,
): void {
  page.drawLine({
    start: { x: MARGIN, y },
    end: { x: RIGHT, y },
    thickness: 0.6,
    color,
  });
}

function draw(
  page: PDFPage,
  value: string,
  font: PDFFont,
  size: number,
  x: number,
  y: number,
  color: ReturnType<typeof rgb>,
): void {
  const safe = pdfSafe(value);
  if (!safe) return;
  page.drawText(safe, { x, y, size, font, color });
}

function drawRight(
  page: PDFPage,
  value: string,
  font: PDFFont,
  size: number,
  right: number,
  y: number,
  color: ReturnType<typeof rgb>,
): void {
  const safe = pdfSafe(value);
  if (!safe) return;
  const width = font.widthOfTextAtSize(safe, size);
  page.drawText(safe, { x: right - width, y, size, font, color });
}

function wrap(
  font: PDFFont,
  value: string,
  size: number,
  maxWidth: number,
): string[] {
  const safe = pdfSafe(value);
  if (!safe) return [];
  const words = safe.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) <= maxWidth) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [safe];
}

function ukLong(value: string): string {
  const civil = civilDate(value);
  if (!civil) return value;
  return `${civil.day} ${MONTHS[civil.month - 1]} ${civil.year}`;
}

function ukNumeric(value: string): string {
  const civil = civilDate(value);
  if (!civil) return value;
  const day = String(civil.day).padStart(2, '0');
  const month = String(civil.month).padStart(2, '0');
  return `${day}/${month}/${civil.year}`;
}

function supplyLabel(start: string, end: string): string {
  if (start === end) return ukNumeric(start);
  return `${ukNumeric(start)} - ${ukNumeric(end)}`;
}

function civilDate(
  value: string,
): { day: number; month: number; year: number } | null {
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(value);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }
  return { day, month, year };
}

function pdfSafe(text: string): string {
  let safe = '';
  for (const char of text) {
    const code = char.charCodeAt(0);
    if (
      char.length === 1 &&
      ((code >= 32 && code <= 126) || (code >= 160 && code <= 255))
    ) {
      safe += char;
    } else {
      safe += '?';
    }
  }
  return safe;
}
