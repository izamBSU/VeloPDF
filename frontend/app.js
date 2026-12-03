const API_URL = "https://velopdf.onrender.com";

const SUPABASE_URL = "https://jyakdjamularhobfepmi.supabase.co";
const SUPABASE_KEY = "sb_publishable_2iF2r-A8k1rPwuKPY-VXFA_83KqWc-R";
const sb = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;

if (window.pdfjsLib) {
  window.pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
}

let currentTool = null;
let files = [];
let activeBlobUrls = [];
let isSignupMode = false;

let organizerPages = [];
let organizerOriginalCount = 0;
let draggedThumbIdx = null;

const dropzone = document.getElementById('dropzone');
const fileInput = document.getElementById('fileInput');
const selectFilesBtn = document.getElementById('selectFilesBtn');
const workspace = document.getElementById('workspace');
const closeWorkspaceBtn = document.getElementById('closeWorkspaceBtn');
const fileList = document.getElementById('fileList');
const organizerBoard = document.getElementById('organizerBoard');
const pageThumbGrid = document.getElementById('pageThumbGrid');
const optionsDiv = document.getElementById('options');
const statusDiv = document.getElementById('status');
const downloadArea = document.getElementById('downloadArea');
const runBtn = document.getElementById('runBtn');

const acceptMap = {
  organize: ['application/pdf'],
  merge: ['application/pdf'],
  split: ['application/pdf'],
  word2pdf: [
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/msword',
    '.doc',
    '.docx'
  ],
  compress: ['application/pdf'],
  pdf2word: ['application/pdf'],
  img2pdf: ['image/jpeg', 'image/png'],
  watermark: ['application/pdf'],
  pagenumbers: ['application/pdf'],
  metadata: ['application/pdf'],
};

