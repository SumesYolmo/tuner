const noteElem = document.getElementById('note');
const freqElem = document.getElementById('frequency');
const needleElem = document.getElementById('needle');
const startBtn = document.getElementById('start-btn');

const guitarStrings = [
    {note: 'E4', freq: 329.63},
    {note: 'B3', freq: 246.94},
    {note: 'G3', freq: 196.00},
    {note: 'D3', freq: 146.83},
    {note: 'A2', freq: 110.00},
    {note: 'E2', freq: 82.41},
];

// Auto-correlation pitch detection (simple, works in browser)
function autoCorrelate(buffer, sampleRate) {
    let SIZE = buffer.length;
    let sum = 0;
    for (let i = 0; i < SIZE; i++) sum += buffer[i] * buffer[i];
    if (Math.sqrt(sum / SIZE) < 0.01) return -1;

    let c = new Array(SIZE).fill(0);
    for (let i = 0; i < SIZE; i++)
        for (let j = 0; j < SIZE - i; j++)
            c[i] += buffer[j] * buffer[j + i];

    let d = 0;
    while (c[d] > c[d + 1]) d++;

    let maxval = -1;
    let maxpos = -1;
    for (let i = d; i < SIZE; i++)
        if (c[i] > maxval) { maxval = c[i]; maxpos = i; }

    if (maxpos === 0) return -1;
    return sampleRate / maxpos;
}

function getClosestString(freq) {
    let minDiff = Infinity;
    let closest = null;
    for (let string of guitarStrings) {
        let diff = Math.abs(freq - string.freq);
        if (diff < minDiff) {
            minDiff = diff;
            closest = string;
        }
    }
    return closest;
}

async function startTuning() {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const source = audioContext.createMediaStreamSource(stream);
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 2048;
    const dataArray = new Float32Array(analyser.fftSize);
    source.connect(analyser);

    function updatePitch() {
        analyser.getFloatTimeDomainData(dataArray);
        const pitch = autoCorrelate(dataArray, audioContext.sampleRate);
        if (pitch !== -1) {
            freqElem.textContent = pitch.toFixed(2) + ' Hz';
            const closest = getClosestString(pitch);
            noteElem.textContent = closest.note;
            const diff = pitch - closest.freq;
            needleElem.style.transform = `rotate(${diff * 3}deg)`;
            needleElem.style.background = Math.abs(diff) < 1 ? 'lime' : 'red';
        } else {
            freqElem.textContent = '0 Hz';
            noteElem.textContent = '--';
            needleElem.style.transform = 'rotate(0deg)';
            needleElem.style.background = 'red';
        }
        requestAnimationFrame(updatePitch);
    }

    updatePitch();
}

startBtn.onclick = startTuning;
