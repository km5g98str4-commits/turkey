/* Files section — local, no backend. Stores small docs in localStorage (base64).
   NOTE: browser localStorage caps around ~5MB; large files are rejected with a message. */
window.TT = window.TT || {};
TT.files = {};

TT.files.init = function () {
  const KEY = "tt_files";
  const drop = document.getElementById("filesDrop");
  const input = document.getElementById("filesInput");
  const list = document.getElementById("filesList");
  if (!drop || !input || !list) return;

  const iconFor = (type, name) => {
    if (type.includes("pdf")) return "📄";
    if (type.includes("image")) return "🖼️";
    if (/\.(doc|docx)$/i.test(name)) return "📝";
    return "📎";
  };
  const fmtSize = (b) => (b > 1e6 ? (b / 1e6).toFixed(1) + " MB" : (b / 1e3).toFixed(0) + " KB");
  const read = () => JSON.parse(localStorage.getItem(KEY) || "[]");
  const write = (arr) => localStorage.setItem(KEY, JSON.stringify(arr));

  const draw = () => {
    const files = read();
    list.innerHTML = "";
    if (!files.length) { list.innerHTML = '<p class="note-inline">لا توجد ملفات بعد. ارفع التذاكر، الحجوزات، التأمين…</p>'; return; }
    files.forEach((f, i) => {
      const row = TT.util.el("div", "file-item");
      row.innerHTML = `<span class="fi-ic">${f.icon}</span>
        <a class="fi-name" href="${f.data}" download="${f.name}">${f.name}</a>
        <span class="fi-size num">${f.size}</span>
        <button class="btn btn-ghost btn-sm" data-del="${i}">حذف</button>`;
      row.querySelector("[data-del]").addEventListener("click", () => {
        const arr = read(); arr.splice(i, 1); write(arr); draw();
      });
      list.appendChild(row);
    });
  };

  const add = (fileList) => {
    const arr = read();
    Array.from(fileList).forEach((file) => {
      if (file.size > 3.5e6) { alert(`الملف «${file.name}» كبير جدًا للتخزين المحلي (الحد ~3.5MB).`); return; }
      const reader = new FileReader();
      reader.onload = () => {
        arr.push({ name: file.name, size: fmtSize(file.size), icon: iconFor(file.type, file.name), data: reader.result });
        write(arr); draw();
      };
      reader.readAsDataURL(file);
    });
  };

  drop.addEventListener("click", () => input.click());
  input.addEventListener("change", (e) => add(e.target.files));
  ["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("drag"); }));
  ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove("drag"); }));
  drop.addEventListener("drop", (e) => add(e.dataTransfer.files));

  draw();
};
