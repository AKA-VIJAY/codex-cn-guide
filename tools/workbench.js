(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const type = location.hash.slice(1);
  const modes = {
    json: ["JSON 原文", ".json,.txt", "校验并格式化", '{"订单号":9007199254740993,"标签":["A B","中文"],"已确认":true}'],
    srt: ["SRT 字幕", ".srt,.txt", "提取文字", "1\n00:00:01,000 --> 00:00:02,500\n<i>今天的温度</i>\n是几度？\n\n2\n00:00:03,000 --> 00:00:04,500\n23"],
    image: ["图片", "image/jpeg,image/png,image/webp", "生成图片"]
  };
  if (!Object.hasOwn(modes,type)) return;
  const [title,accept,action,sample] = modes[type];
  const isPic = type === "image";
  const src = $("src"), dst = $("dst"), save = $("save"), before = $("before"), after = $("after");
  const initial = isPic ? "选择单张静态图片，或载入示例试试。" : "粘贴文字、打开文件或载入示例。";
  let revision = 0, reading = false, stem = "result", original = null, url = "", outputURL = "";
  $("caption").textContent = title;
  $("file").accept = accept;
  $("run").textContent = action;
  $("copy").hidden = $("text-view").hidden = isPic;
  $("image-view").hidden = !isPic;
  $(type).hidden = false;
  src.placeholder = "在此粘贴" + title;
  function status(message, error = false) {
    $("status").classList.toggle("error", error);
    $("status").textContent = message;
  }
  status(initial);
  function invalidate() {
    revision++;
    if (outputURL) URL.revokeObjectURL(outputURL);
    outputURL = "";
    save.hidden = true;
    save.removeAttribute("href");
    dst.value = $("size").textContent = "";
    after.hidden = $("copy").disabled = true;
    after.removeAttribute("src");
    $("wait").hidden = false;
    status("准备好后点击“" + action + "”。");
  }
  function clear() {
    invalidate();
    if (url) URL.revokeObjectURL(url);
    original = null;
    reading = false;
    $("run").disabled = src.readOnly = false;
    url = src.value = $("file").value = $("original").textContent = "";
    before.removeAttribute("src");
    before.hidden = true;
    $("hint").hidden = false;
    $("name").textContent = "也可以将文件拖到这里";
    stem = "result";
    status(initial);
  }
  function ready(blob, ext) {
    outputURL = URL.createObjectURL(blob);
    save.href = outputURL;
    save.download = stem + "-output." + ext;
    save.textContent = "下载 " + ext.toUpperCase();
    save.hidden = false;
  }

  // Parse for validation only. Reformat the original tokens so long numbers,
  // duplicate keys and escape sequences survive the round trip.
  function formatJSON(raw) {
    try { JSON.parse(raw); }
    catch (err) {
      const offset = /position (\d+)/i.exec(err.message);
      let where = "";
      if (offset) {
        const rows = raw.slice(0, Number(offset[1])).split("\n");
        where = "第 " + rows.length + " 行，第 " + (rows.at(-1).length+1) + " 列。";
      }
      throw new Error("JSON 语法有误。" + where + "检查引号、括号和末尾逗号。 " + err.message);
    }
    const width = Number($("indent").value);
    let out = "", depth = 0, previous = "";
    const br = () => width ? "\n" + " ".repeat(depth*width) : "";
    for (const match of raw.matchAll(/"(?:\\[\s\S]|[^"\\])*"|[^\s"{}\[\],:]+|[{}\[\],:]/g)) {
      const t = match[0];
      const closing = t === "}" || t === "]";
      const justOpened = previous === "{" || previous === "[";
      if (closing) depth--;
      if ((closing && !justOpened) || (!closing && justOpened) || previous === ",") out += br();
      out += t === ":" && width ? ": " : t;
      if (t === "{" || t === "[") depth++;
      if (depth > 512 || out.length > 8_000_000) throw new Error("嵌套或结果过大，请分段处理。");
      previous = t;
    }
    return out;
  }

  function subtitles(raw) {
    const stamp = /^(\d{1,}:[0-5]\d:[0-5]\d[,.]\d{3})\s*-->\s*\d+:[0-5]\d:[0-5]\d[,.]\d{3}(?:\s+.*)?$/;
    const lines = $("lines").value;
    const cues = [];
    const blocks = raw.trim().split(/\n[ \t]*\n+/);
    let skipped = 0;
    for (const block of blocks) {
      const rows = block.trim().split("\n");
      const i = /^\d+$/.test(rows[0].trim()) ? 1 : 0;
      const m = stamp.exec((rows[i] || "").trim());
      if (!m) { skipped++; continue; }
      if (rows.slice(i + 1).some(s => stamp.test(s.trim()))) {
        throw new Error("两条字幕之间缺少空行，请补上分隔再试。");
      }
      let body = rows.slice(i + 1).map(s => s.trim()).join(lines === "keep" ? "\n" : " ");
      if ($("strip").checked) body = body.replace(/<\/?(?:i|b|u|s|font)(?:\s[^>]*)?>/gi,"").trim();
      if (!body) { skipped++; continue; }
      cues.push(($("time").checked ? "[" + m[1] + "] " : "") + body);
    }
    if (!cues.length) throw new Error("没有找到可读的 SRT 字幕。请检查时间轴和字幕间的空行，或载入示例对照。");
    dst.value = cues.join(lines === "keep" ? "\n\n" : lines === "cue" ? "\n" : " ");
    status("已提取 " + cues.length + " 条字幕。" + (skipped ? "有 " + skipped + " 个空白或格式异常的段落未导出，请对照原文。" : ""), skipped>0);
  }
  const bytes = n => n < 1024 ? n + " B" : n < 1048576 ? (n/1024).toFixed(1)+" KB" : (n/1048576).toFixed(2)+" MB";
  const describe = (w,h,b) => w + " × " + h + " px · " + bytes(b.size);
  function encode(canvas, mime, quality) {
    return new Promise((resolve,reject) => canvas.toBlob(blob => {
      if (!blob || blob.type !== mime) reject(new Error("该浏览器无法生成这种格式，请改选 PNG 或 JPG。"));
      else resolve(blob);
    },mime,quality));
  }
  async function convertImage(ticket) {
    if (!original) throw new Error("请先选一张图片。");
    if (!$("edge").value || !$("edge").checkValidity()) throw new Error("最长边应为 1 至 8192 之间的整数。");
    const w = before.naturalWidth, h = before.naturalHeight;
    const ratio = Math.min(1, Number($("edge").value)/Math.max(w,h));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(w*ratio));
    canvas.height = Math.max(1, Math.round(h*ratio));
    if (canvas.width*canvas.height > 16000000) throw new Error("结果超过 1600 万像素，请调低最长边。");
    const ctx = canvas.getContext("2d");
    const fmt = $("format").value;
    ctx.imageSmoothingQuality = "high";
    if (fmt === "jpeg") {
      ctx.fillStyle = "#fff";
      ctx.fillRect(0,0,canvas.width,canvas.height);
    }
    ctx.drawImage(before,0,0,canvas.width,canvas.height);
    const blob = await encode(canvas, "image/"+fmt, Number($("quality").value)/100);
    if (revision !== ticket) return;
    ready(blob,fmt === "jpeg" ? "jpg" : fmt);
    after.src = outputURL;
    after.hidden = false;
    $("wait").hidden = true;
    $("size").textContent = describe(canvas.width,canvas.height,blob);
    const saved = 100*(1-blob.size/original.size);
    status(saved>0 ? "比原图节省 " + saved.toFixed(1) + "%，请预览后下载。" : "文件没有变小，可降低质量或缩短最长边。");
  }

  async function run() {
    if (reading) return;
    invalidate();
    const ticket = revision;
    try {
      if (isPic) {
        status("正在生成图片…");
        await convertImage(ticket);
        return;
      }
      const raw = src.value.replace(/^\uFEFF/,"");
      if (!raw.trim()) throw new Error("请先输入内容或载入示例。");
      if (raw.length > 2000000) throw new Error("请分成每段不超过 200 万字符的小文件。");
      if (type === "json") {
        dst.value = formatJSON(raw);
        status("JSON 语法有效，保留原始数字与键名。输出 " + dst.value.length + " 个字符。");
      } else subtitles(raw);
      ready(new Blob([dst.value], {type:type === "json" ? "application/json" : "text/plain;charset=utf-8"}), type === "json" ? "json" : "txt");
      $("copy").disabled = false;
    } catch (err) {
      if (ticket === revision) status(err.message,true);
    }
  }
  async function read(file) {
    if (!file) return;
    clear();
    const ticket = revision;
    reading = src.readOnly = $("run").disabled = true;
    $("name").textContent = file.name;
    stem = file.name.replace(/\.[^.]+$/, "") || "result";
    status("正在读取文件…");
    try {
      if (isPic) {
        if (!["image/jpeg","image/png","image/webp"].includes(file.type) || file.size>20*1024*1024)
          throw new Error("请选择 20 MB 以内的静态 JPG、PNG 或 WebP 图片。");
        const probe = new Image();
        url = URL.createObjectURL(file);
        probe.src = url;
        await probe.decode();
        if (revision !== ticket) return;
        if (probe.naturalWidth*probe.naturalHeight > 48000000) throw new Error("原图超过 4800 万像素，请先缩小图片。");
        before.src = url;
        await before.decode();
        if (revision !== ticket) return;
        original = file;
        before.hidden = false;
        $("hint").hidden = true;
        $("original").textContent = describe(before.naturalWidth,before.naturalHeight,file);
      } else {
        if (file.size>2*1024*1024) throw new Error("请使用 2 MB 以内的 UTF-8 文本文件。");
        const buffer = await file.arrayBuffer();
        if (revision !== ticket) return;
        try { src.value = new TextDecoder("utf-8",{fatal:true}).decode(buffer); }
        catch { throw new Error("无法按 UTF-8 读取，请将文本另存为 UTF-8 后再导入。"); }
      }
      reading = src.readOnly = $("run").disabled = false;
      await run();
    } catch (err) {
      if (revision !== ticket) return;
      clear();
      status(err.name==="EncodingError" ? "图片读取失败，请检查文件是否完整。" : err.message,true);
    }
  }
  $("example").onclick = async () => {
    clear();
    if (!isPic) { src.value = sample; run(); return; }
    const ticket = revision;
    const c = document.createElement("canvas");
    c.width = 1200;
    c.height = 720;
    const ctx = c.getContext("2d");
    const gradient = ctx.createLinearGradient(0,0,1200,720);
    gradient.addColorStop(0,"#0f342d");
    gradient.addColorStop(1,"#43da9c");
    ctx.fillStyle = gradient;
    ctx.fillRect(0,0,1200,720);
    ctx.fillStyle = "#f7f6de";
    ctx.font = "bold 120px monospace";
    ctx.fillText(">_ CODEX",105,380);
    ctx.font = "34px monospace";
    ctx.fillText("1200 x 720   /   ORIGINAL",110,475);
    const blob = await encode(c,"image/png");
    if (revision === ticket) read(new File([blob],"example.png",{type:blob.type}));
  };
  $("run").onclick = run;
  $("clear").onclick = clear;
  $("file").onchange = e => read(e.target.files[0]);
  src.oninput = invalidate;
  $("settings").oninput = () => {
    $("q").textContent = $("quality").value + "%";
    $("quality-wrap").hidden = $("format").value === "png";
    if (!reading) invalidate();
  };
  $("copy").onclick = () => {
    dst.focus();
    dst.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch {}
    status(ok ? "已复制结果。" : "已选中结果，请使用系统的复制功能。");
  };
  for (const event of ["dragover","dragleave","drop"]) {
    document.addEventListener(event, e => {
      e.preventDefault();
      $("surface").classList.toggle("over",event==="dragover");
      if (event==="drop") {
        if (e.dataTransfer.files.length!==1) status("请一次拖入一个文件。",true);
        else read(e.dataTransfer.files[0]);
      }
    });
  }
})();
