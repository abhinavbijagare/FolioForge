"use client";

import { AnimatePresence, Reorder, useDragControls } from "framer-motion";
import { ChevronDown, ChevronDown as Down, ChevronUp, GripVertical, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { TextArea, TextInput } from "@/components/ui/form";

export interface FieldDef {
  key: string;
  label: string;
  type: "text" | "textarea" | "tags" | "lines" | "checkbox";
  placeholder?: string;
  hint?: string;
  half?: boolean;
  rows?: number;
}

export type Entity = { id: string } & Record<string, unknown>;

const parseTags = (t: string) => t.split(",").map((s) => s.trim()).filter(Boolean);
const parseLines = (t: string) => t.split("\n").map((s) => s.trim()).filter(Boolean);

function ListText({ value, onChange, parse, join, ...props }: { value: string[]; onChange: (v: string[]) => void; parse: (t: string) => string[]; join: string; label: string; hint?: string; placeholder?: string; rows?: number; multiline?: boolean }) {
  const [text, setText] = useState(value.join(join));
  useEffect(() => {
    // Re-sync only when the outside value changed (undo/redo), not while the user is typing.
    if (parse(text).join("\u0000") !== value.join("\u0000")) setText(value.join(join)); // eslint-disable-line react-hooks/set-state-in-effect
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  const change = (t: string) => {
    setText(t);
    onChange(parse(t));
  };
  return props.multiline ? (
    <TextArea label={props.label} hint={props.hint} placeholder={props.placeholder} rows={props.rows ?? 4} value={text} onChange={(e) => change(e.target.value)} />
  ) : (
    <TextInput label={props.label} hint={props.hint ?? "Separate with commas"} placeholder={props.placeholder} value={text} onChange={(e) => change(e.target.value)} />
  );
}

export function FieldInput({ field, value, onChange }: { field: FieldDef; value: unknown; onChange: (v: unknown) => void }) {
  switch (field.type) {
    case "text":
      return <TextInput label={field.label} hint={field.hint} placeholder={field.placeholder} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />;
    case "textarea":
      return <TextArea label={field.label} hint={field.hint} placeholder={field.placeholder} rows={field.rows ?? 4} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />;
    case "tags":
      return <ListText label={field.label} hint={field.hint} placeholder={field.placeholder} value={(value as string[]) ?? []} onChange={onChange} parse={parseTags} join=", " />;
    case "lines":
      return <ListText multiline label={field.label} hint={field.hint ?? "One per line"} placeholder={field.placeholder} rows={field.rows ?? 4} value={(value as string[]) ?? []} onChange={onChange} parse={parseLines} join={"\n"} />;
    case "checkbox":
      return (
        <label className="flex items-center gap-2.5 text-sm">
          <input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-[var(--accent)]" />
          {field.label}
        </label>
      );
  }
}

export function ObjectEditor({ value, fields, onChange }: { value: Record<string, unknown>; fields: FieldDef[]; onChange: (next: Record<string, unknown>) => void }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {fields.map((f) => (
        <div key={f.key} className={f.half ? "col-span-1" : "col-span-2"}>
          <FieldInput field={f} value={value[f.key]} onChange={(v) => onChange({ ...value, [f.key]: v })} />
        </div>
      ))}
    </div>
  );
}

function ListItem({
  item,
  index,
  total,
  fields,
  label,
  open,
  onToggle,
  onChange,
  onMove,
  onRemove,
}: {
  item: Entity;
  index: number;
  total: number;
  fields: FieldDef[];
  label: string;
  open: boolean;
  onToggle: () => void;
  onChange: (next: Entity) => void;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
}) {
  const controls = useDragControls();
  const [confirming, setConfirming] = useState(false);
  useEffect(() => {
    if (!confirming) return;
    const t = setTimeout(() => setConfirming(false), 3000);
    return () => clearTimeout(t);
  }, [confirming]);
  const small = "grid size-7 place-items-center rounded-md text-muted hover:bg-surface2 hover:text-fg disabled:opacity-30";
  return (
    <Reorder.Item value={item} dragListener={false} dragControls={controls} className="rounded-xl border border-line bg-surface" whileDrag={{ scale: 1.02, boxShadow: "0 12px 32px rgb(0 0 0 / 0.18)", zIndex: 5 }}>
      <div className="flex items-center gap-1 p-1.5">
        <button type="button" aria-label="Drag to reorder" className={`${small} cursor-grab touch-none active:cursor-grabbing`} onPointerDown={(e) => controls.start(e)}>
          <GripVertical className="size-4" />
        </button>
        <button type="button" onClick={onToggle} aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-1 py-1 text-left text-sm font-medium">
          <span className="truncate">{label || "Untitled"}</span>
          <ChevronDown className={`ml-auto size-4 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
        </button>
        <button type="button" className={small} aria-label="Move up" disabled={index === 0} onClick={() => onMove(-1)}>
          <ChevronUp className="size-4" />
        </button>
        <button type="button" className={small} aria-label="Move down" disabled={index === total - 1} onClick={() => onMove(1)}>
          <Down className="size-4" />
        </button>
        {confirming ? (
          <button type="button" onClick={onRemove} className="h-7 rounded-md bg-danger px-2 text-xs font-medium text-white">
            Confirm
          </button>
        ) : (
          <button type="button" className={`${small} hover:text-danger`} aria-label="Remove item" onClick={() => setConfirming(true)}>
            <Trash2 className="size-4" />
          </button>
        )}
      </div>
      {open && (
        <div className="border-t border-line p-3">
          <ObjectEditor value={item} fields={fields} onChange={(n) => onChange(n as Entity)} />
        </div>
      )}
    </Reorder.Item>
  );
}

export function ListEditor<T extends Entity>({
  items,
  onChange,
  fields,
  blank,
  itemLabel,
  addLabel,
  empty,
}: {
  items: T[];
  onChange: (next: T[]) => void;
  fields: FieldDef[];
  blank: () => T;
  itemLabel: (item: T) => string;
  addLabel: string;
  empty?: string;
}) {
  const [openIds, setOpenIds] = useState<Set<string>>(new Set());
  const toggle = (id: string) =>
    setOpenIds((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const move = (i: number, dir: -1 | 1) => {
    const next = [...items];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <div className="space-y-2">
      {items.length === 0 && empty && <p className="rounded-lg border border-dashed border-line p-4 text-center text-sm text-muted">{empty}</p>}
      <Reorder.Group axis="y" values={items} onReorder={onChange} className="space-y-2">
        <AnimatePresence initial={false}>
          {items.map((item, i) => (
            <ListItem
              key={item.id}
              item={item}
              index={i}
              total={items.length}
              fields={fields}
              label={itemLabel(item)}
              open={openIds.has(item.id)}
              onToggle={() => toggle(item.id)}
              onChange={(n) => onChange(items.map((x) => (x.id === item.id ? (n as T) : x)))}
              onMove={(d) => move(i, d)}
              onRemove={() => onChange(items.filter((x) => x.id !== item.id))}
            />
          ))}
        </AnimatePresence>
      </Reorder.Group>
      <button
        type="button"
        onClick={() => {
          const item = blank();
          onChange([...items, item]);
          setOpenIds((s) => new Set(s).add(item.id));
        }}
        className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-line text-sm text-muted transition-colors hover:border-accent hover:text-accent"
      >
        <Plus className="size-4" /> {addLabel}
      </button>
    </div>
  );
}
