(() => {
  'use strict';

  const STORAGE_KEY = 'garantialista.local.v1';
  const MAX_PDF_BYTES = 2.5 * 1024 * 1024;

  const EVIDENCE = [
    { id: 'plate', required: true, label: 'Placa con modelo y número de serie', hint: 'Nítida, completa y sin reflejos.' },
    { id: 'installation', required: true, label: 'Vista general de la instalación', hint: 'Ubicación, conexiones y contexto del equipo.' },
    { id: 'proof', required: true, label: 'Factura, albarán o certificado', hint: 'Documento que acredite compra, instalación o puesta en marcha.' },
    { id: 'failure', required: true, label: 'Pieza o síntoma de la avería', hint: 'Incluye detalle y una vista que permita ubicarla.' },
    { id: 'error', required: false, label: 'Pantalla, código de error o histórico', hint: 'Display, app de monitorización o diagnóstico del equipo.' },
    { id: 'measurements', required: false, label: 'Mediciones técnicas', hint: 'Presiones, temperaturas, consumo, gas, caudal u otras pruebas.' },
    { id: 'maintenance', required: false, label: 'Mantenimiento / puesta en marcha', hint: 'Contrato, parte, certificado o acta de entrega.' },
  ];

  const INSTALL_FIELDS = ['installer','technician','customerRef','site','category','brand','model','serial','distributor','purchaseRef','installDate','warrantyMonths','installNotes'];
  const CLAIM_FIELDS = ['failureDate','discoveredBy','part','manufacturerRef','claimDeadlineDays','estimatedCost','status','sentDate','recoveredAmount','resolutionDate','description','actions','manufacturerNotes'];

  const $ = (selector) => document.querySelector(selector);
  const encoder = new TextEncoder();

  let state = loadState();

  function uid() {
    return 'GL-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 7).toUpperCase();
  }

  function emptyEvidence() {
    return Object.fromEntries(EVIDENCE.map((item) => [item.id, null]));
  }

  function newCase() {
    const now = new Date().toISOString();
    return {
      id: uid(),
      createdAt: now,
      updatedAt: now,
      installation: {
        installer: '', technician: '', customerRef: '', site: '', category: '', brand: '', model: '', serial: '',
        distributor: '', purchaseRef: '', installDate: '', warrantyMonths: '36', installNotes: '',
      },
      claim: {
        failureDate: '', discoveredBy: '', part: '', manufacturerRef: '', claimDeadlineDays: '30', estimatedCost: '',
        status: 'Capturado', sentDate: '', recoveredAmount: '', resolutionDate: '', description: '', actions: '', manufacturerNotes: '',
      },
      evidence: emptyEvidence(),
      exports: [],
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.cases)) return normalizeState(parsed);
      }
    } catch (error) {
      console.warn('No se pudo leer el estado local', error);
    }
    const first = newCase();
    return { version: 1, cases: [first], currentId: first.id };
  }

  function normalizeState(input) {
    const cases = input.cases.map((item) => {
      const base = newCase();
      return {
        ...base,
        ...item,
        installation: { ...base.installation, ...(item.installation || {}) },
        claim: { ...base.claim, ...(item.claim || {}) },
        evidence: { ...emptyEvidence(), ...(item.evidence || {}) },
        exports: Array.isArray(item.exports) ? item.exports : [],
      };
    });
    if (!cases.length) cases.push(newCase());
    const currentId = cases.some((item) => item.id === input.currentId) ? input.currentId : cases[0].id;
    return { version: 1, cases, currentId };
  }

  function saveState() {
    const current = currentCase();
    if (current) current.updatedAt = new Date().toISOString();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      alert('No se pudo guardar en este navegador. Probablemente las fotos superan la cuota local. Descarga una copia o reduce imágenes.');
      console.error(error);
    }
  }

  function currentCase() {
    return state.cases.find((item) => item.id === state.currentId) || state.cases[0];
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>'"]/g, (char) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;',
    }[char]));
  }

  function valueFor(caseItem, path) {
    return String(caseItem[path[0]][path[1]] ?? '');
  }

  function parseDate(value) {
    if (!value) return null;
    const date = new Date(value + 'T12:00:00');
    return Number.isNaN(date.getTime()) ? null : date;
  }

  function addMonths(date, months) {
    const copy = new Date(date.getTime());
    copy.setMonth(copy.getMonth() + months);
    return copy;
  }

  function daysUntil(date) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
    return Math.ceil((date.getTime() - today.getTime()) / 86400000);
  }

  function warrantyInfo(caseItem) {
    const install = parseDate(caseItem.installation.installDate);
    const months = Number(caseItem.installation.warrantyMonths || 0);
    if (!install || !months) return null;
    const end = addMonths(install, months);
    return { end, days: daysUntil(end) };
  }

  function deadlineInfo(caseItem) {
    const failure = parseDate(caseItem.claim.failureDate);
    const days = Number(caseItem.claim.claimDeadlineDays || 30);
    if (!failure || !days) return null;
    const end = new Date(failure.getTime() + days * 86400000);
    return { end, days: daysUntil(end) };
  }

  function manufacturerGuidance(brand) {
    const normalized = String(brand || '').trim().toLowerCase();
    if (!normalized) return [];
    if (normalized.includes('lg')) {
      return ['Orientación LG: conserva justificante de compra/albarán con modelo y asegúrate de que el número de serie sea legible; revisa la garantía oficial vigente.'];
    }
    if (normalized.includes('rointe')) {
      return ['Orientación Rointe: reúne factura, certificado de instalación, puesta en marcha, acta de entrega o albarán; sin prueba suficiente pueden usar fecha de fabricación/lote.'];
    }
    if (normalized.includes('daikin')) {
      return ['Orientación Daikin: conserva el código de puesta en marcha si existe, números de serie de unidades y factura legible; el registro Stand By Me puede pedir esos datos y la dirección de instalación.'];
    }
    if (normalized.includes('panasonic')) {
      return ['Orientación Panasonic: identifica distribuidor/tienda y servicio autorizado, porque la reclamación puede canalizarse por esa vía.'];
    }
    if (normalized.includes('mitsubishi')) {
      return ['Orientación Mitsubishi Electric: documenta puesta en marcha/SAT, referencia de intervención y datos de acceso a obra si aplican; verifica su solicitud oficial vigente.'];
    }
    return [];
  }

  function validateCase(caseItem) {
    const issues = [];
    const fields = [
      ['installation', 'installer', 'Indica la empresa instaladora.'],
      ['installation', 'category', 'Selecciona el tipo de equipo.'],
      ['installation', 'brand', 'Falta el fabricante.'],
      ['installation', 'model', 'Falta el modelo.'],
      ['installation', 'serial', 'Falta el número de serie.'],
      ['installation', 'installDate', 'Falta la fecha de instalación.'],
      ['installation', 'warrantyMonths', 'Falta el periodo de garantía.'],
      ['claim', 'failureDate', 'Falta la fecha de detección de la avería.'],
      ['claim', 'part', 'Falta la pieza o componente.'],
    ];
    fields.forEach(([section, field, message]) => {
      if (!String(caseItem[section][field] || '').trim()) issues.push({ level: 'critical', text: message });
    });
    if ((caseItem.claim.description || '').trim().length < 30) {
      issues.push({ level: 'critical', text: 'La descripción de la avería necesita al menos 30 caracteres y hechos observables.' });
    }
    EVIDENCE.filter((item) => item.required).forEach((item) => {
      if (!caseItem.evidence[item.id]) issues.push({ level: 'critical', text: `Falta evidencia crítica: ${item.label}.` });
    });
    if (!caseItem.evidence.error) issues.push({ level: 'advice', text: 'Recomendable: añade pantalla, código de error o histórico si existe.' });
    if (!caseItem.evidence.measurements) issues.push({ level: 'advice', text: 'Recomendable: adjunta mediciones o pruebas técnicas.' });
    if (!caseItem.evidence.maintenance) issues.push({ level: 'advice', text: 'Recomendable: adjunta puesta en marcha, mantenimiento o acta de entrega.' });

    const warranty = warrantyInfo(caseItem);
    if (warranty && warranty.days < 0) {
      issues.push({ level: 'advice', text: `La garantía calculada terminó hace ${Math.abs(warranty.days)} días; verifica cobertura antes de enviar.` });
    } else if (warranty && warranty.days <= 30) {
      issues.push({ level: 'advice', text: `La garantía calculada termina en ${warranty.days} días.` });
    }
    const deadline = deadlineInfo(caseItem);
    if (deadline && deadline.days < 0) {
      issues.push({ level: 'advice', text: `El plazo interno de reclamación calculado venció hace ${Math.abs(deadline.days)} días.` });
    } else if (deadline && deadline.days <= 7) {
      issues.push({ level: 'advice', text: `Quedan ${deadline.days} días del plazo interno de reclamación.` });
    }
    manufacturerGuidance(caseItem.installation.brand).forEach((text) => issues.push({ level: 'advice', text }));
    return issues;
  }

  function bindForms() {
    document.querySelectorAll('[data-field]').forEach((input) => {
      input.addEventListener('input', () => {
        currentCase().installation[input.dataset.field] = input.value;
        saveState();
        renderDynamic();
      });
    });
    document.querySelectorAll('[data-claim]').forEach((input) => {
      input.addEventListener('input', () => {
        currentCase().claim[input.dataset.claim] = input.value;
        saveState();
        renderDynamic();
      });
    });
  }

  function fillForms() {
    const item = currentCase();
    document.querySelectorAll('[data-field]').forEach((input) => {
      input.value = item.installation[input.dataset.field] ?? '';
    });
    document.querySelectorAll('[data-claim]').forEach((input) => {
      input.value = item.claim[input.dataset.claim] ?? '';
    });
  }

  function renderSidebar() {
    const item = currentCase();
    $('#case-code').textContent = item ? item.id : 'Sin expediente';
    $('#metric-cases').textContent = String(state.cases.length);
    $('#metric-critical').textContent = String(validateCase(item).filter((issue) => issue.level === 'critical').length);
    const warranty = warrantyInfo(item);
    const deadline = deadlineInfo(item);
    $('#metric-warranty').textContent = warranty ? String(warranty.days) : '—';
    $('#metric-deadline').textContent = deadline ? String(deadline.days) : '—';
    const money = (value) => `${Math.round(value).toLocaleString('es-ES')} €`;
    const recovered = state.cases.reduce((sum, caseItem) => sum + (Number(caseItem.claim.recoveredAmount) || 0), 0);
    const atRisk = state.cases.reduce((sum, caseItem) => {
      const status = caseItem.claim.status;
      return ['Aceptado / pagado', 'Rechazado'].includes(status) ? sum : sum + (Number(caseItem.claim.estimatedCost) || 0);
    }, 0);
    $('#metric-recovered').textContent = money(recovered);
    $('#metric-risk').textContent = money(atRisk);

    const list = $('#case-list');
    list.innerHTML = '';
    state.cases.slice().reverse().forEach((caseItem) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'case-item' + (caseItem.id === state.currentId ? ' active' : '');
      const title = [caseItem.installation.brand, caseItem.installation.model].filter(Boolean).join(' ') || 'Expediente sin equipo';
      button.innerHTML = `<strong>${escapeHtml(title)}</strong><small>${escapeHtml(caseItem.id)} · ${escapeHtml((caseItem.updatedAt || '').slice(0, 10))}</small>`;
      button.addEventListener('click', () => {
        state.currentId = caseItem.id;
        saveState();
        fillForms();
        renderAll();
      });
      list.appendChild(button);
    });
  }

  function renderEvidence() {
    const item = currentCase();
    const grid = $('#evidence-grid');
    grid.innerHTML = '';
    EVIDENCE.forEach((definition) => {
      const evidence = item.evidence[definition.id];
      const card = document.createElement('section');
      card.className = `evidence-card ${evidence ? 'ok' : definition.required ? 'missing' : ''}`;
      const preview = evidence
        ? evidence.mime === 'application/pdf'
          ? `<div class="pdf">PDF adjunto<br><small>${escapeHtml(evidence.name)}</small></div>`
          : `<img src="${evidence.dataUrl}" alt="Vista previa de ${escapeHtml(definition.label)}">`
        : '<span>Sin archivo</span>';
      card.innerHTML = `
        <div class="evidence-preview">${preview}</div>
        <div class="evidence-body">
          <div class="evidence-title"><span>${escapeHtml(definition.label)}</span><span class="req ${definition.required ? '' : 'optional'}">${definition.required ? 'crítica' : 'recomendada'}</span></div>
          <small class="muted">${escapeHtml(definition.hint)}</small>
          <input class="file-input" type="file" accept="image/*,application/pdf" data-evidence="${definition.id}">
          <input data-note="${definition.id}" placeholder="Nota corta de esta evidencia" value="${escapeHtml(evidence?.note || '')}">
        </div>`;
      grid.appendChild(card);
    });

    grid.querySelectorAll('[data-evidence]').forEach((input) => {
      input.addEventListener('change', () => handleEvidenceFile(input));
    });
    grid.querySelectorAll('[data-note]').forEach((input) => {
      input.addEventListener('input', () => {
        const caseItem = currentCase();
        const id = input.dataset.note;
        if (caseItem.evidence[id]) {
          caseItem.evidence[id].note = input.value;
          saveState();
        }
      });
    });
  }

  function renderValidation() {
    const item = currentCase();
    const issues = validateCase(item);
    const panel = $('#validation-panel');
    if (!issues.length) {
      panel.innerHTML = '<ul class="validation-list"><li class="ok">Sin huecos detectados por las reglas de la beta. Revisa igualmente el procedimiento oficial del fabricante.</li></ul>';
      return;
    }
    panel.innerHTML = `<ul class="validation-list">${issues.map((issue) => `<li class="${issue.level === 'critical' ? 'critical' : ''}">${escapeHtml(issue.text)}</li>`).join('')}</ul>`;
  }

  function renderDynamic() {
    renderSidebar();
    renderValidation();
  }

  function renderAll() {
    fillForms();
    renderSidebar();
    renderEvidence();
    renderValidation();
  }

  function loadImage(url) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = url;
    });
  }

  async function compressImage(file) {
    const objectUrl = URL.createObjectURL(file);
    try {
      const image = await loadImage(objectUrl);
      const maxSide = 1100;
      const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
      const width = Math.max(1, Math.round(image.naturalWidth * scale));
      const height = Math.max(1, Math.round(image.naturalHeight * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      context.fillStyle = '#fff';
      context.fillRect(0, 0, width, height);
      context.drawImage(image, 0, 0, width, height);
      return { dataUrl: canvas.toDataURL('image/jpeg', 0.78), mime: 'image/jpeg' };
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  function readAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  async function handleEvidenceFile(input) {
    const file = input.files && input.files[0];
    if (!file) return;
    const id = input.dataset.evidence;
    try {
      let stored;
      if (file.type.startsWith('image/')) {
        stored = await compressImage(file);
      } else if (file.type === 'application/pdf') {
        if (file.size > MAX_PDF_BYTES) throw new Error('PDF demasiado grande para la beta local (máximo 2,5 MB).');
        stored = { dataUrl: await readAsDataUrl(file), mime: file.type };
      } else {
        throw new Error('Formato no admitido. Usa una imagen o un PDF.');
      }
      currentCase().evidence[id] = {
        ...stored,
        name: file.name,
        originalSize: file.size,
        capturedAt: new Date().toISOString(),
        note: currentCase().evidence[id]?.note || '',
      };
      saveState();
      renderEvidence();
      renderDynamic();
    } catch (error) {
      alert(error.message || 'No se pudo procesar el archivo.');
      input.value = '';
    }
  }

  function dataUrlToBytes(dataUrl) {
    const base64 = dataUrl.split(',')[1] || '';
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return bytes;
  }

  function extensionFor(mime) {
    if (mime === 'application/pdf') return 'pdf';
    return 'jpg';
  }

  function asciiName(value, fallback = 'expediente') {
    const cleaned = String(value || '')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 70);
    return cleaned || fallback;
  }

  function photoEntries(caseItem) {
    return EVIDENCE
      .filter((definition) => caseItem.evidence[definition.id])
      .map((definition, index) => {
        const evidence = caseItem.evidence[definition.id];
        const name = `fotos/${String(index + 1).padStart(2, '0')}-${asciiName(definition.id)}.${extensionFor(evidence.mime)}`;
        return { definition, evidence, name, bytes: dataUrlToBytes(evidence.dataUrl) };
      });
  }

  function packJson(caseItem, photos) {
    return {
      producto: 'GarantíaLista',
      version: '0.1.0',
      expediente: caseItem.id,
      generado: new Date().toISOString(),
      instalacion: caseItem.installation,
      averia: caseItem.claim,
      evidencias: photos.map(({ definition, evidence, name }) => ({
        tipo: definition.id,
        etiqueta: definition.label,
        archivo: name,
        original: evidence.name,
        mime: evidence.mime,
        capturado: evidence.capturedAt,
        nota: evidence.note || '',
      })),
      aviso: 'Documento organizativo. No certifica cobertura, autoría ni aceptación por el fabricante.',
    };
  }

  function packHtml(caseItem, photos, inline = false) {
    const warranty = warrantyInfo(caseItem);
    const deadline = deadlineInfo(caseItem);
    const rows = [
      ['Empresa instaladora', caseItem.installation.installer], ['Técnico', caseItem.installation.technician],
      ['Referencia cliente', caseItem.installation.customerRef], ['Ubicación', caseItem.installation.site],
      ['Tipo de equipo', caseItem.installation.category], ['Fabricante', caseItem.installation.brand],
      ['Modelo', caseItem.installation.model], ['Número de serie', caseItem.installation.serial],
      ['Distribuidor', caseItem.installation.distributor], ['Referencia de compra', caseItem.installation.purchaseRef],
      ['Fecha de instalación', caseItem.installation.installDate], ['Meses de garantía', caseItem.installation.warrantyMonths],
      ['Fin calculado de garantía', warranty ? warranty.end.toISOString().slice(0, 10) : ''],
      ['Fecha de avería', caseItem.claim.failureDate], ['Detectada por', caseItem.claim.discoveredBy],
      ['Pieza / componente', caseItem.claim.part], ['Referencia fabricante/SAT', caseItem.claim.manufacturerRef],
      ['Plazo interno de reclamación', deadline ? deadline.end.toISOString().slice(0, 10) : ''],
      ['Coste estimado si se rechaza', caseItem.claim.estimatedCost ? `${caseItem.claim.estimatedCost} €` : ''],
      ['Estado de la reclamación', caseItem.claim.status],
      ['Fecha de envío', caseItem.claim.sentDate],
      ['Importe recuperado', caseItem.claim.recoveredAmount ? `${caseItem.claim.recoveredAmount} €` : ''],
      ['Fecha de resolución', caseItem.claim.resolutionDate],
    ];
    const rowHtml = rows.filter(([, value]) => String(value || '').trim()).map(([key, value]) => `<tr><th>${escapeHtml(key)}</th><td>${escapeHtml(value)}</td></tr>`).join('');
    const photosHtml = photos.map(({ definition, evidence, name }) => {
      const src = inline ? evidence.dataUrl : name;
      const media = evidence.mime === 'application/pdf'
        ? `<p><strong>PDF adjunto:</strong> ${escapeHtml(name)}</p>`
        : `<img src="${src}" alt="${escapeHtml(definition.label)}">`;
      return `<figure>${media}<figcaption><strong>${escapeHtml(definition.label)}</strong>${evidence.note ? ' · ' + escapeHtml(evidence.note) : ''}<br><small>${escapeHtml(evidence.name || '')} · ${escapeHtml((evidence.capturedAt || '').slice(0, 19).replace('T', ' '))}</small></figcaption></figure>`;
    }).join('');
    return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Expediente ${escapeHtml(caseItem.id)}</title><style>
      body{font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#17211c;margin:32px;line-height:1.45}h1{font-size:28px;margin:0 0 4px}h2{margin-top:28px;border-bottom:1px solid #ccc;padding-bottom:6px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #ccc;padding:8px;text-align:left;vertical-align:top}th{width:260px;background:#f2efe8}figure{margin:0 0 22px;padding:12px;border:1px solid #ccc;page-break-inside:avoid}img{max-width:100%;max-height:520px;display:block}figcaption{font-size:13px;margin-top:8px}.muted{color:#667}.warning{background:#fff4d6;padding:10px;border:1px solid #e3c270}.long{white-space:pre-wrap}
    </style></head><body>
      <h1>Expediente de garantía ${escapeHtml(caseItem.id)}</h1><p class="muted">Generado con GarantíaLista el ${escapeHtml(new Date().toLocaleString('es-ES'))}. Documento organizativo; no certifica cobertura ni aceptación del fabricante.</p>
      <h2>Datos del equipo y reclamación</h2><table>${rowHtml}</table>
      <h2>Descripción de la avería</h2><p class="long">${escapeHtml(caseItem.claim.description)}</p>
      <h2>Actuaciones realizadas</h2><p class="long">${escapeHtml(caseItem.claim.actions)}</p>
      <h2>Notas de instalación</h2><p class="long">${escapeHtml(caseItem.installation.installNotes)}</p>
      <h2>Observaciones para el fabricante</h2><p class="long">${escapeHtml(caseItem.claim.manufacturerNotes)}</p>
      <h2>Evidencias</h2>${photosHtml || '<p>No hay evidencias adjuntas.</p>'}
      <p class="warning">Antes de enviar, contrasta este expediente con el procedimiento y plazo oficiales del fabricante o distribuidor.</p>
    </body></html>`;
  }

  async function sha256Hex(bytes) {
    if (!crypto.subtle) return 'sha256-no-disponible-en-contexto-no-seguro';
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, '0')).join('');
  }

  function crc32(bytes) {
    if (!crc32.table) {
      crc32.table = new Uint32Array(256);
      for (let n = 0; n < 256; n += 1) {
        let c = n;
        for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        crc32.table[n] = c >>> 0;
      }
    }
    let crc = 0xffffffff;
    for (let index = 0; index < bytes.length; index += 1) crc = crc32.table[(crc ^ bytes[index]) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  }

  function pushU16(target, value) { target.push(value & 255, (value >>> 8) & 255); }
  function pushU32(target, value) { target.push(value & 255, (value >>> 8) & 255, (value >>> 16) & 255, (value >>> 24) & 255); }

  function dosDateTime(date) {
    const year = Math.max(1980, date.getFullYear());
    const time = (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2);
    const day = ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
    return { time, day };
  }

  function concatArrays(parts) {
    const total = parts.reduce((sum, part) => sum + part.length, 0);
    const output = new Uint8Array(total);
    let offset = 0;
    parts.forEach((part) => { output.set(part, offset); offset += part.length; });
    return output;
  }

  function buildZip(entries) {
    const now = dosDateTime(new Date());
    const fileParts = [];
    const centralParts = [];
    let offset = 0;
    entries.forEach((entry) => {
      const name = encoder.encode(entry.name);
      const crc = crc32(entry.data);
      const local = [];
      pushU32(local, 0x04034b50); pushU16(local, 20); pushU16(local, 0x0800); pushU16(local, 0);
      pushU16(local, now.time); pushU16(local, now.day); pushU32(local, crc); pushU32(local, entry.data.length); pushU32(local, entry.data.length);
      pushU16(local, name.length); pushU16(local, 0);
      const localBytes = concatArrays([new Uint8Array(local), name]);
      fileParts.push(localBytes, entry.data);

      const central = [];
      pushU32(central, 0x02014b50); pushU16(central, 20); pushU16(central, 20); pushU16(central, 0x0800); pushU16(central, 0);
      pushU16(central, now.time); pushU16(central, now.day); pushU32(central, crc); pushU32(central, entry.data.length); pushU32(central, entry.data.length);
      pushU16(central, name.length); pushU16(central, 0); pushU16(central, 0); pushU16(central, 0); pushU16(central, 0);
      pushU32(central, 0); pushU32(central, offset);
      centralParts.push(concatArrays([new Uint8Array(central), name]));
      offset += localBytes.length + entry.data.length;
    });
    const centralStart = offset;
    const central = concatArrays(centralParts);
    const end = [];
    pushU32(end, 0x06054b50); pushU16(end, 0); pushU16(end, 0); pushU16(end, entries.length); pushU16(end, entries.length);
    pushU32(end, central.length); pushU32(end, centralStart); pushU16(end, 0);
    return concatArrays([...fileParts, central, new Uint8Array(end)]);
  }

  function downloadBlob(bytes, filename, mime) {
    const blob = new Blob([bytes], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  async function generateZip() {
    const caseItem = currentCase();
    const issues = validateCase(caseItem).filter((issue) => issue.level === 'critical');
    if (issues.length && !confirm(`Hay ${issues.length} huecos críticos. ¿Generar el ZIP de todas formas para revisión interna?`)) return;
    const photos = photoEntries(caseItem);
    const html = packHtml(caseItem, photos, false);
    const json = JSON.stringify(packJson(caseItem, photos), null, 2);
    const entries = [
      { name: 'expediente.html', data: encoder.encode(html) },
      { name: 'datos.json', data: encoder.encode(json) },
      ...photos.map((photo) => ({ name: photo.name, data: photo.bytes })),
    ];
    const hashes = [];
    for (const entry of entries) hashes.push(`${await sha256Hex(entry.data)}  ${entry.name}`);
    entries.push({ name: 'manifest-sha256.txt', data: encoder.encode(hashes.join('\n') + '\n') });
    entries.push({ name: 'LEEME.txt', data: encoder.encode('Expediente generado por GarantíaLista. Verifica el procedimiento oficial del fabricante antes de enviar. manifest-sha256.txt permite comprobar integridad de los archivos incluidos.\n') });
    const zip = buildZip(entries);
    const filename = `garantialista-${asciiName(caseItem.installation.brand, 'equipo')}-${asciiName(caseItem.installation.serial, caseItem.id)}.zip`;
    downloadBlob(zip, filename, 'application/zip');
    caseItem.exports.push({ at: new Date().toISOString(), filename, criticalIssues: issues.length });
    saveState();
    renderDynamic();
  }

  function previewPack() {
    const caseItem = currentCase();
    const html = packHtml(caseItem, photoEntries(caseItem), true);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function downloadBackup() {
    const bytes = encoder.encode(JSON.stringify(state, null, 2));
    downloadBlob(bytes, `garantialista-copia-${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
  }

  function importBackup(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed || !Array.isArray(parsed.cases)) throw new Error('Copia no válida.');
        state = normalizeState(parsed);
        saveState();
        renderAll();
      } catch (error) {
        alert(error.message || 'No se pudo importar la copia.');
      }
    };
    reader.readAsText(file);
  }

  function sampleImage(title, subtitle, color) {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 560;
    const context = canvas.getContext('2d');
    context.fillStyle = color;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = 'rgba(255,255,255,.12)';
    for (let x = -80; x < canvas.width; x += 120) {
      context.fillRect(x, 0, 28, canvas.height);
    }
    context.fillStyle = '#fff';
    context.font = '700 54px system-ui, sans-serif';
    context.fillText(title, 54, 250);
    context.font = '500 30px system-ui, sans-serif';
    context.fillText(subtitle, 54, 315);
    context.font = '500 22px system-ui, sans-serif';
    context.fillText('IMAGEN DE DEMOSTRACIÓN — sin datos reales', 54, 495);
    return canvas.toDataURL('image/jpeg', 0.82);
  }

  function loadSampleCase() {
    const item = newCase();
    item.installation = {
      installer: 'Clima Demo Andalucía', technician: 'Técnico 1', customerRef: 'Cliente demo 042', site: 'Sevilla', category: 'Aerotermia / bomba de calor',
      brand: 'DemoTherm', model: 'DT-AERO-9000', serial: 'DEMO-4521E88341', distributor: 'Distribuidor Demo Sur', purchaseRef: 'ALB-DEMO-118',
      installDate: '2025-03-18', warrantyMonths: '36', installNotes: 'Puesta en marcha documentada por el SAT. Instalación con suficiente espacio de servicio. Datos ficticios.',
    };
    item.claim = {
      failureDate: '2026-12-01', discoveredBy: 'Técnico en mantenimiento', part: 'Ventilador unidad exterior', manufacturerRef: 'SAT-DEMO-77', claimDeadlineDays: '30', estimatedCost: '420',
      status: 'Documentación lista', sentDate: '', recoveredAmount: '', resolutionDate: '',
      description: 'La unidad exterior vibra y se detiene con error de ventilador tras varios minutos de funcionamiento. Se comprueba alimentación y se reinicia sin cambio. Datos ficticios.',
      actions: 'Revisión visual, comprobación de alimentación y consulta al distribuidor. No se ha sustituido la pieza todavía.',
      manufacturerNotes: 'Expediente de demostración; no enviar a ningún fabricante.',
    };
    const samples = {
      plate: ['PLACA DEMO', 'Modelo WH-ADC · S/N DEMO-4521', '#123d35'],
      installation: ['INSTALACIÓN DEMO', 'Vista general de unidad exterior', '#315f56'],
      proof: ['ALBARÁN DEMO', 'Documento ficticio de compra', '#6a5730'],
      failure: ['PIEZA DEMO', 'Ventilador con síntoma de avería', '#69362e'],
      error: ['ERROR E-DEMO', 'Pantalla ficticia de diagnóstico', '#303d68'],
    };
    Object.entries(samples).forEach(([id, [title, subtitle, color]]) => {
      item.evidence[id] = {
        dataUrl: sampleImage(title, subtitle, color), mime: 'image/jpeg', name: `${id}-demo.jpg`, originalSize: 0,
        capturedAt: new Date().toISOString(), note: 'Imagen generada para demostración.',
      };
    });
    state.cases.push(item);
    state.currentId = item.id;
    saveState();
    fillForms();
    renderAll();
  }

  function bindActions() {
    $('#load-sample').addEventListener('click', loadSampleCase);
    $('#load-sample-hero').addEventListener('click', loadSampleCase);
    $('#new-case').addEventListener('click', () => {
      const item = newCase();
      state.cases.push(item);
      state.currentId = item.id;
      saveState();
      renderAll();
    });
    $('#generate-zip').addEventListener('click', () => {
      generateZip().catch((error) => {
        console.error(error);
        alert('No se pudo generar el ZIP.');
      });
    });
    $('#preview-pack').addEventListener('click', previewPack);
    $('#download-backup').addEventListener('click', downloadBackup);
    $('#duplicate-case').addEventListener('click', () => {
      const copy = JSON.parse(JSON.stringify(currentCase()));
      copy.id = uid();
      copy.createdAt = new Date().toISOString();
      copy.updatedAt = copy.createdAt;
      copy.exports = [];
      state.cases.push(copy);
      state.currentId = copy.id;
      saveState();
      renderAll();
    });
    $('#wipe-data').addEventListener('click', () => {
      if (!confirm('Esto borra todos los expedientes guardados en este navegador. ¿Continuar?')) return;
      localStorage.removeItem(STORAGE_KEY);
      state = loadState();
      renderAll();
    });
    $('#import-backup-btn').addEventListener('click', () => $('#import-backup-input').click());
    $('#import-backup-input').addEventListener('change', (event) => {
      const file = event.target.files && event.target.files[0];
      if (file) importBackup(file);
      event.target.value = '';
    });
  }

  // No service worker: la beta se sirve también detrás de proxies que no lo admiten.
  bindForms();
  bindActions();
  renderAll();
})();