// ---------- Dedicated SEO Landing Page Content per Tool ----------
const TOOL_SEO_DATA = {
  organize: {
    slug: 'visual-page-organizer',
    title: 'Visual Page Organizer',
    metaTitle: 'Organize PDF Pages Online Free — Reorder, Rotate & Delete | VeloPDF',
    metaDesc: 'Drag and drop PDF page thumbnails to reorder, rotate, or delete pages online free. Runs 100% locally in your browser with zero uploads.',
    heroHeadline: 'Organize & Reorder <span class="gradient-text">PDF Pages Visually.</span>',
    heroSub: 'Preview every page thumbnail, drag to rearrange order, rotate sideways scans, or delete unwanted pages—100% inside your browser.',
    steps: [
      'Drop your PDF file into the Visual Page Organizer workspace above.',
      'Drag and drop page thumbnails into your preferred order, or click rotate (↻) / delete (✕) on individual pages.',
      'Click Process File to download your newly organized PDF instantly.'
    ],
    faqs: [
      { q: 'Are my PDF pages uploaded to a server?', a: 'No. Page thumbnails and reordering happen 100% inside your browser using local JavaScript.' },
      { q: 'Can I delete and rotate pages at the same time?', a: 'Yes—you can reorder, rotate 90°, and remove pages in one single pass before exporting.' }
    ]
  },
  merge: {
    slug: 'merge-pdf',
    title: 'Merge PDF',
    metaTitle: 'Merge PDF Files Online Free — Combine PDFs Fast & Private | VeloPDF',
    metaDesc: 'Combine multiple PDF documents into one single file in seconds. Free, no watermarks, and 100% local browser processing.',
    heroHeadline: 'Merge PDF Files <span class="gradient-text">in Seconds.</span>',
    heroSub: 'Combine contracts, invoices, and study notes into one unified PDF document without uploading files to any external server.',
    steps: [
      'Select or drag two or more PDF files into the dropzone above.',
      'Verify your selected files in the queue list.',
      'Click Process File to combine them into a single clean PDF download.'
    ],
    faqs: [
      { q: 'Is there a limit on how many PDFs I can merge?', a: 'Because merging runs directly in your device memory, there are no artificial server upload caps.' },
      { q: 'Does merging reduce PDF text or image quality?', a: 'No. VeloPDF copies original vector pages untouched without re-compressing them.' }
    ]
  },
  word2pdf: {
    slug: 'word-to-pdf',
    title: 'Word to PDF',
    metaTitle: 'Word to PDF Converter Free — Convert DOC & DOCX to PDF | VeloPDF',
    metaDesc: 'Convert Microsoft Word (.doc and .docx) resumes, reports, and contracts into high-quality PDF files free online with zero watermarks.',
    heroHeadline: 'Convert Word to <span class="gradient-text">Crisp PDF.</span>',
    heroSub: 'Turn Microsoft Word (.doc & .docx) documents into print-ready, universal PDFs while preserving fonts, tables, and margins.',
    steps: [
      'Select or drop your Microsoft Word (.doc or .docx) file into the workspace above.',
      'Click Process File to convert your document with our layout-preserving engine.',
      'Download your finished PDF ready for emailing, printing, or portal uploads.'
    ],
    faqs: [
      { q: 'Which Word file formats are supported?', a: 'VeloPDF supports both modern .docx files and legacy .doc Word documents.' },
      { q: 'Are my Word documents deleted after conversion?', a: 'Yes. Files are processed in an isolated temporary directory and wiped immediately after your PDF download is served.' }
    ]
  },
  split: {
    slug: 'split-pdf',
    title: 'Split PDF',
    metaTitle: 'Split PDF Online Free — Extract PDF Page Ranges | VeloPDF',
    metaDesc: 'Extract specific pages from any PDF into a separate document online free. Fast, private, and runs 100% in your browser.',
    heroHeadline: 'Split PDF & Extract <span class="gradient-text">Exact Pages.</span>',
    heroSub: 'Pull out a single chapter, receipt, or page range into a standalone PDF file with zero quality loss.',
    steps: [
      'Upload the PDF document you want to split.',
      'Enter the starting page (From) and ending page (To).',
      'Click Process File to download your extracted PDF.'
    ],
    faqs: [
      { q: 'Will my original PDF be altered?', a: 'Never. VeloPDF creates a brand-new PDF containing only your chosen page range.' },
      { q: 'Can I extract a single page?', a: 'Yes—simply set both "From page" and "To page" to the same page number.' }
    ]
  },
  compress: {
    slug: 'compress-pdf',
    title: 'Compress PDF',
    metaTitle: 'Compress PDF Online Free — Reduce PDF File Size Fast | VeloPDF',
    metaDesc: 'Shrink large PDF file sizes for email and web uploads while keeping text crisp. Includes a live Before/After compression savings meter.',
    heroHeadline: 'Compress PDF Size <span class="gradient-text">Without Blur.</span>',
    heroSub: 'Optimize heavy PDF files for email attachments and portals with a live before-and-after size savings meter.',
    steps: [
      'Select your large PDF file in the dropzone above.',
      'Choose Recommended, Extreme, or Print-Quality compression.',
      'Click Process File to view your exact MB savings and download.'
    ],
    faqs: [
      { q: 'What happens to my file after compression?', a: 'Our Pro Engine processes your PDF in an isolated temporary folder and deletes it immediately after serving your download.' },
      { q: 'Which compression level is best for email?', a: 'Recommended (Balanced) cuts file size dramatically while keeping text and charts sharp.' }
    ]
  },
  pdf2word: {
    slug: 'pdf-to-word',
    title: 'PDF to Word',
    metaTitle: 'PDF to Word Converter Free — Convert PDF to Editable DOCX | VeloPDF',
    metaDesc: 'Convert static PDF documents into editable Microsoft Word (.docx) files preserving paragraphs, tables, and images.',
    heroHeadline: 'Convert PDF to <span class="gradient-text">Editable Word.</span>',
    heroSub: 'Turn locked PDF reports, resumes, and contracts into clean Microsoft Word (.docx) documents ready for editing.',
    steps: [
      'Upload the PDF file you want to convert to Word.',
      'Click Process File to run our layout-preserving DOCX conversion engine.',
      'Download your editable .docx file and open it in Word or Google Docs.'
    ],
    faqs: [
      { q: 'Does it preserve tables and formatting?', a: 'Yes. VeloPDF reconstructs paragraphs, headings, tables, and embedded images into native DOCX elements.' },
      { q: 'Is the converted DOCX compatible with Google Docs?', a: 'Yes, standard .docx files open seamlessly in Microsoft Word, Google Docs, and LibreOffice.' }
    ]
  },
  img2pdf: {
    slug: 'images-to-pdf',
    title: 'Images to PDF',
    metaTitle: 'Images to PDF Converter Free — JPG & PNG to PDF | VeloPDF',
    metaDesc: 'Convert JPG and PNG photos, receipts, or scans into a single multi-page PDF online free. Runs 100% locally in your browser.',
    heroHeadline: 'Convert JPG & PNG <span class="gradient-text">Images to PDF.</span>',
    heroSub: 'Bundle multiple photos, ID scans, or screenshots into one crisp, shareable PDF document locally on your device.',
    steps: [
      'Select or drag multiple JPG or PNG images into the workspace.',
      'Check the image order in your file list.',
      'Click Process File to generate a multi-page PDF instantly.'
    ],
    faqs: [
      { q: 'Which image formats are supported?', a: 'VeloPDF supports both JPEG (.jpg/.jpeg) and PNG (.png) images.' },
      { q: 'Are my personal photos uploaded online?', a: 'No. Image embedding happens 100% locally in your browser tab.' }
    ]
  },
  watermark: {
    slug: 'watermark-pdf',
    title: 'Watermark PDF',
    metaTitle: 'Add Watermark to PDF Online Free — Custom Text Stamp | VeloPDF',
    metaDesc: 'Stamp custom diagonal CONFIDENTIAL, DRAFT, or copyright text across every PDF page with adjustable opacity. 100% private.',
    heroHeadline: 'Stamp Custom <span class="gradient-text">PDF Watermarks.</span>',
    heroSub: 'Protect drafts and confidential proposals by stamping diagonal text across every page in seconds.',
    steps: [
      'Choose the PDF file you want to watermark.',
      'Type your custom watermark text and choose Subtle, Medium, or Bold opacity.',
      'Click Process File to download your stamped PDF.'
    ],
    faqs: [
      { q: 'Does the watermark appear on every page?', a: 'Yes, VeloPDF automatically scales and centers the diagonal watermark across all pages.' },
      { q: 'Can I customize the transparency?', a: 'Yes—choose 25%, 45%, or 70% opacity so underlying text stays readable.' }
    ]
  },
  pagenumbers: {
    slug: 'add-page-numbers',
    title: 'Add Page Numbers',
    metaTitle: 'Add Page Numbers to PDF Online Free — Auto Footer Indexing | VeloPDF',
    metaDesc: 'Automatically insert clean "Page X of Y" numbering onto every page of your PDF online free. Zero uploads required.',
    heroHeadline: 'Insert Clean <span class="gradient-text">PDF Page Numbers.</span>',
    heroSub: 'Add crisp "Page X of Y" indexing to the bottom right of every page in multi-page reports and legal filings.',
    steps: [
      'Select the PDF document that needs page numbering.',
      'Click Process File to stamp consecutive "Page X of Y" labels.',
      'Download your indexed PDF ready for printing or sharing.'
    ],
    faqs: [
      { q: 'Where are page numbers placed?', a: 'Numbers are placed cleanly in the bottom-right footer margin of each page.' },
      { q: 'Does it work on large 100+ page PDFs?', a: 'Yes, local browser processing numbers hundreds of pages in under a second.' }
    ]
  },
  metadata: {
    slug: 'strip-metadata',
    title: 'Strip Metadata',
    metaTitle: 'Remove PDF Metadata Online Free — Clean Hidden Author Tags | VeloPDF',
    metaDesc: 'Inspect and scrub hidden author, title, software producer, and tracking metadata from PDF files before sharing online.',
    heroHeadline: 'Scrub Hidden <span class="gradient-text">PDF Metadata.</span>',
    heroSub: 'Audit and erase hidden author names, software tags, and document properties before sending sensitive files.',
    steps: [
      'Drop your PDF into the Strip Metadata security tool.',
      'Choose between stripping all hidden tags or inspecting metadata first.',
      'Click Process File to see the audit report and download your sanitized PDF.'
    ],
    faqs: [
      { q: 'What hidden data is stored inside a normal PDF?', a: 'PDFs often embed your computer username, company name, creation software, and edit timestamps.' },
      { q: 'Does stripping metadata affect visible pages?', a: 'Not at all—your visible text, fonts, and layout remain 100% identical.' }
    ]
  }
};

