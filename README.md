# BiddyUp Marketing Site

Premium scroll-driven marketing site for BiddyUp, an online auction company.
Live auctions run on HiBid; this site is the brand showcase and lead-capture layer.

## Stack

- Vanilla HTML + CSS + JS (no build step, no framework)
- Canvas-based frame-mapped scroll animation for the hero (~121 JPG frames)
- Google Fonts: Bricolage Grotesque (display) + Inter (body)
- Deployed to Vercel

## Structure

```
site/
├── index.html                        # the whole page
├── styles.css                        # brand palette + layout
├── scripts.js                        # scroll-to-frame animation
├── vercel.json                       # deploy config + cache headers
├── assets/
│   ├── hero-frames/frame-001..121.jpg  # mystery box unboxing animation
│   ├── brand/logo.png                  # hat mark (transparent)
│   ├── brand/wordmark-lockup.png       # full "BiddyUp" lockup
│   └── photos/                         # future real-item photography
└── README.md                         # this file
```

## Hero animation

The hero section is 300vh tall with a sticky 100vh stage inside it. As the
user scrolls through the first ~200vh of the hero, JavaScript maps scroll
position to a frame index (1..121) and paints that frame onto a canvas.

The frame sequence was generated via Kling 3.0 Pro using the start+end frame
interpolation technique (start: sealed mystery box, end: products spread in
an organic arrangement). The video was extracted to JPGs with ffmpeg.

Frames are loaded in batches of 6 concurrent requests to avoid overwhelming
connection limits, with keyframes (1, 30, 60, 90, 121) prioritized so the
first paint has usable images.

## Local development

```bash
cd projects/biddyup/site
npx --yes http-server -p 8765 --cors -s .
open http://localhost:8765
```

(Use `http-server`, not `serve` — `serve` can't handle the 121 concurrent
frame requests and drops connections.)

## Deploy

Vercel auto-deploys from the linked GitHub repo. Manual deploy:

```bash
vercel --prod
```

## Colors

- Walnut:       `#4A2C18`
- Walnut dark:  `#2E1A0F`
- Gold:         `#C9A56F`
- Gold bright:  `#E0B872`
- Saddle:       `#6B4423`
- Cream:        `#F8F2E6`
- Cream light:  `#FCF8EF`
