const post = async (path, data) => {
  const response = await fetch('/api/' + path, {
    method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(data)
  });
  if (!response.ok) throw new Error('Request failed');
};
const track = kind => post('events', {kind}).catch(() => {});
track('view');
document.addEventListener('click', event => {
  if (event.target.closest('a.cta, #useRecommendation')) track('cta');
});
$('quoteForm').onsubmit = async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button');
  if (button.disabled) return;
  button.disabled = true;
  try {
    await post('inquiries', {
      vehicle: $('quoteVehicle').value, service: $('quoteService').value,
      contact: $('contact').value, branch: $('quoteBranch').value
    });
    form.reset();
    $('quoteResult').textContent = 'Your inquiry was saved for the staff team.';
  } catch {
    $('quoteResult').textContent = 'Your inquiry could not be confirmed. Please check your details and connection.';
  } finally { button.disabled = false; }
};
async function loadMedia() {
  const response = await fetch('/api/media');
  if (!response.ok) return;
  const available = await response.json();
  const portfolio = cars.filter(([,slug]) => available.includes('/assets/' + slug + '.webp'));
  if (portfolio.length) {
    cars.splice(0, cars.length, ...portfolio);
    $('garageContent').hidden = false;
    $('garagePending').hidden = true;
    $('home').style.backgroundImage = 'url(/assets/' + cars[0][1] + '.webp)';
    video.poster = '/assets/' + cars[0][1] + '.webp';
    cars.forEach(([name], i) => {
      const button = document.createElement('button');
      button.textContent = name;
      button.onclick = () => show(i);
      $('thumbs').append(button);
    });
    show(0);
  }
  if (available.includes('/assets/hero.mp4') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    video.src = '/assets/hero.mp4';
    video.play().then(() => $('motion').hidden = false).catch(() => {});
  }
  if (available.includes('/assets/lamborghini.mp4')) {
    $('processVideo').src = '/assets/lamborghini.mp4';
    $('processPanel').hidden = false;
  }
}
loadMedia().catch(() => {});
