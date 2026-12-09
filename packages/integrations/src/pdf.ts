import type { PdfText } from "@portfolio/portfolio-sdk";
import { extractText, getDocumentProxy } from "unpdf";

/** PDF text through unpdf's serverless PDF.js build. */
export const unpdfText: PdfText = {
  async extract(body) {
    const pdf = await getDocumentProxy(new Uint8Array(body));
    try {
      const { text } = await extractText(pdf, { mergePages: true });
      return text;
    } finally {
      await pdf.loadingTask.destroy();
    }
  },
};