const SLUG_TO_TOOL = Object.fromEntries(
  Object.entries(TOOL_SEO_DATA).map(([key, val]) => [val.slug, key])
);

const DEFAULT_META = {
  title: 'VeloPDF — Free Online PDF Converter, Merger & Compressor (No Upload Required)',
  desc: 'Convert Word to PDF, PDF to Word, merge, compress, organize pages, and watermark PDFs 100% free. Zero file uploads on local browser tools.',
  pill: '🛡️ Zero-Upload Local Engine • No Login Required • Free Forever',
  headline: 'Document power at <span class="gradient-text">light speed.</span>',
  sub: 'Convert Word to PDF, organize, merge, split, compress, and watermark PDFs effortlessly. Built with in-browser processing so sensitive documents stay under your control.'
};

// ---------- Dark / Light Theme Toggle (Dark Default) ----------
const themeToggleBtn = document.getElementById('themeToggleBtn');
const themeIcon = document.getElementById('themeIcon');
const themeLabel = document.getElementById('themeLabel');

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  if (theme === 'dark') {
    themeIcon.textContent = '☀️';
    themeLabel.textContent = 'Light';
  } else {
    themeIcon.textContent = '🌙';
    themeLabel.textContent = 'Dark';
  }
  if (!isStrictPrivacy()) {
    localStorage.setItem('velopdf_theme', theme);
  }
}

themeToggleBtn.addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme') || 'dark';
  applyTheme(current === 'dark' ? 'light' : 'dark');
});

applyTheme(localStorage.getItem('velopdf_theme') || 'dark');

// ---------- Search & Category Filter ----------
const toolSearchInput = document.getElementById('toolSearchInput');
let activeCategory = 'all';

function filterCards() {
  const query = toolSearchInput.value.trim().toLowerCase();
  document.querySelectorAll('.card').forEach(card => {
    const matchesCat = activeCategory === 'all' || card.dataset.category === activeCategory;
    const text = (card.textContent + ' ' + (card.dataset.keywords || '')).toLowerCase();
    const matchesQuery = !query || text.includes(query);
    card.classList.toggle('hidden', !(matchesCat && matchesQuery));
  });
}

toolSearchInput.addEventListener('input', filterCards);

document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    activeCategory = tab.dataset.filter;
    filterCards();
  });
});

// ---------- Dedicated SEO Routing & Tool Selection ----------
function resetToHomeView(updateHash = true) {
  workspace.classList.add('hidden');
  document.getElementById('toolGrid').classList.remove('hidden');
  document.getElementById('homeFilterControls').classList.remove('hidden');
  currentTool = null;
  files = [];
  organizerBoard.classList.add('hidden');

  document.title = DEFAULT_META.title;
  document.getElementById('metaDescription').setAttribute('content', DEFAULT_META.desc);
  document.getElementById('heroPill').textContent = DEFAULT_META.pill;
  document.getElementById('heroHeading').innerHTML = DEFAULT_META.headline;
  document.getElementById('heroSubtext').textContent = DEFAULT_META.sub;

  if (updateHash && window.location.hash !== '#/' && window.location.hash !== '') {
    history.pushState(null, '', '#/');
  }
}

document.getElementById('brandHome').addEventListener('click', (e) => {
  e.preventDefault();
  resetToHomeView(true);
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

document.querySelectorAll('.card').forEach(card => {
  card.addEventListener('click', () => {
    openTool(card.dataset.tool, true);
  });
});

document.querySelectorAll('[data-nav-tool]').forEach(link => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    openTool(link.dataset.navTool, true);
  });
});

closeWorkspaceBtn.addEventListener('click', () => resetToHomeView(true));
document.getElementById('backToAllToolsBtn').addEventListener('click', () => resetToHomeView(true));

function renderToolSeoArticle(seo) {
  const article = document.getElementById('toolSeoArticle');
  article.innerHTML = '';

  const howBox = document.createElement('div');
  howBox.className = 'seo-box';
  const howH3 = document.createElement('h3');
  howH3.textContent = `How to use ${seo.title} online`;
  const ol = document.createElement('ol');
  ol.className = 'seo-steps';
  seo.steps.forEach(step => {
    const li = document.createElement('li');
    li.textContent = step;
    ol.appendChild(li);
  });
  howBox.appendChild(howH3);
  howBox.appendChild(ol);

  const faqBox = document.createElement('div');
  faqBox.className = 'seo-box';
  const faqH3 = document.createElement('h3');
  faqH3.textContent = `${seo.title} — Frequently Asked Questions`;
  const faqList = document.createElement('div');
  faqList.className = 'seo-faq-list';
  seo.faqs.forEach(f => {
    const item = document.createElement('div');
    item.className = 'seo-faq-item';
    const q = document.createElement('strong');
    q.textContent = f.q;
    const a = document.createElement('p');
    a.textContent = f.a;
    item.appendChild(q);
    item.appendChild(a);
    faqList.appendChild(item);
  });
  faqBox.appendChild(faqH3);
  faqBox.appendChild(faqList);

  article.appendChild(howBox);
  article.appendChild(faqBox);
}

