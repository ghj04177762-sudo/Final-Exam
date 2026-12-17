(() => {
  "use strict";

  const MODEL_URL = "https://teachablemachine.withgoogle.com/models/wj0Xry7fL/";
  const video = document.getElementById("camera");
  const stage = document.getElementById("cameraStage");
  const message = document.getElementById("cameraMessage");
  const cameraStatus = document.getElementById("cameraStatus");
  const poseLabel = document.getElementById("poseLabel");
  const confidence = document.getElementById("confidence");
  const filterName = document.getElementById("filterName");
  const filterDescription = document.getElementById("filterDescription");
  const filterWash = document.getElementById("filterWash");
  const filterSwatch = document.getElementById("filterSwatch");
  const captureButton = document.getElementById("capturePhoto");
  const downloadButton = document.getElementById("downloadPhoto");
  const toast = document.getElementById("toast");

  const FILTERS = {
    "브이": {
      name: "PURE DAY", description: "깨끗하고 자연스러운 데일리 무드",
      css: "brightness(1.04) contrast(.96) saturate(.86)", wash: "rgba(238,232,218,.20)", swatch: "#e7e3da"
    },
    "볼콕": {
      name: "MILKY GLOW", description: "맑고 뽀얀 피부에 부드러운 핑크빛",
      css: "brightness(1.13) contrast(.91) saturate(.82)", wash: "rgba(255,218,231,.34)", swatch: "#f3dfe5"
    },
    "하트": {
      name: "ROSY BLUSH", description: "은은한 생기와 사랑스러운 로지 톤",
      css: "brightness(1.05) contrast(.98) saturate(1.17) sepia(.06)", wash: "rgba(224,133,158,.24)", swatch: "#e6a5b6"
    },
    "꽃받침": {
      name: "PEACH BLOOM", description: "따뜻한 피치 베이지와 화사한 윤기",
      css: "brightness(1.08) contrast(.94) saturate(1.12) sepia(.12)", wash: "rgba(245,174,125,.27)", swatch: "#edb995"
    },
    "얼굴 각도": {
      name: "MOOD CUT", description: "차분한 쿨 뉴트럴과 또렷한 분위기",
      css: "brightness(.98) contrast(1.13) saturate(.76) hue-rotate(5deg)", wash: "rgba(139,164,190,.22)", swatch: "#aab6c5"
    }
  };

  let model = null;
  let stream = null;
  let facingMode = "user";
  let activePose = "브이";
  let lastPhotoUrl = null;
  let predicting = false;
  let stablePose = "";
  let stableCount = 0;
  let toastTimer = null;

  function showToast(text) {
    toast.textContent = text;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
  }

  function setFilter(pose, manual = false) {
    if (!FILTERS[pose]) return;
    activePose = pose;
    const filter = FILTERS[pose];
    video.style.filter = filter.css;
    filterWash.style.background = filter.wash;
    filterSwatch.style.background = filter.swatch;
    filterName.textContent = filter.name;
    filterDescription.textContent = filter.description;
    document.querySelectorAll(".filter-chip").forEach(chip => {
      chip.classList.toggle("active", chip.dataset.filter === pose);
    });
    if (manual) showToast(`${filter.name} 필터가 선택됐어요.`);
  }

  function normalizeLabel(label) {
    return String(label || "").replace(/\s+/g, "").toLowerCase();
  }

  function mapClassToPose(label) {
    const value = normalizeLabel(label);
    if (value.includes("브이") || value === "v" || value.includes("peace")) return "브이";
    if (value.includes("볼콕") || value.includes("cheek")) return "볼콕";
    if (value.includes("하트") || value.includes("heart")) return "하트";
    if (value.includes("꽃받침") || value.includes("flower") || value.includes("chin")) return "꽃받침";
    if (value.includes("얼굴각도") || value.includes("각도") || value.includes("angle")) return "얼굴 각도";
    return null;
  }

  async function loadModel() {
    if (model) return model;
    if (!window.tmImage) throw new Error("AI 라이브러리를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.");
    model = await tmImage.load(MODEL_URL + "model.json", MODEL_URL + "metadata.json");
    return model;
  }

  async function startCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showCameraError("이 브라우저에서는 카메라를 사용할 수 없어요. HTTPS 주소로 접속해 주세요.");
      return;
    }
    stopCamera();
    message.classList.remove("hidden");
    cameraStatus.textContent = "카메라 연결 중";
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: facingMode }, width: { ideal: 1280 }, height: { ideal: 1600 } }
      });
      video.srcObject = stream;
      await video.play();
      video.classList.add("ready");
      video.style.transform = facingMode === "user" ? "scaleX(-1)" : "none";
      message.classList.add("hidden");
      cameraStatus.textContent = "카메라 연결됨";
      showToast("카메라가 연결됐어요.");
      if (!model) {
        cameraStatus.textContent = "AI 모델 연결 중";
        try {
          await loadModel();
          cameraStatus.textContent = "AI 포즈 인식 중";
        } catch (error) {
          cameraStatus.textContent = "카메라 연결됨 · AI 오류";
          console.error(error);
          showToast(error.message || "AI 모델 연결에 실패했어요.");
        }
      } else {
        cameraStatus.textContent = "AI 포즈 인식 중";
      }
      requestAnimationFrame(predictLoop);
    } catch (error) {
      console.error(error);
      let detail = "카메라를 시작하지 못했어요. 브라우저 권한을 확인해 주세요.";
      if (error.name === "NotAllowedError") detail = "카메라 권한이 차단되어 있어요. 주소창 왼쪽의 사이트 설정에서 카메라를 허용해 주세요.";
      if (error.name === "NotFoundError") detail = "사용할 수 있는 카메라를 찾지 못했어요.";
      if (error.name === "NotReadableError") detail = "카메라가 다른 앱에서 사용 중일 수 있어요.";
      showCameraError(detail);
    }
  }

  function showCameraError(text) {
    message.classList.remove("hidden");
    message.querySelector("strong").textContent = "카메라를 연결할 수 없어요";
    message.querySelector("span").textContent = text;
    cameraStatus.textContent = "연결 필요";
    showToast(text);
  }

  function stopCamera() {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      stream = null;
    }
    video.pause();
    video.srcObject = null;
    video.classList.remove("ready");
  }

  async function predictLoop() {
    if (!stream || video.readyState < 2) {
      if (stream) requestAnimationFrame(predictLoop);
      return;
    }
    if (!predicting && model) {
      predicting = true;
      try {
        const predictions = await model.predict(video);
        const best = predictions.reduce((a, b) => a.probability > b.probability ? a : b);
        const pose = mapClassToPose(best.className);
        const pct = Math.round(best.probability * 100);
        confidence.textContent = `${pct}%`;
        if (pose && best.probability >= 0.65) {
          poseLabel.textContent = `${pose} 포즈 인식`;
          if (stablePose === pose) stableCount++;
          else { stablePose = pose; stableCount = 1; }
          if (stableCount >= 3 && activePose !== pose) setFilter(pose);
        } else {
          poseLabel.textContent = "포즈를 보여주세요";
          stablePose = "";
          stableCount = 0;
        }
      } catch (error) {
        console.error("Pose prediction error:", error);
      } finally {
        predicting = false;
      }
    }
    if (stream) requestAnimationFrame(predictLoop);
  }

  function capturePhoto() {
    if (!stream || video.readyState < 2) {
      showToast("먼저 카메라를 연결해 주세요.");
      return;
    }
    const width = video.videoWidth;
    const height = video.videoHeight;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (facingMode === "user") {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
    }
    ctx.filter = FILTERS[activePose].css;
    ctx.drawImage(video, 0, 0, width, height);
    ctx.filter = "none";
    ctx.fillStyle = FILTERS[activePose].wash;
    ctx.fillRect(0, 0, width, height);
    canvas.toBlob(blob => {
      if (!blob) {
        showToast("사진을 만들지 못했어요. 다시 촬영해 주세요.");
        return;
      }
      if (lastPhotoUrl) URL.revokeObjectURL(lastPhotoUrl);
      lastPhotoUrl = URL.createObjectURL(blob);
      downloadButton.disabled = false;
      downloadButton.dataset.url = lastPhotoUrl;
      showToast("사진을 촬영했어요. 저장 버튼을 눌러주세요.");
    }, "image/jpeg", 0.94);
  }

  function downloadPhoto() {
    if (!lastPhotoUrl) return;
    const link = document.createElement("a");
    link.href = lastPhotoUrl;
    link.download = `MOMENT-${new Date().toISOString().slice(0,10)}.jpg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  document.getElementById("startCamera").addEventListener("click", startCamera);
  document.getElementById("reconnectCamera").addEventListener("click", startCamera);
  document.getElementById("switchCamera").addEventListener("click", async () => {
    facingMode = facingMode === "user" ? "environment" : "user";
    await startCamera();
  });
  captureButton.addEventListener("click", capturePhoto);
  downloadButton.addEventListener("click", downloadPhoto);
  document.querySelectorAll(".filter-chip").forEach(chip => {
    chip.addEventListener("click", () => setFilter(chip.dataset.filter, true));
  });

  setFilter("브이");
  // Attempt to start automatically. Some browsers require a user gesture first.
  window.addEventListener("load", () => {
    startCamera();
  });
  window.addEventListener("beforeunload", stopCamera);
})();
