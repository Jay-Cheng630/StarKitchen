import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Session } from "@supabase/supabase-js";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useDragControls,
  useIsPresent,
} from "motion/react";
import {
  Utensils,
  Search,
  Plus,
  Minus,
  X,
  ShoppingBag,
  BookOpen,
  Bookmark,
  SlidersHorizontal,
  ChefHat,
  Check,
  Trash2,
  LogOut,
  WifiOff,
  RefreshCw,
  Leaf,
  ChevronDown,
} from "lucide-react";
import { supabase, message, configurationError } from "./backend";
import { prepareDishImage } from "./upload";
import { characterAssets } from "./theme";
import type { CharacterScene } from "./theme";
import LocalReferenceSettings from "./LocalReferenceSettings";
import {
  localReference,
  readSceneReferences,
  type LocalReference,
  type ReferenceScene,
} from "./local-reference";
import SceneReferenceSettings from "./SceneReferenceSettings";
import { resolveLocalTheme } from "./local-theme";
import { demoCategories, demoDishes } from "./data";
import {
  changeQuantity,
  readLocal,
  writeLocal,
  validCart,
  validPendingOrder,
  statusLabels,
  nextStatuses,
  type CartLine,
  type Category,
  type Dish,
  type Order,
  type Status,
} from "./domain";