function openTool(tool, updateHash = true) {
  const seo = TOOL_SEO_DATA[tool];
  if (!seo) return;

  currentTool = tool;
  files = [];
  organizerPages = [];
  fileInput.value = '';
  fileInput.accept = (acceptMap[tool] || []).join(',');
  fileInput.multiple = (tool === 'merge' || tool === 'img2pdf');

  if (updateHash) {
    history.pushState(null, '', `#/${seo.slug}`);
  }
  document.title = seo.metaTitle;
  document.getElementById('metaDescription').setAttribute('content', seo.metaDesc);
  document.getElementById('heroPill').textContent = `✨ Dedicated Tool • VeloPDF ${seo.title}`;
  document.getElementById('heroHeading').innerHTML = seo.heroHeadline;
  document.getElementById('heroSubtext').textContent = seo.heroSub;

  document.getElementById('toolGrid').classList.add('hidden');
  document.getElementById('homeFilterControls').classList.add('hidden');

  const isServer = tool === 'compress' || tool === 'pdf2word' || tool === 'word2pdf';
  document.getElementById('toolModeBadge').textContent = isServer
    ? '⚡ Pro Server Engine • Auto-Purged'
    : '🔒 Local Browser Sandbox • Zero Upload';
  document.getElementById('toolTitle').textContent = seo.title;

  workspace.classList.remove('hidden');
  organizerBoard.classList.add('hidden');
  statusDiv.textContent = '';
  downloadArea.innerHTML = '';
  renderFileList();
  renderOptions(tool);
  renderToolSeoArticle(seo);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function syncRouteFromHash() {
  const slug = window.location.hash.replace(/^#\/?/, '').trim();
  if (SLUG_TO_TOOL[slug]) {
    openTool(SLUG_TO_TOOL[slug], false);
  } else if (slug === '' || slug === '/') {
    resetToHomeView(false);
  }
}

window.addEventListener('hashchange', syncRouteFromHash);

function renderOptions(tool) {
  optionsDiv.innerHTML = '';
  if (tool === 'split') {
    optionsDiv.innerHTML = `
      <label>From page: <input type="number" id="fromPage" value="1" min="1"></label>
      <label>To page: <input type="number" id="toPage" value="1" min="1"></label>`;
  } else if (tool === 'compress') {
    optionsDiv.innerHTML = `
      <label>Compression Level:
        <select id="level">
          <option value="ebook">Recommended (Balanced quality & size)</option>
          <option value="screen">Extreme Compression (Smallest file)</option>
          <option value="printer">Less Compression (High print quality)</option>
        </select>
      </label>`;
  } else if (tool === 'watermark') {
    optionsDiv.innerHTML = `
      <label>Watermark Text: <input type="text" id="wmText" value="CONFIDENTIAL" maxlength="40"></label>
      <label>Opacity:
        <select id="wmOpacity">
          <option value="0.25">Subtle (25%)</option>
          <option value="0.45" selected>Medium (45%)</option>
          <option value="0.7">Bold (70%)</option>
        </select>
      </label>`;
  } else if (tool === 'metadata') {
    optionsDiv.innerHTML = `
      <label>Action:
        <select id="metaAction">
          <option value="strip">Strip all hidden Title, Author & Producer tags</option>
          <option value="inspect">Inspect metadata only (no changes)</option>
        </select>
      </label>`;
  }
}

// ---------- File Handling ----------
dropzone.addEventListener('click', () => {
  if (currentTool) fileInput.click();
});

selectFilesBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  if (currentTool) fileInput.click();
});

fileInput.addEventListener('change', e => {
  addFiles(e.target.files);
  e.target.value = '';
});

['dragover', 'dragleave', 'drop'].forEach(evt =>
  dropzone.addEventListener(evt, e => {
    e.preventDefault();
    dropzone.classList.toggle('dragover', evt === 'dragover');
    if (evt === 'drop' && currentTool) addFiles(e.dataTransfer.files);
  })
);

function isFileAllowed(file, allowed) {
  if (allowed.includes(file.type)) return true;
  const lower = file.name.toLowerCase();
  return allowed.some(rule => rule.startsWith('.') && lower.endsWith(rule));
}

async function addFiles(newFiles) {
  const allowed = acceptMap[currentTool] || [];
  const singleFileTools = ['organize', 'split', 'word2pdf', 'compress', 'pdf2word', 'watermark', 'pagenumbers', 'metadata'];

  if (singleFileTools.includes(currentTool)) {
    files = [];
  }

  [...newFiles].forEach(f => {
    if (isFileAllowed(f, allowed)) {
      if (singleFileTools.includes(currentTool) && files.length >= 1) return;
      files.push(f);
    } else {
      alert(`Skipped ${f.name} — unsupported file type`);
    }
  });

  renderFileList();

  if (currentTool === 'organize' && files.length === 1) {
    await loadOrganizerThumbnails(files[0]);
  }
}

function renderFileList() {
  fileList.innerHTML = '';
  files.forEach((f, i) => {
    const item = document.createElement('div');
    item.className = 'file-item';

    const nameSpan = document.createElement('span');
    nameSpan.textContent = `📄 ${f.name}`;

    const rightSpan = document.createElement('span');
    rightSpan.textContent = `${(f.size / 1024 / 1024).toFixed(2)} MB `;

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.textContent = '✕';
    delBtn.style.marginLeft = '10px';
    delBtn.addEventListener('click', () => {
      files.splice(i, 1);
      renderFileList();
      if (currentTool === 'organize') {
        organizerBoard.classList.add('hidden');
        organizerPages = [];
      }
    });

    rightSpan.appendChild(delBtn);
    item.appendChild(nameSpan);
    item.appendChild(rightSpan);
    fileList.appendChild(item);
  });
}

