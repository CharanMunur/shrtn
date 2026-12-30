# Analytics UI reference: cards below the chart

This guide covers only the UI below the click volume bar chart: the breakdown cards, map and traffic heatmap cards, telemetry stream, tooltips, and small shared controls. Match the existing theme tokens (`card`, `border`, `foreground`, `muted`, `muted-foreground`) so the page works in light and dark themes.

## Client environment and Geographic origin cards

At desktop widths, place these two cards side by side; stack them on mobile. Each is a bordered card, 400px tall, with clipped outer overflow.

- **Header:** 12px horizontal and vertical padding; muted 12px title at left; compact “View all” text action and maximize icon at right; thin bottom border.
- **Tabs:** directly below the header in a faint muted strip, with horizontal padding and a bottom border. Active tab uses foreground text and a 2px foreground underline. Inactive tabs are muted and brighten on hover.
- **Table header:** muted compact row showing the current category at left and “Clicks” at right.
- **Rows:** about 32px tall, with a small icon/flag at left, truncating category name, right-aligned tabular count, and rounded percentage. Use light dividers and a faint muted hover surface. The card shows the top five entries and scrolls internally.
- **Empty state:** centered muted “No records available” message.
- **Expanded view:** “View all” opens a centered modal over a dark translucent scrim. Modal is max-width 3xl and about 75vh tall, with a compact title bar, close icon, and independently scrolling list. Show up to 100 ranked entries using the same row style.

## Geographic density map card

Place the geography map and traffic activity cards together in one desktop row. The row uses a three-column grid: the geography card spans two columns and the traffic activity card spans one. Align both cards to the top and stretch them to the same height; use a 500px card height for each so their outer borders begin and end on the same horizontal lines. Keep a 16px gap between the cards. Stack them in a single column on mobile, preserving the same gap and letting each card use its natural content height.

The geography card uses 16px padding, a small title and muted subtitle, followed by a bordered map viewport with a subtle rounded corner. Let the map viewport fill the remaining card height beneath the header so the map card stays aligned with traffic activity; do not set a separate fixed height that makes the card taller or shorter than its neighbor.

- Three small square controls float at bottom-right: zoom in, zoom out, reset.
- Map cursor is grab; while panning it becomes grabbing.
- Hover tooltip follows the pointer near a country. Use a compact popover surface, thin border, subtle shadow, and small radius. Show country name above a visitor-count row with a small colored dot.
- Keep the tooltip pointer-transparent so it does not interrupt map hover.

## Hourly density card (traffic activity)

Use a bordered card in the same desktop row as geography. It spans one of the row's three columns and stretches to exactly the geography card's 500px outer height. Align its top and bottom edges with the geography card and keep the shared 16px inter-card gap. On mobile it follows the geography card in the stacked layout, with the same vertical gap and natural height.

Inside the card, use a 12px padded header (title and muted subtitle), then a compact grid with 12px padding. The grid has a 40px time-label column and seven equal weekday columns. Render 24 hourly rows and label every third hour. Keep the grid within the card's content area so it does not change the shared outer card height.

Each traffic cell is a centered 12×10px rounded square. Zero traffic uses muted gray; nonzero traffic uses foreground color with opacity between 0.25 and 1, scaled against the busiest cell. Hover uses a native title tooltip in the format `Day hour: count clicks`. Keep labels small and monospace.

## Telemetry stream card

A full-width bordered card with clipped outer overflow. Header uses 16px horizontal and 12px vertical padding, with title and muted subtitle at left and event count in small monospace text at right. Each click is a compact horizontal row separated by a thin divider; rows get a faint muted background on hover.

At wide widths show IP/Anonymous, flag and city/country, browser/OS/device, optional referrer, and relative time. Hide browser/OS/device below the medium breakpoint, detailed location on extra-small widths, and referrer below large widths. Keep relative time aligned at the far right and non-shrinking. Empty state centers a clock icon above “No click events recorded”.

## Tooltips and small components

- **Breakdown row icons:** local browser and OS logo images are about 14px and contained without cropping. Device category uses bot, mobile, or monitor icons; referrer category uses a compass icon.
- **Country flags:** tiny `flag-icons` spans (`fi fi-xx`) with a small radius. If no code resolves, show a muted square with the first character or plain text.
- **Buttons:** Copy, Export CSV, Visit, and View all use compact text, muted icons, thin borders, neutral surface, and about 32px height. Hover changes the surface to muted. Copy briefly switches to a check icon and “Copied”.
- **Map tooltip:** small country label and visitor count in a popover-colored panel with border, shadow, and a small radius; positioned beside the hovered map point.
- **Heatmap tooltip:** native browser title tooltip containing weekday, hour, and click count.
- **Bar chart tooltip reference:** small popover surface, semi-transparent thin border, subtle shadow, 12px text, and 10px color indicator. Show date and click count; hovered bar has a faint muted cursor background.
- **Metric cards above the chart:** compact bordered cards; muted 12px label, prominent 24px semibold tabular value, and muted 11px secondary text.
- **Loading/empty/error details:** centered spinner with small monospace loading text; empty states use a muted icon and short copy; errors use a small destructive-tinted bordered message.
