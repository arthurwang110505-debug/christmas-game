"use client";

import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Crop, ImagePlus, Pencil, Plus, Save, Trash2, Upload } from "lucide-react";
import { useAdminContent } from "@/hooks/useGame";
import {
  apiRequest,
  cropToDataUrl,
  fileToImage,
  resizeToDataUrl,
  type CropRect,
} from "@/lib/client";
import {
  PART_OPTIONS,
  STAGE4_DIFFICULTY_META,
  partLabel,
  type PhotoPart,
  type Stage1Photo,
  type Stage2Question,
  type Stage3Photo,
  type Stage4Difficulty,
  type Stage4Song,
} from "@/lib/types";

function PanelMessage({ error }: { error: string | null }) {
  if (!error) return null;
  return <p className="rounded-2xl border border-berry/40 bg-berry/10 px-4 py-3 text-sm text-berry-2">{error}</p>;
}

function SampleTag() {
  return <span className="rounded-md border border-gold/50 bg-gold/15 px-2 py-0.5 text-[11px] font-semibold text-[#7a5b16]">範例</span>;
}

/* =====================================================================
 * Stage 01：動作參考照片
 * ===================================================================== */

function Stage1Card({
  item,
  onSave,
  onDelete,
}: {
  item: Stage1Photo;
  onSave: (label: string) => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const [label, setLabel] = useState(item.label);
  return (
    <div className="card-cream p-3">
      <div className="relative flex aspect-[3/4] items-center justify-center overflow-hidden rounded-xl bg-ink/5">
        <img src={item.imageUrl} alt={item.label || "動作參考照片"} className="max-h-full max-w-full object-contain" />
        {item.isSample && (
          <span className="absolute top-2 left-2">
            <SampleTag />
          </span>
        )}
      </div>
      <input
        value={label}
        maxLength={40}
        onChange={(e) => setLabel(e.target.value)}
        onBlur={() => {
          if (label !== item.label) void onSave(label);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
        placeholder="說明（可留空）"
        className="input input-sm mt-3"
      />
      <button
        type="button"
        onClick={() => {
          if (window.confirm("確定要刪除這張照片嗎？")) void onDelete();
        }}
        className="btn btn-outline btn-sm mt-2 w-full text-berry-2"
      >
        <Trash2 className="h-3.5 w-3.5" /> 刪除
      </button>
    </div>
  );
}

export function Stage1Panel() {
  const { items, loading, error, create, update, remove } = useAdminContent<Stage1Photo>("stage1");
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const onFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadError(null);
    for (let i = 0; i < files.length; i++) {
      setUploading(`正在處理第 ${i + 1} / ${files.length} 張…`);
      try {
        const img = await fileToImage(files[i]);
        await create({ imageUrl: resizeToDataUrl(img, 1280, 0.82), label: "" });
      } catch (err) {
        setUploadError(`${files[i].name}：${(err as Error).message}`);
        break;
      }
    }
    setUploading(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  const safe = async (action: () => Promise<void>) => {
    try {
      await action();
    } catch (err) {
      setUploadError((err as Error).message);
    }
  };

  return (
    <div className="space-y-5">
      <div className="card-cream p-5">
        <h2 className="font-display text-xl font-bold">上傳動作參考照片</h2>
        <p className="mt-1 text-sm text-ink-2">
          可一次選擇多張。照片會在瀏覽器自動調整大小並移除拍攝資訊，再儲存到伺服器。
        </p>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => void onFiles(e.target.files)}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading !== null}
          className="btn btn-primary mt-4"
        >
          <Upload className="h-4 w-4" /> {uploading ?? "選擇照片"}
        </button>
      </div>
      <PanelMessage error={uploadError ?? error} />
      {loading ? (
        <p className="text-sm text-ink-2">載入中…</p>
      ) : items.length === 0 ? (
        <p className="card-cream p-6 text-center text-sm text-ink-2">目前沒有照片。</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <Stage1Card
              key={item.id}
              item={item}
              onSave={(label) => safe(() => update(item.id, { label }))}
              onDelete={() => safe(() => remove(item.id))}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/* =====================================================================
 * Stage 02：題庫
 * ===================================================================== */

function QuestionRow({
  item,
  onSave,
  onDelete,
}: {
  item: Stage2Question;
  onSave: (word: string, category: string) => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [word, setWord] = useState(item.word);
  const [category, setCategory] = useState(item.category);

  const save = async () => {
    if (!word.trim()) {
      setWord(item.word);
      setEditing(false);
      return;
    }
    await onSave(word.trim(), category.trim());
    setEditing(false);
  };

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-ink/10 bg-white/70 px-4 py-3">
      {editing ? (
        <>
          <input
            value={word}
            maxLength={30}
            onChange={(e) => setWord(e.target.value)}
            aria-label={`編輯題目（原：${item.word}）`}
            placeholder="題目"
            className="input input-sm min-w-[8rem] flex-1"
          />
          <input
            value={category}
            maxLength={12}
            onChange={(e) => setCategory(e.target.value)}
            aria-label={`編輯類別（原：${item.category || "無"}）`}
            placeholder="類別"
            className="input input-sm w-28"
          />
          <button type="button" onClick={() => void save()} className="btn btn-primary btn-sm">
            <Save className="h-3.5 w-3.5" /> 儲存
          </button>
          <button
            type="button"
            onClick={() => {
              setWord(item.word);
              setCategory(item.category);
              setEditing(false);
            }}
            className="btn btn-outline btn-sm"
          >
            取消
          </button>
        </>
      ) : (
        <>
          <span className="min-w-[6rem] flex-1 font-display text-lg font-semibold">{item.word}</span>
          {item.category && (
            <span className="rounded-full bg-ink/5 px-2.5 py-1 text-xs font-semibold text-ink-2">{item.category}</span>
          )}
          {item.isSample && <SampleTag />}
          <button type="button" onClick={() => setEditing(true)} className="btn btn-outline btn-sm">
            <Pencil className="h-3.5 w-3.5" /> 修改
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm(`確定要刪除「${item.word}」嗎？`)) void onDelete();
            }}
            className="btn btn-outline btn-sm text-berry-2"
          >
            <Trash2 className="h-3.5 w-3.5" /> 刪除
          </button>
        </>
      )}
    </div>
  );
}

export function Stage2Panel() {
  const { items, setItems, loading, error, create, update, remove } = useAdminContent<Stage2Question>("stage2");
  const [word, setWord] = useState("");
  const [category, setCategory] = useState("");
  const [bulk, setBulk] = useState("");
  const [showBulk, setShowBulk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [filter, setFilter] = useState("");

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setLocalError(null);
    try {
      await action();
    } catch (err) {
      setLocalError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!word.trim()) return;
    void run(async () => {
      await create({ word: word.trim(), category: category.trim() });
      setWord("");
    });
  };

  const addBulk = () => {
    const words = bulk
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    if (words.length === 0) return;
    void run(async () => {
      const data = await apiRequest<{ items: Stage2Question[] }>("/api/admin/content/stage2", {
        method: "POST",
        body: { words, category: category.trim() },
      });
      setItems((prev) => [...data.items, ...prev]);
      setBulk("");
      setShowBulk(false);
    });
  };

  const categories = [...new Set(items.map((item) => item.category).filter(Boolean))];
  const visible = filter.trim()
    ? items.filter((item) => item.word.includes(filter.trim()) || item.category.includes(filter.trim()))
    : items;

  return (
    <div className="space-y-5">
      <form onSubmit={add} className="card-cream p-5">
        <h2 className="font-display text-xl font-bold">新增題目</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
          <div>
            <label htmlFor="s2-word" className="block text-sm font-semibold text-ink">
              題目
            </label>
            <input
              id="s2-word"
              value={word}
              maxLength={30}
              onChange={(e) => setWord(e.target.value)}
              placeholder="例如：聖誕樹"
              className="input mt-1.5"
            />
          </div>
          <div>
            <label htmlFor="s2-category" className="block text-sm font-semibold text-ink-2">
              類別（可留空）
            </label>
            <input
              id="s2-category"
              value={category}
              maxLength={12}
              list="stage2-categories"
              onChange={(e) => setCategory(e.target.value)}
              placeholder="例如：食物"
              className="input mt-1.5"
            />
            <datalist id="stage2-categories">
              {categories.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
          </div>
          <button type="submit" disabled={busy || !word.trim()} className="btn btn-primary">
            <Plus className="h-4 w-4" /> 新增
          </button>
        </div>
        <button
          type="button"
          onClick={() => setShowBulk((value) => !value)}
          className="mt-3 text-sm font-semibold text-berry-2 underline-offset-4 hover:underline"
        >
          {showBulk ? "收起批次新增" : "批次新增（一次貼上多個題目）"}
        </button>
        {showBulk && (
          <div className="mt-3">
            <textarea
              value={bulk}
              onChange={(e) => setBulk(e.target.value)}
              rows={5}
              aria-label="批次題目（一行一個）"
              placeholder={"一行一個題目，例如：\n聖誕樹\n雪人\n薑餅人"}
              className="input"
            />
            <button type="button" onClick={addBulk} disabled={busy || !bulk.trim()} className="btn btn-dark btn-sm mt-2">
              批次新增
            </button>
          </div>
        )}
      </form>

      <PanelMessage error={localError ?? error} />

      {loading ? (
        <p className="text-sm text-ink-2">載入中…</p>
      ) : items.length === 0 ? (
        <p className="card-cream p-6 text-center text-sm text-ink-2">題庫目前沒有題目。</p>
      ) : (
        <>
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            aria-label="搜尋題目"
            placeholder="搜尋題目…"
            className="input sm:w-72"
          />
          <div className="space-y-2.5">
            {visible.map((item) => (
              <QuestionRow
                key={item.id}
                item={item}
                onSave={(nextWord, nextCategory) =>
                  run(() => update(item.id, { word: nextWord, category: nextCategory }))
                }
                onDelete={() => run(() => remove(item.id))}
              />
            ))}
            {visible.length === 0 && (
              <p className="card-cream p-6 text-center text-sm text-ink-2">找不到符合的題目。</p>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/* =====================================================================
 * Stage 03：裁切照片與答案
 * ===================================================================== */

const ASPECT: Record<PhotoPart, number> = { eyes: 3, nose: 1, mouth: 2.2, other: 1.4 };
const PRESET: Record<PhotoPart, { w: number; y: number }> = {
  eyes: { w: 0.6, y: 0.3 },
  nose: { w: 0.3, y: 0.4 },
  mouth: { w: 0.44, y: 0.58 },
  other: { w: 0.5, y: 0.25 },
};

/** 依部位給定預設裁切框（ratio = 圖片寬 / 高） */
export function presetRect(part: PhotoPart, ratio: number): CropRect {
  let w = PRESET[part].w;
  let h = (w * ratio) / ASPECT[part];
  if (h > 0.9) {
    h = 0.9;
    w = (h * ASPECT[part]) / ratio;
  }
  return { x: (1 - w) / 2, y: Math.min(Math.max(PRESET[part].y, 0), 1 - h), w, h };
}

/** 裁切器：可拖曳移動、右下角可縮放，支援觸控 */
function PhotoCropper({
  src,
  part,
  ratio,
  rect,
  onChange,
}: {
  src: string;
  part: PhotoPart;
  ratio: number;
  rect: CropRect;
  onChange: (rect: CropRect) => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ mode: "move" | "resize"; startX: number; startY: number; start: CropRect } | null>(null);

  const clamp = (next: CropRect): CropRect => {
    let w = Math.min(Math.max(next.w, 0.06), 1);
    let h = (w * ratio) / ASPECT[part];
    if (h > 1) {
      h = 1;
      w = (h * ASPECT[part]) / ratio;
    }
    return {
      x: Math.min(Math.max(next.x, 0), 1 - w),
      y: Math.min(Math.max(next.y, 0), 1 - h),
      w,
      h,
    };
  };

  const begin = (mode: "move" | "resize") => (e: ReactPointerEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { mode, startX: e.clientX, startY: e.clientY, start: rect };
  };

  const move = (e: ReactPointerEvent<HTMLElement>) => {
    const current = drag.current;
    const el = boxRef.current;
    if (!current || !el) return;
    const bounds = el.getBoundingClientRect();
    const dx = (e.clientX - current.startX) / bounds.width;
    const dy = (e.clientY - current.startY) / bounds.height;
    if (current.mode === "move") {
      onChange(clamp({ ...current.start, x: current.start.x + dx, y: current.start.y + dy }));
    } else {
      onChange(clamp({ ...current.start, w: current.start.w + dx }));
    }
  };

  const end = () => {
    drag.current = null;
  };

  return (
    <div className="flex justify-center rounded-xl bg-night p-3">
      <div ref={boxRef} className="relative inline-block max-w-full overflow-hidden select-none">
        <img src={src} alt="要裁切的照片" draggable={false} className="block max-h-[52vh] w-auto max-w-full" />
        <div
          onPointerDown={begin("move")}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
          className="absolute cursor-move touch-none border-2 border-gold shadow-[0_0_0_9999px_rgba(0,0,0,0.6)]"
          style={{
            left: `${rect.x * 100}%`,
            top: `${rect.y * 100}%`,
            width: `${rect.w * 100}%`,
            height: `${rect.h * 100}%`,
          }}
        >
          <span
            onPointerDown={begin("resize")}
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={end}
            className="absolute -right-4 -bottom-4 h-8 w-8 cursor-nwse-resize touch-none rounded-full border-2 border-night bg-gold shadow-lg"
          />
        </div>
      </div>
    </div>
  );
}

function Stage3Card({
  item,
  onSave,
  onDelete,
}: {
  item: Stage3Photo;
  onSave: (answer: string) => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const [answer, setAnswer] = useState(item.answer);
  return (
    <div className="card-cream p-3">
      <div className="relative flex aspect-[16/10] items-center justify-center overflow-hidden rounded-xl bg-night">
        <img src={item.imageUrl} alt="局部特寫" className="max-h-full max-w-full object-contain" />
        <span className="absolute top-2 left-2 rounded-full bg-gold px-2.5 py-1 text-[11px] font-bold text-night">
          {partLabel(item.part, item.partLabel)}
        </span>
        {item.isSample && (
          <span className="absolute top-2 right-2 rounded-full bg-cream/90 px-2.5 py-1 text-[11px] font-semibold text-ink">
            範例
          </span>
        )}
      </div>
      <input
        value={answer}
        maxLength={30}
        onChange={(e) => setAnswer(e.target.value)}
        onBlur={() => {
          if (answer.trim() && answer !== item.answer) void onSave(answer.trim());
          else setAnswer(item.answer);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
        placeholder="答案（同學姓名）"
        className="input input-sm mt-3"
      />
      <div className="mt-2 flex items-center gap-2">
        {item.fullImageUrl && (
          <img src={item.fullImageUrl} alt="完整照片" className="h-10 w-10 rounded-lg object-cover" />
        )}
        <button
          type="button"
          onClick={() => {
            if (window.confirm(`確定要刪除「${item.answer}」的裁切照片嗎？`)) void onDelete();
          }}
          className="btn btn-outline btn-sm flex-1 text-berry-2"
        >
          <Trash2 className="h-3.5 w-3.5" /> 刪除
        </button>
      </div>
    </div>
  );
}

export function Stage3Panel() {
  const { items, loading, error, create, update, remove } = useAdminContent<Stage3Photo>("stage3");
  const fileRef = useRef<HTMLInputElement>(null);
  const [source, setSource] = useState<{ url: string; img: HTMLImageElement; ratio: number } | null>(null);
  const [part, setPart] = useState<PhotoPart>("eyes");
  const [rect, setRect] = useState<CropRect>({ x: 0.2, y: 0.3, w: 0.6, h: 0.2 });
  const [partLabelText, setPartLabelText] = useState("");
  const [answer, setAnswer] = useState("");
  const [keepFull, setKeepFull] = useState(true);
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setLocalError(null);
    try {
      await action();
    } catch (err) {
      setLocalError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const onFile = (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    void run(async () => {
      const img = await fileToImage(file);
      const ratio = img.naturalWidth / img.naturalHeight;
      setSource({ url: resizeToDataUrl(img, 1100, 0.8), img, ratio });
      setPart("eyes");
      setRect(presetRect("eyes", ratio));
      setAnswer("");
      setPartLabelText("");
    });
    if (fileRef.current) fileRef.current.value = "";
  };

  const changePart = (next: PhotoPart) => {
    setPart(next);
    if (source) setRect(presetRect(next, source.ratio));
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!source) return;
    if (!answer.trim()) {
      setLocalError("請輸入這位同學的姓名");
      return;
    }
    void run(async () => {
      await create({
        imageUrl: cropToDataUrl(source.img, rect, 720, 0.88),
        fullImageUrl: keepFull ? source.url : null,
        part,
        partLabel: part === "other" ? partLabelText.trim() : "",
        answer: answer.trim(),
      });
      setSource(null);
      setAnswer("");
      setPartLabelText("");
    });
  };

  return (
    <div className="space-y-5">
      <div className="card-cream p-5">
        <h2 className="font-display text-xl font-bold">上傳同學照片並裁切</h2>
        <p className="mt-1 text-sm text-ink-2">
          選擇照片後，選一個部位並拖曳金色框框住要顯示的範圍。玩家只會看到裁切後的局部特寫，答案只有關主看得到。
        </p>
        <input ref={fileRef} type="file" accept="image/*" onChange={(e) => onFile(e.target.files)} className="hidden" />
        {!source && (
          <button type="button" onClick={() => fileRef.current?.click()} className="btn btn-primary mt-4">
            <ImagePlus className="h-4 w-4" /> 選擇照片
          </button>
        )}

        {source && (
          <form onSubmit={save} className="mt-4 space-y-4">
            <PhotoCropper src={source.url} part={part} ratio={source.ratio} rect={rect} onChange={setRect} />
            <div>
              <span className="block text-sm font-semibold">部位</span>
              <div className="mt-2 flex flex-wrap gap-2">
                {PART_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => changePart(option.value)}
                    className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                      part === option.value ? "bg-pine text-snow" : "bg-ink/5 text-ink-2 hover:bg-ink/10"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
            {part === "other" && (
              <div>
                <label htmlFor="stage3-part-label" className="block text-sm font-semibold">
                  部位名稱
                </label>
                <input
                  id="stage3-part-label"
                  value={partLabelText}
                  maxLength={12}
                  onChange={(e) => setPartLabelText(e.target.value)}
                  placeholder="例如：耳朵、髮型、笑容"
                  className="input mt-1.5 sm:w-72"
                />
              </div>
            )}
            <div>
              <label htmlFor="stage3-answer" className="block text-sm font-semibold">
                答案（這位同學的姓名）
              </label>
              <input
                id="stage3-answer"
                value={answer}
                maxLength={30}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="例如：王小明"
                className="input mt-1.5 sm:w-72"
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-ink-2">
              <input
                type="checkbox"
                checked={keepFull}
                onChange={(e) => setKeepFull(e.target.checked)}
                className="h-4 w-4 accent-[#c9353f]"
              />
              同時儲存完整照片（關主揭曉答案時可以一起顯示）
            </label>
            <div className="flex flex-wrap gap-3">
              <button type="submit" disabled={busy} className="btn btn-primary">
                <Crop className="h-4 w-4" /> {busy ? "儲存中…" : "儲存裁切照片"}
              </button>
              <button type="button" onClick={() => setSource(null)} disabled={busy} className="btn btn-outline">
                取消
              </button>
            </div>
          </form>
        )}
      </div>

      <PanelMessage error={localError ?? error} />

      {loading ? (
        <p className="text-sm text-ink-2">載入中…</p>
      ) : items.length === 0 ? (
        <p className="card-cream p-6 text-center text-sm text-ink-2">目前沒有裁切照片。</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <Stage3Card
              key={item.id}
              item={item}
              onSave={(nextAnswer) => run(() => update(item.id, { answer: nextAnswer }))}
              onDelete={() => run(() => remove(item.id))}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/* =====================================================================
 * Stage 04：猜歌題庫
 * ===================================================================== */

function Stage4Card({
  item,
  onSave,
  onDelete,
}: {
  item: Stage4Song;
  onSave: (payload: {
    emoji: string;
    lyric: string;
    title: string;
    artist: string;
    category: string;
    difficulty: Stage4Difficulty;
  }) => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [emoji, setEmoji] = useState(item.emoji);
  const [lyric, setLyric] = useState(item.lyric);
  const [title, setTitle] = useState(item.title);
  const [artist, setArtist] = useState(item.artist ?? "");
  const [category, setCategory] = useState(item.category);
  const [difficulty, setDifficulty] = useState<Stage4Difficulty>(item.difficulty);

  const save = async () => {
    if (!title.trim() || !lyric.trim()) {
      setTitle(item.title);
      setLyric(item.lyric);
      setEditing(false);
      return;
    }
    await onSave({
      emoji: emoji.trim(),
      lyric: lyric.trim(),
      title: title.trim(),
      artist: artist.trim(),
      category: category.trim(),
      difficulty,
    });
    setEditing(false);
  };

  return (
    <div className="card-cream p-4">
      {editing ? (
        <div className="space-y-2">
          <input value={emoji} maxLength={20} onChange={(e) => setEmoji(e.target.value)} aria-label="編輯 emoji 線索" placeholder="emoji 線索" className="input input-sm" />
          <input value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} aria-label="編輯歌名" placeholder="歌名（必填）" className="input input-sm" />
          <input value={artist} maxLength={60} onChange={(e) => setArtist(e.target.value)} aria-label="編輯歌手" placeholder="歌手（選填）" className="input input-sm" />
          <textarea value={lyric} maxLength={120} onChange={(e) => setLyric(e.target.value)} aria-label="編輯歌詞提示" placeholder="歌詞提示（必填）" rows={2} className="input input-sm" />
          <div className="flex flex-wrap items-center gap-2">
            <input value={category} maxLength={12} onChange={(e) => setCategory(e.target.value)} placeholder="類別" className="input input-sm w-28" />
            <div className="flex gap-1.5">
              {([1, 2, 3] as Stage4Difficulty[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDifficulty(d)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${difficulty === d ? "bg-pine text-snow" : "bg-ink/5 text-ink-2"}`}
                >
                  {STAGE4_DIFFICULTY_META[d].label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => void save()} className="btn btn-primary btn-sm flex-1">
              儲存
            </button>
            <button
              type="button"
              onClick={() => {
                setTitle(item.title);
                setLyric(item.lyric);
                setEditing(false);
              }}
              className="btn btn-outline btn-sm"
            >
              取消
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-start gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-pine/15 text-2xl">
            {item.emoji || "🎵"}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate font-display text-lg font-bold">{item.title}</p>
              {item.artist && <span className="text-xs text-ink-2">— {item.artist}</span>}
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STAGE4_DIFFICULTY_META[item.difficulty]?.chip ?? "bg-ink/10 text-ink-2"}`}
              >
                {STAGE4_DIFFICULTY_META[item.difficulty]?.label ?? "普通"}
              </span>
              {item.category && (
                <span className="rounded-full bg-ink/5 px-2 py-0.5 text-xs font-semibold text-ink-2">{item.category}</span>
              )}
              {item.isSample && <SampleTag />}
            </div>
            <p className="mt-1 line-clamp-2 text-sm italic text-ink-2">“{item.lyric}”</p>
            <div className="mt-2 flex gap-2">
              <button type="button" onClick={() => setEditing(true)} className="btn btn-outline btn-sm">
                <Pencil className="h-3.5 w-3.5" /> 修改
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(`確定要刪除「${item.title}」嗎？`)) void onDelete();
                }}
                className="btn btn-outline btn-sm text-berry-2"
              >
                <Trash2 className="h-3.5 w-3.5" /> 刪除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function Stage4Panel() {
  const { items, loading, error, create, update, remove } = useAdminContent<Stage4Song>("stage4");
  const [emoji, setEmoji] = useState("");
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [lyric, setLyric] = useState("");
  const [category, setCategory] = useState("");
  const [difficulty, setDifficulty] = useState<Stage4Difficulty>(2);
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setLocalError(null);
    try {
      await action();
    } catch (err) {
      setLocalError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !lyric.trim()) {
      setLocalError("請填寫歌名與歌詞提示");
      return;
    }
    void run(async () => {
      await create({
        emoji: emoji.trim(),
        title: title.trim(),
        artist: artist.trim(),
        lyric: lyric.trim(),
        category: category.trim(),
        difficulty,
      });
      setEmoji("");
      setTitle("");
      setArtist("");
      setLyric("");
      setCategory("");
      setDifficulty(2);
    });
  };

  const categories = [...new Set(items.map((i) => i.category).filter(Boolean))];

  return (
    <div className="space-y-5">
      <form onSubmit={add} className="card-cream p-5">
        <h2 className="font-display text-xl font-bold">新增歌曲</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="s4-emoji" className="block text-sm font-semibold text-ink-2">
              emoji 線索
            </label>
            <input
              id="s4-emoji"
              value={emoji}
              maxLength={20}
              onChange={(e) => setEmoji(e.target.value)}
              placeholder="例如：⭐🌟"
              className="input mt-1.5"
            />
          </div>
          <div>
            <label htmlFor="s4-category" className="block text-sm font-semibold text-ink-2">
              類別
            </label>
            <input
              id="s4-category"
              value={category}
              maxLength={12}
              list="stage4-categories"
              onChange={(e) => setCategory(e.target.value)}
              placeholder="例如：兒歌、經典、聖誕"
              className="input mt-1.5"
            />
            <datalist id="stage4-categories">
              {categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
          <div>
            <label htmlFor="s4-title" className="block text-sm font-semibold text-ink">
              歌名（必填）
            </label>
            <input
              id="s4-title"
              value={title}
              maxLength={60}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="例如：小星星"
              className="input mt-1.5"
            />
          </div>
          <div>
            <label htmlFor="s4-artist" className="block text-sm font-semibold text-ink-2">
              歌手（選填）
            </label>
            <input
              id="s4-artist"
              value={artist}
              maxLength={60}
              onChange={(e) => setArtist(e.target.value)}
              placeholder="例如：佚名"
              className="input mt-1.5"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="s4-lyric" className="block text-sm font-semibold text-ink">
              歌詞提示（必填，一句即可）
            </label>
            <textarea
              id="s4-lyric"
              value={lyric}
              maxLength={120}
              onChange={(e) => setLyric(e.target.value)}
              placeholder="例如：一閃一閃亮晶晶"
              rows={2}
              className="input mt-1.5"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
            <span className="text-sm font-semibold text-ink-2">難度</span>
            {([1, 2, 3] as Stage4Difficulty[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDifficulty(d)}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${difficulty === d ? "bg-pine text-snow" : "bg-ink/5 text-ink-2 hover:bg-ink/10"}`}
              >
                {STAGE4_DIFFICULTY_META[d].label}
              </button>
            ))}
          </div>
        </div>
        <button type="submit" disabled={busy} className="btn btn-primary mt-4">
          <Plus className="h-4 w-4" /> 新增
        </button>
      </form>

      <PanelMessage error={localError ?? error} />

      {loading ? (
        <p className="text-sm text-ink-2">載入中…</p>
      ) : items.length === 0 ? (
        <p className="card-cream p-6 text-center text-sm text-ink-2">題庫目前沒有歌曲。</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <Stage4Card
              key={item.id}
              item={item}
              onSave={(payload) => run(() => update(item.id, payload))}
              onDelete={() => run(() => remove(item.id))}
            />
          ))}
        </div>
      )}
    </div>
  );
}
