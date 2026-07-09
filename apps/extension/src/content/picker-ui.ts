export function showAnnotationUI(
  rect: DOMRect,
  tagName: string,
  onSave: (name: string) => void,
  onCancel: () => void
) {
  // Remove existing if any
  const existing = document.getElementById('flowscribe-annotation-ui-root');
  if (existing) {
    existing.remove();
  }

  const container = document.createElement('div');
  container.id = 'flowscribe-annotation-ui-root';
  container.style.position = 'fixed';
  container.style.zIndex = '2147483647'; // Max z-index
  container.style.top = '0';
  container.style.left = '0';
  container.style.width = '100%';
  container.style.height = '100%';
  container.style.pointerEvents = 'none';

  const shadow = container.attachShadow({ mode: 'open' });

  const style = document.createElement('style');
  style.textContent = `
    * { box-sizing: border-box; font-family: system-ui, -apple-system, sans-serif; }
    .overlay {
      position: absolute;
      background: #0f172a;
      border: 1px solid #334155;
      border-radius: 12px;
      padding: 16px;
      width: 280px;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.4), 0 8px 10px -6px rgba(0, 0, 0, 0.3);
      pointer-events: auto;
      display: flex;
      flex-direction: column;
      gap: 12px;
      animation: slideIn 0.2s cubic-bezier(0.16, 1, 0.3, 1);
    }
    @keyframes slideIn {
      from { opacity: 0; transform: translateY(8px) scale(0.96); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .title {
      color: #f1f5f9;
      font-size: 13px;
      font-weight: 600;
      margin: 0;
    }
    .badge {
      background: #312e81;
      color: #818cf8;
      font-size: 10px;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 4px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .input-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    label {
      color: #94a3b8;
      font-size: 11px;
      font-weight: 600;
    }
    input {
      background: #020617;
      border: 1px solid #334155;
      border-radius: 6px;
      padding: 8px 10px;
      color: #f8fafc;
      font-size: 12px;
      outline: none;
      transition: border-color 0.15s ease;
    }
    input:focus {
      border-color: #6366f1;
    }
    .actions {
      display: flex;
      gap: 8px;
      margin-top: 4px;
    }
    button {
      flex: 1;
      padding: 8px 0;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      border: none;
      transition: all 0.15s ease;
    }
    .btn-save {
      background: #4f46e5;
      color: white;
    }
    .btn-save:hover { background: #4338ca; }
    .btn-cancel {
      background: transparent;
      color: #cbd5e1;
      border: 1px solid #475569;
    }
    .btn-cancel:hover { background: #1e293b; color: white; }
  `;

  // Calculate position (try to place below, fallback to above)
  let top = rect.bottom + 12;
  let left = rect.left;

  if (top + 150 > window.innerHeight) {
    top = rect.top - 150 - 12;
  }
  if (left + 280 > window.innerWidth) {
    left = window.innerWidth - 280 - 12;
  }
  if (left < 0) left = 12;
  if (top < 0) top = 12;

  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.style.top = `${top}px`;
  overlay.style.left = `${left}px`;

  overlay.innerHTML = `
    <div class="header">
      <h3 class="title">Extract Data</h3>
      <span class="badge">${tagName}</span>
    </div>
    <div class="input-group">
      <label>Target Name</label>
      <input type="text" id="target-name" placeholder="e.g., product_price" autocomplete="off" spellcheck="false" />
    </div>
    <div class="actions">
      <button class="btn-cancel" id="btn-cancel">Cancel</button>
      <button class="btn-save" id="btn-save">Save</button>
    </div>
  `;

  shadow.appendChild(style);
  shadow.appendChild(overlay);
  document.body.appendChild(container);

  const input = shadow.getElementById('target-name') as HTMLInputElement;
  const btnSave = shadow.getElementById('btn-save') as HTMLButtonElement;
  const btnCancel = shadow.getElementById('btn-cancel') as HTMLButtonElement;

  // Focus after animation
  setTimeout(() => input.focus(), 100);

  const cleanup = () => container.remove();

  btnSave.addEventListener('click', () => {
    const val = input.value.trim();
    if (val) {
      onSave(val);
      cleanup();
    }
  });

  btnCancel.addEventListener('click', () => {
    onCancel();
    cleanup();
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      btnSave.click();
    } else if (e.key === 'Escape') {
      btnCancel.click();
    }
  });
}
