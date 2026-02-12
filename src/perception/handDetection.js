import { HandLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";
import { DETECTION_CONFIG } from "../logic/config";

let handLandmarker = undefined;
let runningMode = "VIDEO";

export const createHandLandmarker = async () => {
  const vision = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
  );

  handLandmarker = await HandLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
      delegate: "GPU"
    },
    runningMode: runningMode,
    numHands: DETECTION_CONFIG.numHands,
    minHandDetectionConfidence: DETECTION_CONFIG.minHandDetectionConfidence,
    minHandPresenceConfidence: DETECTION_CONFIG.minHandPresenceConfidence,
    minTrackingConfidence: DETECTION_CONFIG.minTrackingConfidence
  });

  return handLandmarker;
};

export const getHandLandmarker = () => handLandmarker;
