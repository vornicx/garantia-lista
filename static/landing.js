(() => {
  const form = document.getElementById('lead-form');
  const status = document.getElementById('lead-status');
  if (!form) return;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    status.classList.remove('error');
    status.textContent = 'Registrando…';
    const data = Object.fromEntries(new FormData(form).entries());
    try {
      const response = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || 'No se pudo registrar.');
      status.textContent = body.message || 'Interés registrado.';
      form.reset();
    } catch (error) {
      status.classList.add('error');
      status.textContent = error.message;
    }
  });
})();
