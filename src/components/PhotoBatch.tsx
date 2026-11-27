import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import { toast } from "sonner";
import { Button, Spinner } from "./ui";
import { WineResultList } from "./WineSearch";
import { accountApi, type LabelReading } from "../lib/account";
import { emptyDetails } from "../lib/cellar";
import {
  MAX_BATCH,
  MAX_BOTTLES,
  READ_AT_ONCE,
  batchTotals,
  bestChoice,
  eachLimited,
  newItem,
  settle,
  type BatchItem,
} from "../lib/photoBatch";
import { shrinkPhoto } from "../lib/photo";
import { vintageLabel } from "../lib/wine";

interface PhotoBatchProps {
  files: File[];
  onDone: () => void;
  onCancel: () => void;
}

/** Many bottle photos at once: every label is read, each wine gets a bottle count, then all go in the cellar together */
export function PhotoBatch({ files, onDone, onCancel }: PhotoBatchProps) {
  const [items, setItems] = useState<BatchItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [changing, setChanging] = useState<string | null>(null);
  const moreInput = useRef<HTMLInputElement>(null);
  const counter = useRef(0);
  const previews = useRef<string[]>([]);
  const started = useRef(false);

  const read = useCallback(async (key: string, file: File) => {
    try {
      const scan = await accountApi.scan(await shrinkPhoto(file));
      const failed = scan.label === null || scan.results.length === 0;
      setItems((current) =>
        settle(current, key, {
          status: failed ? "failed" : "ready",
          label: scan.label,
          results: scan.results,
          choice: bestChoice(scan.results, scan.label),
          error: failed
            ? "Could not find this wine. Remove it and add it by name."
            : null,
        }),
      );
    } catch (e: unknown) {
      const error = e instanceof Error ? e.message : "Could not read the photo";
      setItems((current) =>
        settle(current, key, {
          status: "failed",
          label: null,
          results: [],
          choice: null,
          error,
        }),
      );
    }
  }, []);

  const addFiles = useCallback(
    (picked: File[], room: number) => {
      const take = picked.slice(0, Math.max(0, room));
      if (picked.length > take.length) {
        toast.error(`Up to ${MAX_BATCH} photos at a time`);
      }
      const added = take.map((file) => {
        counter.current += 1;
        const preview = URL.createObjectURL(file);
        previews.current.push(preview);
        return { file, item: newItem(`p${counter.current}`, preview) };
      });
      setItems((current) => [...current, ...added.map((a) => a.item)]);
      void eachLimited(added, READ_AT_ONCE, ({ file, item }) =>
        read(item.key, file),
      );
    },
    [read],
  );

  useEffect(() => {
    if (started.current) {
      return;
    }
    started.current = true;
    addFiles(files, MAX_BATCH);
  }, [files, addFiles]);

  // Photos are released when the screen really closes; development remounts once and must keep them
  const alive = useRef(false);
  useEffect(() => {
    alive.current = true;
    const urls = previews.current;
    return () => {
      alive.current = false;
      window.setTimeout(() => {
        if (!alive.current) {
          urls.forEach((url) => URL.revokeObjectURL(url));
        }
      }, 0);
    };
  }, []);

  const onMore = (e: ChangeEvent<HTMLInputElement>) => {
    const picked = [...(e.target.files ?? [])];
    e.target.value = "";
    addFiles(picked, MAX_BATCH - items.length);
  };

  const patch = (key: string, change: Partial<BatchItem>) =>
    setItems((current) =>
      current.map((i) => (i.key === key ? { ...i, ...change } : i)),
    );
  const remove = (key: string) =>
    setItems((current) => current.filter((i) => i.key !== key));

  const totals = batchTotals(items);

  const saveAll = async () => {
    setSaving(true);
    const ready = items.filter(
      (i) => i.status === "ready" && i.choice !== null && i.quantity > 0,
    );
    const failed: string[] = [];
    for (const item of ready) {
      const choice = item.choice;
      if (!choice) {
        continue;
      }
      try {
        await accountApi.addToCellar(choice.wine.wineId, choice.vintageId, {
          ...emptyDetails(),
          quantity: item.quantity,
        });
        remove(item.key);
      } catch {
        failed.push(item.key);
      }
    }
    setSaving(false);
    if (failed.length > 0) {
      toast.error(`${failed.length} could not be added, try again`);
      return;
    }
    toast.success(
      `${totals.bottles} ${totals.bottles === 1 ? "bottle" : "bottles"} added to your cellar`,
    );
    onDone();
  };

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-5xl leading-none">Your bottles</h1>
          <p className="mt-3 text-muted">
            {totals.reading > 0
              ? `Reading ${totals.reading} ${totals.reading === 1 ? "label" : "labels"}…`
              : "Check each wine and set how many bottles you have."}
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="min-h-11 font-semibold text-muted hover:text-ink"
        >
          Start over
        </button>
      </div>

      <ul className="flex flex-col gap-3">
        {items.map((item) => (
          <BatchRow
            key={item.key}
            item={item}
            changing={changing === item.key}
            onChange={() =>
              setChanging((c) => (c === item.key ? null : item.key))
            }
            onPick={(wine, vintageId) => {
              patch(item.key, { choice: { wine, vintageId } });
              setChanging(null);
            }}
            onQuantity={(quantity) => patch(item.key, { quantity })}
            onRemove={() => remove(item.key)}
          />
        ))}
      </ul>

      {items.length < MAX_BATCH && (
        <>
          <button
            type="button"
            onClick={() => moreInput.current?.click()}
            className="min-h-14 rounded-3xl border-2 border-dashed border-pink/40 bg-white px-6 font-semibold transition hover:border-pink"
          >
            Add more photos
          </button>
          <input
            ref={moreInput}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={onMore}
          />
        </>
      )}

      <div className="sticky bottom-4 z-10">
        <Button
          busy={saving}
          disabled={totals.reading > 0 || totals.wines === 0}
          onClick={() => void saveAll()}
          className="h-14 w-full rounded-full text-base shadow-[0_12px_30px_rgba(42,14,22,0.25)]"
        >
          {totals.reading > 0
            ? "Reading labels…"
            : `Add ${totals.bottles} ${totals.bottles === 1 ? "bottle" : "bottles"}${totals.wines > 1 ? ` of ${totals.wines} wines` : ""}`}
        </Button>
      </div>
    </>
  );
}

