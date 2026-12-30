# Rekaforma storefront

Static site, no build step. Open `index.html` through any local server:

```bash
python3 -m http.server 8000
```

- `index.html` homepage: the photobooth, three rooms, the colours, the Flower Clickers
- `frames.html` the three frames in live 3D (`#kenang`, `#purnama`, `#sudut`)
- `product.html` Flower Clicker (`#sun`, `#sak`, `#dai`)
- `checkout.html`, `thanks.html`, `help.html`
- `assets/js/booth.js` the photobooth: camera, countdown, four flashes, one strip. The camera needs https (or localhost). Without a camera it plays our own word strip and offers "Use my photos"
- `assets/js/strip.js` builds the 2 x 6 in strip in the browser. Nothing is uploaded
- `assets/js/frames3d.js` the live 3D. The three builders are copied from the "Rekaforma Photo Strip Frames" design file; if a frame changes there, copy its builder here again
- `assets/js/site.js` catalogue, bag, header. `shop-config.json` prices (in sen) and delivery; the server reads prices from here, never from the browser
- `functions/api/checkout.js` Cloudflare Pages Function that opens Stripe Checkout (FPX, card, GrabPay)
- `assets/img/rooms` room photos and `assets/img/frames` one photo per colour, all rendered from the real models

Fonts: Special Gothic Condensed One (titles) and Special Gothic (reading). Colours are at the top of `assets/css/site.css`: black, photo paper, film grey and one red. Everything else colourful is a product.

## Making the photos again

1. `node tools/render/export-models.js` with the site served on port 8765 writes the models
2. `pip install bpy`, then `python tools/render/scenes.py outdir 0.9 40 desk corner bedside row close thumbs`
3. `tools/render/strips.html` holds the word strips

The Flower Clicker renders were made with the older scripts in `tools/render` (`render.html`, `shoot*.js`).

## Setting the frame prices

Kenang RM35, Purnama RM39, Sudut RM49. To change one, put the same number (in sen, 3900 = RM39) in two places: `price` for that frame in `RF.FRAMES` at the top of `assets/js/site.js`, which people see, and `products` in `shop-config.json`, which is what they are charged. `null` in both shows "Price soon" and takes the frame off sale.

## Going live

1. Create a Stripe account for a Malaysian business and turn on FPX and GrabPay.
2. Set both shipping prices in `shop-config.json`. Checkout stays closed while either is `null`.
3. Deploy the repo to Cloudflare Pages (no build command, output directory `/`).
4. In the Pages project settings add `STRIPE_SECRET_KEY` and `SITE_URL`.
5. Test with a `sk_test_` key and Stripe's test FPX bank, then switch to the live key.

Still to fill: two real photos. Save the photos as `assets/img/photos/hand.jpg` and `assets/img/photos/printing.jpg`, then replace the two `photo-slot` boxes in `index.html`.

Delivery rules live in `shop-config.json`: Peninsular RM7, free from RM45; Sabah, Sarawak and Labuan RM15, or RM8 from RM45.
