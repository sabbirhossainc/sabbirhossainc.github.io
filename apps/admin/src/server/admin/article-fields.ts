import "server-only";
import { ArticleInput } from "@portfolio/portfolio-sdk";
import { fieldsFromSchema } from "./form-spec";

/** The article editor (b7e): the generic form with Markdown, schedule and publish. */
export const articleFields = () =>
  fieldsFromSchema(ArticleInput, {
    bodyMd: { label: "Body", kind: "markdown" },
    publishAt: { label: "Publish at", help: "Required when scheduled; empty publishes now" },
    status: { help: "Scheduled posts go live at the time above" },
    tags: { help: "Tag slugs, one per line" },
    externalUrl: { label: "External URL", help: "Only for articles published elsewhere" },
  });
