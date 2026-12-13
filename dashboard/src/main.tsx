import { useState, useMemo, useEffect, useRef, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  ChartNoAxesCombined,
  BrainCircuit,
  MapPinned,
  Search,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Github,
  MapPin,
  Layers,
  Plus,
  Minus,
  Scan,
  Maximize2,
  Minimize2,
  Flame,
  History,
  Info,
  X,
  Activity,
  Database,
  SlidersHorizontal,
  RotateCcw,
  Download,
  Check,
  BookOpen,
  ChartSpline,
  ChartColumn,
  TriangleAlert,
  RadioTower,
} from "lucide-react";
import { score, sum, type Data } from "./forest";
import "@fontsource-variable/plus-jakarta-sans";
import "./style.css";
const repo =
  "https://github.com/hadyannabil/mlops-kalimantan-hotspot-forecasting";
const fmt = (v: number) =>
  v.toLocaleString("id-ID", { maximumFractionDigits: 1 });
function date(iso: string, offset = 0, year = true) {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toLocaleDateString("id-ID", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: year ? "numeric" : undefined,
  });
}
const nav = [
  ["Ringkasan", LayoutDashboard],
  ["Peta wilayah", MapPinned],
  ["Simulasi model", BrainCircuit],
  ["Evaluasi & MLOps", ChartNoAxesCombined],
  ["Tentang proyek", BookOpen],
] as const;
const info =
  "Lonjakan berarti jumlah deteksi bertambah lebih dari 8 dibanding hari sebelumnya, setidaknya sekali dalam 3 hari ke depan.";