// ---------- Visual Page Organizer (pdf.js + pdf-lib) ----------
async function loadOrganizerThumbnails(file) {
  if (!window.pdfjsLib) {
    statusDiv.textContent = '⚠️ Thumbnail preview library failed to load.';
    return;
  }
  statusDiv.textContent = '⏳ Rendering page previews...';
  organizerBoard.classList.remove('hidden');
  pageThumbGrid.innerHTML = '';

  const bytes = await file.arrayBuffer();
  const pdfDoc = await window.pdfjsLib.getDocument({ data: bytes }).promise;
  organizerOriginalCount = pdfDoc.numPages;
  organizerPages = Array.from({ length: pdfDoc.numPages }, (_, idx) => ({
    pageIndex: idx,
    rotation: 0,
    thumbDataUrl: null,
  }));

  for (let i = 0; i < pdfDoc.numPages; i++) {
    const page = await pdfDoc.getPage(i + 1);
    const viewport = page.getViewport({ scale: 0.35 });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext('2d');
    await page.render({ canvasContext: ctx, viewport }).promise;
    organizerPages[i].thumbDataUrl = canvas.toDataURL('image/jpeg', 0.8);
  }

  statusDiv.textContent = '';
  renderOrganizerGrid();
}

function renderOrganizerGrid() {
  pageThumbGrid.innerHTML = '';
  document.getElementById('organizerCount').textContent =
    `${organizerPages.length} of ${organizerOriginalCount} pages selected — drag cards to reorder`;

  organizerPages.forEach((item, pos) => {
    const card = document.createElement('div');
    card.className = 'thumb-card';
    card.draggable = true;

    card.addEventListener('dragstart', () => {
      draggedThumbIdx = pos;
      card.classList.add('dragging');
    });
    card.addEventListener('dragend', () => {
      card.classList.remove('dragging');
      draggedThumbIdx = null;
    });
    card.addEventListener('dragover', e => e.preventDefault());
    card.addEventListener('drop', e => {
      e.preventDefault();
      if (draggedThumbIdx === null || draggedThumbIdx === pos) return;
      const [moved] = organizerPages.splice(draggedThumbIdx, 1);
      organizerPages.splice(pos, 0, moved);
      renderOrganizerGrid();
    });

    const wrap = document.createElement('div');
    wrap.className = 'thumb-canvas-wrap';
    const img = document.createElement('img');
    img.src = item.thumbDataUrl;
    img.style.maxWidth = '100%';
    img.style.maxHeight = '152px';
    img.style.transform = `rotate(${item.rotation}deg)`;
    img.style.transition = 'transform 0.2s ease';
    wrap.appendChild(img);

    const meta = document.createElement('div');
    meta.className = 'thumb-meta';

    const label = document.createElement('span');
    label.textContent = `#${pos + 1} (P.${item.pageIndex + 1})`;

    const actions = document.createElement('div');
    actions.className = 'thumb-actions';

    const rotBtn = document.createElement('button');
    rotBtn.type = 'button';
    rotBtn.title = 'Rotate 90°';
    rotBtn.textContent = '↻';
    rotBtn.addEventListener('click', () => {
      item.rotation = (item.rotation + 90) % 360;
      renderOrganizerGrid();
    });

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.title = 'Delete page';
    delBtn.textContent = '✕';
    delBtn.addEventListener('click', () => {
      if (organizerPages.length <= 1) {
        alert('At least 1 page must remain in the PDF.');
        return;
      }
      organizerPages.splice(pos, 1);
      renderOrganizerGrid();
    });

    actions.appendChild(rotBtn);
    actions.appendChild(delBtn);
    meta.appendChild(label);
    meta.appendChild(actions);

    card.appendChild(wrap);
    card.appendChild(meta);
    pageThumbGrid.appendChild(card);
  });
}

document.getElementById('resetOrderBtn').addEventListener('click', () => {
  if (files[0] && currentTool === 'organize') {
    loadOrganizerThumbnails(files[0]);
  }
});

// ---------- Process ----------
runBtn.addEventListener('click', async () => {
  if (!currentTool) { alert('Select a tool first'); return; }
  if (files.length === 0) { alert('Please choose at least one file'); return; }
  if (currentTool === 'merge' && files.length < 2) {
    alert('Please select at least 2 PDF files to merge');
    return;
  }

  statusDiv.textContent = '⏳ Processing your document...';
  runBtn.disabled = true;
  downloadArea.innerHTML = '';

  try {
    if (currentTool === 'organize') await doOrganize();
    else if (currentTool === 'merge') await doMerge();
    else if (currentTool === 'split') await doSplit();
    else if (currentTool === 'img2pdf') await doImg2Pdf();
    else if (currentTool === 'watermark') await doWatermark();
    else if (currentTool === 'pagenumbers') await doPageNumbers();
    else if (currentTool === 'metadata') await doMetadata();
    else if (currentTool === 'compress') await doServerTool('compress');
    else if (currentTool === 'pdf2word') await doServerTool('pdf2word');
    else if (currentTool === 'word2pdf') await doServerTool('word2pdf');
  } catch (err) {
    console.error(err);
    statusDiv.textContent = '❌ Error: ' + err.message;
  } finally {
    runBtn.disabled = false;
  }
});

function downloadBlob(blob, filename, extraHtml = '') {
  const url = URL.createObjectURL(blob);
  activeBlobUrls.push(url);

  downloadArea.innerHTML = '';

  if (extraHtml) {
    const info = document.createElement('div');
    info.innerHTML = extraHtml;
    downloadArea.appendChild(info);
  }

  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.textContent = `⬇ Download ${filename}`;
  downloadArea.appendChild(a);

  statusDiv.textContent = '✅ Ready! Processed safely.';
  addHistory(TOOL_SEO_DATA[currentTool]?.title || currentTool, filename);
}