interface BatchRowProps {
  item: BatchItem;
  changing: boolean;
  onChange: () => void;
  onPick: (wine: BatchItem["results"][number], vintageId: number) => void;
  onQuantity: (quantity: number) => void;
  onRemove: () => void;
}

function BatchRow({
  item,
  changing,
  onChange,
  onPick,
  onQuantity,
  onRemove,
}: BatchRowProps) {
  const choice = item.choice;
  const year = choice
    ? (choice.wine.vintages.find((v) => v.id === choice.vintageId)?.year ?? "")
    : "";
  return (
    <li className="rounded-3xl border border-line bg-white p-3">
      <div className="flex flex-wrap items-center gap-3">
        <img
          src={item.preview}
          alt=""
          className="h-24 w-16 shrink-0 rounded-2xl object-cover"
        />
        <div className="min-w-0 flex-[1_1_160px]">
          {item.status === "reading" && (
            <span className="flex items-center gap-2 font-semibold text-pink">
              <Spinner className="h-5 w-5" />{" "}
              <span className="text-ink">Reading the label…</span>
            </span>
          )}
          {item.status === "failed" && (
            <span className="block text-sm text-down">{item.error}</span>
          )}
          {item.status === "ready" && choice && (
            <>
              <span className="block truncate text-sm text-muted">
                {choice.wine.winery}
              </span>
              <span className="block font-serif text-xl font-semibold leading-tight">
                {choice.wine.name} {vintageLabel(year)}
              </span>
              <button
                type="button"
                onClick={onChange}
                className="mt-1 text-sm font-semibold text-pink hover:text-pink-dark"
              >
                {changing ? "Keep this one" : "Not right? Change"}
              </button>
            </>
          )}
        </div>
        <div className="ml-auto flex items-center gap-1">
          {item.status === "ready" && choice && (
            <Quantity value={item.quantity} onChange={onQuantity} />
          )}
          <button
            type="button"
            onClick={onRemove}
            aria-label="Remove this photo"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-foam hover:text-ink"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              aria-hidden
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
      </div>
      {changing && item.results.length > 0 && (
        <div className="mt-3">
          <LabelLine label={item.label} />
          <WineResultList
            results={item.results}
            actionLabel="Choose"
            preferredYear={item.label?.vintage ?? null}
            onPick={onPick}
          />
        </div>
      )}
    </li>
  );
}

function LabelLine({ label }: { label: LabelReading | null }) {
  if (!label) {
    return null;
  }
  return (
    <p className="mb-2 text-sm text-muted">
      On the label:{" "}
      {[label.winery, label.wine, label.vintage].filter(Boolean).join(" · ")}
    </p>
  );
}

function Quantity({
  value,
  onChange,
}: {
  value: number;
  onChange: (value: number) => void;
}) {
  const step =
    "flex h-10 w-10 items-center justify-center rounded-full border border-line text-lg font-semibold transition hover:border-muted disabled:opacity-40";
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <button
        type="button"
        className={step}
        aria-label="One bottle less"
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <span
        className="w-8 text-center font-serif text-2xl font-semibold"
        aria-live="polite"
      >
        {value}
      </span>
      <button
        type="button"
        className={step}
        aria-label="One bottle more"
        disabled={value >= MAX_BOTTLES}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  );
}
