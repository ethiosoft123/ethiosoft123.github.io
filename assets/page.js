// Ethiopian date for a Gregorian date, by Julian day number
const ethiopianMonths = ['Meskerem', 'Tikimt', 'Hidar', 'Tahsas', 'Tir', 'Yekatit', 'Megabit', 'Miyazya', 'Ginbot', 'Sene', 'Hamle', 'Nehase', 'Pagume'];
const ethiopianMonthsAmharic = ['መስከረም', 'ጥቅምት', 'ኅዳር', 'ታኅሣሥ', 'ጥር', 'የካቲት', 'መጋቢት', 'ሚያዝያ', 'ግንቦት', 'ሰኔ', 'ሐምሌ', 'ነሐሴ', 'ጳጉሜን'];

function toEthiopian(year, month, day) {
  const days = Date.UTC(year, month - 1, day) / 864e5 + 2440588 - 1723856;
  const inCycle = days % 1461;
  const inYear = inCycle % 365 + 365 * Math.floor(inCycle / 1460);
  return {
    year: 4 * Math.floor(days / 1461) + Math.floor(inCycle / 365) - Math.floor(inCycle / 1460),
    month: Math.floor(inYear / 30),
    day: inYear % 30 + 1,
  };
}

{
  const input = document.getElementById('date');
  const result = document.getElementById('ethiopian');
  const now = new Date();
  const pad = n => String(n).padStart(2, '0');
  input.value = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

  const convert = () => {
    if (!input.value || !input.validity.valid) {
      result.textContent = 'Pick a date between 1900 and 2100.';
      return;
    }
    const e = toEthiopian(...input.value.split('-').map(Number));
    const main = document.createElement('b');
    main.textContent = `${ethiopianMonths[e.month]} ${e.day}, ${e.year}`;
    const amharic = document.createElement('span');
    amharic.lang = 'am';
    amharic.textContent = `${ethiopianMonthsAmharic[e.month]} ${e.day}, ${e.year}`;
    result.replaceChildren('In the Ethiopian calendar', main, amharic);
  };
  input.addEventListener('input', convert);
  convert();

  // Screenshots open larger
  const zoom = document.getElementById('zoom');
  document.querySelectorAll('.shot').forEach(button => button.addEventListener('click', () => {
    const from = button.querySelector('img');
    const to = zoom.querySelector('img');
    to.src = from.src;
    to.alt = from.alt;
    zoom.showModal();
  }));
  zoom.addEventListener('click', () => zoom.close());
}