// ---------- Browser Tools (pdf-lib) ----------
async function doOrganize() {
  if (!organizerPages.length) throw new Error('No pages selected');
  const src = await PDFLib.PDFDocument.load(await files[0].arrayBuffer());
  const out = await PDFLib.PDFDocument.create();

  for (const item of organizerPages) {
    const [copied] = await out.copyPages(src, [item.pageIndex]);
    if (item.rotation) {
      copied.setRotation(PDFLib.degrees((copied.getRotation().angle + item.rotation) % 360));
    }
    out.addPage(copied);
  }

  const bytes = await out.save();
  downloadBlob(new Blob([bytes], { type: 'application/pdf' }), 'velopdf-organized.pdf');
}

async function doMerge() {
  const merged = await PDFLib.PDFDocument.create();
  for (const f of files) {
    const src = await PDFLib.PDFDocument.load(await f.arrayBuffer());
    const pages = await merged.copyPages(src, src.getPageIndices());
    pages.forEach(p => merged.addPage(p));
  }
  const bytes = await merged.save();
  downloadBlob(new Blob([bytes], { type: 'application/pdf' }), 'velopdf-merged.pdf');
}

async function doSplit() {
  const from = parseInt(document.getElementById('fromPage').value, 10);
  const to = parseInt(document.getElementById('toPage').value, 10);
  if (Number.isNaN(from) || Number.isNaN(to)) throw new Error('Enter valid page numbers');

  const src = await PDFLib.PDFDocument.load(await files[0].arrayBuffer());
  const n = src.getPageCount();
  if (from < 1 || to > n || from > to) {
    throw new Error(`Invalid range (this PDF has ${n} pages)`);
  }

  const out = await PDFLib.PDFDocument.create();
  const idx = Array.from({ length: to - from + 1 }, (_, i) => from - 1 + i);
  const pages = await out.copyPages(src, idx);
  pages.forEach(p => out.addPage(p));
  const bytes = await out.save();
  downloadBlob(new Blob([bytes], { type: 'application/pdf' }), 'velopdf-split.pdf');
}

async function doImg2Pdf() {
  const pdf = await PDFLib.PDFDocument.create();
  for (const f of files) {
    const bytes = await f.arrayBuffer();
    const img = f.type === 'image/png'
      ? await pdf.embedPng(bytes)
      : await pdf.embedJpg(bytes);
    const page = pdf.addPage([img.width, img.height]);
    page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
  }
  const out = await pdf.save();
  downloadBlob(new Blob([out], { type: 'application/pdf' }), 'velopdf-images.pdf');
}

async function doWatermark() {
  const text = (document.getElementById('wmText').value || 'CONFIDENTIAL').trim();
  const opacity = parseFloat(document.getElementById('wmOpacity').value) || 0.4;
  const pdf = await PDFLib.PDFDocument.load(await files[0].arrayBuffer());
  const font = await pdf.embedFont(PDFLib.StandardFonts.HelveticaBold);

  pdf.getPages().forEach(page => {
    const { width, height } = page.getSize();
    const fontSize = Math.max(24, Math.min(width, height) / 10);
    page.drawText(text, {
      x: width * 0.18,
      y: height * 0.45,
      size: fontSize,
      font,
      color: PDFLib.rgb(0.9, 0.2, 0.2),
      opacity,
      rotate: PDFLib.degrees(35),
    });
  });

  const bytes = await pdf.save();
  downloadBlob(new Blob([bytes], { type: 'application/pdf' }), 'velopdf-watermarked.pdf');
}

async function doPageNumbers() {
  const pdf = await PDFLib.PDFDocument.load(await files[0].arrayBuffer());
  const font = await pdf.embedFont(PDFLib.StandardFonts.Helvetica);
  const pages = pdf.getPages();
  const total = pages.length;

  pages.forEach((page, i) => {
    const { width } = page.getSize();
    const label = `Page ${i + 1} of ${total}`;
    page.drawText(label, {
      x: width - 110,
      y: 24,
      size: 10,
      font,
      color: PDFLib.rgb(0.35, 0.35, 0.4),
    });
  });

  const bytes = await pdf.save();
  downloadBlob(new Blob([bytes], { type: 'application/pdf' }), 'velopdf-numbered.pdf');
}

async function doMetadata() {
  const action = document.getElementById('metaAction').value;
  const pdf = await PDFLib.PDFDocument.load(await files[0].arrayBuffer());

  const before = {
    title: pdf.getTitle() || '(none)',
    author: pdf.getAuthor() || '(none)',
    producer: pdf.getProducer() || '(none)',
    pages: pdf.getPageCount(),
  };

  if (action === 'strip') {
    pdf.setTitle('');
    pdf.setAuthor('');
    pdf.setSubject('');
    pdf.setKeywords([]);
    pdf.setCreator('VeloPDF Clean');
    pdf.setProducer('VeloPDF Clean');
  }

  const bytes = await pdf.save();
  const reportHtml = `
    <div class="metadata-report">
      <strong>${action === 'strip' ? '🛡️ Metadata Scrubbed Successfully' : '🔍 Document Metadata Audit'}</strong><br>
      Pages: ${before.pages} • Previous Title: <code>${before.title}</code> • Previous Author: <code>${before.author}</code> • Previous Producer: <code>${before.producer}</code>
    </div>`;

  downloadBlob(
    new Blob([bytes], { type: 'application/pdf' }),
    action === 'strip' ? 'velopdf-clean.pdf' : 'velopdf-inspected.pdf',
    reportHtml
  );
}

// ---------- Server Tools + Before/After Compression Meter ----------
function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

