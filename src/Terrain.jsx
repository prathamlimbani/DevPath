import React from "react";
function landscape() {
  const point = (u, v) => {
    let x = u + v * 38;
    const bump = (cx, cy, w, h) =>
      Math.exp(-(((x - cx) / w) ** 2 + ((v - cy) / h) ** 2));
    let z =
      151 * bump(420, 0.36, 78, 0.34) +
      85 * bump(285, 0.54, 82, 0.32) +
      85 * bump(633, 0.32, 105, 0.38) +
      43 * bump(522, 0.74, 70, 0.23) +
      36 * bump(125, 0.54, 86, 0.28);
    z +=
      (Math.sin(x * 0.044 + v * 9) * 6 +
        Math.cos(x * 0.083 - v * 8) * 3 +
        Math.sin(x * 0.19 + v * 7) * 1.4) *
      (z / 80 + 0.4);
    return x.toFixed(1) + "," + (166 + v * 147 - z).toFixed(1);
  };
  const rows = Array.from({ length: 57 }, (_, j) =>
    Array.from({ length: 128 }, (_, i) => point(i * 6 - 55, j / 56)),
  );
  return (
    <svg
      className="terrain"
      viewBox="0 0 680 300"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="line" x2="0" y2="1">
          <stop stopColor="#d2ff86" />
          <stop offset="1" stopColor="#648944" />
        </linearGradient>
        <radialGradient id="glow">
          <stop stopColor="#9dea42" stopOpacity=".24" />
          <stop offset="1" stopColor="#88ca41" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="420" cy="95" rx="255" ry="174" fill="url(#glow)" />
      {Array.from({ length: 130 }, (_, i) => (
        <circle
          key={i}
          cx={(i * 317.7) % 680}
          cy={(i * i * 1.74) % 235}
          fill="#ceff8f"
          opacity={0.15 + (i % 6) * 0.09}
          r={i % 7 === 1 ? 1.3 : 0.6}
        />
      ))}
      {rows.slice(1).map((r, i) => (
        <g
          key={i}
          stroke="#b5f86c"
          strokeWidth=".72"
          strokeOpacity={0.82 - i * 0.009}
        >
          <polygon
            fill="#152415"
            points={rows[i].join(" ") + " " + r.slice().reverse().join(" ")}
          />
          <path d={r.map((p, j) => "M" + rows[i][j] + "L" + p).join("")} />
        </g>
      ))}
      {[
        [420, 65],
        [277, 151],
        [582, 150],
      ].map(([x, y], i) => (
        <g key={x} transform={"translate(" + x + " " + y + ")"}>
          <path
            d={"M0 0V-" + (i ? 31 : 44)}
            stroke="#d1ff98"
            strokeDasharray="3 3"
          />
          <circle r="12" fill="#ccff82" opacity=".15" />
          <circle r="6" stroke="#daffa0" fill="#1f3518" />
          <circle r="3" fill="#d2ff83" />
        </g>
      ))}
      <path d="M420 22v18l24-9z" fill="#c1fa69" />
    </svg>
  );
}
export default React.memo(landscape);
