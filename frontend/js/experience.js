"use strict";

function openWorkspace() {
  $("workspace").scrollIntoView({block: "start"});
}

$("import-text").onclick = () => $("text-file").click();
$("text-file").onchange = () => {
  const file = $("text-file").files[0];
  $("text-file").value = "";
  if (!file) return;
  run("Opening the document…", async () => {
    if (file.size > 60000) throw new Error("Choose a text file under 60 KB.");
    const text = await file.text();
    if (text.length > 15000) throw new Error("Use a passage under 15,000 characters.");
    if (text.includes("\u0000")) throw new Error("Choose a plain UTF-8 .txt file.");
    $("paper").value = text;
    documentData = null;
    count();
    return "paper";
  });
};

let microphone = null;
let recorder = null;
let recordingTimer = null;
let closing = false;

function releaseMicrophone() {
  clearInterval(recordingTimer);
  microphone?.getTracks().forEach(track => track.stop());
  microphone = null;
}

function setRecordingControls(recording) {
  document.querySelectorAll("button, textarea, select, input").forEach(element => {
    element.disabled = recording && element.id !== "record";
  });
  $("record").textContent = recording ? (interfaceLanguage === "hi-IN" ? "■ रिकॉर्डिंग रोकें" : "■ Stop recording") : t("record");
  $("record").setAttribute("aria-pressed", String(recording));
}

async function wavFromRecording(blob) {
  const context = new AudioContext({sampleRate: 16000});
  try {
    const decoded = await context.decodeAudioData(await blob.arrayBuffer());
    const rate = decoded.sampleRate;
    const frames = Math.min(decoded.length, Math.floor(rate * 29));
    const buffer = new ArrayBuffer(44 + frames * 2);
    const view = new DataView(buffer);
    const writeText = (offset, text) => {
      for (let index = 0; index < text.length; index++) {
        view.setUint8(offset + index, text.charCodeAt(index));
      }
    };
    writeText(0, "RIFF");
    view.setUint32(4, 36 + frames * 2, true);
    writeText(8, "WAVE");
    writeText(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, rate, true);
    view.setUint32(28, rate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeText(36, "data");
    view.setUint32(40, frames * 2, true);
    const channels = Array.from({length: decoded.numberOfChannels}, (_, index) => decoded.getChannelData(index));
    for (let frame = 0; frame < frames; frame++) {
      let value = 0;
      for (const channel of channels) value += channel[frame];
      value = Math.max(-1, Math.min(1, value / channels.length));
      view.setInt16(44 + frame * 2, value * (value < 0 ? 32768 : 32767), true);
    }
    return new File([buffer], "recording.wav", {type: "audio/wav"});
  } finally {
    await context.close();
  }
}

$("record").onclick = async () => {
  if (recorder?.state === "recording") {
    recorder.stop();
    releaseMicrophone();
    return;
  }
  $("error").textContent = "";
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    $("error").textContent = "Recording needs a supported browser on HTTPS or localhost. You can also upload a WAV.";
    return;
  }
  setRecordingControls(true);
  $("record").disabled = true;
  $("record-status").textContent = interfaceLanguage === "hi-IN" ? "माइक्रोफ़ोन की अनुमति की प्रतीक्षा…" : "Waiting for microphone permission…";
  try {
    microphone = await navigator.mediaDevices.getUserMedia({audio: true});
    recorder = new MediaRecorder(microphone);
    const parts = [];
    recorder.ondataavailable = event => { if (event.data.size) parts.push(event.data); };
    recorder.onstop = () => {
      releaseMicrophone();
      setRecordingControls(false);
      $("record-status").textContent = "";
      if (closing) return;
      run(interfaceLanguage === "hi-IN" ? "आवाज़ को पाठ में बदला जा रहा है…" : "Transcribing your recording…", async () => {
        const file = await wavFromRecording(new Blob(parts, {type: recorder.mimeType}));
        const result = await request("transcribe", file);
        $("pitch").value = result.pitch;
        count();
        return "pitch";
      });
    };
    recorder.onerror = () => {
      releaseMicrophone();
      setRecordingControls(false);
      $("record-status").textContent = "Recording failed. Try uploading a WAV file.";
    };
    recorder.start();
    $("record").disabled = false;
    const started = performance.now();
    $("record-status").textContent = interfaceLanguage === "hi-IN" ? "रिकॉर्डिंग · 0 सेकंड · 28 सेकंड पर रुकेगी" : "Recording · 0 seconds · stops at 28 seconds";
    recordingTimer = setInterval(() => {
      const elapsed = Math.floor((performance.now() - started) / 1000);
      $("record-status").textContent = interfaceLanguage === "hi-IN" ? "रिकॉर्डिंग · " + elapsed + " सेकंड · 28 सेकंड पर रुकेगी" : "Recording · " + elapsed + " seconds · stops at 28 seconds";
      if (elapsed >= 28 && recorder.state === "recording") {
        recorder.stop();
        releaseMicrophone();
      }
    }, 250);
  } catch (error) {
    releaseMicrophone();
    setRecordingControls(false);
    $("record-status").textContent = "";
    $("error").textContent = "Microphone unavailable. Check browser permission or upload a WAV recording.";
  }
};
window.addEventListener("pagehide", () => {
  closing = true;
  releaseMicrophone();
});
window.addEventListener("pageshow", () => { closing = false; });