type Page = "menu" | "orders" | "settings" | "admin";
const LocalThemeContext = createContext(characterAssets);
function CharacterMoment({
  scene,
  className = "",
}: {
  scene: CharacterScene;
  className?: string;
}) {
  const asset = useContext(LocalThemeContext)[scene];
  return asset ? (
    <img
      className={`character-moment ${className}`}
      src={asset.src}
      alt={asset.alt}
      width="216"
      height="270"
      loading="lazy"
    />
  ) : null;
}
function Image({
  path,
  alt,
  ...props
}: {
  path: string;
  alt: string;
  className?: string;
}) {
  const [url, setUrl] = useState(path.startsWith("/") ? path : "");
  useEffect(() => {
    let alive = true;
    setUrl(path.startsWith("/") ? path : "");
    if (path && !path.startsWith("/") && supabase)
      void supabase.storage
        .from("dish-images")
        .createSignedUrl(path, 3600)
        .then(({ data }) => {
          if (alive) setUrl(data?.signedUrl ?? "");
        });
    return () => {
      alive = false;
    };
  }, [path]);
  return url ? (
    <img
      src={url}
      alt={alt}
      loading="lazy"
      decoding="async"
      width="640"
      height="480"
      {...props}
      onError={() => setUrl("")}
    />
  ) : (
    <div className={`image-empty ${props.className ?? ""}`}>
      <Utensils aria-hidden="true" />
      <span>图片待准备</span>
    </div>
  );
}
function Quantity({
  value,
  onChange,
  name,
}: {
  value: number;
  onChange: (n: number) => void;
  name: string;
}) {
  return (
    <div className="quantity">
      <button
        aria-label={`减少${name}`}
        onClick={() => onChange(-1)}
        disabled={!value}
      >
        <Minus size={16} />
      </button>
      <output aria-label={`${name}数量`}>{value}</output>
      <button
        aria-label={`添加${name}`}
        onClick={() => onChange(1)}
        disabled={value >= 99}
      >
        <Plus size={16} />
      </button>
    </div>
  );
}
function Sheet({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const present = useIsPresent();
  const dragControls = useDragControls();
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    const previous = document.activeElement;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    (
      ref.current?.querySelector<HTMLElement>("button:not(:disabled)") ??
      ref.current
    )?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
      if (e.key === "Tab") {
        const els = ref.current?.querySelectorAll<HTMLElement>(
          'button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),a[href],[tabindex="0"]',
        );
        if (!els?.length) return;
        const first = els[0],
          last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = before;
      document.removeEventListener("keydown", key);
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, []);
  return (
    <motion.div
      className="overlay"
      style={{ pointerEvents: present ? "auto" : "none" }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduced ? 0 : 0.2 }}
      onClick={close}
    >
      <motion.div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="sheet"
        drag="y"
        dragListener={false}
        dragControls={dragControls}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.5 }}
        dragMomentum={false}
        dragTransition={{ bounceStiffness: 420, bounceDamping: 36 }}
        onDragEnd={(_, info) => {
          // Project the release forward slightly: a deliberate short flick can
          // dismiss, while a reversal or tiny accidental movement springs back.
          if (
            info.offset.y > 90 ||
            (info.offset.y > 12 && info.offset.y + info.velocity.y * 0.16 > 110)
          )
            close();
        }}
        initial={{ y: reduced ? 0 : 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: reduced ? 0 : 40, opacity: 0 }}
        transition={{ duration: reduced ? 0 : 0.34, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="drag-handle"
          aria-hidden="true"
          onPointerDown={(event) => dragControls.start(event)}
        />
        <header className="sheet-heading">
          <h2>{title}</h2>
          <button className="icon-button" aria-label="关闭" onClick={close}>
            <X />
          </button>
        </header>
        {children}
      </motion.div>
    </motion.div>
  );
}
export default function App() {
  const [page, setPage] = useState<Page>("menu");
  const [session, setSession] = useState<Session | null>(null);
  const activeUser = useRef<string | null>(null);
  const refreshVersion = useRef(0);
  const [admin, setAdmin] = useState(false);
  const [categories, setCategories] = useState<Category[]>(
    supabase ? [] : demoCategories,
  );
  const [dishes, setDishes] = useState<Dish[]>(supabase ? [] : demoDishes);
  const [orders, setOrders] = useState<Order[]>([]);
  const [cart, setCart] = useState<CartLine[]>(() =>
    validCart(readLocal("sk-cart", [])),
  );
  const [note, setNote] = useState(() => readLocal<string>("sk-note", ""));
  const [favorites, setFavorites] = useState<string[]>(() =>
    supabase ? [] : readLocal<string[]>("sk-favorites", []),
  );
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [detail, setDetail] = useState<Dish | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [online, setOnline] = useState(navigator.onLine);
  const [sync, setSync] = useState<"connecting" | "live" | "retry">(
    "connecting",
  );
  const [nickname, setNickname] = useState(() =>
    readLocal<string>("sk-nickname", ""),
  );
  const [eggs, setEggs] = useState(() => readLocal("sk-eggs", false));
  const [theme, setTheme] = useState(() =>
    readLocal<string>("sk-theme", "light"),
  );
  const [update, setUpdate] = useState(false);
  const [pulse, setPulse] = useState(false);
  const [sceneImages, setSceneImages] = useState<
    Partial<Record<ReferenceScene, LocalReference>>
  >({});
  const [sceneURLs, setSceneURLs] = useState<
    Partial<Record<ReferenceScene, string>>
  >({});
  useEffect(() => {
    let active = true;
    void readSceneReferences()
      .then((images) => {
        if (active) setSceneImages(images);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    const urls: Partial<Record<ReferenceScene, string>> = {};
    for (const [key, image] of Object.entries(sceneImages))
      if (image) urls[key as ReferenceScene] = URL.createObjectURL(image.blob);
    setSceneURLs(urls);
    return () => Object.values(urls).forEach((url) => URL.revokeObjectURL(url));
  }, [sceneImages]);
  const [localArt, setLocalArt] = useState<LocalReference | null>(null);
  const [localArtURL, setLocalArtURL] = useState("");
  useEffect(() => {
    void localReference("read")
      .then(setLocalArt)
      .catch(() => {});
  }, []);
  useEffect(() => {
    if (!localArt) {
      setLocalArtURL("");
      return;
    }
    const url = URL.createObjectURL(localArt.blob);
    setLocalArtURL(url);
    return () => URL.revokeObjectURL(url);
  }, [localArt]);
  const assets = resolveLocalTheme(
    characterAssets,
    localArt,
    localArtURL,
    sceneImages,
    sceneURLs,
  );
  const favoritePending = useRef(new Set<string>());
  const submission = useRef(false);
  const [initialPending] = useState(
    () =>
      validPendingOrder(readLocal("sk-pending-order", null)) ??
      validPendingOrder({
        key: readLocal("sk-request", null),
        payload: readLocal("sk-pending", null),
        userId: readLocal("sk-pending-user", null),
      }),
  );
  const requestKey = useRef<string | null>(initialPending?.key ?? null);
  const pendingPayload = useRef<string | null>(initialPending?.payload ?? null);
  const pendingUser = useRef<string | null>(initialPending?.userId ?? null);
  function clearPending() {
    requestKey.current = null;
    pendingPayload.current = null;
    pendingUser.current = null;
    for (const key of [
      "sk-pending-order",
      "sk-request",
      "sk-pending",
      "sk-pending-user",
    ])
      writeLocal(key, null);
  }
  const [confirm, setConfirm] = useState<"clear" | "delete" | null>(null);
  useEffect(() => {
    writeLocal("sk-cart", cart);
  }, [cart]);
  useEffect(() => {
    writeLocal("sk-note", note);
  }, [note]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    writeLocal("sk-theme", theme);
  }, [theme]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 4200);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    const connection = () => setOnline(navigator.onLine);
    const updated = () => setUpdate(true);
    window.addEventListener("online", connection);
    window.addEventListener("offline", connection);
    window.addEventListener("app-update", updated);
    return () => {
      window.removeEventListener("online", connection);
      window.removeEventListener("offline", connection);
      window.removeEventListener("app-update", updated);
    };
  }, []);
  useEffect(() => {
    if (!supabase) return;
    let disposed = false;
    let identityEventReceived = false;
    void supabase.auth.getSession().then(({ data, error }) => {
      if (disposed || identityEventReceived) return;
      if (error) setError(message(error));
      activeUser.current = data.session?.user.id ?? null;
      setSession(data.session);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      if (disposed) return;
      identityEventReceived = true;
      const nextUser = next?.user.id ?? null;
      const changed = activeUser.current !== nextUser;
      activeUser.current = nextUser;
      setSession(next);
      if (!changed) return;
      refreshVersion.current++;
      setPage("menu");
      setDetail(null);
      setCartOpen(false);
      setError("");
      setOrders([]);
      setFavorites([]);
      setAdmin(false);
      setDishes([]);
      setCategories([]);
    });
    return () => {
      disposed = true;
      data.subscription.unsubscribe();
    };
  }, []);
  const refresh = useCallback(async () => {
    if (!supabase || !session) return;
    const version = ++refreshVersion.current;
    const current = () =>
      activeUser.current === session.user.id &&
      refreshVersion.current === version;
    setLoading(true);
    try {
      const results = await Promise.all([
        supabase.from("categories").select("*").order("position"),
        supabase.from("dishes").select("*").order("position"),
        supabase
          .from("orders")
          .select("*,order_items(*)")
          .order("created_at", { ascending: false }),
        supabase.from("favorites").select("dish_id"),
        supabase.rpc("is_admin"),
        supabase.rpc("is_member"),
      ]);
      if (!current()) return;
      for (const r of results) if (r.error) throw r.error;
      if (results[5].data !== true)
        throw new Error(
          "此账号尚未获准使用私人厨房，请联系厨房主人配置指定账号。",
        );
      setCategories(results[0].data as Category[]);
      setDishes(results[1].data as Dish[]);
      setOrders(results[2].data as unknown as Order[]);
      setFavorites(results[3].data?.map((x) => String(x.dish_id)) ?? []);
      setAdmin(results[4].data === true);
      setError("");
    } catch (e) {
      if (!current()) return;
      setError(message(e));
      setSync("retry");
    } finally {
      if (current()) setLoading(false);
    }
  }, [session]);
  useEffect(() => {
    if (!supabase || !session) return;
    void refresh();
    const channel = supabase
      .channel(`kitchen-${session.user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        () => void refresh(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "dishes" },
        () => void refresh(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "categories" },
        () => void refresh(),
      )
      .subscribe((state) => {
        setSync(state === "SUBSCRIBED" ? "live" : "retry");
        if (state === "SUBSCRIBED") void refresh();
      });
    const reconnect = () => {
      if (navigator.onLine) void refresh();
    };
    const visible = () => {
      if (document.visibilityState === "visible") reconnect();
    };
    window.addEventListener("online", reconnect);
    document.addEventListener("visibilitychange", visible);
    return () => {
      void supabase?.removeChannel(channel);
      window.removeEventListener("online", reconnect);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [session, refresh]);
  const count = cart.reduce((sum, line) => sum + line.quantity, 0);
  const visible = dishes.filter(
    (d) =>
      d.active &&
      (category === "all" || d.category_id === category) &&
      (!onlyFavorites || favorites.includes(d.id)) &&
      `${d.name}${d.description}${d.ingredients}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const change = (id: string, delta: number) => {
    if (submission.current || pendingPayload.current) {
      setToast("请先核对上次提交结果，再修改点菜单。");
      return false;
    }
    if (
      delta > 0 &&
      (cart.find((line) => line.dishId === id)?.quantity ?? 0) >= 99
    ) {
      setToast("这道菜最多添加 99 份。");
      return false;
    }
    setCart((lines) => changeQuantity(lines, id, delta));
    return true;
  };
  async function favorite(id: string) {
    if (favoritePending.current.has(id)) return;
    if (!supabase) {
      setFavorites((current) => {
        const next = current.includes(id)
          ? current.filter((x) => x !== id)
          : [...current, id];
        writeLocal("sk-favorites", next);
        return next;
      });
      return;
    }
    if (!session) return;
    favoritePending.current.add(id);
    const exists = favorites.includes(id);
    const result = exists
      ? await supabase
          .from("favorites")
          .delete()
          .eq("user_id", session.user.id)
          .eq("dish_id", id)
      : await supabase
          .from("favorites")
          .insert({ user_id: session.user.id, dish_id: id });
    favoritePending.current.delete(id);
    if (activeUser.current !== session.user.id) return;
    if (result.error) setError(message(result.error));
    else
      setFavorites((current) =>
        exists ? current.filter((x) => x !== id) : [...current, id],
      );
  }
  async function submit() {
    if (submission.current) return;
    if (!supabase || !session) {
      setToast("当前是本地演示，尚未连接厨房。点菜单已留在本机。");
      return;
    }
    if (!online) {
      setError("当前离线，点菜单已留在本机。恢复网络后请主动重试。");
      return;
    }
    if (pendingPayload.current && pendingUser.current !== session.user.id) {
      setError("上次待核对提交属于其他账号。请先恢复原账号核对结果。");
      return;
    }
    if (!cart.length && !pendingPayload.current) return;
    submission.current = true;
    setBusy(true);
    setError("");
    const currentPayload = JSON.stringify({
      items: cart.map((x) => ({
        dish_id: x.dishId,
        quantity: x.quantity,
        note: x.note,
      })),
      note,
    });
    // Persist exact payload and idempotency key until a definitive server result, even across reloads.
    const payload = pendingPayload.current ?? currentPayload;
    const hadPending = !!pendingPayload.current;
    const key = requestKey.current ?? crypto.randomUUID();
    requestKey.current = key;
    pendingPayload.current = payload;
    pendingUser.current = session.user.id;
    if (
      !writeLocal("sk-pending-order", { key, payload, userId: session.user.id })
    ) {
      if (!hadPending) {
        requestKey.current = null;
        pendingPayload.current = null;
        pendingUser.current = null;
      }
      submission.current = false;
      setBusy(false);
      setError(
        "本机恢复记录无法保存，尚未发送菜单。请检查浏览器存储后重试，以免产生重复订单。",
      );
      return;
    }
    try {
      const parsed: {
        items: { dish_id: string; quantity: number; note: string }[];
        note: string;
      } = JSON.parse(payload);
      const result = await supabase.rpc("submit_order", {
        p_key: key,
        p_items: parsed.items,
        p_note: parsed.note,
      });
      if (result.error) throw result.error;
      clearPending();
      if (payload === currentPayload) {
        setCart([]);
        setNote("");
      }
      setCartOpen(false);
      setPage("orders");
      setToast("今日菜单已送达");
      await refresh();
    } catch (e) {
      if (
        typeof e === "object" &&
        e !== null &&
        "code" in e &&
        ["P0001", "22P02", "23514"].includes(String(e.code))
      ) {
        clearPending();
      }
      setError(
        `${message(e)} 如提交结果不确定，重试将核对同一张菜单，不会重复下单。`,
      );
    } finally {
      submission.current = false;
      setBusy(false);
    }
  }
  async function transition(id: string, status: Status) {
    if (!supabase || busy) return;
    setBusy(true);
    const { error } = await supabase.rpc("transition_order", {
      p_id: id,
      p_status: status,
    });
    if (error) setError(message(error));
    else await refresh();
    setBusy(false);
  }
  async function deleteData() {
    if (!supabase || !session) return;
    setBusy(true);
    const { error } = await supabase.rpc("delete_my_data");
    if (error) setError(message(error));
    else {
      await supabase.auth.signOut();
      localStorage.clear();
      let localImageRemoved = true;
      try {
        await localReference("delete");
        setLocalArt(null);
      } catch {
        localImageRemoved = false;
      }
      setCart([]);
      setNote("");
      setNickname("");
      setEggs(false);
      setToast(
        localImageRemoved
          ? "云端订单、收藏及账号已删除，本机数据已清除。"
          : "云端账号数据已删除；本机参考图暂未清除，请在设置中重试移除。",
      );
    }
    setBusy(false);
    setConfirm(null);
  }
  function egg() {
    if (
      !eggs ||
      readLocal("sk-egg-day", "") === new Date().toLocaleDateString("sv-SE")
    )
      return;
    writeLocal("sk-egg-day", new Date().toLocaleDateString("sv-SE"));
    setPulse(true);
    setTimeout(() => setPulse(false), 900);
  }
  const nav = [
    { id: "menu" as const, label: "点菜", icon: Utensils },
    { id: "orders" as const, label: "订单", icon: BookOpen },
    { id: "settings" as const, label: "我的", icon: SlidersHorizontal },
    ...(admin ? [{ id: "admin" as const, label: "厨房", icon: ChefHat }] : []),
  ];
  const basket = (
    <>
      <div className="basket-title">
        <div>
          <span className="eyebrow">YOUR LITTLE MENU</span>
          <h2>
            今天的点菜单 <span>{count ? `${count} 份` : ""}</span>
          </h2>
        </div>
        <ShoppingBag size={22} />
      </div>
      {!cart.length ? (
        <div className="basket-empty">
          <img
            src={assets.empty?.src ?? "/table.svg"}
            alt={assets.empty?.alt ?? "原创餐具线稿"}
            width="180"
            height="130"
          />
          <p>慢慢挑，总有喜欢吃的。</p>
          <span>把想吃的菜，留在这里</span>
          {pendingPayload.current && (
            <button
              className="primary"
              disabled={busy || !online}
              onClick={() => void submit()}
            >
              核对上次提交
            </button>
          )}
        </div>
      ) : (
        <>
          <ul className="basket-lines">
            {cart.map((line) => {
              const d = dishes.find((x) => x.id === line.dishId);
              return (
                <li key={line.dishId}>
                  <div className="basket-line-top">
                    <b>{d?.name ?? "菜品暂不可用"}</b>
                    <button
                      className="icon-button"
                      aria-label={`删除${d?.name ?? "菜品"}`}
                      disabled={busy || !!pendingPayload.current}
                      onClick={() =>
                        setCart((c) =>
                          c.filter((x) => x.dishId !== line.dishId),
                        )
                      }
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <Quantity
                    name={d?.name ?? "菜品"}
                    value={line.quantity}
                    onChange={(delta) => change(line.dishId, delta)}
                  />
                  <label className="sr-only" htmlFor={`note-${line.dishId}`}>
                    口味备注
                  </label>
                  <input
                    disabled={busy || !!pendingPayload.current}
                    id={`note-${line.dishId}`}
                    placeholder="口味备注，如少辣、不加葱"
                    maxLength={300}
                    value={line.note}
                    onChange={(e) =>
                      setCart((c) =>
                        c.map((x) =>
                          x.dishId === line.dishId
                            ? { ...x, note: e.target.value }
                            : x,
                        ),
                      )
                    }
                  />
                </li>
              );
            })}
          </ul>
          <label className="field">
            给厨房的备注
            <textarea
              disabled={busy || !!pendingPayload.current}
              value={note}
              maxLength={500}
              onChange={(e) => setNote(e.target.value)}
              placeholder="今天有什么想告诉厨房的？"
              rows={3}
            />
          </label>
          <button
            className="primary submit"
            disabled={busy || !online}
            onClick={() => void submit()}
          >
            {busy
              ? "正在核对并送达…"
              : pendingPayload.current
                ? "重试上次提交"
                : "把菜单送到厨房"}
            <Check size={18} />
          </button>
          <button
            className="text-button"
            disabled={busy || !!pendingPayload.current}
            onClick={() => {
              setCartOpen(false);
              setConfirm("clear");
            }}
          >
            清空点菜单
          </button>
        </>
      )}
      <p className="local-note">
        {pendingPayload.current
          ? "上次提交尚未确认。请重试核对原菜单，避免重复下单。"
          : "未提交的菜单与备注仅保存在本机。"}
      </p>
    </>
  );
  return (
    <LocalThemeContext.Provider value={assets}>
      <div className="app-shell has-character-theme">
        <header className="topbar">
          <button
            className="brand"
            onClick={() => setPage("menu")}
            aria-label="星星小厨房首页"
          >
            <span className="brand-mark">
              <Utensils size={23} />
            </span>
            <span>
              星星小厨房<small>STAR KITCHEN</small>
            </span>
          </button>
          <nav aria-label="主导航">
            {nav.map((item) => (
              <button
                key={item.id}
                className={page === item.id ? "active" : ""}
                onClick={() => setPage(item.id)}
                aria-current={page === item.id ? "page" : undefined}
              >
                <item.icon size={18} />
                {item.label}
              </button>
            ))}
          </nav>
          <div className="header-note">
            <span className="tiny-line" />
            今天也要好好吃饭
          </div>
        </header>
        {configurationError && (
          <div className="error" role="alert">
            云端配置未启用：{configurationError} 当前仅为本机演示。
          </div>
        )}
        {!supabase && (
          <div className="demo-banner">
            本地演示菜单 <span>· 尚未连接云端厨房，不能提交真实订单</span>
          </div>
        )}
        {!online && (
          <div className="notice">
            <WifiOff size={17} /> 当前离线 ·
            点菜单留在本机，订单可能不是最新状态
          </div>
        )}
        {error && (
          <div className="error" role="alert">
            <span>{error}</span>
            <button onClick={() => void refresh()} aria-label="重试同步">
              <RefreshCw size={18} />
            </button>
            <button onClick={() => setError("")} aria-label="关闭错误">
              <X size={18} />
            </button>
          </div>
        )}
        {update && (
          <div className="notice">
            新版本已准备好，刷新即可使用。
            <button
              disabled={busy || !!pendingPayload.current}
              onClick={() => {
                if (submission.current || pendingPayload.current) return;
                void navigator.serviceWorker.getRegistration().then((reg) => {
                  if (reg?.waiting) {
                    navigator.serviceWorker.addEventListener(
                      "controllerchange",
                      () => location.reload(),
                      { once: true },
                    );
                    reg.waiting.postMessage("SKIP_WAITING");
                  } else location.reload();
                });
              }}
            >
              刷新
            </button>
          </div>
        )}
        {supabase && !session ? (
          <Login />
        ) : (
          <main className={page === "menu" ? "menu-layout" : "content-layout"}>
            {page === "menu" && (
              <>
                <div className="menu-main">
                  <section className={`hero ${pulse ? "gentle-pulse" : ""}`}>
                    <div className="hero-copy">
                      <p className="eyebrow">
                        {assets.hero || localArtURL
                          ? "TWINKLE TWINKLE · LITTLE KITCHEN"
                          : "YOUR EVERYDAY TABLE"}
                      </p>
                      <p className="greeting">
                        {nickname ? `${nickname}，` : ""}小厨房营业啦
                      </p>
                      <h1>
                        {assets.hero || localArtURL ? "和星星人" : "今天想吃"}
                        <br />
                        {assets.hero || localArtURL ? "一起开饭" : "点什么"}
                        <span>{assets.hero || localArtURL ? "。" : "？"}</span>
                      </h1>
                      <p className="hero-description">
                        {assets.hero || localArtURL
                          ? "把喜欢的味道，装进今天的小小幸福。"
                          : "今天也要好好吃饭。"}
                      </p>
                      <button
                        className="hero-link"
                        onClick={() =>
                          document
                            .getElementById("menu-heading")
                            ?.scrollIntoView({
                              behavior: matchMedia(
                                "(prefers-reduced-motion: reduce)",
                              ).matches
                                ? "instant"
                                : "smooth",
                            })
                        }
                      >
                        翻开今日菜单 <ChevronDown size={17} />
                      </button>
                    </div>
                    <button
                      className={`hero-art${localArtURL ? " has-local-reference" : ""}`}
                      onClick={egg}
                      aria-label={
                        assets.hero || localArtURL
                          ? "星星人厨房主题原图，可选轻柔动画"
                          : "餐桌插画，可选轻柔动画"
                      }
                    >
                      <img
                        src={
                          localArtURL || assets.hero?.src || "/table-scene.svg"
                        }
                        alt={
                          (localArtURL
                            ? `本机研究参考：${localArt?.name}`
                            : assets.hero?.alt) ??
                          "原创餐桌插画：一碗热汤、勺子与柔和的餐巾"
                        }
                        width="500"
                        height="400"
                      />
                      <span>
                        {assets.hero
                          ? "SAVOR THE MOMENT"
                          : "留一份温暖，给平常的一天"}
                      </span>
                    </button>
                    <div className="hero-bottom">
                      <span>THE EVERYDAY TABLE</span>
                      <span>
                        {localArtURL
                          ? "本机私人参考 · 未上传"
                          : assets.hero
                            ? "Twinkle Twinkle · 本机主题研究"
                            : "A SMALL MOMENT, AT YOUR TABLE"}
                      </span>
                    </div>
                  </section>
                  <section
                    className="menu-section"
                    aria-labelledby="menu-heading"
                  >
                    <div className="section-heading">
                      <div>
                        <p className="eyebrow">FRESH FROM OUR KITCHEN</p>
                        <h2 id="menu-heading">
                          今日菜单
                          <span>
                            {" "}
                            / {visible.length.toString().padStart(2, "0")}
                          </span>
                        </h2>
                      </div>
                      <button
                        className={`favorite-filter ${onlyFavorites ? "selected" : ""}`}
                        aria-label="只看收藏"
                        onClick={() => setOnlyFavorites((v) => !v)}
                        aria-pressed={onlyFavorites}
                      >
                        <Bookmark
                          size={17}
                          fill={onlyFavorites ? "currentColor" : "none"}
                        />
                        <span>只看收藏</span>
                      </button>
                    </div>
                    <div className="search-wrap">
                      <Search size={19} />
                      <input
                        aria-label="搜索菜名或食材"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="找一道菜，或一种喜欢的食材"
                      />
                      {query && (
                        <button
                          aria-label="清除搜索"
                          onClick={() => setQuery("")}
                        >
                          <X size={17} />
                        </button>
                      )}
                    </div>
                    <div className="categories" aria-label="菜品分类">
                      <button
                        aria-pressed={category === "all"}
                        onClick={() => setCategory("all")}
                      >
                        全部
                      </button>
                      {categories.map((c) => (
                        <button
                          key={c.id}
                          aria-pressed={category === c.id}
                          onClick={() => setCategory(c.id)}
                        >
                          {c.name}
                        </button>
                      ))}
                    </div>
                    {loading && !dishes.length ? (
                      <div className="empty">
                        <RefreshCw className="loading" />
                        <p>正在翻开厨房菜单…</p>
                      </div>
                    ) : !visible.length ? (
                      <div className="empty">
                        {assets.search ? (
                          <CharacterMoment scene="search" />
                        ) : (
                          <Leaf />
                        )}
                        <h3>慢慢挑，总有喜欢吃的。</h3>
                        <p>
                          {query ? "试试其他菜名或食材。" : "这里还没有菜品。"}
                        </p>
                        <button
                          className="text-button"
                          onClick={() => {
                            setQuery("");
                            setCategory("all");
                            setOnlyFavorites(false);
                          }}
                        >
                          查看全部菜单
                        </button>
                      </div>
                    ) : (
                      <div className="dish-grid">
                        {visible.map((d) => (
                          <article key={d.id} className="dish">
                            <div className="dish-visual">
                              <button
                                className="image-button"
                                onClick={() => setDetail(d)}
                                aria-label={`查看${d.name}`}
                              >
                                <Image path={d.image_path} alt={d.name} />
                              </button>
                              {d.recommended && (
                                <span className="recommend-label">
                                  今日推荐
                                </span>
                              )}
                              <button
                                className={`save-button ${favorites.includes(d.id) ? "saved" : ""}`}
                                aria-label={`${favorites.includes(d.id) ? "取消收藏" : "收藏"}${d.name}`}
                                aria-pressed={favorites.includes(d.id)}
                                onClick={() => void favorite(d.id)}
                              >
                                <Bookmark
                                  size={19}
                                  fill={
                                    favorites.includes(d.id)
                                      ? "currentColor"
                                      : "none"
                                  }
                                />
                              </button>
                            </div>
                            <div className="dish-body">
                              <button
                                className="dish-name"
                                onClick={() => setDetail(d)}
                              >
                                <h3>{d.name}</h3>
                              </button>
                              <p>{d.description}</p>
                              <div className="dish-footer">
                                <span>
                                  {
                                    categories.find(
                                      (c) => c.id === d.category_id,
                                    )?.name
                                  }
                                </span>
                                <Quantity
                                  name={d.name}
                                  value={
                                    cart.find((x) => x.dishId === d.id)
                                      ?.quantity ?? 0
                                  }
                                  onChange={(delta) => change(d.id, delta)}
                                />
                              </div>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </section>
                  <footer className="menu-footer">
                    <Utensils size={18} />
                    <p>认真吃饭，也是温柔的日常。</p>
                    <span>STAR KITCHEN · PRIVATE TABLE</span>
                  </footer>
                </div>
                <aside className="basket desktop-basket">{basket}</aside>
              </>
            )}
            {page === "orders" && (
              <section className="page-section">
                <p className="eyebrow">FROM YOUR TABLE TO THE KITCHEN</p>
                <div className="section-heading">
                  <h1>每一餐的记忆</h1>
                  {supabase && (
                    <button
                      className="outline"
                      onClick={() => void refresh()}
                      disabled={loading}
                    >
                      <RefreshCw size={17} />
                      刷新
                    </button>
                  )}
                </div>
                <p className="muted">
                  {supabase
                    ? sync === "live" && online
                      ? "已连接实时更新"
                      : "同步暂未确认，请刷新核对最新状态"
                    : "连接厨房后，主动提交的订单会显示在这里。"}
                </p>
                {!orders.length ? (
                  <div className="empty">
                    {assets.waiting ? (
                      <CharacterMoment scene="waiting" />
                    ) : (
                      <BookOpen />
                    )}
                    <h3>还没有送出的菜单</h3>
                    <p>选几道喜欢的，把今天的好好吃饭安排上。</p>
                    <button className="primary" onClick={() => setPage("menu")}>
                      去看看菜单
                    </button>
                  </div>
                ) : (
                  <OrderList
                    orders={orders}
                    admin={false}
                    busy={busy}
                    transition={transition}
                  />
                )}
              </section>
            )}
            {page === "settings" && (
              <section className="page-section settings">
                <p className="eyebrow">MAKE YOURSELF AT HOME</p>
                <h1>这里，随你喜欢</h1>
                <p className="muted">简单一点，也自在一点。</p>
                <div className="setting-block">
                  <h2>我的偏好</h2>
                  <label className="field">
                    可选称呼 <span>仅保存在本机，不上传厨房</span>
                    <input
                      maxLength={30}
                      value={nickname}
                      placeholder="你希望怎样被称呼？"
                      onChange={(e) => {
                        setNickname(e.target.value);
                        writeLocal("sk-nickname", e.target.value);
                      }}
                    />
                  </label>
                  <label className="field">
                    显示主题
                    <select
                      value={theme}
                      onChange={(e) => setTheme(e.target.value)}
                    >
                      <option value="light">暖纸</option>
                      <option value="dark">夜间餐桌</option>
                      <option value="system">跟随系统</option>
                    </select>
                  </label>
                  <label className="switch-row">
                    <span>
                      <b>一点小彩蛋</b>
                      <small>
                        默认关闭。自主点击插画时轻轻回应，每天最多一次。
                      </small>
                    </span>
                    <input
                      type="checkbox"
                      role="switch"
                      checked={eggs}
                      onChange={(e) => {
                        setEggs(e.target.checked);
                        writeLocal("sk-eggs", e.target.checked);
                      }}
                    />
                  </label>
                  <button
                    className="outline"
                    onClick={() => {
                      setOnlyFavorites(true);
                      setPage("menu");
                    }}
                  >
                    查看收藏的菜
                  </button>
                </div>
                <div className="setting-block">
                  <h2>关于这间小厨房</h2>
                  <p>
                    这是一个私人点菜空间，没有价格、支付和配送。菜单由你主动送出，厨房只看已提交的订单与必要信息。
                  </p>
                  <p>
                    Twinkle Twinkle
                    版权归原权利人，本项目并非官方产品。默认餐具和食物是原创插画；依法取得的角色参考图可通过下方入口仅在本机预览，不上传或公开发布。
                  </p>
                  <details>
                    <summary>隐私说明与数据删除</summary>
                    <p>
                      未提交菜单、称呼、主题和彩蛋开关只留在浏览器。登录后，云端保存账号、收藏和主动提交的订单。没有统计
                      SDK、位置、设备指纹或阅读追踪。云服务可能产生基础运行日志，不能承诺绝对无日志。
                    </p>
                    <p>
                      退出会清除本页云端数据；本机点菜单保留供你自行删除。删除账号会删除本人订单、明细和收藏。管理员维护的共享菜品保留。数据删除不可撤销。
                    </p>
                  </details>
                  <details>
                    <summary>安装到主屏幕</summary>
                    <p>
                      Android Chrome / Windows Edge 或
                      Chrome：浏览器菜单中选择“安装应用”。iPhone / iPad
                      Safari：分享 → 添加到主屏幕。macOS Safari：文件 →
                      添加到程序坞。普通浏览器也可使用全部核心功能。微信可先用基础点菜，安装请用系统浏览器。不同浏览器菜单与支持情况可能不同。
                    </p>
                  </details>
                </div>
                <LocalReferenceSettings
                  value={localArt}
                  onChange={setLocalArt}
                  onError={setError}
                />
                <SceneReferenceSettings
                  images={sceneImages}
                  onError={setError}
                  onChange={(scene, image) =>
                    setSceneImages((previous) => {
                      const next = { ...previous };
                      if (image) next[scene] = image;
                      else delete next[scene];
                      return next;
                    })
                  }
                />
                {assets.hero && (
                  <section className="setting-block theme-study">
                    <p className="eyebrow">THE LITTLE MOMENTS</p>
                    <h2>星星人的厨房时刻</h2>
                    <p className="muted">
                      本机主题状态设计预览，以下不是已提交的真实订单。
                    </p>
                    <div className="theme-study-grid">
                      {(
                        [
                          ["empty", "慢慢挑，厨房等你"],
                          ["waiting", "菜单送出，耐心等候"],
                          ["preparing", "今日份美味正在准备"],
                          ["success", "真实送达后的小庆祝"],
                        ] as const
                      ).map(([scene, label]) => (
                        <figure key={scene}>
                          <CharacterMoment scene={scene} />
                          <figcaption>{label}</figcaption>
                        </figure>
                      ))}
                    </div>
                    <p className="theme-credit">
                      角色版权归 POP MART /
                      原创作者；图源为第三方商品展示，仅本机个人研究。完整原图和标识保留，不代表获得公开传播许可。
                    </p>
                    <a
                      href={assets.hero.source}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      查看原始商品来源
                    </a>
                  </section>
                )}
                <div className="setting-block">
                  <h2>数据与账号</h2>
                  <button
                    className="outline"
                    disabled={busy || !!pendingPayload.current}
                    onClick={() => {
                      setCart([]);
                      setNote("");
                      setToast("本机未提交菜单已清除。");
                    }}
                  >
                    清除本机未提交菜单
                  </button>
                  {session && (
                    <>
                      <button
                        className="outline"
                        onClick={() => void supabase?.auth.signOut()}
                      >
                        <LogOut size={17} />
                        退出登录
                      </button>
                      <button
                        className="danger"
                        disabled={busy}
                        onClick={() => setConfirm("delete")}
                      >
                        删除账号与本人云端数据
                      </button>
                    </>
                  )}
                </div>
              </section>
            )}
            {page === "admin" && admin && (
              <Admin
                categories={categories}
                dishes={dishes}
                orders={orders}
                refresh={refresh}
                onError={setError}
                busy={busy}
                transition={transition}
              />
            )}
          </main>
        )}
        {(!supabase || session) && (
          <>
            <button
              className="mobile-cart"
              onClick={() => setCartOpen(true)}
              aria-label={`打开点菜单，共${count}份`}
            >
              <ShoppingBag size={21} />
              <span>今天的点菜单</span>
              <b>{count} 份</b>
            </button>
            <nav className="bottom-nav" aria-label="移动导航">
              {nav.map((item) => (
                <button
                  key={item.id}
                  aria-current={page === item.id ? "page" : undefined}
                  className={page === item.id ? "active" : ""}
                  onClick={() => setPage(item.id)}
                >
                  <item.icon size={21} />
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>
          </>
        )}
      </div>
      <AnimatePresence>
        {cartOpen && (
          <Sheet title="今天的点菜单" close={() => setCartOpen(false)}>
            <div className="basket sheet-basket">{basket}</div>
          </Sheet>
        )}
        {detail && (
          <Sheet title={detail.name} close={() => setDetail(null)}>
            <div className="dish-detail">
              <Image path={detail.image_path} alt={detail.name} />
              <p>{detail.description}</p>
              <h3>食材</h3>
              <p>{detail.ingredients || "请向厨房确认食材及过敏原。"}</p>
              {orders.some(
                (o) =>
                  o.status !== "cancelled" &&
                  o.order_items.some((i) => i.dish_id === detail.id),
              ) && (
                <p className="muted">
                  你曾在{" "}
                  {
                    orders.filter(
                      (o) =>
                        o.status !== "cancelled" &&
                        o.order_items.some((i) => i.dish_id === detail.id),
                    ).length
                  }{" "}
                  张菜单中点过这道菜。
                </p>
              )}
              <p className="muted">
                口味备注可在点菜单里填写；有过敏或饮食限制请明确告知厨房。
              </p>
              <div className="detail-actions">
                <Quantity
                  name={detail.name}
                  value={
                    cart.find((x) => x.dishId === detail.id)?.quantity ?? 0
                  }
                  onChange={(delta) => change(detail.id, delta)}
                />
                <button
                  className="primary"
                  onClick={() => {
                    if (change(detail.id, 1)) setToast("已加入本机点菜单");
                  }}
                >
                  加入点菜单 <Plus size={18} />
                </button>
              </div>
            </div>
          </Sheet>
        )}
        {confirm && (
          <Sheet
            title={
              confirm === "clear" ? "清空点菜单？" : "删除账号与云端数据？"
            }
            close={() => setConfirm(null)}
          >
            <div className="confirm-body">
              <p>
                {confirm === "clear"
                  ? "这会移除本机未提交的菜品和备注。"
                  : "本人订单、明细、收藏与登录账号将永久删除，无法恢复。共享菜品不受影响。"}
              </p>
              <button
                className="danger"
                disabled={busy}
                onClick={() => {
                  if (confirm === "clear") {
                    setCart([]);
                    setNote("");
                    setConfirm(null);
                  } else void deleteData();
                }}
              >
                {busy ? "正在处理…" : "确认删除"}
              </button>
              <button className="outline" onClick={() => setConfirm(null)}>
                再想想
              </button>
            </div>
          </Sheet>
        )}
      </AnimatePresence>
      {toast && (
        <div className="toast" role="status">
          {toast === "今日菜单已送达" && assets.success ? (
            <CharacterMoment scene="success" className="success-reference" />
          ) : (
            <Check size={18} />
          )}
          {toast}
          <button aria-label="关闭提示" onClick={() => setToast("")}>
            <X size={16} />
          </button>
        </div>
      )}
    </LocalThemeContext.Provider>
  );
}

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <main className="login">
      <img src="/table.svg" width="160" height="120" alt="餐具线稿" />
      <p className="eyebrow">YOUR PRIVATE TABLE</p>
      <h1>欢迎来到小厨房</h1>
      <p>使用你自愿建立的账号，打开这间私人厨房。</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!supabase || busy) return;
          setBusy(true);
          setError("");
          const { error } = await supabase.auth.signInWithPassword({
            email,
            password,
          });
          if (error) setError(message(error));
          setBusy(false);
        }}
      >
        <label className="field">
          邮箱
          <input
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="field">
          密码
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <button className="primary" disabled={busy}>
          {busy ? "正在登录…" : "进入厨房"}
        </button>
      </form>
      <small>账号由厨房主人在征得同意后建立。不开放自行提权。</small>
    </main>
  );
}
function OrderList({
  orders,
  admin,
  busy,
  transition,
}: {
  orders: Order[];
  admin: boolean;
  busy: boolean;
  transition: (id: string, status: Status) => Promise<void>;
}) {
  const assets = useContext(LocalThemeContext);
  return (
    <div className="order-list">
      {orders.map((order) => (
        <article key={order.id} className="order">
          {Object.keys(assets).length > 0 && (
            <CharacterMoment
              scene={
                order.status === "completed"
                  ? "completed"
                  : order.status === "accepted" || order.status === "preparing"
                    ? "preparing"
                    : "waiting"
              }
              className="order-character"
            />
          )}
          <header>
            <div>
              <span className="eyebrow">
                {new Date(order.created_at).toLocaleString("zh-CN", {
                  month: "long",
                  year: "numeric",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
              <h2>一份好好吃饭的菜单</h2>
            </div>
            <span className={`order-status ${order.status}`}>
              {statusLabels[order.status]}
            </span>
          </header>
          <ul>
            {order.order_items.map((item, i) => (
              <li key={item.id ?? i}>
                <span>
                  {item.name}
                  <small>{item.note}</small>
                </span>
                <b>× {item.quantity}</b>
              </li>
            ))}
          </ul>
          {order.note && <p className="order-note">给厨房的话：{order.note}</p>}
          <details>
            <summary>订单编号</summary>
            <code>{order.id}</code>
          </details>
          {(admin
            ? nextStatuses[order.status]
            : order.status === "pending"
              ? ["cancelled" as const]
              : []
          ).map((status) => (
            <button
              className={status === "cancelled" ? "text-button" : "primary"}
              key={status}
              disabled={busy}
              onClick={() => void transition(order.id, status)}
            >
              {status === "accepted" ? "接下这份菜单" : statusLabels[status]}
            </button>
          ))}
        </article>
      ))}
    </div>
  );
}

function Admin({
  categories,
  dishes,
  orders,
  refresh,
  onError,
  busy,
  transition,
}: {
  categories: Category[];
  dishes: Dish[];
  orders: Order[];
  refresh: () => Promise<void>;
  onError: (e: string) => void;
  busy: boolean;
  transition: (id: string, status: Status) => Promise<void>;
}) {
  const [tab, setTab] = useState("orders");
  const [edit, setEdit] = useState<Dish | null>(null);
  const [saving, setSaving] = useState(false);
  const [categoryName, setCategoryName] = useState("");
  const [categoryEdit, setCategoryEdit] = useState<Category | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [deleting, setDeleting] = useState<{
    kind: "dish" | "category";
    id: string;
    name: string;
  } | null>(null);
  async function saveDish() {
    if (!supabase || !edit || saving) return;
    if (!edit.name.trim() || !edit.category_id) {
      onError("请填写菜名并选择分类。");
      return;
    }
    setSaving(true);
    let uploaded = "";
    try {
      let image_path = edit.image_path;
      if (file) {
        if (
          !["image/jpeg", "image/png", "image/webp", "image/avif"].includes(
            file.type,
          ) ||
          file.size > 3 * 1024 * 1024
        )
          throw new Error("请上传 3MB 以内的 JPG、PNG、WebP 或 AVIF 图片。");
        const prepared = await prepareDishImage(file);
        const path = `${crypto.randomUUID()}.webp`;
        const result = await supabase.storage
          .from("dish-images")
          .upload(path, prepared, { contentType: "image/webp", upsert: false });
        if (result.error) throw result.error;
        image_path = path;
        uploaded = path;
      }
      const { id, ...values } = edit;
      const result = id
        ? await supabase
            .from("dishes")
            .update({ ...values, image_path })
            .eq("id", id)
        : await supabase.from("dishes").insert({ ...values, image_path });
      if (result.error) throw result.error;
      setEdit(null);
      setFile(null);
      await refresh();
    } catch (e) {
      if (uploaded)
        await supabase.storage.from("dish-images").remove([uploaded]);
      onError(message(e));
    } finally {
      setSaving(false);
    }
  }
  async function saveCategory() {
    if (!supabase || !categoryName.trim() || saving) return;
    setSaving(true);
    const result = categoryEdit
      ? await supabase
          .from("categories")
          .update({
            name: categoryName.trim(),
            position: categoryEdit.position,
          })
          .eq("id", categoryEdit.id)
      : await supabase
          .from("categories")
          .insert({ name: categoryName.trim(), position: categories.length });
    if (result.error) onError(message(result.error));
    else {
      setCategoryName("");
      setCategoryEdit(null);
      await refresh();
    }
    setSaving(false);
  }
  async function remove() {
    if (!supabase || !deleting || saving) return;
    setSaving(true);
    const result = await supabase
      .from(deleting.kind === "dish" ? "dishes" : "categories")
      .delete()
      .eq("id", deleting.id);
    if (result.error) onError(message(result.error));
    else {
      setDeleting(null);
      await refresh();
    }
    setSaving(false);
  }
  return (
    <section className="page-section admin">
      <p className="eyebrow">BEHIND THE LITTLE KITCHEN</p>
      <h1>厨房工作台</h1>
      <div className="categories">
        {[
          ["orders", "已提交订单"],
          ["dishes", "菜品"],
          ["categories", "分类"],
        ].map(([key, label]) => (
          <button
            key={key}
            aria-pressed={tab === key}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "orders" &&
        (orders.length ? (
          <OrderList
            orders={orders}
            admin
            busy={busy}
            transition={transition}
          />
        ) : (
          <div className="empty">
            <ChefHat />
            <p>还没有已提交的订单。</p>
          </div>
        ))}
      {tab === "dishes" && (
        <>
          <button
            className="primary"
            onClick={() => {
              setFile(null);
              setEdit({
                id: "",
                name: "",
                description: "",
                ingredients: "",
                image_path: "",
                category_id: categories[0]?.id ?? "",
                active: true,
                recommended: false,
                position: dishes.length,
              });
            }}
          >
            <Plus size={18} />
            添加菜品
          </button>
          <div className="admin-rows">
            {dishes.map((d) => (
              <div key={d.id}>
                <Image path={d.image_path} alt={d.name} />
                <div>
                  <b>{d.name}</b>
                  <small>
                    {d.recommended ? "今日推荐 · " : ""}
                    {d.active ? "供应中" : "已下架"}
                  </small>
                </div>
                <button
                  className="outline"
                  onClick={() => {
                    setFile(null);
                    setEdit(d);
                  }}
                >
                  编辑
                </button>
                <button
                  className="icon-button"
                  aria-label={`删除${d.name}`}
                  onClick={() =>
                    setDeleting({ kind: "dish", id: d.id, name: d.name })
                  }
                >
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </div>
        </>
      )}
      {tab === "categories" && (
        <>
          <form
            className="category-form"
            onSubmit={(e) => {
              e.preventDefault();
              void saveCategory();
            }}
          >
            <label className="field">
              {categoryEdit ? "编辑分类" : "新分类"}
              <input
                value={categoryName}
                maxLength={30}
                required
                onChange={(e) => setCategoryName(e.target.value)}
              />
            </label>
            {categoryEdit && (
              <label className="field">
                排序
                <input
                  type="number"
                  value={categoryEdit.position}
                  onChange={(e) =>
                    setCategoryEdit({
                      ...categoryEdit,
                      position: Number(e.target.value),
                    })
                  }
                />
              </label>
            )}
            <button className="primary" disabled={saving}>
              保存
            </button>
            {categoryEdit && (
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  setCategoryEdit(null);
                  setCategoryName("");
                }}
              >
                取消
              </button>
            )}
          </form>
          <div className="admin-rows">
            {categories.map((c) => (
              <div key={c.id}>
                <b>{c.name}</b>
                <span>排序 {c.position}</span>
                <button
                  className="outline"
                  onClick={() => {
                    setCategoryEdit(c);
                    setCategoryName(c.name);
                  }}
                >
                  编辑
                </button>
                <button
                  className="icon-button"
                  aria-label={`删除分类${c.name}`}
                  onClick={() =>
                    setDeleting({ kind: "category", id: c.id, name: c.name })
                  }
                >
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </div>
          <p className="muted">有关联菜品的分类不可删除，请先调整菜品分类。</p>
        </>
      )}
      <AnimatePresence>
        {edit && (
          <Sheet
            title={edit.id ? "编辑菜品" : "添加菜品"}
            close={() => {
              if (!saving) setEdit(null);
            }}
          >
            <form
              className="edit-form"
              onSubmit={(e) => {
                e.preventDefault();
                void saveDish();
              }}
            >
              <label className="field">
                菜名
                <input
                  required
                  maxLength={60}
                  value={edit.name}
                  onChange={(e) => setEdit({ ...edit, name: e.target.value })}
                />
              </label>
              <label className="field">
                简介
                <textarea
                  maxLength={300}
                  value={edit.description}
                  onChange={(e) =>
                    setEdit({ ...edit, description: e.target.value })
                  }
                />
              </label>
              <label className="field">
                食材
                <textarea
                  maxLength={500}
                  value={edit.ingredients}
                  onChange={(e) =>
                    setEdit({ ...edit, ingredients: e.target.value })
                  }
                />
              </label>
              <label className="field">
                分类
                <select
                  required
                  value={edit.category_id}
                  onChange={(e) =>
                    setEdit({ ...edit, category_id: e.target.value })
                  }
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                排序
                <input
                  type="number"
                  value={edit.position}
                  onChange={(e) =>
                    setEdit({ ...edit, position: Number(e.target.value) })
                  }
                />
              </label>
              <label className="field">
                菜品图片（拥有使用权，3MB 以内）
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
              </label>
              <label className="switch-row">
                今日推荐
                <input
                  type="checkbox"
                  checked={edit.recommended}
                  onChange={(e) =>
                    setEdit({ ...edit, recommended: e.target.checked })
                  }
                />
              </label>
              <label className="switch-row">
                供应中
                <input
                  type="checkbox"
                  checked={edit.active}
                  onChange={(e) =>
                    setEdit({ ...edit, active: e.target.checked })
                  }
                />
              </label>
              <button className="primary" disabled={saving}>
                {saving ? "保存中…" : "保存菜品"}
              </button>
            </form>
          </Sheet>
        )}
        {deleting && (
          <Sheet
            title={`删除${deleting.name}？`}
            close={() => setDeleting(null)}
          >
            <div className="confirm-body">
              <p>此操作不可撤销。已提交订单中的菜名快照将保留。</p>
              <button
                className="danger"
                disabled={saving}
                onClick={() => void remove()}
              >
                确认删除
              </button>
            </div>
          </Sheet>
        )}
      </AnimatePresence>
    </section>
  );
}