function App({ data }: { data: Data }) {
  const { regions, dates, forest } = data;
  const params = new URLSearchParams(location.search);
  const pages = ["ringkasan", "peta", "simulasi", "evaluasi", "tentang"];
  const startDay = dates.indexOf(params.get("tanggal") || "");
  const [day, D] = useState(startDay < 0 ? dates.length - 1 : startDay),
    [id, R] = useState(
      regions.findIndex((r) => r.name === params.get("wilayah")),
    ),
    [page, P] = useState(
      Math.max(0, pages.indexOf(params.get("halaman") || "")),
    ),
    [popup, U] = useState(""),
    [query, Q] = useState("");
  const [sort, S] = useState("count");
  const iso = dates[day],
    all = id === -1,
    loc = all ? "Kalimantan" : regions[id].name;
  useEffect(() => {
    const p = new URLSearchParams();
    if (page) p.set("halaman", pages[page]);
    if (!all) p.set("wilayah", loc);
    if (day !== dates.length - 1) p.set("tanggal", iso);
    history.replaceState(null, "", location.pathname + (p.size ? "?" + p : ""));
  }, [page, loc, iso]);
  const rows = useMemo(
    () =>
      regions.map((r, i) => {
        const s = score(
          forest,
          i,
          r.counts.slice(day, day + 8),
          iso,
          r.std[day],
        );
        return {
          ...r,
          i,
          s,
          pred: +(s > 0.5),
          truth: r.actual[day],
          count: r.counts[day + 7],
        };
      }),
    [day, data],
  );
  const top = [...rows].sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name),
  );
  const ordered = [...rows].sort((a, b) =>
    sort === "count"
      ? b.count - a.count
      : sort === "score"
        ? b.s - a.s
        : a.name.localeCompare(b.name),
  );
  const current = all ? rows : [rows[id]];
  const series = rows[0].counts
    .slice(0, day + 8)
    .map((_, t) => sum(current.map((r) => r.counts[t])));
  const count = series.at(-1)!,
    old = series.at(-2)!,
    delta = count - old;
  const preds = sum(current.map((r) => r.pred)),
    actual = sum(current.map((r) => r.truth));
  const focus = all ? top[0] : rows[id];
  function go(p: number) {
    P(p);
    U("");
    window.scrollTo(0, 0);
  }
  function pick(i: number) {
    R(i);
    U("");
    Q("");
    if (page > 2 || (page === 2 && i === -1)) go(0);
  }
  function toggle(v: string) {
    U(popup === v ? "" : v);
    Q("");
  }
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (!(e.target as Element).closest(".popwrap")) U("");
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") U("");
    };
    document.addEventListener("click", close);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", key);
    };
  }, []);
  const results = rows
    .filter((r) =>
      (r.name + " " + r.province)
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) => a.name.localeCompare(b.name));
  function exportDay() {
    const text = [
      "tanggal,wilayah,provinsi,hotspot,skor_spike,prediksi_spike,aktual_spike",
      ...ordered.map((r) =>
        [iso, r.name, r.province, r.count, r.s, r.pred, r.truth].join(","),
      ),
    ].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
    a.download = "BaraKal-" + iso + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  function places() {
    return (
      <div className="popover placeList">
        <button onClick={() => pick(-1)}>
          <MapPinned />
          Seluruh Kalimantan {all && <Check />}
        </button>
        {results.map((r) => (
          <button key={r.i} onClick={() => pick(r.i)}>
            <span>
              {r.name}
              <small>{r.province}</small>
            </span>
            {id === r.i ? <Check /> : <b>{fmt(r.count)}</b>}
          </button>
        ))}
        {!results.length && <p>Wilayah tidak ditemukan.</p>}
      </div>
    );
  }
  function regionPicker() {
    return (
      <div className="popwrap location">
        <button className="pill" onClick={() => toggle("locations")}>
          <MapPin />
          {loc}
          <ChevronDown />
        </button>
        {popup === "locations" && places()}
      </div>
    );
  }
  const header = (
    <header>
      <button
        className="brand"
        onClick={() => {
          pick(-1);
          go(0);
        }}
      >
        <img src="/logo.svg" alt="" />
        <span>
          BaraKal<small>Kalimantan Hotspot Forecasting</small>
        </span>
      </button>
      <div className="popwrap search">
        <Search />
        <input
          placeholder="Cari kabupaten atau kota"
          aria-label="Cari kabupaten atau kota"
          value={query}
          onChange={(e) => {
            Q(e.target.value);
            U("search");
          }}
          onFocus={() => U("search")}
          onClick={() => U("search")}
          onKeyDown={(e) => {
            if (e.key === "Enter" && results.length) pick(results[0].i);
          }}
        />
        {popup === "search" && places()}
      </div>
      <div className="popwrap calendar">
        <button className="datebtn" onClick={() => toggle("calendar")}>
          <CalendarDays />
          {date(iso)}
          <ChevronDown />
        </button>
        {popup === "calendar" && (
          <Calendar
            {...{ day, dates }}
            change={(i) => {
              D(i);
              U("");
            }}
          />
        )}
      </div>
      <a
        className="round gh"
        href={repo}
        target="_blank"
        rel="noreferrer"
        title="Buka GitHub"
        aria-label="Buka GitHub"
      >
        <Github />
      </a>
    </header>
  );
  const map = (
    <Geo
      {...{ data, rows, id, pick }}
      full={page === 1}
      expand={() => go(page === 1 ? 0 : 1)}
      key={page}
    />
  );
  const period = date(iso, 1, false) + " – " + date(iso, 3);
  return (
    <div className="shell">
      <aside>
        <button
          className="logo"
          aria-label="BaraKal"
          onClick={() => {
            pick(-1);
            go(0);
          }}
        >
          <img alt="" src="/logo.svg" />
        </button>
        <nav>
          {nav.map(([label, Icon], i) => (
            <button
              key={label}
              aria-label={label}
              data-hint={label}
              aria-current={i === page ? "page" : undefined}
              className={i === page ? "active" : ""}
              onClick={() => {
                if (i === 2) R(focus.i);
                go(i);
              }}
            >
              <Icon />
              <span>
                {["Beranda", "Peta", "Simulasi", "Evaluasi", "Tentang"][i]}
              </span>
            </button>
          ))}
        </nav>
        <button
          className="asideEnd"
          aria-label="Unduh data harian CSV"
          data-hint="Unduh CSV"
          onClick={exportDay}
        >
          <Download />
        </button>
      </aside>
      <main>
        {header}
        {page === 0 ? (
          <div className="dash">
            <div className="upper">
              <section className="hero">
                {regionPicker()}
                <div className="heroText">
                  <h1>Hotspot terdeteksi</h1>
                  <strong>{fmt(count)}</strong>
                  <p>
                    <span className={delta > 0 ? "increase" : ""}>
                      {delta > 0 ? "+" : ""}
                      {old ? fmt((delta / old) * 100) + "%" : fmt(delta)}
                    </span>{" "}
                    dari hari sebelumnya
                  </p>
                </div>
                <div className="heroBottom">
                  <button onClick={() => go(1)}>
                    <span>
                      <MapPinned />
                      {all ? "Wilayah aktif" : "Provinsi"}
                    </span>
                    <b>
                      {all
                        ? rows.filter((r) => r.count > 0).length + " / 56"
                        : rows[id].province}
                    </b>
                  </button>
                  <button onClick={() => go(1)}>
                    <span>
                      <Activity />
                      Prediksi lonjakan
                    </span>
                    <b>{all ? preds + " wilayah" : preds ? "Ya" : "Tidak"}</b>
                  </button>
                </div>
              </section>
              {map}
            </div>
            <div className="lower">
              <section className="rank">
                <div className="sectionHeading">
                  <h2>Hotspot tertinggi</h2>
                  <button className="textbtn" onClick={() => go(1)}>
                    Lihat semua
                  </button>
                </div>
                {top.slice(0, 3).map((r) => (
                  <button
                    key={r.i}
                    onClick={() => pick(r.i)}
                    className={"rankRow " + (id === r.i ? "chosen" : "")}
                  >
                    <i>
                      <Flame />
                    </i>
                    <span>
                      {r.name}
                      <small>{r.province}</small>
                    </span>
                    <b>{fmt(r.count)}</b>
                  </button>
                ))}
                <button className="dark" onClick={() => go(3)}>
                  <span>
                    Random Forest v1
                    <small>
                      AP validasi <b>0,6188</b>
                    </small>
                  </span>
                  <Activity />
                </button>
              </section>
              <Trend series={series} iso={iso} loc={loc} />
              <section className="lime">
                <div>
                  <div className="eyebrow">
                    <BrainCircuit />
                    Simulasi model
                  </div>
                  <h2>
                    Prediksi lonjakan
                    <br />3 hari ke depan
                  </h2>
                  <p>{period}</p>
                </div>
                <img src="/satellite.svg" alt="" />
                <button
                  onClick={() => {
                    R(focus.i);
                    go(2);
                  }}
                >
                  Coba model
                </button>
              </section>
            </div>
          </div>
        ) : page === 1 ? (
          <section className="detail">
            <div className="sectionHeading">
              <h1>Peta wilayah</h1>
              <button className="soft" onClick={exportDay}>
                <Download />
                Unduh CSV
              </button>
            </div>
            <div className="mapPage">
              {map}
              <section className="selected">
                {regionPicker()}
                <p>Hotspot terdeteksi</p>
                <strong>{fmt(count)}</strong>
                <p>Periode prediksi · {period}</p>
                <div className="compare">
                  <span>
                    Prediksi
                    <b>
                      {all ? preds + " wilayah" : preds ? "Lonjakan" : "Tidak"}
                    </b>
                  </span>
                  <span>
                    Aktual
                    <b>
                      {all
                        ? actual + " wilayah"
                        : actual
                          ? "Lonjakan"
                          : "Tidak"}
                    </b>
                  </span>
                </div>
                <p>
                  {all
                    ? info
                    : "Skor model " + fmt(focus.s * 100) + "% · Ambang 50%"}
                </p>
                <button
                  className="primary"
                  onClick={() => {
                    R(focus.i);
                    go(2);
                  }}
                >
                  Coba simulasi
                </button>
              </section>
            </div>
            <div className="sectionHeading tableTitle">
              <h2>Semua wilayah</h2>
              <select
                aria-label="Urutkan wilayah"
                value={sort}
                onChange={(e) => S(e.target.value)}
              >
                <option value="count">Hotspot terbanyak</option>
                <option value="score">Skor tertinggi</option>
                <option value="name">Nama A–Z</option>
              </select>
            </div>
            <div className="tableWrap">
              <table>
                <thead>
                  <tr>
                    <th>Kabupaten / kota</th>
                    <th>Hotspot</th>
                    <th>Skor model</th>
                    <th>Prediksi</th>
                    <th>Aktual</th>
                  </tr>
                </thead>
                <tbody>
                  {ordered.map((r) => (
                    <tr key={r.i} className={r.i === id ? "chosen" : ""}>
                      <td>
                        <button
                          onClick={() => {
                            pick(r.i);
                            window.scrollTo(0, 0);
                          }}
                        >
                          {r.name}
                        </button>
                      </td>
                      <td>{fmt(r.count)}</td>
                      <td>{fmt(r.s * 100)}%</td>
                      {[r.pred, r.truth].map((x, j) => (
                        <td key={j}>{x ? "Lonjakan" : "Tidak"}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : page === 2 ? (
          <Simulator
            key={iso + focus.name}
            {...{ data, day, iso, period }}
            index={focus.i}
            pick={pick}
          />
        ) : (
          <About evalMode={page === 3} go={go} />
        )}
        <footer>
          <span>
            <History />
            Data historis · NASA FIRMS VIIRS NOAA-20
          </span>
          <button onClick={() => go(4)}>
            <Info />
            Demo riset, bukan peringatan dini
          </button>
        </footer>
      </main>
    </div>
  );
}
function Calendar({
  day,
  dates,
  change,
}: {
  day: number;
  dates: string[];
  change: (d: number) => void;
}) {
  const [m, M] = useState(dates[day].slice(0, 7)),
    first = dates.findIndex((x) => x.startsWith(m));
  return (
    <div className="popover cal">
      <div className="sectionHeading">
        <button
          aria-label="Bulan sebelumnya"
          disabled={!first}
          onClick={() => M("2026-08")}
        >
          <ChevronLeft />
        </button>
        <b>{first ? "September" : "Agustus"} 2026</b>
        <button
          aria-label="Bulan berikutnya"
          disabled={!!first}
          onClick={() => M("2026-09")}
        >
          <ChevronRight />
        </button>
      </div>
      <div className="grid">
        {"Sen Sel Rab Kam Jum Sab Min".split(" ").map((s) => (
          <small key={s}>{s}</small>
        ))}
        {Array.from(
          { length: (new Date(dates[first]).getUTCDay() + 6) % 7 },
          (_, i) => (
            <span key={i} />
          ),
        )}
        {dates.map(
          (d, i) =>
            d.startsWith(m) && (
              <button
                className={day === i ? "active" : ""}
                onClick={() => change(i)}
                key={d}
              >
                {+d.slice(-2)}
              </button>
            ),
        )}
      </div>
      <small>Data uji · 1 Agu – 27 Sep 2026</small>
    </div>
  );
}
type Row = Data["regions"][number] & {
  i: number;
  s: number;
  pred: number;
  truth: number;
  count: number;
};
function Geo({
  data,
  rows,
  id,
  pick,
  full,
  expand,
}: {
  data: Data;
  rows: Row[];
  id: number;
  pick: (i: number) => void;
  full: boolean;
  expand: () => void;
}) {
  const [zoom, Z] = useState(1),
    [pan, A] = useState([0, 0]),
    [hover, H] = useState(-1),
    [layer, L] = useState(false);
  const drag = useRef<number[]>([]),
    moved = useRef(false);
  const container = useRef<HTMLElement>(null);
  const [fit, setFit] = useState(0.9);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width: w, height: h } = entry.contentRect;
      const scale = Math.max(w / 600, h / 350);
      if (scale) setFit(Math.min(h / 378, w / 485) / scale);
    });
    observer.observe(container.current!);
    return () => observer.disconnect();
  }, []);
  const target = hover >= 0 ? hover : id,
    selected = rows[target];
  const point = data.areas[target];
  const title = layer ? "Prediksi lonjakan" : "Sebaran hotspot";
  function reset() {
    Z(1);
    A([0, 0]);
  }
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <section
      ref={container}
      className={"map " + (full ? "full" : "")}
      onMouseLeave={() => H(-1)}
    >
      <svg
        className="atlas"
        viewBox="0 0 600 350"
        preserveAspectRatio="xMidYMid slice"
        role="img"
        aria-label={title + " di Kalimantan"}
        style={{
          touchAction: zoom > 1 ? "none" : "pan-y",
          cursor: zoom > 1 ? "grab" : "default",
        }}
        onPointerDown={(e) => {
          moved.current = false;
          drag.current = [e.clientX, e.clientY, ...pan];
        }}
        onPointerMove={(e) => {
          if (!drag.current.length || zoom === 1 || !e.buttons) return;
          const [x, y, px, py] = drag.current,
            dx = e.clientX - x,
            dy = e.clientY - y;
          if (Math.abs(dx) + Math.abs(dy) > 4) {
            moved.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            H(-1);
            const scale = Math.min(
              600 / e.currentTarget.clientWidth,
              350 / e.currentTarget.clientHeight,
            );
            A([
              Math.max(
                -235 * (zoom - 1),
                Math.min(235 * (zoom - 1), px + dx * scale),
              ),
              Math.max(
                -170 * (zoom - 1),
                Math.min(170 * (zoom - 1), py + dy * scale),
              ),
            ]);
          }
        }}
        onPointerUp={() => (drag.current = [])}
        onPointerCancel={() => (drag.current = [])}
      >
        <g
          transform={
            "translate(" +
            (300 + pan[0]) +
            " " +
            (175 + pan[1]) +
            ") scale(" +
            zoom * fit +
            ") translate(-309 -170)"
          }
        >
          <path
            fill="#c4dedb"
            stroke="#e5f4f1"
            strokeWidth=".6"
            d={data.coast}
          />
          <text x="250" y="74" fontSize="11" letterSpacing="2.3" fill="#567a80">
            MALAYSIA
          </text>
          <text x="82" y="307" fontSize="12" fill="#6693ae" fontStyle="italic">
            Laut Jawa
          </text>
          {data.areas.map(([d], i) => (
            <path
              key={i}
              d={d}
              fill={
                target === i
                  ? "#ffd17d"
                  : layer
                    ? rows[i].pred
                      ? "#ffa253"
                      : "#5eb6b3"
                    : ["#48afa5", "#45acac", "#55b9ac", "#439da5", "#4eb3b2"][
                        [
                          "Barat",
                          "Tengah",
                          "Selatan",
                          "Timur",
                          "Utara",
                        ].indexOf(rows[i].province.split(" ")[1])
                      ]
              }
              stroke="#effbf6"
              strokeWidth=".65"
              onPointerEnter={() => !drag.current.length && H(i)}
              onPointerLeave={() => H(-1)}
              onClick={() => !moved.current && pick(i)}
              style={{ cursor: "pointer" }}
            />
          ))}
          {!layer &&
            [...rows]
              .sort((a, b) => b.count - a.count)
              .map((r) => {
                const [, x, y] = data.areas[r.i],
                  rad = (2.4 + 6 * Math.sqrt(r.count / max)) / Math.sqrt(zoom);
                return (
                  (r.count > 0 || target === r.i) && (
                    <g
                      key={r.i}
                      transform={"translate(" + x + " " + y + ")"}
                      onPointerEnter={() => H(r.i)}
                      onPointerLeave={() => H(-1)}
                      onClick={() => !moved.current && pick(r.i)}
                      style={{ cursor: "pointer" }}
                    >
                      <circle r={rad * 1.85} fill="#ff722b" opacity=".24" />
                      <circle
                        r={rad}
                        fill={r.count ? "#ff7329" : "#223546"}
                        stroke="white"
                        strokeWidth={1.25 / zoom}
                      />
                    </g>
                  )
                );
              })}
          {point && (
            <circle
              cx={point[1]}
              cy={point[2]}
              r={11 / zoom}
              fill="none"
              stroke="#172e3c"
              strokeWidth={2 / zoom}
              pointerEvents="none"
            />
          )}
        </g>
      </svg>
      <div className="mapTitle">{title}</div>
      <button
        className="expand"
        title={full ? "Ke ringkasan" : "Perbesar peta"}
        aria-label={full ? "Ke ringkasan" : "Perbesar peta"}
        onClick={expand}
      >
        {full ? <Minimize2 /> : <Maximize2 />}
      </button>
      <div className="tools">
        <div>
          <button
            aria-label="Perbesar skala"
            disabled={zoom >= 4}
            onClick={() => Z(zoom + 0.5)}
          >
            <Plus />
          </button>
          <button
            aria-label="Perkecil skala"
            disabled={zoom <= 1}
            onClick={() => {
              if (zoom <= 1.5) reset();
              else {
                Z(zoom - 0.5);
                A(pan.map((v) => (v * (zoom - 1.5)) / (zoom - 1)));
              }
            }}
          >
            <Minus />
          </button>
        </div>
        <button
          title="Atur ulang peta"
          aria-label="Atur ulang peta"
          onClick={reset}
        >
          <Scan />
        </button>
        <button
          className={layer ? "on" : ""}
          aria-pressed={layer}
          aria-label="Ganti lapisan peta"
          title="Ganti lapisan peta"
          onClick={() => L(!layer)}
        >
          <Layers />
        </button>
      </div>
      {selected ? (
        <div className="mapTip">
          <div>
            <b>{selected.name}</b>
            <small>
              {fmt(selected.count)} hotspot ·{" "}
              {selected.pred ? "Prediksi lonjakan" : "Tanpa lonjakan"}
            </small>
          </div>
          {id >= 0 && (
            <button
              aria-label="Semua wilayah"
              onClick={() => {
                pick(-1);
                H(-1);
              }}
            >
              <X />
            </button>
          )}
        </div>
      ) : (
        <button className="legend" onClick={() => L(!layer)}>
          {layer ? (
            <>
              <i />
              Lonjakan
              <i />
              Tidak
            </>
          ) : (
            <>
              <i />
              Jumlah hotspot
            </>
          )}
        </button>
      )}
    </section>
  );
}
function Trend({
  series,
  iso,
  loc,
}: {
  series: number[];
  iso: string;
  loc: string;
}) {
  const [bars, B] = useState(false),
    [span, T] = useState(7),
    [h, H] = useState(-1);
  const n = Math.min(span, series.length),
    ys = series.slice(-n);
  const mx = Math.max(...ys, 1),
    base = 10 ** Math.floor(Math.log10(mx)),
    step = (Math.ceil((mx / base) * 2.5) * base) / 10;
  const x = (i: number) => 5 + (i * 90) / (n - 1),
    y = (v: number) => 100 - (v / (4 * step)) * 100;
  const pt = (i: number) => x(i) + " " + y(ys[i]);
  const line = ys
    .map((v, i) =>
      i === 0
        ? "M" + pt(0)
        : "C" +
          (x(i) + x(i - 1)) / 2 +
          " " +
          y(ys[i - 1]) +
          " " +
          (x(i) + x(i - 1)) / 2 +
          " " +
          y(v) +
          " " +
          pt(i),
    )
    .join(" ");
  const chosen = h >= 0 && h < n ? h : ys.indexOf(Math.max(...ys));
  return (
    <section className="trend">
      <div className="sectionHeading">
        <h2>Tren hotspot</h2>
        <div className="switch">
          <button
            aria-label="Grafik garis"
            className={!bars ? "on" : ""}
            onClick={() => B(false)}
          >
            <ChartSpline />
          </button>
          <button
            aria-label="Grafik batang"
            className={bars ? "on" : ""}
            onClick={() => B(true)}
          >
            <ChartColumn />
          </button>
        </div>
      </div>
      <div className="trendSub">
        <span>{loc}</span>
        <select
          value={n}
          onChange={(e) => {
            T(+e.target.value);
            H(-1);
          }}
          aria-label="Periode tren"
        >
          {[7, 14, 30]
            .filter((t) => t <= series.length)
            .map((t) => (
              <option key={t} value={t}>
                {t} hari
              </option>
            ))}
          {![7, 14, 30].includes(n) && <option value={n}>{n} hari</option>}
        </select>
      </div>
      <div className="plot" onMouseLeave={() => H(-1)}>
        {[4, 3, 2, 1, 0].map((v, i) => (
          <div className="gridLine" key={v} style={{ top: i * 25 + "%" }}>
            <small>{fmt(v * step)}</small>
          </div>
        ))}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="area" x2="0" y2="1">
              <stop stopColor="#ff9846" stopOpacity=".46" />
              <stop offset="1" stopColor="#ffe4be" stopOpacity=".08" />
            </linearGradient>
          </defs>
          {bars ? (
            ys.map((v, i) => (
              <rect
                key={i}
                x={x(i) - 25 / n}
                y={y(v)}
                width={50 / n}
                height={100 - y(v)}
                rx=".8"
                fill={chosen === i ? "#f8782b" : "#ffc38f"}
              />
            ))
          ) : (
            <>
              <path d={line + " L95 100 H5 Z"} fill="url(#area)" />
              <path
                d={line}
                stroke="#ff812d"
                fill="none"
                strokeWidth="3"
                vectorEffect="non-scaling-stroke"
                strokeLinecap="round"
              />
            </>
          )}
        </svg>
        {ys.map((v, i) => (
          <button
            key={i}
            className={"datum " + (chosen === i ? "point" : "")}
            style={{ left: x(i) + "%", width: 90 / (n - 1) + "%" }}
            aria-label={date(iso, i - n + 1) + ", " + v + " hotspot"}
            onFocus={() => H(i)}
            onMouseEnter={() => H(i)}
            onClick={() => H(i)}
          >
            <i style={{ top: y(v) + "%" }} />
            {(i === n - 1 ||
              (i % (n === 7 ? 1 : Math.ceil(n / 6)) === 0 &&
                i < n - Math.ceil(n / 8))) && (
              <small>{date(iso, i - n + 1, false).split(" ")[0]}</small>
            )}
          </button>
        ))}
        <div
          className="pointText"
          style={{
            left: "clamp(33px," + x(chosen) + "%,100% - 33px)",
            top: y(ys[chosen]) + "%",
          }}
        >
          {h >= 0 ? date(iso, chosen - n + 1, false) + " · " : ""}
          {fmt(ys[chosen])}
        </div>
      </div>
      <div className="range">
        {date(iso, 1 - n, false)} – {date(iso)}
      </div>
    </section>
  );
}
function Simulator({
  data,
  index,
  day,
  iso,
  period,
  pick,
}: {
  data: Data;
  index: number;
  day: number;
  iso: string;
  period: string;
  pick: (i: number) => void;
}) {
  const region = data.regions[index],
    hist = region.counts.slice(day, day + 8);
  const [vals, V] = useState(hist.map(String));
  const nums = vals.map(Number),
    valid = vals.every((x) => /^\d{1,5}$/.test(x));
  const changed = valid && nums.some((v, i) => v !== hist[i]);
  const result = valid
    ? score(
        data.forest,
        index,
        nums,
        iso,
        changed ? undefined : region.std[day],
      )
    : 0;
  return (
    <section className="detail">
      <h1>Simulasi lonjakan hotspot</h1>
      <p>
        Ubah jumlah deteksi selama delapan hari untuk melihat respons Random
        Forest v1. Model menghitung ulang skor langsung di browser.
      </p>
      <div className="simGrid">
        <section className="panel">
          <label className="regionSelect">
            Kabupaten atau kota
            <select value={index} onChange={(e) => pick(+e.target.value)}>
              {data.regions
                .map((r, i) => ({ i, name: r.name }))
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((r) => (
                  <option key={r.i} value={r.i}>
                    {r.name}
                  </option>
                ))}
            </select>
          </label>
          <div className="sectionHeading">
            <h2>Riwayat deteksi</h2>
            <button className="soft" onClick={() => V(hist.map(String))}>
              <RotateCcw />
              Data asli
            </button>
          </div>
          <div className="formGrid">
            {vals.map((v, i) => (
              <label key={i}>
                {date(iso, i - 7, false)}
                <input
                  type="number"
                  min="0"
                  max="99999"
                  step="1"
                  value={v}
                  onChange={(e) =>
                    V(vals.map((x, j) => (i === j ? e.target.value : x)))
                  }
                />
              </label>
            ))}
          </div>
          <div className="presets">
            <button onClick={() => V(Array(8).fill("0"))}>Tanpa deteksi</button>
            <button
              onClick={() => V(["1", "2", "1", "4", "8", "17", "32", "52"])}
            >
              Aktivitas meningkat
            </button>
          </div>
          {!valid && (
            <p role="alert">
              Isi semua hari dengan bilangan bulat 0 sampai 99.999.
            </p>
          )}
        </section>
        <section className="result" aria-live="polite">
          <div className="eyebrow">
            <SlidersHorizontal />
            {changed || !valid ? "Skenario simulasi" : "Data historis"}
          </div>
          <h2>{region.name}</h2>
          <p>{period}</p>
          {valid && (
            <>
              <strong>{fmt(result * 100)}%</strong>
              <div className="meter">
                <i style={{ width: result * 100 + "%" }} />
              </div>
              <p>Skor model · Ambang 50%</p>
              <h2>
                {result > 0.5
                  ? "Diprediksi melonjak"
                  : "Tidak diprediksi melonjak"}
              </h2>
              <p>
                {changed
                  ? "Skenario ini memakai input buatan."
                  : "Hasil aktual · " +
                    (region.actual[day]
                      ? "Terjadi lonjakan"
                      : "Tidak terjadi lonjakan")}
              </p>
            </>
          )}
        </section>
      </div>
      <div className="note">
        <Info />
        <span>
          {info} Skor menunjukkan hasil klasifikasi model, bukan peluang
          terjadinya kebakaran. Model sering memberi peringatan keliru pada data
          uji.
        </span>
      </div>
    </section>
  );
}
function About({
  evalMode,
  go,
}: {
  evalMode: boolean;
  go: (v: number) => void;
}) {
  return evalMode ? (
    <section className="detail">
      <h1>Evaluasi & MLOps</h1>
      <p>
        Random Forest v1 mendeteksi 1.791 dari 1.806 lonjakan pada data uji.
        Namun, 1.053 dari 2.844 prediksi positif adalah alarm palsu.
      </p>
      <div className="metrics">
        {[
          ["0,6188", "AP validasi"],
          ["99,17%", "Recall uji"],
          ["62,97%", "Presisi uji"],
          ["3.248", "Observasi uji"],
        ].map(([v, label]) => (
          <div key={label}>
            <strong>{v}</strong>
            {label}
          </div>
        ))}
      </div>
      <div className="simGrid">
        <section className="panel">
          <h2>Seleksi model</h2>
          <p>
            Average Precision (AP) mengukur kualitas pemeringkatan skor. Dari
            dua versi yang terdaftar di MLflow, v1 memiliki AP validasi lebih
            tinggi.
          </p>
          {["v1 · 100 pohon", "v2 · 200 pohon"].map((s, i) => (
            <div className="bar" key={s}>
              <div className="sectionHeading">
                {s}
                <b>{["0,6188", "0,5763"][i]}</b>
              </div>
              <div className="meter">
                <i style={{ width: ["61.88%", "57.63%"][i] }} />
              </div>
            </div>
          ))}
        </section>
        <section className="panel">
          <h2>Hasil uji per wilayah dan hari</h2>
          <table>
            <thead>
              <tr>
                <th>Aktual</th>
                <th>Prediksi ya</th>
                <th>Prediksi tidak</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Lonjakan</td>
                <td>1.791</td>
                <td>15</td>
              </tr>
              <tr>
                <td>Tidak</td>
                <td>1.053</td>
                <td>389</td>
              </tr>
            </tbody>
          </table>
          <p>
            Proporsi lonjakan meningkat dari 17,98% pada validasi menjadi 55,60%
            pada pengujian. Kinerja dapat berubah seiring distribusi data.
          </p>
        </section>
      </div>
      <h2 className="subhead">Alur MLOps di repositori</h2>
      <div className="cards">
        {[
          [
            Database,
            "Data dan pelatihan",
            "DVC melacak versi data. Model dilatih dengan 30.016 observasi lalu divalidasi pada 1.568 observasi. Ada jeda tiga hari antarperiode.",
            "src/train.py",
          ],
          [
            RadioTower,
            "Penyajian model",
            "GitHub Actions menguji dan melatih kandidat. Docker Compose menjalankan tiga replika MLflow Serving dengan NGINX sebagai penyeimbang beban.",
            "docker-compose.yaml",
          ],
          [
            Activity,
            "Pemantauan",
            "Prometheus dan Grafana memantau latensi, beban, dan error. PSI mengukur perubahan distribusi jumlah hotspot, selisih harian, dan rata-rata tujuh hari.",
            "deployment/monitoring",
          ],
        ].map(([Icon, title, body, url]: any) => (
          <article key={title}>
            <Icon />
            <h3>{title}</h3>
            <p>{body}</p>
            <a
              href={
                repo +
                (url.startsWith("deployment") ? "/tree/main/" : "/blob/main/") +
                url
              }
              target="_blank"
              rel="noreferrer"
            >
              Lihat implementasi
            </a>
          </article>
        ))}
      </div>
      <div className="note">
        <Info />
        Demo ini menjalankan 100 pohon keputusan di browser. Layanan Docker dan
        pemantauan di atas dijalankan terpisah dalam proyek MLOps.
      </div>
    </section>
  ) : (
    <section className="detail about">
      <h1>Tentang BaraKal</h1>
      <p>
        BaraKal memvisualisasikan proyek Kalimantan Hotspot Forecasting karya
        Hadyan Nabil Sri Kaloko. Model memprediksi lonjakan deteksi panas di 56
        kabupaten dan kota pada lima provinsi Kalimantan.
      </p>
      <div className="simGrid">
        <section className="panel">
          <h2>Cara membaca dashboard</h2>
          <p>
            Setiap hotspot adalah deteksi anomali panas oleh satelit. Satu
            kebakaran dapat memicu banyak deteksi. Wilayah aktif memiliki
            setidaknya satu deteksi pada tanggal yang dipilih.
          </p>
          <p>
            {info} Contohnya, kenaikan dari 4 menjadi 13 deteksi memenuhi
            kriteria.
          </p>
          <p>
            Pilih wilayah atau tanggal, lalu bandingkan prediksi dengan label
            aktual di peta. Tanggal tersedia dari 1 Agustus sampai 27 September
            2026.
          </p>
          <button className="primary" onClick={() => go(1)}>
            Buka peta
          </button>
        </section>
        <section className="panel">
          <h2>Data dan atribusi</h2>
          <p>
            Deteksi diperoleh dari{" "}
            <a
              href="https://firms.modaps.eosdis.nasa.gov/"
              target="_blank"
              rel="noreferrer"
            >
              NASA FIRMS
            </a>{" "}
            menggunakan VIIRS NOAA-20. Lingkaran menunjukkan jumlah deteksi per
            wilayah dan ditempatkan di bagian dalam poligon. Posisinya tidak
            mewakili lokasi api.
          </p>
          <p>
            Batas wilayah disederhanakan dari{" "}
            <a
              href="https://www.geoboundaries.org/"
              target="_blank"
              rel="noreferrer"
            >
              geoBoundaries gbOpen
            </a>
            , IDN ADM2 (2020), BPS, World Food Programme dan OCHA ROAP,{" "}
            <a
              href="https://creativecommons.org/licenses/by/3.0/igo/"
              target="_blank"
              rel="noreferrer"
            >
              CC BY 3.0 IGO
            </a>
            . Peta dasar dari Natural Earth.
          </p>
          <a className="soft" href={repo} target="_blank" rel="noreferrer">
            <Github />
            Repositori GitHub
          </a>
        </section>
      </div>
      <div className="note">
        <TriangleAlert />
        Data ini bersifat historis. Gunakan informasi resmi untuk keputusan
        terkait keselamatan atau penanganan kebakaran.
      </div>
    </section>
  );
}
const root = createRoot(document.getElementById("root")!);
root.render(<div className="loading">Memuat BaraKal…</div>);
Promise.all(
  ["days", "forest", "map"].map(async (key) => {
    const r = await fetch("/" + key + ".json");
    if (!r.ok) throw Error();
    return r.json();
  }),
)
  .then(([days, forest, map]) =>
    root.render(
      <StrictMode>
        <App data={{ ...days, ...map, forest }} />
      </StrictMode>,
    ),
  )
  .catch(() =>
    root.render(
      <div className="loading">
        Data belum termuat.{" "}
        <button onClick={() => location.reload()}>Coba lagi</button>
      </div>,
    ),
  );
