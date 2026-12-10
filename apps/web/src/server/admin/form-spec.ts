/**
 * Generic form builder (b7c): turns a Zod object schema from the SDK into a
 * serialisable list of fields for <EntityForm>. The server then parses the
 * submitted values with the same schema, so the form never needs its own
 * validation rules.
 */

export type FieldKind =
  | "text"
  | "textarea"
  | "markdown"
  | "url"
  | "number"
  | "boolean"
  | "select"
  | "list"
  | "month"
  | "date"
  | "datetime"
  | "reference";

export interface FieldSpec {
  name: string;
  label: string;
  kind: FieldKind;
  required: boolean;
  nullable: boolean;
  options?: { value: string; label: string }[];
  help?: string;
  max?: number;
  defaultValue?: unknown;
}

export interface FieldOverride {
  label?: string;
  kind?: FieldKind;
  help?: string;
  options?: { value: string; label: string }[];
  hidden?: boolean;
}

type Def = {
  type: string;
  innerType?: ZodLike;
  in?: ZodLike;
  entries?: Record<string, string>;
  element?: ZodLike;
  defaultValue?: unknown;
  format?: string;
  shape?: Record<string, ZodLike>;
};
type ZodLike = {
  _zod: { def: Def; bag?: { maximum?: number; patterns?: Set<RegExp>; minimum?: number } };
};

const titleCase = (s: string) =>
  s
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/Md$/, "")
    .replace(/Url$/, " URL")
    .replace(/^./, (c) => c.toUpperCase())
    .trim();

function unwrap(t: ZodLike) {
  let cur = t;
  let nullable = false;
  let optional = false;
  let defaultValue: unknown;
  for (;;) {
    const d = cur._zod.def;
    if (d.type === "default" || d.type === "prefault") {
      optional = true;
      defaultValue = typeof d.defaultValue === "function" ? undefined : d.defaultValue;
      cur = d.innerType!;
    } else if (d.type === "optional") {
      optional = true;
      cur = d.innerType!;
    } else if (d.type === "nullable") {
      nullable = true;
      cur = d.innerType!;
    } else if (d.type === "pipe") {
      cur = d.in!;
    } else break;
  }
  return { base: cur, nullable, optional, defaultValue };
}

function kindOf(
  name: string,
  base: ZodLike,
): Omit<FieldSpec, "name" | "label" | "required" | "nullable"> {
  const d = base._zod.def;
  const bag = base._zod.bag ?? {};
  switch (d.type) {
    case "boolean":
      return { kind: "boolean" };
    case "number":
      return { kind: "number" };
    case "date":
      return { kind: "datetime" };
    case "enum": {
      const values = Object.values(d.entries ?? {});
      return {
        kind: "select",
        options: values.map((v) => ({ value: v, label: titleCase(v.replace(/_/g, " ")) })),
      };
    }
    case "array":
      return { kind: "list", help: "One per line" };
    case "string": {
      if (d.format === "url") return { kind: "url" };
      const pats = [...(bag.patterns ?? [])].map((p) => p.source);
      if (pats.some((p) => p.includes("\d{4}-(0[1-9]"))) return { kind: "month", help: "YYYY-MM" };
      if (pats.some((p) => p.includes("\d{4}-\d{2}-\d{2}"))) return { kind: "date" };
      if (/Md$/.test(name))
        return { kind: "markdown", ...(bag.maximum ? { max: bag.maximum } : {}) };
      if ((bag.maximum ?? 0) > 300) return { kind: "textarea", max: bag.maximum! };
      return { kind: "text", ...(bag.maximum ? { max: bag.maximum } : {}) };
    }
    default:
      return { kind: "text" };
  }
}

export function fieldsFromSchema(
  schema: unknown,
  overrides: Record<string, FieldOverride> = {},
): FieldSpec[] {
  const s = schema as ZodLike;
  const shape = s._zod.def.shape;
  if (!shape) throw new Error("fieldsFromSchema needs an object schema");
  const out: FieldSpec[] = [];
  for (const [name, t] of Object.entries(shape)) {
    const o = overrides[name] ?? {};
    if (o.hidden || name === "locale") continue;
    const { base, nullable, optional, defaultValue } = unwrap(t);
    const k = kindOf(name, base);
    out.push({
      name,
      label: o.label ?? titleCase(name),
      ...k,
      ...(o.kind ? { kind: o.kind } : {}),
      ...(o.options ? { options: o.options } : {}),
      ...(o.help ? { help: o.help } : k.help ? { help: k.help } : {}),
      required: !optional && !nullable,
      nullable,
      ...(defaultValue !== undefined ? { defaultValue } : {}),
    });
  }
  return out;
}
