const form = document.querySelector<HTMLFormElement>('.message-form')!
const submit = form.querySelector<HTMLButtonElement>('.submit')!
const label = submit.querySelector('span')!
const status = form.querySelector<HTMLElement>('[role=status]')!
const fallback = form.querySelector<HTMLButtonElement>('.draft')!
const { recipient } = form.dataset
submit.disabled = false

function draft() {
  if (!form.reportValidity()) return
  const { name, email, subject, message } = Object.fromEntries(new FormData(form))
  const body = String(message) + '\r\n\r\n' + name + ' <' + email + '>'
  status.textContent = 'Send the draft in your email app. If it didn’t open, email ' + recipient + ' directly.'
  window.location.href = 'mailto:' + recipient + '?subject=' + encodeURIComponent(String(subject)) + '&body=' + encodeURIComponent(body)
}

fallback.addEventListener('click', draft)
form.addEventListener('submit', async event => {
  event.preventDefault()
  if (submit.disabled || !recipient) return
  const data = new FormData(form)
  if (data.get('_honey')) return

  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 8000)
  const fields = Array.from(form.querySelectorAll('input, textarea')) as (HTMLInputElement | HTMLTextAreaElement)[]
  const subject = String(data.get('subject')).replace(/[\r\n]/g, ' ').trim()
  submit.disabled = true
  fields.forEach(field => field.readOnly = true)
  fallback.hidden = true
  label.textContent = 'Sending…'
  status.textContent = ''
  try {
    const response = await fetch('https://formsubmit.co/ajax/' + recipient, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      redirect: 'error',
      body: JSON.stringify({
        name: data.get('name'),
        email: data.get('email'),
        message: data.get('message'),
        _subject: 'Portfolio enquiry — ' + subject,
        _template: 'table',
        _honey: ''
      }),
      signal: controller.signal
    })
    const result = await response.json()
    if (/activat|confirm your (form|email)/i.test(result?.message ?? '')) {
      status.textContent = 'This form is awaiting activation. Please use your email app to reach Arbaj directly.'
      fallback.hidden = false
      return
    }
    if (!response.ok || ![true, 'true'].includes(result?.success)) {
      throw new Error('Submission not confirmed')
    }
    form.reset()
    status.textContent = 'Thanks! Your message was submitted.'
  } catch {
    status.textContent = controller.signal.aborted
      ? 'Sending took too long to confirm. Your message is still here.'
      : 'Couldn’t confirm sending. Try again or use your email app.'
    fallback.hidden = false
  } finally {
    clearTimeout(timeout)
    fields.forEach(field => field.readOnly = false)
    submit.disabled = false
    label.textContent = 'Send message'
  }
})
