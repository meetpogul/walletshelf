# Colours, logo and icons

The colour values come from [`src/app/globals.css`](src/app/globals.css), written
there in OKLCH; the hex codes here are the same colours. Change them in that
file, not here.

## Logo

A white wallet on a teal square, the same mark the app shows in its header.

| Preview                                                                                      | File                                                                     | Size                | Used for                          |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | ------------------- | --------------------------------- |
| <img src="public/icons/icon.svg" width="64" alt="Browser tab, any size">                     | [`public/icons/icon.svg`](public/icons/icon.svg)                         | Vector (SVG)        | Browser tab, any size             |
| <img src="src/app/favicon.ico" width="48" alt="Older browsers, bookmarks">                   | [`src/app/favicon.ico`](src/app/favicon.ico)                             | 16, 32, 48 px (ICO) | Older browsers, bookmarks         |
| <img src="public/icons/icon-192.png" width="64" alt="Install icon, notifications">           | [`public/icons/icon-192.png`](public/icons/icon-192.png)                 | 192 px (PNG)        | Install icon, notifications       |
| <img src="public/icons/icon-384.png" width="64" alt="Install icon">                          | [`public/icons/icon-384.png`](public/icons/icon-384.png)                 | 384 px (PNG)        | Install icon                      |
| <img src="public/icons/icon-512.png" width="64" alt="Install icon, splash screen">           | [`public/icons/icon-512.png`](public/icons/icon-512.png)                 | 512 px (PNG)        | Install icon, splash screen       |
| <img src="public/icons/maskable-192.png" width="64" alt="Android, cut to the phone's shape"> | [`public/icons/maskable-192.png`](public/icons/maskable-192.png)         | 192 px (PNG)        | Android, cut to the phone's shape |
| <img src="public/icons/maskable-512.png" width="64" alt="Android, cut to the phone's shape"> | [`public/icons/maskable-512.png`](public/icons/maskable-512.png)         | 512 px (PNG)        | Android, cut to the phone's shape |
| <img src="public/icons/apple-touch-icon.png" width="64" alt="iPhone and iPad home screen">   | [`public/icons/apple-touch-icon.png`](public/icons/apple-touch-icon.png) | 180 px (PNG)        | iPhone and iPad home screen       |

The Android notification badge, [`public/icons/badge-96.png`](public/icons/badge-96.png)
(96 px PNG), is white on a clear background, so it cannot be seen on this page:
Android colours only its shape.

The install settings that list these are in [`public/manifest.json`](public/manifest.json).
Logo colour: ![#0f766e](docs/brand/swatches/0f766e.svg) `#0f766e`. The browser bar and
install screen use it too; the `primary` colour below is very close but not the
same value.

## Colours

| Name                 | Used for                               | Light                                                | Dark                                                           |
| -------------------- | -------------------------------------- | ---------------------------------------------------- | -------------------------------------------------------------- |
| `primary`            | Brand teal: buttons, links, active tab | ![#007a68](docs/brand/swatches/007a68.svg) `#007a68` | ![#e5e5e5](docs/brand/swatches/e5e5e5.svg) `#e5e5e5`           |
| `primary-foreground` | Text and icons on the primary colour   | ![#fafafa](docs/brand/swatches/fafafa.svg) `#fafafa` | ![#171717](docs/brand/swatches/171717.svg) `#171717`           |
| `background`         | Page                                   | ![#ffffff](docs/brand/swatches/ffffff.svg) `#ffffff` | ![#0a0a0a](docs/brand/swatches/0a0a0a.svg) `#0a0a0a`           |
| `foreground`         | Main text                              | ![#0f0f0f](docs/brand/swatches/0f0f0f.svg) `#0f0f0f` | ![#fafafa](docs/brand/swatches/fafafa.svg) `#fafafa`           |
| `card`               | Cards                                  | ![#ffffff](docs/brand/swatches/ffffff.svg) `#ffffff` | ![#171717](docs/brand/swatches/171717.svg) `#171717`           |
| `popover`            | Menus and pop-ups                      | ![#ffffff](docs/brand/swatches/ffffff.svg) `#ffffff` | ![#171717](docs/brand/swatches/171717.svg) `#171717`           |
| `secondary`          | Secondary buttons                      | ![#f6f6f6](docs/brand/swatches/f6f6f6.svg) `#f6f6f6` | ![#262626](docs/brand/swatches/262626.svg) `#262626`           |
| `muted`              | Quiet areas                            | ![#f6f6f6](docs/brand/swatches/f6f6f6.svg) `#f6f6f6` | ![#262626](docs/brand/swatches/262626.svg) `#262626`           |
| `muted-foreground`   | Secondary text                         | ![#696969](docs/brand/swatches/696969.svg) `#696969` | ![#a1a1a1](docs/brand/swatches/a1a1a1.svg) `#a1a1a1`           |
| `accent`             | Hover and selected rows                | ![#e4f5f1](docs/brand/swatches/e4f5f1.svg) `#e4f5f1` | ![#262626](docs/brand/swatches/262626.svg) `#262626`           |
| `positive`           | Income, success                        | ![#0b764d](docs/brand/swatches/0b764d.svg) `#0b764d` | ![#40cd9b](docs/brand/swatches/40cd9b.svg) `#40cd9b`           |
| `warning`            | Needs attention                        | ![#9d5d03](docs/brand/swatches/9d5d03.svg) `#9d5d03` | ![#f3b94c](docs/brand/swatches/f3b94c.svg) `#f3b94c`           |
| `destructive`        | Errors, deleting                       | ![#c8393a](docs/brand/swatches/c8393a.svg) `#c8393a` | ![#ff6467](docs/brand/swatches/ff6467.svg) `#ff6467`           |
| `border`             | Dividers                               | ![#e1e1e1](docs/brand/swatches/e1e1e1.svg) `#e1e1e1` | ![#ffffff](docs/brand/swatches/ffffff-10.svg) `#ffffff` at 10% |
| `input`              | Field outlines                         | ![#e1e1e1](docs/brand/swatches/e1e1e1.svg) `#e1e1e1` | ![#ffffff](docs/brand/swatches/ffffff-15.svg) `#ffffff` at 15% |
| `ring`               | Keyboard focus                         | ![#34a08e](docs/brand/swatches/34a08e.svg) `#34a08e` | ![#737373](docs/brand/swatches/737373.svg) `#737373`           |

The app shows the light set.

## Chart colours

Worked out from the primary colour, in this order.

| Slice | Colour                                               |
| ----- | ---------------------------------------------------- |
| 1     | ![#008e7a](docs/brand/swatches/008e7a.svg) `#008e7a` |
| 2     | ![#e7792f](docs/brand/swatches/e7792f.svg) `#e7792f` |
| 3     | ![#106dce](docs/brand/swatches/106dce.svg) `#106dce` |
| 4     | ![#d0a024](docs/brand/swatches/d0a024.svg) `#d0a024` |
| 5     | ![#d85891](docs/brand/swatches/d85891.svg) `#d85891` |
| 6     | ![#118226](docs/brand/swatches/118226.svg) `#118226` |
| 7     | ![#6e44bc](docs/brand/swatches/6e44bc.svg) `#6e44bc` |

## Type

[Geist](https://vercel.com/font) for text, Geist Mono for figures in code.

## Icons

All interface icons are [Lucide](https://lucide.dev/icons) (ISC licence): outline
SVG, 24 px grid, 2 px line, coloured with the text around them.

### Category icons

![Category icons](docs/brand/category-icons.svg)
