const testBtn = document.getElementById('testBtn');
const resultBox = document.getElementById('resultBox');

testBtn.addEventListener('click', async () => {
  resultBox.textContent = 'Testing connection to MySQL...';
  try {
    const response = await fetch('/api/health');
    const data = await response.json();
    resultBox.textContent = JSON.stringify(data, null, 2);
  } catch (err) {
    resultBox.textContent = 'Error: ' + err.message;
  }
});