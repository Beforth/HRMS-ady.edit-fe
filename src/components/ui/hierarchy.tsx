'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import { CheckIcon, ChevronRightIcon, MinusIcon, SearchIcon } from '@/components/ui/icons';
import { Input } from '@/components/ui/input';
import { useDragLift } from '@/components/ui/motion-hooks';

export interface HierarchyNode {
  id: string;
  label: string;
  /** Quiet second line: who leads it, a code, a place. */
  description?: string;
  /** Icon or avatar before the label. */
  icon?: React.ReactNode;
  /** This node's own number (people, money, stock). A parent shows its own plus everything under it. */
  value?: number;
  /** Badge or status at the end of the row. */
  meta?: React.ReactNode;
  children?: HierarchyNode[];
}

/** Where a node went: under `parent` (the top level when it is missing), before the item that was at `index`. */
export interface HierarchyMove {
  id: string;
  parent?: string;
  index: number;
}

export interface HierarchyProps {
  nodes: HierarchyNode[];
  selected?: string;
  /** Called with the node and its path from the top, the node itself last. */
  onSelect?: (node: HierarchyNode, path: HierarchyNode[]) => void;
  /** `'all'`, how many levels start open, or the ids that start open. The way to `selected` is always open. */
  defaultExpanded?: 'all' | number | string[];
  /** Shows a search box with an expand and collapse all button. */
  searchable?: boolean;
  searchPlaceholder?: string;
  /** What `value` counts, for tooltips and screen readers: "people". */
  valueLabel?: string;
  formatValue?: (value: number) => string;
  /** Buttons for a row, shown on hover, on keyboard focus, and on the selected row on touch screens. */
  actions?: (node: HierarchyNode) => React.ReactNode;
  /** Makes rows draggable (or Alt and the arrow keys). Gets the move and the tree with it applied: `(_, next) => setNodes(next)`. Ignore a call to refuse it. */
  onMove?: (move: HierarchyMove, nodes: HierarchyNode[]) => void;
  /** Ids that are ticked. Gives every row a tick box; a ticked parent stands for everything under it. */
  checked?: string[];
  /** Gets every ticked id, parents included once all of their children are. */
  onCheck?: (checked: string[]) => void;
  'aria-label'?: string;
  className?: string;
}

interface Row {
  node: HierarchyNode;
  path: HierarchyNode[];
  parent?: string;
  index: number;
  siblings: number;
  /** One per level above: does the line go on below this row, and is it part of the way to the selected node? */
  guides: { on: boolean; lit: boolean }[];
  /** The elbow into this row is part of the way to the selected node. */
  lit: boolean;
}

const isBranch = (n: HierarchyNode) => !!n.children?.length;

/** The nodes from the top down to `id`, or an empty list. */
function pathTo(nodes: HierarchyNode[], id?: string): HierarchyNode[] {
  if (id === undefined) return [];
  for (const n of nodes) {
    if (n.id === id) return [n];
    const below = pathTo(n.children ?? [], id);
    if (below.length) return [n, ...below];
  }
  return [];
}

/** The tree with one node moved. Gives the same tree back for a move into itself. */
export function moveNode(nodes: HierarchyNode[], { id, parent, index }: HierarchyMove): HierarchyNode[] {
  const path = pathTo(nodes, id);
  const node = path[path.length - 1];
  if (!node || pathTo([node], parent).length) return nodes;
  const owner = path[path.length - 2];
  const old = (owner?.children ?? nodes).indexOf(node);
  const at = owner?.id === parent && old < index ? index - 1 : index; // taking it out shifts the ones after it
  const rebuild = (list: HierarchyNode[], of?: string): HierarchyNode[] => {
    const next = list.filter((n) => n !== node).map((n) => (n.children || n.id === parent ? { ...n, children: rebuild(n.children ?? [], n.id) } : n));
    if (of === parent) next.splice(at, 0, node);
    return next;
  };
  return rebuild(nodes);
}

const leaves = (n: HierarchyNode): string[] => (isBranch(n) ? n.children!.flatMap(leaves) : [n.id]);

/** Every ticked leaf: a ticked parent counts for all of its leaves. */
function tickedLeaves(nodes: HierarchyNode[], ids: Set<string>): string[] {
  return nodes.flatMap((n) => (ids.has(n.id) ? leaves(n) : tickedLeaves(n.children ?? [], ids)));
}

