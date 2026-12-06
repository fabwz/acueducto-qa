import type { PropsWithChildren } from '@kitajs/html'

export const STYLES = `
:root {
  color-scheme: light dark;
  --bg: #f2f7f9; --surface: #fff; --text: #12262f; --muted: #566b75; --line: #d9e5ea;
  --brand: #0b6e8a; --brand-strong: #084f64; --on-brand: #fff;
  --ok-bg: #dcf3e4; --ok: #17633a; --warn-bg: #fdf0d5; --warn: #7a5200; --error-bg: #fde4e4; --error: #9b1c1c;
}
@media (prefers-color-scheme: dark) {
  :root {
    --bg: #0d181d; --surface: #15242b; --text: #e4eef2; --muted: #9db3bd; --line: #29404a;
    --brand: #5cc3df; --brand-strong: #8bd7ec; --on-brand: #06222b;
    --ok-bg: #163a27; --ok: #8fe0b0; --warn-bg: #3d2f0d; --warn: #f4cd75; --error-bg: #431b1b; --error: #ffb4b4;
  }
}
* { box-sizing: border-box; }
body { margin: 0; font: 16px/1.5 system-ui, sans-serif; background: var(--bg); color: var(--text); }
header { background: var(--brand); color: var(--on-brand); }
header p { max-width: 60rem; margin: 0 auto; padding: .9rem 1rem; font-weight: 600; }
main { max-width: 60rem; margin: 0 auto; padding: 1.5rem 1rem 3rem; }
h1 { margin: 0 0 .25rem; font-size: 1.6rem; line-height: 1.25; }
h2 { margin: 0 0 .75rem; font-size: 1.1rem; }
.muted { margin: 0; color: var(--muted); overflow-wrap: anywhere; }
.card { background: var(--surface); border: 1px solid var(--line); border-radius: .75rem; padding: 1.25rem; margin-top: 1rem; }
.narrow { max-width: 24rem; margin: 2rem auto 0; }
.summary { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr)); margin-top: 1rem; }
.summary .card { margin-top: 0; }
.summary strong { display: block; font-size: 1.5rem; overflow-wrap: anywhere; }
form { display: grid; gap: .5rem; }
.narrow form { margin-top: 1rem; }
label { font-weight: 600; }
input { font: inherit; width: 100%; padding: .65rem .75rem; margin-bottom: .5rem; color: inherit; background: var(--bg); border: 1px solid var(--line); border-radius: .5rem; }
button { font: inherit; font-weight: 600; padding: .7rem 1.25rem; color: var(--on-brand); background: var(--brand); border: 0; border-radius: .5rem; cursor: pointer; }
button:hover { background: var(--brand-strong); }
:focus-visible { outline: 3px solid var(--brand-strong); outline-offset: 2px; }
.actions { justify-content: end; margin-top: 1.5rem; }
[role=alert] { padding: .65rem .75rem; border-radius: .5rem; background: var(--error-bg); color: var(--error); }
.table { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; white-space: nowrap; }
th, td { padding: .6rem .75rem; border-bottom: 1px solid var(--line); text-align: left; }
th { color: var(--muted); font-size: .85rem; }
tbody tr:last-child td { border-bottom: 0; }
.number { text-align: right; font-variant-numeric: tabular-nums; }
.badge { padding: .15rem .6rem; border-radius: 1rem; font-size: .85rem; font-weight: 600; }
.paid { background: var(--ok-bg); color: var(--ok); }
.pending { background: var(--warn-bg); color: var(--warn); }
`

// Kita does not escape text between tags: every value that comes from data needs `safe`.
export const SharedLayout = ({ title, children }: PropsWithChildren<{ title: string }>) => (
  <html lang="en">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title safe>{title}</title>
      <link rel="stylesheet" href="/styles.css" />
    </head>
    <body>
      <header>
        <p>San Vito Rural Aqueduct</p>
      </header>
      <main>{children}</main>
    </body>
  </html>
)
