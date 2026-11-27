import fs from "node:fs";
fs.mkdirSync("public/food", { recursive: true });
const stroke =
  'stroke="#665b46" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"';
const bowl = (inside) =>
  `<ellipse cx="320" cy="354" rx="192" ry="39" fill="#70664d" opacity=".08"/><ellipse cx="320" cy="241" rx="184" ry="142" fill="#e3dcca"/><ellipse cx="320" cy="229" rx="184" ry="140" fill="#fefbf2" stroke="#d6cebb" stroke-width="3"/><ellipse cx="320" cy="228" rx="152" ry="109" fill="#ece4d3"/>${inside}`;
const leaf = (x, y, r = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-18 0Q0-24 20-4Q11 20-18 0" fill="#7d936d"/><path d="M-14 0L13-2" stroke="#b9c5a4" stroke-width="2"/></g>`;
const food = {
  tomato: bowl(
    `<ellipse cx="320" cy="233" rx="145" ry="102" fill="#e4b964"/>${[
      [240, 200, 12],
      [340, 180, -30],
      [390, 250, 20],
      [280, 285, -10],
      [220, 250, 40],
    ]
      .map(
        ([x, y, r]) =>
          `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-45-15Q-10-50 35-12L42 22Q2 39-40 15Z" fill="#cb6550"/><path d="M-31-7Q-2-24 24-7L24 12Q0 21-25 9Z" fill="#e9986c"/><path d="M-20-1L-9 4M0-8L5 4M16-2L11 9" stroke="#f5d19c" stroke-width="3"/></g>`,
      )
      .join("")}${[
      [280, 210],
      [350, 275],
      [380, 220],
      [270, 165],
    ]
      .map(
        ([x, y]) =>
          `<path d="M${x - 30} ${y}q10-25 32-10q28 2 17 20q-27 17-49-10" fill="#f4d77e"/>`,
      )
      .join(
        "",
      )}${leaf(300, 180, 25)}${leaf(367, 250, -40)}${leaf(245, 270, 20)}`,
  ),
  chicken: bowl(
    `<ellipse cx="320" cy="233" rx="146" ry="102" fill="#b48c59"/>${[
      [245, 220],
      [315, 175],
      [385, 215],
      [345, 280],
      [250, 280],
    ]
      .map(
        ([x, y]) =>
          `<path d="M${x - 25} ${y - 20}q30-20 53 4l-5 34q-30 20-57-3Z" fill="#bd8b51" stroke="#a57643" stroke-width="3"/><path d="M${x - 14} ${y - 10}l24 9" stroke="#e2b981" stroke-width="4"/>`,
      )
      .join("")}${[
      [280, 195],
      [375, 265],
      [220, 250],
    ]
      .map(
        ([x, y]) =>
          `<ellipse cx="${x}" cy="${y}" rx="26" ry="20" fill="#6e5b41"/><path d="M${x - 10} ${y - 8}l20 16m-18 2l16-18" stroke="#c5b193" stroke-width="3"/>`,
      )
      .join("")}${leaf(320, 230)}${leaf(400, 235, 45)}`,
  ),
  porridge: bowl(
    `<ellipse cx="320" cy="233" rx="148" ry="105" fill="#e4ba5d"/>${Array.from(
      { length: 35 },
      (_, i) => {
        const a = i * 2.4,
          r = 20 + Math.sqrt(i) * 18;
        return `<ellipse cx="${320 + Math.cos(a) * r}" cy="${230 + Math.sin(a) * r * 0.65}" rx="3" ry="2" fill="#f7df96"/>`;
      },
    ).join("")}${[
      [260, 210],
      [330, 180],
      [380, 240],
      [310, 280],
    ]
      .map(
        ([x, y]) =>
          `<path d="M${x - 23} ${y - 12}l35-8 15 22-35 12Z" fill="#d99b4e" stroke="#ecc678" stroke-width="3"/>`,
      )
      .join("")}${leaf(325, 230, 30)}`,
  ),
  soup: bowl(
    `<ellipse cx="320" cy="233" rx="149" ry="104" fill="#e0c99a" opacity=".8"/>${[
      [250, 215, -20],
      [370, 250, 25],
    ]
      .map(
        ([x, y, r]) =>
          `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-32" y="-23" width="64" height="50" rx="20" fill="#e7bd59"/>${[-20, -7, 7, 20].map((a) => `<path d="M${a}-19v41" stroke="#f5d989" stroke-width="7"/>`).join("")}</g>`,
      )
      .join(
        "",
      )}<path d="M310 188q35-20 50 15l-12 24-42-2Z" fill="#bba58e"/><path d="M260 273l30-20 24 28-30 12Z" fill="#cc8d55"/>${leaf(343, 263, -15)}${leaf(285, 180, 50)}`,
  ),
  noodle: bowl(
    `<ellipse cx="320" cy="233" rx="149" ry="105" fill="#d1b785"/>${Array.from({ length: 13 }, (_, i) => `<path d="M${210 + i * 9} ${190 + i * 3}q140-55 145 20q-5 75-105 55q-65-10-25-40q45-25 97 9" fill="none" stroke="${i % 2 ? "#dcc08b" : "#eed6a6"}" stroke-width="6" stroke-linecap="round"/>`).join("")}${leaf(300, 190)}${leaf(345, 265, 90)}<path d="M280 205l32 10m29-18l20 14m-38 41l25-5" stroke="#698263" stroke-width="7"/>`,
  ),
  berry: bowl(
    `<ellipse cx="320" cy="233" rx="150" ry="106" fill="#eee9e3"/>${[
      [245, 210, -15],
      [300, 180, 25],
      [365, 200, 50],
      [395, 260, 80],
      [325, 285, 130],
    ]
      .map(
        ([x, y, r]) =>
          `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-25-15q22-19 48 0q12 20-23 44q-34-25-25-44" fill="#c97972"/><path d="M-20-16l18-7 20 7-20 7Z" fill="#7b936b"/><path d="M-12-6l3 4m16-3l3 4m-10 7l3 4" stroke="#f4d6b0" stroke-width="3"/></g>`,
      )
      .join(
        "",
      )}${leaf(270, 275)}${Array.from({ length: 18 }, (_, i) => `<ellipse cx="${220 + ((i * 43) % 190)}" cy="${210 + ((i * 19) % 75)}" rx="4" ry="2" fill="#c3a57b" transform="rotate(${i * 17} 320 240)"/>`).join("")}`,
  ),
  stew: bowl(
    `<ellipse cx="320" cy="233" rx="149" ry="105" fill="#a9855a"/>${[
      [245, 210],
      [310, 185],
      [380, 240],
      [300, 280],
      [230, 260],
      [355, 290],
    ]
      .map(
        ([x, y], i) =>
          `<path d="M${x - 23} ${y - 16}l33-10 17 26-31 14-22-12Z" fill="${i % 2 ? "#d6b46d" : "#946d4c"}" stroke="${i % 2 ? "#e4c77e" : "#aa8256"}" stroke-width="3"/>`,
      )
      .join("")}${leaf(340, 230)}${leaf(285, 245, 50)}`,
  ),
  tea: `<ellipse cx="320" cy="363" rx="140" ry="20" fill="#75654a" opacity=".08"/><path d="M380 170q100-7 80 86q-12 45-68 32" fill="none" stroke="#d8cdb6" stroke-width="15"/><path d="M220 143h180l-13 161q-7 44-79 44q-73-1-78-44Z" fill="#f6eed7" stroke="#d8cdb6" stroke-width="3"/><path d="M230 195h159l-10 103q-7 35-71 35q-61 0-67-35Z" fill="#ddc57d"/><ellipse cx="310" cy="145" rx="90" ry="23" fill="#fffaf0" stroke="#d8cdb6" stroke-width="3"/><ellipse cx="310" cy="195" rx="79" ry="18" fill="#e7d69d"/><circle cx="310" cy="230" r="45" fill="#edcd71" stroke="#f5e6a6" stroke-width="6"/><path d="M310 188v84m-40-42h80m-69-29l58 58m-57 1l57-58" stroke="#f9e9ae" stroke-width="3"/>${leaf(307, 185)}<path d="M281 92q-20-22 0-42m37 42q-20-22 0-42" fill="none" stroke="#b7aa8f" stroke-width="2"/>`,
  fruit: bowl(
    `${[
      [245, 210],
      [325, 175],
      [390, 225],
      [340, 285],
      [250, 275],
    ]
      .map(
        ([x, y], i) =>
          `<path d="M${x - 35} ${y - 15}q25-35 64 0l-5 33-53 6Z" fill="${["#c58a7e", "#e2be6d", "#a2b287"][i % 3]}" stroke="#f1dbad" stroke-width="4"/>`,
      )
      .join("")}${leaf(320, 230)}`,
  ),
  rice: bowl(
    `${[
      [255, 235, -20],
      [355, 225, 20],
      [320, 290, 10],
    ]
      .map(
        ([x, y, r]) =>
          `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-45 20q-8-13 6-35l26-34q16-18 30 0l28 39q16 24-1 31Z" fill="#ecdfba" stroke="#cfbb89" stroke-width="3"/><rect x="-17" y="-7" width="34" height="38" rx="3" fill="#697357"/><path d="M-23-14l5-3m38 2l3-4m-27-8l4-3" stroke="#ae8e5b" stroke-width="2"/></g>`,
      )
      .join("")}`,
  ),
};
for (const [name, inside] of Object.entries(food))
  fs.writeFileSync(
    `public/food/${name}.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480"><rect width="640" height="480" fill="${name === "berry" ? "#eee4df" : name === "tea" ? "#e4e8dd" : "#eee8da"}"/><path d="M0 406H640" stroke="#e0d8c9"/><path d="M42 64l45-15 22 60-45 15Z" fill="#e6dbc4" opacity=".6"/>${inside}</svg>`,
  );
