# Rekaforma storefront

Static site, no build step. Open `index.html` through any local server:

```bash
python3 -m http.server 8000
```

- `index.html` homepage, led by Chapter 2 (photo strip frames)
- `frames.html` the three frames in live 3D (`#kenang`, `#purnama`, `#sudut`): turn, change colour, try your own strip
- `product.html` Flower Clicker product page (`#sun`, `#sak`, `#dai` pick the flower)
- `checkout.html`, `thanks.html` checkout and order confirmation
- `shop-config.json` prices (in sen) and shipping rates; the server reads prices from here, never from the browser
- `functions/api/checkout.js` Cloudflare Pages Function that opens a Stripe Checkout session (FPX, card, GrabPay)
- `assets/img/logo-*.svg` logo traced from the brand PNGs, recoloured with CSS masks
- `assets/js/frames3d.js` the live 3D. The three builders are copied from the "Rekaforma Photo Strip Frames" design file; if a frame changes there, copy its builder here again
- `assets/js/strip.js` crops a visitor's own photo in the browser; nothing is uploaded
- `assets/img/frames` Chapter 2 photos, one per colour for the bag, all on one stone backdrop (settings in `tools/render/frames-jobs.json`), and the two sample strips (drawn, not real people). Re-shoot with `node tools/render/frames.js jobs.json outdir`
- `assets/img/studio` plinth and close-up renders on the stone backdrop
- `assets/img/flower` product renders on transparent backgrounds, `assets/img/spin` 36-frame 360° turns
- `tools/render` the scripts that made the renders from the Flower Clicker 3D model. They need `parts.js` (the model data exported from the Flower Clicker artifact, not committed: 10 MB) and `three@0.147.0` installed beside them.

## Setting the frame prices

The frames show "Price soon" and cannot be bought until a price is set. Put the same number (in sen, 3900 = RM39) in two places: `price` for each frame in `RF.FRAMES` at the top of `assets/js/site.js`, which people see, and `products` in `shop-config.json`, which is what they are charged.

## Going live

1. Create a Stripe account for a Malaysian business and turn on FPX and GrabPay.
2. Set both shipping prices in `shop-config.json`. Checkout stays closed while either is `null`.
3. Deploy the repo to Cloudflare Pages (no build command, output directory `/`).
4. In the Pages project settings add `STRIPE_SECRET_KEY` and `SITE_URL`.
5. Test with a `sk_test_` key and Stripe's test FPX bank, then switch to the live key.

Still to fill: the three frame prices, and two real photos. Save the photos as `assets/img/photos/hand.jpg` and `assets/img/photos/printing.jpg`, then replace the two `photo-slot` boxes in `index.html`.

Delivery rules live in `shop-config.json`: Peninsular RM7, free from RM45; Sabah, Sarawak and Labuan RM15, or RM8 from RM45.
