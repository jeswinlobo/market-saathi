# Mall Saathi

Mall Saathi is a full-screen 3D supermarket with a multilingual voice kiosk at the edge of each department. Walk up to any of the four English-speaking employees or the cashier, or use a kiosk to ask in your own language. The shelf, route, availability and price come from the shared store catalog.

## Start the store

```sh
docker compose up
```

Open `http://localhost:3000`. Three.js r183 is included under `public/vendor`, along with its MIT license. The app has no npm install step and does not need a `.env` file to boot. The first Docker build needs to pull the Node image unless it's already cached. Compose checks the store's configuration endpoint for readiness. For a detached startup that waits until the app is ready, use `docker compose up --wait`.

For development with Node.js 22 or later:

```sh
node server.mjs
```

## Record the Round 2 walkthrough

Open the storefront and staff desk in separate tabs. Open **Voice tools → Guided demo** on the storefront to run each labelled sample against the actual store API. Keep the walk-through under three minutes.

| Time | Show |
| --- | --- |
| 0:00–0:25 | Show the four departments in Overview. Ask a staff member for the Good Day biscuits in English, then try the same question in Malayalam. |
| 0:25–0:55 | Walk to the Snacks Kiosk and press **E**. Ask in Malayalam, play its answer and follow the marked route to **Snacks & Bakery, A1**. |
| 0:55–1:25 | Ask for sold-out shampoo. Then ask about the biscuit offer and show the basket condition. |
| 1:25–1:55 | Change stock in the staff desk and repeat the query so judges can see the reply update. If time permits, show an employee accepting a real help request. |
| 1:55–2:10 | End on the four-section store and point to the keyless Docker run instructions. |

Record the live microphone flow with a configured Sarvam key if you have one. The guided sample path lets a judge check the same catalog, stock and request behavior without a key. Use the demo store label when describing its inventory and offers.

## Play the demo

1. Move the shopper with arrow keys or WASD. On a touch device, use the on-screen direction buttons.
2. Follow the green floor markers from the entrance to a voice kiosk, or walk up to a staff member or cashier. Use **E** or the in-store microphone button to speak. In Sarvam mode, pause after speaking or press the control again to send immediately. The reply plays aloud and appears over the store with a **Hear reply** button. Press **Escape** to dismiss the reply or an open panel.
3. Try **“Where are the Good Day biscuits?”** with a staff member. The response points to shelf **A1** in Snacks.
4. Try **“ഗുഡ് ഡേ ബിസ്കറ്റ് എവിടെയാണ്?”** with a staff member, then with a kiosk. The staff member explains in English that they only speak English. The kiosk returns the answer in Malayalam and highlights the shelf.
5. Ask **“ഗുഡ് ഡേ ബിസ്കറ്റിന് ഓഫർ ഉണ്ടോ?”** to hear the demo price and the minimum basket for the offer. Good Day biscuits are ₹45 normally, or ₹40 when eligible purchases reach ₹500.
6. Ask for **shampoo** at a kiosk. The catalog marks it sold out, and the kiosk returns an availability reply in the selected or detected language.
7. Open the **staff desk** at `http://localhost:3000/staff.html` in a second tab. Request help from the kiosk, then accept the request at the desk. Use the desk to mark a pack sold out and ask for it again to verify the shared stock state.

The four departments each have two racks and a walk-up kiosk. Every product has four individually labeled compartments. Good Day Biscuits occupy **A1–A4** in Snacks & Bakery. Staff and kiosks send shoppers to the first compartment for each available product. Stock changes apply to all four compartments for that product.

To shop, inspect a product and press **G** or **Add to basket**. Open **Basket** to review quantities or remove an item. Walk to the cashier near the entrance or choose **Go to cashier**, and watch the cashier scan each unit. The counter screen shows the running total. Once all items are scanned, press **P** to pay and receive the printed receipt. The receipt uses current catalog prices and qualifying offers.

The default view follows the shopper at aisle level. Press **F** near a product or select it in **Directory** to inspect the labels up close. Select a compartment code to focus on that shelf and press **Escape** to return to walking. Use **Overview** for the full floor plan.

### Try more languages

With Sarvam configured, live microphone questions automatically detect the spoken language. Choose a language in the storefront for samples or for browser speech when running without Sarvam. Try **“गुड डे बिस्किट कहाँ मिलेगा?”** in Hindi or **“ಗುಡ್ ಡೇ ಬಿಸ್ಕತ್ತು ಎಲ್ಲಿದೆ?”** in Kannada. Both lead to **A1**. The kiosks support English, Hindi, Kannada, Malayalam, Tamil, Telugu, Bengali, Marathi, Gujarati, Punjabi and Odia. Live speech for those locales uses the available Sarvam voices. [Provider language list](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/how-to/set-the-language)

The sample questions and Guided demo use the selected language. With English selected, the guide uses Malayalam for the language-barrier demonstration. In Auto-detect mode, the samples use Malayalam.

## Optional Sarvam speech

Copy `.env.example` to `.env`, fill in `SARVAM_API_KEY`, and run `docker compose up`. With direct Node execution, use `node --env-file=.env server.mjs`. Keep the key server-side. The server sends an intentional microphone recording to Sarvam for language detection and transcription, and uses its voice synthesis for the reply. Product matching and stock checks run against the local catalog.

For a demo confined to this computer, set `MALL_SAATHI_HOST=127.0.0.1` in the direct Node launch environment. Docker keeps its container bind address for port publishing.

For a temporary shared demo, use a separate instance with sample inventory and `MALL_SAATHI_PUBLIC_DEMO=1`. This caps cloud calls and recording sizes. Guests can still use typed questions and guided samples if the live speech allowance is exhausted. Microphone capture on a shared link requires HTTPS.

The keyless flow uses the browser's speech features where available. Browser speech can vary by language, device, connectivity and installed voices. The guided demo includes bundled speech for selected English and Malayalam replies. Each file is used only when it exactly matches the current reply, so a stock or price change cannot replay stale information. The screen identifies this as bundled demo audio. Other replies use browser speech or the visible transcript. Live microphone capture on a phone requires HTTPS.

The bundled clips were synthesized with Piper using [Arjun for Malayalam](https://huggingface.co/rhasspy/piper-voices/blob/main/ml/ml_IN/arjun/medium/MODEL_CARD) and [Lessac for English](https://huggingface.co/rhasspy/piper-voices/blob/main/en/en_US/lessac/medium/MODEL_CARD). Both the voice models and the generation tooling are separate from the runtime package.

## Data and dependencies

- `store-data.mjs` defines the sample products, shelf codes, aliases and availability used by the storefront.
- `server.mjs` serves the app, answers inventory questions and proxies optional Sarvam speech requests.
- `public/scene.mjs` renders the store, player, staff, kiosks and shelf highlights.
- `public/app.mjs` connects the interface, microphone, transcript and scene.
- `public/staff.html` manages the sample inventory and staff queue. Both use shared in-memory state and reset on server restart.

The catalog is a demo store fixture. For a retail pilot, a store manager would verify the branch's shelf locations and stock feed. Shelf availability can then be updated through the retailer's inventory process. The store simulation uses original geometry and packaging artwork. Three.js is provided under the [MIT license](public/vendor/LICENSE-three.txt).

## Verify the keyless flow

Run `node --test` with Node.js 22 or later. The smoke test opens an isolated store, checks unique compartment IDs, the storefront and staff desk, compares English staff and Malayalam kiosk replies, verifies the bundled audio and a conditional offer, changes a product's availability, and completes a request. It uses no API keys.