function branchIds(nodes: HierarchyNode[], levels = Infinity): string[] {
  return levels <= 0 ? [] : nodes.filter(isBranch).flatMap((n) => [n.id, ...branchIds(n.children!, levels - 1)]);
}

/** Keeps matches, everything above them, and everything below a branch that matches. */
function prune(nodes: HierarchyNode[], q: string): HierarchyNode[] {
  return nodes.flatMap((n) => {
    if (`${n.label} ${n.description ?? ''}`.toLowerCase().includes(q)) return [n];
    const children = prune(n.children ?? [], q);
    return children.length ? [{ ...n, children }] : [];
  });
}

function Marked({ text, q }: { text: string; q: string }) {
  const at = q ? text.toLowerCase().indexOf(q) : -1;
  if (at < 0) return <>{text}</>;
  return <>{text.slice(0, at)}<mark className="rounded-sm bg-primary/20 text-inherit">{text.slice(at, at + q.length)}</mark>{text.slice(at + q.length)}</>;
}

/**
 * Any parent and child data as a vertical tree: departments, locations, categories, accounts, parts. Lines join each
 * child to its parent, and the way from the top to the selected item is drawn in the accent colour. Numbers add up the
 * tree. Up and Down walk the rows, Right opens, Left closes or goes to the parent, `*` opens every sibling, letters jump.
 * With `onMove` a row can be dragged under another parent; Alt and the arrows do the same.
 */
