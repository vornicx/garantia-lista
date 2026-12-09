(() => {
  const form = document.getElementById('lead-form');
  const status = document.getElementById('lead-status');
  if (!form) return;

  function contactEmail() {
    return document.querySelector('meta[name="public-contact-email"]')?.content.trim() || '';
  }

  function showMailFallback(data, originalError) {
    const email = contactEmail();
    status.classList.add('error');
    status.textContent = '';
    if (!email) {
      status.textContent = originalError.message || 'No se pudo registrar el interés en esta demo.';
      return;
    }
    const subject = 'Interés en GarantíaLista';
    const body = [
      `Email: ${data.email || ''}`,
      `Empresa: ${data.company || ''}`,
      `Rol: ${data.role || ''}`,
      '',
      data.interest || '',
    ].join('\n');
    const link = document.createElement('a');
    link.href = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    link.textContent = 'enviarlo por email';
    status.append('No se pudo registrar automáticamente; puedes ', link, '.');
  }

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
      showMailFallback(data, error);
    }
  });
})();
