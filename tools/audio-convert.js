/* Local audio conversion. No network endpoint, telemetry, or persistent storage. */
(() => {
  "use strict";
  const SAMPLE_RATE = 44100;
  const MIB = 1024 * 1024;
  const MP3_ENCODER = "lamejs-1.2.7.js";
  const ext = file => file.name.split(".").pop().toLowerCase();

  function sniff(data) {
    const head = String.fromCharCode(...data.subarray(0, 64));
    if (head.startsWith("CTENFDAM")) return "NCM";
    if (/^(RIFF|RF64)/.test(head) && head.slice(8, 12) === "WAVE") return "WAV";
    if (head.startsWith("fLaC")) return "FLAC";
    if (head.startsWith("OggS")) return "OGG";
    if (head.slice(4, 8) === "ftyp" && /^(M4A |isom|mp4[12]|M4B )/.test(head.slice(8))) return "M4A";
    if (head.startsWith("ID3")) return "MP3";
    if (data[0] === 255 && (data[1] & 0xf6) === 0xf0) return "AAC";
    if (data[0] === 255 && (data[1] & 0xe6) === 0xe2 && (data[2] >> 4) < 15) return "MP3";
    return "";
  }

  const pcm16 = sample => {
    const limited = Math.min(1, Math.max(-1, sample));
    return Math.round(limited * (limited < 0 ? 32768 : 32767));
  };
  function waveHeader(bytes, channels) {
    const data = new DataView(bytes.buffer);
    const str = (n, s) => { for (let i = 0; i < s.length; i++) bytes[n+i] = s.charCodeAt(i); };
    str(0,"RIFF"); data.setUint32(4,bytes.length-8,true); str(8,"WAVE"); str(12,"fmt ");
    data.setUint32(16,16,true); data.setUint16(20,1,true); data.setUint16(22,channels,true);
    data.setUint32(24,SAMPLE_RATE,true); data.setUint32(28,SAMPLE_RATE*channels*2,true);
    data.setUint16(32,channels*2,true); data.setUint16(34,16,true);
    str(36,"data"); data.setUint32(40,bytes.length-44,true);
    return data;
  }
  async function encode(job, report, stopped = () => false) {
    const {tracks, format, rate} = job;
    const count = tracks[0].length;
    const mp3 = format === "mp3";
    const parts = [];
    const size = mp3 ? 1152 : 16384;
    const push = bytes => { if (bytes.length) parts.push(bytes); };
    const encoder = mp3 && new globalThis.lamejs.Mp3Encoder(tracks.length, SAMPLE_RATE, rate);
    const wav = mp3 ? null : new Uint8Array(44 + 2*tracks.length*count);
    const view = wav && waveHeader(wav, tracks.length);
    const blocks = mp3 && tracks.map(() => new Int16Array(size));
    let offset = 44, next = 0;
    for (let n = 0; n < count; n += size) {
      const frames = Math.min(size, count - n);
      if (mp3) {
        for (let c = 0; c < tracks.length; c++) {
          for (let k = 0; k < frames; k++) blocks[c][k] = pcm16(tracks[c][n+k]);
        }
        push(encoder.encodeBuffer(...blocks.map(b => b.subarray(0, frames))));
      } else {
        for (let k = 0; k < frames; k++) {
          for (const channel of tracks) {
            view.setInt16(offset, pcm16(channel[n+k]), true);
            offset += 2;
          }
        }
      }
      if (performance.now() > next) {
        report(Math.min(99, Math.round(100 * (n + frames) / count)));
        if (typeof document !== "undefined") await new Promise(resolve => setTimeout(resolve, 1));
        if (stopped()) throw new Error("已停止转换。");
        next = performance.now() + 60;
      }
    }
    if (mp3) push(encoder.flush());
    return new Blob(mp3 ? parts : [wav], {type:mp3 ? "audio/mpeg" : "audio/wav"});
  }

  // The same file is the worker entry point. It receives only decoded PCM.
  if (typeof document === "undefined") {
    self.onmessage = async event => {
      try {
        if (event.data.format === "mp3") importScripts(MP3_ENCODER);
        const output = await encode(event.data, percent => self.postMessage({percent}));
        self.postMessage({output});
      } catch {
        self.postMessage({failed:true});
      }
    };
    return;
  }
  const mainURL = document.currentScript.src;
  const byId = id => document.getElementById(id);
  const input = byId("files"), list = byId("list"), start = byId("start"), drop = byId("drop");
  const settings = byId("settings"), rate = byId("rate");
  const choice = () => document.querySelector('input[name="format"]:checked').value;
  const jobs = [];
  let reading = false, working = false, stopping = false, abortWorker;
  let loadEncoder;

  function prepareEncoder() {
    if (globalThis.lamejs) return Promise.resolve();
    if (!loadEncoder) loadEncoder = new Promise((resolve,reject) => {
      const script = document.createElement("script");
      script.src = new URL(MP3_ENCODER, mainURL).href;
      script.onload = resolve;
      script.onerror = () => { loadEncoder = null; reject(new Error("无法加载 MP3 编码器，请检查本地文件或尝试 WAV。")); };
      document.head.append(script);
    });
    return loadEncoder;
  }
  async function runEncoder(job, report) {
    if (location.protocol !== "file:" && window.top === window && window.Worker) {
      try {
        return await new Promise((resolve, reject) => {
          const worker = new Worker(mainURL);
          const finish = (fn, result) => { worker.terminate(); abortWorker = null; fn(result); };
          abortWorker = () => finish(reject, new Error("已停止转换。"));
          worker.onmessage = ({data}) => {
            if (data.output) finish(resolve, data.output);
            else if (data.failed) finish(reject, new Error("编码器暂不可用。"));
            else report(data.percent);
          };
          worker.onerror = () => finish(reject, new Error("浏览器不支持后台转换。"));
          // Keep the original channel buffers available for the local fallback.
          try { worker.postMessage(job); } catch (error) { finish(reject, error); }
        });
      } catch (err) {
        if (stopping) throw err;
      }
    }
    if (job.format === "mp3") await prepareEncoder();
    return encode(job, report, () => stopping);
  }
  function sampleAudio() {
    const length = Math.round(3.2*SAMPLE_RATE);
    const bytes = new Uint8Array(44 + length*2);
    const view = waveHeader(bytes, 1);
    const notes = [261.63,329.63,392,493.88,523.25,392,329.63,261.63];
    for (let k = 0; k < length; k++) {
      const t = k / SAMPLE_RATE, p = t % 0.4;
      const hz = notes[Math.min(7, Math.floor(t / 0.4))];
      const phase = 2 * Math.PI * hz * p;
      const level = Math.min(p*80,1)*Math.exp(-8*p)*Math.min((0.4-p)*60,1);
      view.setInt16(44+2*k, pcm16((0.42*Math.sin(phase)+0.1*Math.sin(phase*2))*level), true);
    }
    return new File([bytes],"示例 · 晨间和弦.wav",{type:"audio/wav"});
  }
  const humanSize = n => n >= MIB ? (n / MIB).toFixed(2) + " MB" : Math.ceil(n / 1024) + " KB";
  function notify(message) {
    byId("notice").textContent = message;
    byId("notice").hidden = !message;
  }
  function status(item, state, text) {
    item.state = state;
    item.row.dataset.state = state;
    item.message.textContent = text;
    item.progress.hidden = state !== "active";
  }
  function update() {
    const pending = jobs.filter(i => i.state === "ready").length;
    const done = jobs.filter(i => i.state === "done").length;
    byId("count").textContent = "共 " + jobs.length + " 个文件 · " + pending + " 个待转换" + (done ? " · " + done + " 个已完成" : "");
    byId("queue").hidden = jobs.length === 0;
    byId("quality").hidden = choice() === "wav";
    byId("wave").hidden = choice() !== "wav";
    for (const el of [settings,input,byId("choose"),byId("example"),byId("clear"),...list.querySelectorAll(".remove")]) el.disabled = working || reading;
    start.disabled = stopping || reading || (!working && !pending);
    byId("startLabel").textContent = working ? (stopping ? "正在停止…" : "停止转换") :
      reading ? "正在识别…" : done && !pending ? "转换完成" :
      (pending > 1 ? "批量" : "") + "转换为 " + choice().toUpperCase();
  }
  function element(parent, tag, cls, text) {
    const el = document.createElement(tag);
    el.className = cls;
    if (text) el.textContent = text;
    parent.append(el);
    return el;
  }
  function clearOutput(item) {
    const audio = item.result.querySelector("audio");
    if (audio) { audio.pause(); audio.removeAttribute("src"); audio.load(); }
    if (item.url) URL.revokeObjectURL(item.url);
    item.url = null;
    item.result.replaceChildren();
    item.result.hidden = true;
  }
  function remove(item) {
    clearOutput(item);
    item.row.remove();
    jobs.splice(jobs.indexOf(item),1);
    notify("");
    update();
  }
  function newJob(file) {
    const row = element(list,"div","row");
    const top = element(row,"div","rowTop");
    const badge = element(top,"span","type","…");
    const title = element(top,"div","song");
    element(title,"div","fileName",file.name).title = file.name;
    element(title,"div","small",humanSize(file.size));
    const button = element(top,"button","remove","×");
    button.setAttribute("aria-label","移除 " + file.name);
    const message = element(row,"div","status");
    message.setAttribute("role","status");
    const progress = element(row,"progress","progress");
    progress.max = 100;
    progress.setAttribute("aria-label",file.name + " 转换进度");
    const result = element(row,"div","result");
    result.hidden = true;
    const item = {file, row, badge, message, progress, result};
    button.onclick = () => { if (!working && !reading) remove(item); };
    jobs.push(item);
    status(item,"reading","正在读取格式标记…");
    update();
    return item;
  }
  function classify(item, head) {
    const file = item.file;
    item.kind = sniff(head);
    item.badge.textContent = item.kind || "?";
    if (item.kind === "NCM") {
      return status(item, "blocked", "检测到受保护的 NCM。已停止读取，不提供解密或转换。请使用原客户端播放。");
    }
    if (!item.kind) {
      return status(item,"blocked",!file.size ? "这是一个空文件。" : ext(file) === "ncm" ?
        "后缀为 .ncm，但没有识别出完整格式标记。请检查文件是否损坏。" :
        "未识别出支持的音频格式。请使用完整的普通音频文件。");
    }
    if (file.size > 80*MIB) return status(item,"blocked","单个文件超过 80 MB，请换用较小的音频。");
    item.ready = ext(file) === "ncm" ? "后缀是 .ncm，文件头显示为普通 " + item.kind + "。可尝试转换。" : "已识别 " + item.kind + "，可以开始转换。";
    status(item,"ready",item.ready);
  }
  async function addFiles(files) {
    if (working || reading || !files.length) return;
    reading = true;
    notify("");
    let ignored = 0;
    try {
      for (const file of files) {
        if (jobs.length >= 6) { ignored++; continue; }
        const item = newJob(file);
        try {
          const head = new Uint8Array(await file.slice(0,64).arrayBuffer());
          classify(item,head);
        } catch {
          status(item,"blocked","无法读取文件，请检查访问权限或重新选择。");
        }
      }
      if (ignored) notify("每批限 6 个文件，另有 " + ignored + " 个未添加。请清空列表后分批处理。");
    } finally {
      reading = false;
      update();
    }
  }
  function showResult(item, blob, info) {
    clearOutput(item);
    item.url = URL.createObjectURL(blob);
    item.result.hidden = false;
    const player = element(item.result,"audio","preview");
    player.controls = true;
    player.preload = "metadata";
    player.src = item.url;
    player.setAttribute("aria-label","试听 " + item.file.name);
    player.onplay = () => { for (const other of list.querySelectorAll("audio")) if (other !== player) other.pause(); };
    const filename = item.file.name.replace(/\.[^.]+$/,"").replace(/[<>:"/\\|?*\x00-\x1F\u202a-\u202e]/g,"_").trim().slice(0,150) || "audio";
    const type = choice();
    const name = filename + (ext(item.file) === type ? "-转换" : "") + "." + type;
    const download = element(item.result,"a","download","下载 " + type.toUpperCase() + " · " + humanSize(blob.size));
    download.download = name;
    download.href = item.url;
    status(item,"done", info + " · 已完成，可试听或下载。");
  }
  async function readSource(item) {
    return item.file.arrayBuffer();
  }
  async function convert(item) {
    item.progress.removeAttribute("value");
    status(item,"active","正在读取音频…");
    const bytes = await readSource(item);
    if (stopping) return;
    if (!bytes.byteLength) throw new Error("没有可读取的音频。");
    const format = choice();
    const bitrate = Number(rate.value);
    status(item,"active","正在解码…");
    let decoded;
    try {
      const context = new OfflineAudioContext(2,1,SAMPLE_RATE);
      decoded = await context.decodeAudioData(bytes);
    } catch {
      throw new Error("无法解码。请检查文件是否完整，或换用支持该编码的浏览器。");
    }
    if (stopping) return;
    if (!decoded.length || decoded.numberOfChannels > 2 || decoded.duration > 900) throw new Error("请使用 15 分钟以内的单声道或双声道音频。");
    const tracks = Array.from({length:decoded.numberOfChannels}, (_,i) => decoded.getChannelData(i));
    const label = format === "wav" ? "WAV · 16 位 PCM" : "MP3 · " + bitrate + " kbps";
    const info = decoded.duration.toFixed(1) + " 秒 · " + label;
    status(item,"active","正在编码 " + label + "…");
    const output = await runEncoder({tracks,format,rate:bitrate}, percent => { item.progress.value = percent; });
    if (!stopping) showResult(item,output,info);
  }
  start.onclick = async () => {
    if (working) {
      stopping = true;
      if (abortWorker) abortWorker();
      update();
      return;
    }
    notify("");
    working = true;
    update();
    try {
      for (const item of jobs) {
        if (stopping) break;
        if (item.state !== "ready") continue;
        try {
          await convert(item);
        } catch (err) {
          status(item,"error",err.message || "无法转换，请移除并重新选择文件。");
        }
        if (stopping) status(item,"ready","转换已停止，可以重新开始。");
        update();
      }
    } finally {
      working = false;
      stopping = false;
      update();
    }
  };
  settings.onchange = () => {
    for (const item of jobs) {
      if (!item.ready) continue;
      clearOutput(item);
      status(item,"ready",item.ready);
    }
    update();
  };
  byId("choose").onclick = () => input.click();
  input.onchange = () => { addFiles(Array.from(input.files)); input.value = ""; };
  byId("example").onclick = () => addFiles([sampleAudio()]);
  byId("clear").onclick = () => { for (const item of jobs.slice()) remove(item); };
  drop.ondragover = e => { e.preventDefault(); if (!working && !reading) drop.classList.add("drag"); };
  drop.ondragleave = e => { if (!drop.contains(e.relatedTarget)) drop.classList.remove("drag"); };
  drop.ondrop = e => { e.preventDefault(); drop.classList.remove("drag"); addFiles(Array.from(e.dataTransfer.files)); };
  document.addEventListener("dragover",e => e.preventDefault());
  document.addEventListener("drop",e => e.preventDefault());
  window.addEventListener("pagehide", e => {
    if (!e.persisted) for (const item of jobs) if (item.url) URL.revokeObjectURL(item.url);
  });
  update();
})();