export function Hierarchy({
  nodes,
  selected,
  onSelect,
  defaultExpanded = 1,
  searchable = false,
  searchPlaceholder = 'Search',
  valueLabel,
  formatValue = (v) => v.toLocaleString(),
  actions,
  onMove,
  checked,
  onCheck,
  'aria-label': label = 'Hierarchy',
  className,
}: HierarchyProps) {
  const [open, setOpen] = React.useState(() => new Set(Array.isArray(defaultExpanded) ? defaultExpanded : branchIds(nodes, defaultExpanded === 'all' ? Infinity : defaultExpanded)));
  const [query, setQuery] = React.useState('');
  const [focus, setFocus] = React.useState<string>();
  const root = React.useRef<HTMLUListElement>(null);
  const q = query.trim().toLowerCase();

  // A new selection opens the way to itself; after that the user may close it again.
  const [revealed, setRevealed] = React.useState<string>();
  if (selected !== revealed) {
    setRevealed(selected);
    const above = pathTo(nodes, selected).slice(0, -1).filter((n) => !open.has(n.id));
    if (above.length) setOpen(new Set([...open, ...above.map((n) => n.id)]));
  }

  const totals = React.useMemo(() => {
    const out = new Map<string, number>();
    const add = (n: HierarchyNode): number | undefined => {
      const parts = [n.value, ...(n.children ?? []).map(add)].filter((v) => v !== undefined);
      if (!parts.length) return undefined;
      const sum = parts.reduce((a, b) => a + b, 0);
      out.set(n.id, sum);
      return sum;
    };
    nodes.forEach(add);
    return out;
  }, [nodes]);

  const shown = React.useMemo(() => (q ? prune(nodes, q) : nodes), [nodes, q]);
  // while searching, the branches that lead to a match are open whatever the user had closed
  const expanded = React.useMemo(() => (q ? new Set(branchIds(shown)) : open), [q, shown, open]);

  const rows = React.useMemo(() => {
    const way = pathTo(shown, selected).map((n) => n.id);
    const out: Row[] = [];
    const walk = (list: HierarchyNode[], path: HierarchyNode[], guides: Row['guides']) => {
      const depth = path.length;
      const onWay = depth === 0 || path[depth - 1]!.id === way[depth - 1];
      const target = onWay ? list.findIndex((n) => n.id === way[depth]) : -1;
      list.forEach((node, index) => {
        const here = depth ? [...guides, { on: index < list.length - 1, lit: index < target }] : guides;
        const nodePath = [...path, node];
        out.push({ node, path: nodePath, parent: path[depth - 1]?.id, index, siblings: list.length, guides: here, lit: index === target });
        if (isBranch(node) && expanded.has(node.id)) walk(node.children!, nodePath, here);
      });
    };
    walk(shown, [], []);
    return { list: out, way: new Set(way.slice(0, -1)) };
  }, [shown, expanded, selected]);

  const list = rows.list;
  const tabStop = (list.find((r) => r.node.id === focus) ?? list.find((r) => r.node.id === selected) ?? list[0])?.node.id;
  const allOpen = React.useMemo(() => branchIds(nodes).every((id) => open.has(id)), [nodes, open]);

  const toggle = (ids: string[], on: boolean) => setOpen((s) => { const n = new Set(s); ids.forEach((id) => (on ? n.add(id) : n.delete(id))); return n; });
  const go = (id?: string) => {
    if (id === undefined) return;
    setFocus(id);
    root.current?.querySelector<HTMLElement>(`[data-node="${CSS.escape(id)}"]`)?.focus();
  };

  // tick boxes: only leaves are really ticked, a parent shows what its leaves add up to
  const ticks = React.useMemo(() => {
    if (!checked) return undefined;
    const on = new Set(tickedLeaves(nodes, new Set(checked)));
    const state = new Map<string, boolean | 'mixed'>();
    const visit = (n: HierarchyNode): boolean | 'mixed' => {
      const kids = (n.children ?? []).map(visit);
      const v = !kids.length ? on.has(n.id) : kids.every((k) => k === true) ? true : kids.some(Boolean) ? 'mixed' : false;
      state.set(n.id, v);
      return v;
    };
    nodes.forEach(visit);
    return { on, state };
  }, [nodes, checked]);
  const tick = (n: HierarchyNode) => {
    const next = new Set(ticks!.on);
    const mine = leaves(n); // while searching these are only the ones on screen
    const add = !mine.every((id) => next.has(id));
    mine.forEach((id) => (add ? next.add(id) : next.delete(id)));
    const out: string[] = [];
    const visit = (x: HierarchyNode): boolean => {
      const all = isBranch(x) ? x.children!.map(visit).every(Boolean) : next.has(x.id);
      if (all) out.push(x.id);
      return all;
    };
    nodes.forEach(visit);
    onCheck?.(out);
  };

  // moving: a row takes the dragged one before it, inside it or after it, by how far down the pointer is
  const [said, setSaid] = React.useState('');
  const asked = React.useRef<HierarchyMove>(undefined);
  React.useEffect(() => {
    const m = asked.current;
    asked.current = undefined;
    const path = m ? pathTo(nodes, m.id) : [];
    const to = path[path.length - 2];
    if (!m || !path.length || to?.id !== m.parent) return; // the move was refused
    go(m.id); // a moved row loses focus when the browser moves its element
    setSaid(`${path[path.length - 1]!.label} moved ${to ? `to ${to.label}` : 'to the top level'}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodes]);
  const move = (m: HierarchyMove) => {
    const next = moveNode(nodes, m);
    if (next === nodes) return;
    if (m.parent !== undefined) toggle([m.parent], true);
    asked.current = m;
    onMove?.(m, next);
  };
  const { drag, start } = useDragLift<Omit<HierarchyMove, 'id'> & { over: string; where: 'before' | 'in' | 'after' }>({
    locate: (x, y) => {
      const box = root.current!.getBoundingClientRect();
      if (x < box.left - 40 || x > box.right + 40) return null;
      const el = [...root.current!.querySelectorAll<HTMLElement>('[data-node]')].find((n) => { const b = n.getBoundingClientRect(); return y >= b.top && y < b.bottom; });
      const r = list.find((x) => x.node.id === el?.dataset.node);
      if (!el || !r || r.path.some((n) => n.id === drag?.id)) return null; // not into itself
      const b = el.getBoundingClientRect();
      const part = (y - b.top) / b.height;
      const over = r.node.id;
      if (part < 0.28) return { over, where: 'before', parent: r.parent, index: r.index };
      if (part < 0.72) return { over, where: 'in', parent: over, index: r.node.children?.length ?? 0 };
      if (isBranch(r.node) && expanded.has(over)) return { over, where: 'after', parent: over, index: 0 };
      return { over, where: 'after', parent: r.parent, index: r.index + 1 };
    },
    drop: (id, { parent, index }) => move({ id, parent, index }),
  });

  const pick = (r: Row) => {
    const branch = isBranch(r.node);
    if (ticks) return tick(r.node);
    if (onSelect) { onSelect(r.node, r.path); if (branch) toggle([r.node.id], true); }
    else if (branch) toggle([r.node.id], !expanded.has(r.node.id));
  };

  const onKey = (e: React.KeyboardEvent, i: number) => {
    if (e.target !== e.currentTarget || e.metaKey || e.ctrlKey) return; // a button inside the row handles its own keys
    const r = list[i]!;
    const [into, out] = getComputedStyle(e.currentTarget).direction === 'rtl' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowRight', 'ArrowLeft'];
    if (e.altKey) {
      if (!onMove || q || !e.key.startsWith('Arrow')) return;
      e.preventDefault();
      const owner = r.path[r.path.length - 2];
      const { id } = r.node;
      const above = (owner?.children ?? nodes)[r.index - 1];
      if (e.key === 'ArrowUp' && above) move({ id, parent: r.parent, index: r.index - 1 });
      else if (e.key === 'ArrowDown' && r.index < r.siblings - 1) move({ id, parent: r.parent, index: r.index + 2 });
      else if (e.key === into && above) move({ id, parent: above.id, index: above.children?.length ?? 0 });
      else if (e.key === out && owner) move({ id, parent: r.path[r.path.length - 3]?.id, index: list.find((x) => x.node.id === owner.id)!.index + 1 });
      return;
    }
    const branch = isBranch(r.node);
    const isOpen = branch && expanded.has(r.node.id);
    const jump = () => {
      const key = e.key.toLowerCase();
      return [...list.slice(i + 1), ...list.slice(0, i)].find((x) => x.node.label.toLowerCase().startsWith(key))?.node.id;
    };
    if (e.key === 'ArrowDown') go(list[i + 1]?.node.id);
    else if (e.key === 'ArrowUp') go(list[i - 1]?.node.id);
    else if (e.key === 'Home') go(list[0]?.node.id);
    else if (e.key === 'End') go(list[list.length - 1]?.node.id);
    else if (e.key === into) { if (isOpen) go(list[i + 1]?.node.id); else if (branch) toggle([r.node.id], true); }
    else if (e.key === out) { if (isOpen && !q) toggle([r.node.id], false); else go(r.parent); }
    else if (e.key === 'Enter' || e.key === ' ') pick(r);
    else if (e.key === '*') toggle(list.filter((x) => x.parent === r.parent && isBranch(x.node)).map((x) => x.node.id), true);
    else if (e.key.length === 1) go(jump());
    else return;
    e.preventDefault();
  };

  return (
    <div className={cn('min-w-0 text-sm', className)}>
      {searchable && (
        <div className="mb-2 flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <Input
              type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={searchPlaceholder} aria-label={searchPlaceholder}
              leftIcon={<SearchIcon className="size-4" />}
              onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); go(tabStop); } else if (e.key === 'Escape' && query) { e.preventDefault(); setQuery(''); } }}
            />
          </div>
          <button
            type="button" disabled={!!q} onClick={() => setOpen(new Set(allOpen ? [] : branchIds(nodes)))}
            className="h-(--control-h) shrink-0 rounded-md px-2.5 text-[13px] font-medium text-muted-foreground outline-none transition-colors duration-(--dur-fast) hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50"
          >
            {allOpen ? 'Collapse all' : 'Expand all'}
          </button>
        </div>
      )}
      {q && !list.length && <p className="px-2 py-6 text-center text-[13px] text-muted-foreground">Nothing matches “{query.trim()}”</p>}
      <ul ref={root} role="tree" aria-label={label} aria-multiselectable={ticks ? true : undefined} hidden={!list.length} className="[--line:color-mix(in_oklab,var(--muted-foreground)_40%,var(--background))]">
        {list.map((r, i) => {
          const { node } = r;
          const branch = isBranch(node);
          const isOpen = branch && expanded.has(node.id);
          const isSelected = node.id === selected;
          const total = totals.get(node.id);
          const own = branch && node.value !== undefined && node.value !== total ? node.value : undefined;
          const ticked = ticks?.state.get(node.id);
          const slot = drag?.slot?.over === node.id ? drag.slot.where : undefined;
          const unit = valueLabel ? ` ${valueLabel}` : '';
          return (
            <li
              key={node.id}
              role="treeitem"
              data-node={node.id}
              aria-level={r.path.length}
              aria-posinset={r.index + 1}
              aria-setsize={r.siblings}
              aria-expanded={branch ? isOpen : undefined}
              aria-selected={ticks ? undefined : isSelected}
              aria-checked={ticked}
              aria-keyshortcuts={onMove && 'Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight'}
              tabIndex={node.id === tabStop ? 0 : -1}
              onKeyDown={(e) => onKey(e, i)}
              onFocus={() => setFocus(node.id)}
              onClick={() => pick(r)}
              className={cn('group/row flex cursor-pointer select-none outline-none transition-[opacity,translate] duration-(--dur-base) ease-out starting:-translate-y-1 starting:opacity-0', drag && r.path.some((n) => n.id === drag.id) && 'opacity-40')}
            >
              {r.guides.map((g, level) => {
                const last = level === r.guides.length - 1;
                return (
                  <span key={level} aria-hidden className="relative w-6 shrink-0">
                    {last && <span className={cn('absolute -top-px start-3 h-[calc(50%+1px)] rounded-es-lg border-b border-s border-(color:--line)', branch ? 'w-[15px]' : 'w-5', r.lit && 'z-10 border-primary')} />}
                    {g.on && <span className={cn('absolute -bottom-px -top-px start-3 border-s border-(color:--line)', g.lit && 'z-10 border-primary')} />}
                  </span>
                );
              })}
              <span aria-hidden className="relative grid w-6 shrink-0 place-items-center">
                {isOpen && <span className={cn('absolute -bottom-px start-3 top-1/2 border-s border-(color:--line)', rows.way.has(node.id) && 'border-primary')} />}
                {branch ? (
                  <span
                    onClick={(e) => { e.stopPropagation(); if (!q) toggle([node.id], !isOpen); }}
                    className={cn('relative z-20 grid size-[18px] place-items-center rounded-[5px] border border-(color:--line) bg-background text-muted-foreground transition-colors duration-(--dur-fast) after:absolute after:-inset-2 hover:border-primary hover:text-foreground', rows.way.has(node.id) && 'border-primary text-primary')}
                  >
                    <ChevronRightIcon className={cn('size-3 transition-transform duration-(--dur-fast)', isOpen ? 'rotate-90' : 'rtl:rotate-180')} />
                  </span>
                ) : (
                  <span className={cn('relative size-1.5 rounded-full bg-muted-foreground/50', isSelected && 'bg-primary')} />
                )}
              </span>
              <span
                onPointerDown={onMove && !q ? start(node.id) : undefined}
                className={cn(
                  'relative my-px flex min-h-9 min-w-0 flex-1 items-center gap-2.5 rounded-md px-2 py-1 transition-colors duration-(--dur-fast) group-hover/row:bg-secondary group-focus-visible/row:ring-2 group-focus-visible/row:ring-inset group-focus-visible/row:ring-ring/50',
                  isSelected && 'bg-accent text-accent-foreground group-hover/row:bg-accent',
                  'data-drag-ghost:w-fit! data-drag-ghost:gap-3 data-drag-ghost:bg-card data-drag-ghost:text-card-foreground data-drag-ghost:opacity-90',
                  slot === 'in' && 'bg-accent ring-2 ring-inset ring-primary',
                )}
              >
                {slot && slot !== 'in' && <span aria-hidden className={cn('absolute inset-x-0 z-20 h-0.5 rounded-full bg-primary', slot === 'before' ? '-top-0.5' : '-bottom-0.5', slot === 'after' && isOpen && 'ms-6')} />}
                {ticks && (
                  <span aria-hidden className={cn('grid size-4 shrink-0 place-items-center rounded border border-input bg-background text-primary-foreground transition-colors duration-(--dur-fast)', ticked && 'border-primary bg-primary')}>
                    {ticked === 'mixed' ? <MinusIcon className="size-3" /> : ticked && <CheckIcon className="size-3" />}
                  </span>
                )}
                {node.icon && <span className="flex shrink-0 text-muted-foreground [&>svg]:size-4">{node.icon}</span>}
                <span className="grid min-w-0 flex-1 leading-tight">
                  <span className={cn('truncate', branch && 'font-medium', r.path.length === 1 && 'font-semibold')}><Marked text={node.label} q={q} /></span>
                  {node.description && <span className="truncate text-xs text-muted-foreground"><Marked text={node.description} q={q} /></span>}
                </span>
                {actions && (
                  <span className="hidden shrink-0 items-center gap-0.5 group-focus-within/row:flex group-hover/row:flex group-focus/row:flex [@media(hover:none)]:group-aria-selected/row:flex" onClick={(e) => e.stopPropagation()}>
                    {actions(node)}
                  </span>
                )}
                {node.meta}
                {total !== undefined && (
                  <span
                    title={`${formatValue(total)}${unit}${own !== undefined ? `, ${formatValue(own)} directly` : ''}`}
                    className={cn('min-w-8 shrink-0 text-end text-[13px] tabular-nums', branch ? 'font-medium' : 'text-muted-foreground', isSelected && 'text-inherit')}
                  >
                    {formatValue(total)}{valueLabel && <span className="sr-only"> {valueLabel}</span>}
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
      {onMove && <p role="status" className="sr-only">{said}</p>}
    </div>
  );
}
