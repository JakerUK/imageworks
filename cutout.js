// Background removal. A small model finds the subject here in the browser (it is only fetched the first time
// it's needed, and shared with Dot studio), then the edge is matched to the photo so hair and corners look clean.
const CUT = '/studio/cut/';
let finder;
const loadFinder = () => (finder ||= new Promise((ok, no) => { const t = document.createElement('script'); t.src = CUT + 'ort.wasm.min.js'; t.onload = ok; t.onerror = no; document.head.append(t); })
  .then(() => { ort.env.wasm.numThreads = 1; ort.env.wasm.proxy = true; ort.env.wasm.wasmPaths = new URL(CUT, location.href).href; return ort.InferenceSession.create(CUT + 'u2netp.onnx'); })
  .catch((e) => { finder = null; throw e; }));
function boxBlur(src, w, h, r) { // mean of a (2r+1) square, by running sums
  const t = new Float32Array(w * h), out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) { let s = 0, n = 0; for (let x = -r; x < w; x++) { if (x + r < w) { s += src[y * w + x + r]; n++; } if (x - r - 1 >= 0) { s -= src[y * w + x - r - 1]; n--; } if (x >= 0) t[y * w + x] = s / n; } }
  for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let y = -r; y < h; y++) { if (y + r < h) { s += t[(y + r) * w + x]; n++; } if (y - r - 1 >= 0) { s -= t[(y - r - 1) * w + x]; n--; } if (y >= 0) out[y * w + x] = s / n; } }
  return out;
}
async function findSubject(a) { // returns a canvas whose alpha is the subject
  const session = await loadFinder(), S = 320, small = canvas(S, S), g = small.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff'; g.fillRect(0, 0, S, S); g.drawImage(a.img, 0, 0, S, S);
  const px = g.getImageData(0, 0, S, S).data, input = new Float32Array(3 * S * S), mean = [.485, .456, .406], sd = [.229, .224, .225];
  let top = 1; for (let i = 0; i < px.length; i += 4) top = Math.max(top, px[i], px[i + 1], px[i + 2]);
  for (let i = 0; i < S * S; i++) for (let k = 0; k < 3; k++) input[k * S * S + i] = (px[i * 4 + k] / top - mean[k]) / sd[k];
  const res = (await session.run({ [session.inputNames[0]]: new ort.Tensor('float32', input, [1, 3, S, S]) }))[session.outputNames[0]].data;
  let lo = 1e9, hi = -1e9; for (const v of res) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  const im = g.createImageData(S, S); for (let i = 0; i < S * S; i++) { im.data[i * 4] = (res[i] - lo) / (hi - lo || 1) * 255; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0);
  // guided filter: the rough mask follows the photo's own edges
  const k = Math.min(1, 1280 / Math.max(a.w, a.h)), out = canvas(a.w * k, a.h * k), w = out.width, h = out.height, o = out.getContext('2d', { willReadFrequently: true });
  o.imageSmoothingQuality = 'high'; o.drawImage(a.img, 0, 0, w, h); const ph = o.getImageData(0, 0, w, h);
  o.clearRect(0, 0, w, h); o.drawImage(small, 0, 0, w, h); const mk = o.getImageData(0, 0, w, h).data;
  const N = w * h, I = new Float32Array(N), P = new Float32Array(N), II = new Float32Array(N), IP = new Float32Array(N), r = Math.max(3, Math.round(Math.max(w, h) / 110));
  for (let i = 0; i < N; i++) { I[i] = (.3 * ph.data[i * 4] + .59 * ph.data[i * 4 + 1] + .11 * ph.data[i * 4 + 2]) / 255; P[i] = mk[i * 4] / 255; II[i] = I[i] * I[i]; IP[i] = I[i] * P[i]; }
  const mI = boxBlur(I, w, h, r), mP = boxBlur(P, w, h, r), mII = boxBlur(II, w, h, r), mIP = boxBlur(IP, w, h, r), A = new Float32Array(N), B = new Float32Array(N);
  for (let i = 0; i < N; i++) { A[i] = (mIP[i] - mI[i] * mP[i]) / (mII[i] - mI[i] * mI[i] + 5e-4); B[i] = mP[i] - A[i] * mI[i]; }
  const mA = boxBlur(A, w, h, r), mB = boxBlur(B, w, h, r);
  for (let i = 0; i < N; i++) { const v = Math.max(0, Math.min(1, (mA[i] * I[i] + mB[i] - .3) / .45)); ph.data[i * 4 + 3] = Math.min(ph.data[i * 4 + 3], v * v * (3 - 2 * v) * 255); }
  o.putImageData(ph, 0, 0); return out;
}
