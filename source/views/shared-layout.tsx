import type { PropsWithChildren } from '@kitajs/html'

export const STYLES = `
body { font-family: system-ui, sans-serif; margin: 0 auto; max-width: 48rem; padding: 1rem; }
form { display: grid; gap: .75rem; max-width: 20rem; }
input, button { font: inherit; padding: .5rem; }
.table { overflow-x: auto; }
table { border-collapse: collapse; width: 100%; }
th, td { border-bottom: 1px solid #ccc; padding: .4rem; text-align: left; }
[role=alert] { color: #a00; }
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
      <main>{children}</main>
    </body>
  </html>
)
