// The models that read the camera's picture, run aside from the page.
//
// Reading one picture takes some tens of milliseconds. Done on the page that would be a frame of the room lost each
// time, and the animals would stutter whenever somebody was being watched. So it is done here, in a worker: the page
// hands over one picture at a time, goes on drawing, and is told what was found when it has been found.
//
// There are three models: one for a face and what it is doing, one for hands, and one for the whole of a person (their
// shoulders, arms and hips), which is what finds somebody across a room or with their back turned. A reader is given
// one or more of them to run. The page keeps two readers, so that the face is read while the body is.

import { FaceLandmarker, FilesetResolver, HandLandmarker, PoseLandmarker, type NormalizedLandmark } from '@mediapipe/tasks-vision';

export type Model = 'face' | 'hands' | 'body';
export type Ask = { type: 'begin'; models: Model[]; by: 'GPU' | 'CPU' } | { type: 'frame'; which: Model; picture: ImageBitmap; stamp: number } | { type: 'end' };
export type Tell =
  | { type: 'ready' }
  | { type: 'failed'; why: string }
  | { type: 'face'; points: NormalizedLandmark[] | null; shapes: Record<string, number>; turn: number[] | null; ms: number }
  | { type: 'hands'; hands: NormalizedLandmark[][]; ms: number }
  | { type: 'body'; points: NormalizedLandmark[] | null; ms: number };

let face: FaceLandmarker | null = null, hands: HandLandmarker | null = null, body: PoseLandmarker | null = null;
const tell = (m: Tell) => postMessage(m);

addEventListener('message', async (e: MessageEvent<Ask>) => {
  const m = e.data;
  if (m.type === 'begin') {
    try {
      // (what runs the models is served by this site, as a module, which is what a worker of this kind can load. It is
      // asked for by its whole address, so that nothing between here and there takes it for a part of the site's own code)
      const files = await FilesetResolver.forVisionTasks(new URL('/visitor/wasm', location.origin).href, true);
      // (a model takes what runs it away with it once loaded, and a module is only ever run once from one address: so
      // each model asks for the same thing by an address of its own, and gets its own)
      const mine = (name: Model) => ({ ...files, wasmLoaderPath: `${files.wasmLoaderPath}?${name}` });
      // (on whichever it was asked to be run on; and where that is the graphics card and there is none to use here, on the processor)
      const make = async <T>(fn: (d: 'GPU' | 'CPU') => Promise<T>) => { try { return await fn(m.by); } catch { return fn('CPU'); } };
      if (m.models.includes('face')) face = await make((delegate) => FaceLandmarker.createFromOptions(mine('face'), {
        baseOptions: { modelAssetPath: '/visitor/face_landmarker.task', delegate }, runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true,
      }));
      if (m.models.includes('hands')) hands = await make((delegate) => HandLandmarker.createFromOptions(mine('hands'), {
        baseOptions: { modelAssetPath: '/visitor/hand_landmarker.task', delegate }, runningMode: 'VIDEO', numHands: 2,
      }));
      if (m.models.includes('body')) body = await make((delegate) => PoseLandmarker.createFromOptions(mine('body'), {
        baseOptions: { modelAssetPath: '/visitor/pose_landmarker_lite.task', delegate }, runningMode: 'VIDEO', numPoses: 1,
      }));
      tell({ type: 'ready' });
    } catch (err) {
      tell({ type: 'failed', why: String(err) });
    }
  } else if (m.type === 'frame') {
    const t0 = performance.now();
    try {
      if (m.which === 'face' && face) {
        const r = face.detectForVideo(m.picture, m.stamp);
        const shapes: Record<string, number> = {};
        for (const c of r.faceBlendshapes[0]?.categories ?? []) shapes[c.categoryName] = c.score;
        const turn = r.facialTransformationMatrixes[0]?.data;
        tell({ type: 'face', points: r.faceLandmarks[0] ?? null, shapes, turn: turn ? Array.from(turn) : null, ms: performance.now() - t0 });
      } else if (m.which === 'hands' && hands) {
        tell({ type: 'hands', hands: hands.detectForVideo(m.picture, m.stamp).landmarks, ms: performance.now() - t0 });
      } else if (m.which === 'body' && body) {
        tell({ type: 'body', points: body.detectForVideo(m.picture, m.stamp).landmarks[0] ?? null, ms: performance.now() - t0 });
      } else throw new Error('no such model here');
    } catch {
      // (one picture that could not be read is let go: the page is still told, so that it sends the next)
      tell(m.which === 'face' ? { type: 'face', points: null, shapes: {}, turn: null, ms: 0 } : m.which === 'hands' ? { type: 'hands', hands: [], ms: 0 } : { type: 'body', points: null, ms: 0 });
    } finally {
      // the picture is thrown away as soon as it has been read
      m.picture.close();
    }
  } else if (m.type === 'end') {
    face?.close(); hands?.close(); body?.close();
    face = hands = body = null;
    close();
  }
});
