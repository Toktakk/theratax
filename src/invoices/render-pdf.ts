import type { PDFFont, PDFPage } from 'pdf-lib';
import {
  beginText,
  endText,
  PDFContentStream,
  PDFDocument,
  PDFName,
  PDFOperator,
  PDFOperatorNames,
  PDFString,
  rgb,
  setFillingColor,
  setFontAndSize,
  setTextMatrix,
  StandardFonts,
} from 'pdf-lib';

export interface PdfInvoice {
  number: string;
  recipientName: string;
  amountPence: number;
  businessName: string;
  addressLines: string[];
  issuedOn: string;
  dueOn: string;
  lines: Array<{
    description: string;
    occurredOn: string;
    amountPence: number;
  }>;
}

const ink = rgb(0.09, 0.12, 0.16);

export function pounds(amountPence: number): string {
  const negative = amountPence < 0;
  const absolute = Math.abs(amountPence);
  const whole = Math.floor(absolute / 100);
  const fraction = String(absolute % 100).padStart(2, '0');
  return `${negative ? '-' : ''}£${whole}.${fraction}`;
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
  const addressLines: string[] = [];
  const line1 = user.addressLine1?.trim();
  const line2 = user.addressLine2?.trim();
  const city = user.city?.trim();
  const postcode = user.postcode?.trim();
  if (line1) {
    addressLines.push(line1);
  }
  if (line2) {
    addressLines.push(line2);
  }
  const locality = [city, postcode]
    .filter((part): part is string => Boolean(part))
    .join(' ');
  if (locality.length > 0) {
    addressLines.push(locality);
  }
  return {
    businessName: businessName ? businessName : user.name,
    addressLines,
  };
}

type PageCanvas = {
  page: PDFPage;
  operators: PDFOperator[];
  regular: PDFName;
  bold: PDFName;
};

export async function renderInvoicePdf(
  invoice: PdfInvoice,
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  let canvas = openPage(doc, regular, bold);
  let y = 800;

  const draw = (text: string, size: number, emphasis: boolean) => {
    if (y < 72) {
      attachText(doc, canvas);
      canvas = openPage(doc, regular, bold);
      y = 800;
    }
    canvas.operators.push(
      beginText(),
      setFillingColor(ink),
      setFontAndSize(emphasis ? canvas.bold : canvas.regular, size),
      setTextMatrix(1, 0, 0, 1, 48, y),
      PDFOperator.of(PDFOperatorNames.ShowText, [
        PDFString.of(pdfLiteral(text)),
      ]),
      endText(),
    );
    y -= size + 8;
  };

  draw(invoice.businessName, 18, true);
  for (const line of invoice.addressLines) {
    draw(line, 11, false);
  }
  y -= 14;
  draw(invoice.number, 16, true);
  draw(invoice.recipientName, 13, false);
  draw(`Issued ${invoice.issuedOn}`, 11, false);
  draw(`Due ${invoice.dueOn}`, 11, false);
  draw(pounds(invoice.amountPence), 14, true);
  y -= 10;
  for (const line of invoice.lines) {
    draw(
      `${line.occurredOn}  ${line.description}  ${pounds(line.amountPence)}`,
      11,
      false,
    );
  }
  attachText(doc, canvas);

  return doc.save({ useObjectStreams: false });
}

function openPage(
  doc: PDFDocument,
  regular: PDFFont,
  bold: PDFFont,
): PageCanvas {
  const page = doc.addPage([595.28, 841.89]);
  return {
    page,
    operators: [],
    regular: page.node.newFontDictionary(regular.name, regular.ref),
    bold: page.node.newFontDictionary(bold.name, bold.ref),
  };
}

function attachText(doc: PDFDocument, canvas: PageCanvas): void {
  const stream = PDFContentStream.of(
    doc.context.obj({}),
    canvas.operators,
    false,
  );
  canvas.page.node.addContentStream(doc.context.register(stream));
}

function pdfLiteral(text: string): string {
  return pdfSafe(text)
    .replaceAll('\\', '\\\\')
    .replaceAll('(', '\\(')
    .replaceAll(')', '\\)');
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