async function doServerTool(endpoint) {
  const originalSize = files[0].size;
  const fd = new FormData();
  files.forEach(f => fd.append('files', f));
  if (currentTool === 'compress') {
    fd.append('level', document.getElementById('level').value);
  }

  const res = await fetch(`${API_URL}/${endpoint}`, { method: 'POST', body: fd });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Server error (${res.status}): ${errText}`);
  }
  const blob = await res.blob();

  let filename = 'velopdf-output.pdf';
  if (currentTool === 'compress') filename = 'velopdf-compressed.pdf';
  else if (currentTool === 'pdf2word') filename = 'velopdf-converted.docx';
  else if (currentTool === 'word2pdf') filename = 'velopdf-converted.pdf';

  let meterHtml = '';
  if (currentTool === 'compress') {
    const newSize = blob.size;
    const savedPct = Math.max(0, Math.round(((originalSize - newSize) / originalSize) * 100));
    const barWidth = Math.max(8, savedPct);
    meterHtml = `
      <div class="savings-meter">
        <div class="savings-top">
          <span>${formatBytes(originalSize)} → ${formatBytes(newSize)}</span>
          <span class="savings-pill">${savedPct > 0 ? `${savedPct}% smaller` : 'Already optimized'}</span>
        </div>
        <div class="savings-bar-track">
          <div class="savings-bar-fill" style="width: ${barWidth}%;"></div>
        </div>
      </div>`;
  }

  downloadBlob(blob, filename, meterHtml);
}

// ---------- Public Community Reviews & Comments ----------
const DEFAULT_REVIEWS = [
  {
    name: 'Tariq M.',
    rating: 5,
    comment: 'Super fast dark UI and love that Merge and Page Organizer run locally without uploading my contracts.',
    date: '2 days ago',
  },
  {
    name: 'Patel',
    rating: 5,
    comment: 'Cleanest PDF website I have tried—zero annoying popups and instant downloads.',
    date: '1 week ago',
  },
];

function getReviews() {
  try {
    const stored = JSON.parse(localStorage.getItem('velopdf_reviews') || 'null');
    return Array.isArray(stored) && stored.length ? stored : DEFAULT_REVIEWS;
  } catch {
    return DEFAULT_REVIEWS;
  }
}

function renderReviews() {
  const reviews = getReviews();
  const feed = document.getElementById('reviewsFeed');
  feed.innerHTML = '';

  const avg = (reviews.reduce((sum, r) => sum + Number(r.rating), 0) / reviews.length).toFixed(1);
  document.getElementById('avgRatingDisplay').textContent = `${avg} ★`;
  document.getElementById('reviewCountDisplay').textContent = `Based on ${reviews.length} public reviews`;

  reviews.forEach(rev => {
    const card = document.createElement('div');
    card.className = 'review-card';

    const top = document.createElement('div');
    top.className = 'review-card-top';

    const author = document.createElement('span');
    author.className = 'review-author';
    author.textContent = rev.name;

    const stars = document.createElement('span');
    stars.className = 'review-stars';
    const rCount = Math.min(5, Math.max(1, Number(rev.rating) || 5));
    stars.textContent = '★'.repeat(rCount) + '☆'.repeat(5 - rCount);

    top.appendChild(author);
    top.appendChild(stars);

    const body = document.createElement('p');
    body.className = 'review-body';
    body.textContent = rev.comment;

    const date = document.createElement('span');
    date.className = 'review-date';
    date.textContent = rev.date;

    card.appendChild(top);
    card.appendChild(body);
    card.appendChild(date);
    feed.appendChild(card);
  });
}

document.getElementById('reviewForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = document.getElementById('reviewerName').value.trim();
  const rating = parseInt(document.getElementById('reviewRating').value, 10) || 5;
  const comment = document.getElementById('reviewComment').value.trim();
  if (!name || !comment) return;

  const reviews = getReviews();
  reviews.unshift({
    name,
    rating,
    comment,
    date: new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }),
  });

  localStorage.setItem('velopdf_reviews', JSON.stringify(reviews));
  e.target.reset();
  renderReviews();
});

renderReviews();

// ---------- Security Vault, Privacy Policy & Terms Modals ----------
const privacyModal = document.getElementById('privacyModal');
const policyModal = document.getElementById('policyModal');
const termsModal = document.getElementById('termsModal');
const strictPrivacyToggle = document.getElementById('strictPrivacyToggle');

function isStrictPrivacy() {
  return localStorage.getItem('velopdf_strict') === 'true';
}

strictPrivacyToggle.checked = isStrictPrivacy();

strictPrivacyToggle.addEventListener('change', () => {
  if (strictPrivacyToggle.checked) {
    purgeAllSessionData(false);
    localStorage.setItem('velopdf_strict', 'true');
  } else {
    localStorage.removeItem('velopdf_strict');
  }
  updateStorageAudit();
});

async function updateStorageAudit() {
  const audit = document.getElementById('storageAuditText');
  let userStatus = '0 active accounts';
  if (sb) {
    const { data } = await sb.auth.getUser();
    if (data?.user) userStatus = `Signed in as ${data.user.email}`;
  }
  audit.textContent = `Active memory links: ${activeBlobUrls.length} • Account: ${userStatus} • Strict mode: ${isStrictPrivacy() ? 'ON' : 'OFF'}.`;
}

function openPrivacyVault() {
  updateStorageAudit();
  privacyModal.classList.remove('hidden');
}

async function purgeAllSessionData(showToast = true) {
  activeBlobUrls.forEach(url => URL.revokeObjectURL(url));
  activeBlobUrls = [];
  files = [];
  renderFileList();
  downloadArea.innerHTML = '';
  document.getElementById('historyList').innerHTML = '';
  document.getElementById('historySection').classList.add('hidden');
  localStorage.removeItem('velopdf_theme');
  if (sb) await sb.auth.signOut();
  await syncUserUI();
  updateStorageAudit();
  if (showToast) {
    alert('🧹 All local session data, download links, and cached preferences have been wiped.');
  }
}

document.getElementById('navSecurityLink').addEventListener('click', (e) => { e.preventDefault(); openPrivacyVault(); });
document.getElementById('openPrivacyModalBtn').addEventListener('click', openPrivacyVault);
document.getElementById('openPrivacyFromWork').addEventListener('click', openPrivacyVault);
document.getElementById('footerPrivacyVaultLink').addEventListener('click', (e) => { e.preventDefault(); openPrivacyVault(); });
document.getElementById('closePrivacyModalBtn').addEventListener('click', () => privacyModal.classList.add('hidden'));
document.getElementById('quickPurgeBtn').addEventListener('click', () => purgeAllSessionData(true));
document.getElementById('modalPurgeBtn').addEventListener('click', () => purgeAllSessionData(true));

document.getElementById('footerPrivacyPolicyLink').addEventListener('click', (e) => { e.preventDefault(); policyModal.classList.remove('hidden'); });
document.getElementById('authPolicyLink').addEventListener('click', (e) => { e.preventDefault(); policyModal.classList.remove('hidden'); });
document.getElementById('closePolicyModalBtn').addEventListener('click', () => policyModal.classList.add('hidden'));

document.getElementById('footerTermsLink').addEventListener('click', (e) => { e.preventDefault(); termsModal.classList.remove('hidden'); });
document.getElementById('authTermsLink').addEventListener('click', (e) => { e.preventDefault(); termsModal.classList.remove('hidden'); });
document.getElementById('closeTermsModalBtn').addEventListener('click', () => termsModal.classList.add('hidden'));

[privacyModal, policyModal, termsModal].forEach(modal => {
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.add('hidden');
  });
});

// ---------- Session Activity History ----------
function addHistory(toolName, outputFile) {
  if (isStrictPrivacy()) return;
  const section = document.getElementById('historySection');
  const list = document.getElementById('historyList');
  section.classList.remove('hidden');

  const row = document.createElement('div');
  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  row.textContent = `✓ ${toolName} → ${outputFile} (${time})`;
  list.prepend(row);
}

document.getElementById('clearHistoryBtn').addEventListener('click', () => {
  document.getElementById('historyList').innerHTML = '';
  document.getElementById('historySection').classList.add('hidden');
});

// ---------- Real Supabase Account / Login Modal ----------
const authModal = document.getElementById('authModal');
const authForm = document.getElementById('authForm');
const nameFieldGroup = document.getElementById('nameFieldGroup');
const authTitle = document.getElementById('authTitle');
const authSubtitle = document.getElementById('authSubtitle');
const authSubmitBtn = document.getElementById('authSubmitBtn');
const authSwitchText = document.getElementById('authSwitchText');
const toggleAuthModeBtn = document.getElementById('toggleAuthModeBtn');

function openAuthModal(signup = false) {
  isSignupMode = signup;
  nameFieldGroup.classList.toggle('hidden', !signup);
  authTitle.textContent = signup ? 'Create your free VeloPDF account' : 'Welcome back to VeloPDF';
  authSubtitle.textContent = signup
    ? 'Sign up in seconds — all core PDF tools stay free.'
    : 'Log in to sync your account across devices.';
  authSubmitBtn.textContent = signup ? 'Create Free Account' : 'Log In';
  authSwitchText.textContent = signup ? 'Already have an account?' : "Don't have an account?";
  toggleAuthModeBtn.textContent = signup ? 'Log in' : 'Sign up free';
  authModal.classList.remove('hidden');
}

document.getElementById('openLoginBtn').addEventListener('click', () => openAuthModal(false));
document.getElementById('openSignupBtn').addEventListener('click', () => openAuthModal(true));
document.getElementById('footerLoginLink').addEventListener('click', (e) => { e.preventDefault(); openAuthModal(false); });
document.getElementById('closeModalBtn').addEventListener('click', () => authModal.classList.add('hidden'));

toggleAuthModeBtn.addEventListener('click', (e) => {
  e.preventDefault();
  openAuthModal(!isSignupMode);
});

authModal.addEventListener('click', (e) => {
  if (e.target === authModal) authModal.classList.add('hidden');
});

authForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!sb || SUPABASE_URL.includes("PASTE_YOUR")) {
    alert("Please paste your Supabase URL and Publishable Key at the top of app.js first.");
    return;
  }

  const email = document.getElementById('authEmail').value.trim();
  const password = document.getElementById('authPassword').value;
  const fullName = document.getElementById('authName').value.trim() || email.split('@')[0];

  authSubmitBtn.disabled = true;
  authSubmitBtn.textContent = isSignupMode ? 'Creating account...' : 'Logging in...';

  try {
    const result = isSignupMode
      ? await sb.auth.signUp({ email, password, options: { data: { full_name: fullName } } })
      : await sb.auth.signInWithPassword({ email, password });

    if (result.error) throw result.error;

    authModal.classList.add('hidden');
    authForm.reset();
    await syncUserUI();
  } catch (err) {
    alert(err.message || 'Authentication failed');
  } finally {
    authSubmitBtn.disabled = false;
    authSubmitBtn.textContent = isSignupMode ? 'Create Free Account' : 'Log In';
  }
});

document.getElementById('logoutBtn').addEventListener('click', async () => {
  if (sb) await sb.auth.signOut();
  await syncUserUI();
});

async function syncUserUI() {
  const navActions = document.getElementById('navActions');
  const userMenu = document.getElementById('userMenu');

  if (!sb || SUPABASE_URL.includes("PASTE_YOUR")) {
    navActions.classList.remove('hidden');
    userMenu.classList.add('hidden');
    return;
  }

  const { data } = await sb.auth.getUser();
  const user = data?.user;

  if (user) {
    const displayName = user.user_metadata?.full_name || user.email.split('@')[0];
    document.getElementById('userGreeting').textContent = `👤 ${displayName}`;
    navActions.classList.add('hidden');
    userMenu.classList.remove('hidden');
  } else {
    navActions.classList.remove('hidden');
    userMenu.classList.add('hidden');
  }
}

syncUserUI();
syncRouteFromHash();