const table = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 170"><g ${stroke} fill="none"><ellipse cx="120" cy="86" rx="56" ry="48"/><ellipse cx="120" cy="86" rx="43" ry="36"/><path d="M43 44v37q0 10 9 10v43M53 44v37M63 44v37q0 10-11 10M190 43q-18 20-6 41q7 9 14 0q13-22-8-41Zm1 46v45"/><path d="M102 89q18 12 36-2" stroke-dasharray="2 7"/><path d="M94 23q20-9 42-2M98 147q27 10 49-3" opacity=".5"/></g></svg>`;
fs.writeFileSync("public/table.svg", table);
fs.writeFileSync(
  "public/table-scene.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 400"><path d="M80 110l219-24 96 202-216 37Z" fill="#e2b8a8" opacity=".44"/><path d="M90 117l207-24m-114 221l202-32" stroke="#d29e8b" stroke-width="2" stroke-dasharray="3 6"/><ellipse cx="259" cy="286" rx="158" ry="33" fill="#776a50" opacity=".08"/><ellipse cx="245" cy="238" rx="145" ry="89" fill="#e8dfca"/><ellipse cx="245" cy="228" rx="144" ry="88" fill="#fbf5e7" stroke="#a28f6c" stroke-width="2"/><path d="M118 229q4 96 129 98q123-3 128-98" fill="#e5c779" stroke="#ad955e" stroke-width="2"/><ellipse cx="245" cy="219" rx="126" ry="69" fill="#fff9ed"/><ellipse cx="245" cy="219" rx="108" ry="54" fill="#dac491"/><path d="M180 210q26-30 53-1l-14 30-44-7m86-29q30-23 50 2l-12 26-39-3" fill="#e7c270"/><path d="M218 183q19-26 37-5q-6 24-37 5m59 48q27-24 42 0q-8 23-42 0" fill="#819471"/><path d="M215 136q-25-24-2-49m41 48q-25-24-2-49m39 47q-25-24-2-49" fill="none" stroke="#b6a88a" stroke-width="2" stroke-linecap="round"/><g transform="translate(397 236) rotate(-20)" ${stroke} fill="none"><path d="M0-54q-26 30-10 54q12 14 23-3q11-22-13-51Z" fill="#ede2c9"/><path d="M1 4l1 82" stroke-width="5"/></g><path d="M79 98q-25-6-24-30q25-2 26 22m-1 10q8-31 29-27q0 24-27 27" fill="#9eae86"/><path d="M80 100l5 39" stroke="#7d8a67" stroke-width="2"/><circle cx="374" cy="94" r="3" fill="#d5b05a"/><circle cx="423" cy="140" r="2" fill="#c4a576"/></svg>`,
);
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="110" fill="#fff9ed"/><rect x="111" y="96" width="290" height="320" rx="130" fill="#f6d66f"/><g stroke="#50483d" stroke-width="17" fill="none" stroke-linecap="round"><path d="M193 168v90q0 27 30 27v65m0-182v90m30-90v90q0 27-30 27M325 168q-44 47-15 82q16 15 29-4q22-36-14-78Zm0 88v94"/></g></svg>`;
fs.writeFileSync("public/icon.svg", icon);
const { default: sharp } = await import("sharp");
for (const size of [192, 512])
  await sharp(Buffer.from(icon))
    .resize(size, size)
    .png()
    .toFile(`public/icon-${size}.png`);
console.log(
  "Original SVG food/table placeholders and PWA PNG icons generated.",
);
