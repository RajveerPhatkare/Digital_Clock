const hoursEl = document.getElementById('hours');
const minutesEl = document.getElementById('minutes');
const secondsEl = document.getElementById('seconds');
const ampmEl = document.getElementById('ampm');
const dateEl = document.getElementById('date');
const formatToggleBtn = document.getElementById('format-toggle');

// Alarm Elements
const alarmHInput = document.getElementById('alarm-h');
const alarmMInput = document.getElementById('alarm-m');
const alarmSInput = document.getElementById('alarm-s');
const setAlarmBtn = document.getElementById('set-alarm');
const alarmsList = document.getElementById('alarms-list');
const clockContainer = document.querySelector('.clock-container');

// Mode Switching Elements
const modeClockBtn = document.getElementById('mode-clock');
const modeStopwatchBtn = document.getElementById('mode-stopwatch');
const modeWorldBtn = document.getElementById('mode-world');
const sectionClock = document.getElementById('section-clock');
const sectionStopwatch = document.getElementById('section-stopwatch');
const sectionWorld = document.getElementById('section-world-clock');

// Stopwatch Elements
const swMin = document.getElementById('sw-min');
const swSec = document.getElementById('sw-sec');
const swMs = document.getElementById('sw-ms');
const swStartBtn = document.getElementById('sw-start');
const swStopBtn = document.getElementById('sw-stop');
const swResetBtn = document.getElementById('sw-reset');
const swLapBtn = document.getElementById('sw-lap');
const lapsList = document.getElementById('laps-list');

// World Clock Elements
const worldTimezoneSelect = document.getElementById('world-timezone-select');
const addWorldClockBtn = document.getElementById('add-world-clock');
const worldClocksContainer = document.getElementById('world-clocks-container');
let worldClocks = JSON.parse(localStorage.getItem('worldClocks')) || [];


let is24HourFormat = false;
let alarms = JSON.parse(localStorage.getItem('alarms')) || [];
let audioCtx = null;
let alarmTimeout = null;

// Stopwatch State
let swStartTime = 0;
let swElapsedTime = 0;
let swInterval = null;
let swLapCounter = 1;

// --- MODE SWITCHING ---
modeClockBtn.addEventListener('click', () => switchMode('clock'));
modeStopwatchBtn.addEventListener('click', () => switchMode('stopwatch'));
modeWorldBtn.addEventListener('click', () => switchMode('world'));

function switchMode(mode) {
    sectionClock.style.display = 'none';
    sectionStopwatch.style.display = 'none';
    sectionWorld.style.display = 'none';
    modeClockBtn.classList.remove('active');
    modeStopwatchBtn.classList.remove('active');
    modeWorldBtn.classList.remove('active');

    if (mode === 'clock') {
        sectionClock.style.display = 'block';
        modeClockBtn.classList.add('active');
    } else if (mode === 'stopwatch') {
        sectionStopwatch.style.display = 'block';
        modeStopwatchBtn.classList.add('active');
    } else if (mode === 'world') {
        sectionWorld.style.display = 'block';
        modeWorldBtn.classList.add('active');
    }
}

// --- CLOCK & ALARM LOGIC ---
function updateClock() {
    const now = new Date();
    let h = now.getHours();
    let m = now.getMinutes();
    let s = now.getSeconds();

    // Date
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    dateEl.innerText = now.toLocaleDateString(undefined, options);

    // Format Logic for Display
    let displayH = h;
    if (!is24HourFormat) {
        const ampm = h >= 12 ? 'PM' : 'AM';
        ampmEl.innerText = ampm;
        ampmEl.style.display = 'block';
        displayH = h % 12;
        displayH = displayH ? displayH : 12;
    } else {
        ampmEl.style.display = 'none';
    }

    // Pad with zeros for display
    const hStr = displayH < 10 ? '0' + displayH : displayH;
    const mStr = m < 10 ? '0' + m : m;
    const sStr = s < 10 ? '0' + s : s;

    // Update DOM
    hoursEl.innerText = hStr;
    minutesEl.innerText = mStr;
    secondsEl.innerText = sStr;

    // ALARM CHECK
    checkAlarms(h, m, s);

    // Update World Clocks too
    updateWorldClocksDisplay();
}

function checkAlarms(currentH, currentM, currentS) {
    alarms.forEach(alarm => {
        const alarmS = alarm.s !== undefined ? alarm.s : 0;
        if (alarm.h === currentH && alarm.m === currentM && alarmS === currentS) {
            triggerAlarm();
        }
    });
}

function triggerAlarm() {
    clockContainer.classList.add('alarm-ringing');
    playAlarmSound();
    // Stop after 5 seconds to let melody finish
    alarmTimeout = setTimeout(stopAlarm, 5000);
}

function stopAlarm() {
    clockContainer.classList.remove('alarm-ringing');
    if (alarmTimeout) clearTimeout(alarmTimeout);
}

clockContainer.addEventListener('click', () => {
    if (clockContainer.classList.contains('alarm-ringing')) {
        stopAlarm();
    }
});

function playAlarmSound() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();

    // Notes for "Spider-Man, Spider-Man, Does whatever a spider can"
    // C4, F4, F4, F4, E4, F4, G4, A4...
    // Let's do a recognizable simplified loop.
    const melody = [
        { note: 261.63, duration: 0.3 }, // C4 ("Spi")
        { note: 349.23, duration: 0.3 }, // F4 ("der")
        { note: 349.23, duration: 0.6 }, // F4 ("man") - hold

        { note: 246.94, duration: 0.3 }, // B3 ("Spi")
        { note: 329.63, duration: 0.3 }, // E4 ("der")
        { note: 329.63, duration: 0.6 }, // E4 ("man") - hold

        { note: 261.63, duration: 0.3 }, // C4
        { note: 349.23, duration: 0.3 }, // F4
        { note: 392.00, duration: 0.3 }, // G4
        { note: 440.00, duration: 0.6 }, // A4 ("Does what-")
        { note: 392.00, duration: 0.3 }, // G4 ("ev-")
        { note: 349.23, duration: 0.3 }, // F4 ("er")
        { note: 329.63, duration: 0.3 }, // E4 ("a")
        { note: 261.63, duration: 0.3 }, // C4 ("spi-")
        { note: 293.66, duration: 0.3 }, // D4 ("der")
        { note: 329.63, duration: 0.6 }, // E4 ("can")
    ];

    let noteTime = audioCtx.currentTime;

    melody.forEach(token => {
        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();

        osc.type = 'sawtooth'; // Classic synthesizer sound
        osc.frequency.setValueAtTime(token.note, noteTime);

        gainNode.gain.setValueAtTime(0.2, noteTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, noteTime + token.duration);

        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        osc.start(noteTime);
        osc.stop(noteTime + token.duration);

        noteTime += token.duration;
    });

    // Also loop it roughly for the duration
    // Since duration is limited to 3s (set previously), this melody fits within ~3-4s.
    // The previous loop logic might cut it off or overlap, so let's simplify to just playing this once.
    // The alarm duration logic (3s) will stop any potentially looping sounds if we had them, 
    // but here we maintain the timeout to stop visual ringing.
}

function addAlarm() {
    let h = parseInt(alarmHInput.value);
    let m = parseInt(alarmMInput.value);
    let s = parseInt(alarmSInput.value);
    const ampmSelect = document.getElementById('alarm-ampm');
    const ampm = ampmSelect ? ampmSelect.value : 'AM';

    if (isNaN(h)) h = 0;
    if (isNaN(m)) m = 0;
    if (isNaN(s)) s = 0;

    if (ampm === 'PM' && h !== 12) {
        h += 12;
    } else if (ampm === 'AM' && h === 12) {
        h = 0;
    }

    const alarm = {
        id: Date.now(),
        h: h,
        m: m,
        s: s
    };

    alarms.push(alarm);
    saveAlarms();
    renderAlarms();

    alarmHInput.value = '';
    alarmMInput.value = '';
    alarmSInput.value = '';

    showPopup();
}

function showPopup() {
    const popup = document.getElementById('alarm-popup');
    if (popup) {
        popup.classList.add('show');
        setTimeout(() => {
            popup.classList.remove('show');
        }, 2000);
    }
}

function deleteAlarm(id) {
    alarms = alarms.filter(alarm => alarm.id !== id);
    saveAlarms();
    renderAlarms();
}

function saveAlarms() {
    localStorage.setItem('alarms', JSON.stringify(alarms));
}

function renderAlarms() {
    alarmsList.innerHTML = '';
    alarms.forEach(alarm => {
        const li = document.createElement('li');
        li.classList.add('alarm-item');

        let displayH = alarm.h;
        let ampm = '';
        if (alarm.h >= 12) {
            ampm = 'PM';
            if (alarm.h > 12) displayH -= 12;
        } else {
            ampm = 'AM';
            if (displayH === 0) displayH = 12;
        }
        const mStr = alarm.m < 10 ? '0' + alarm.m : alarm.m;
        const sStr = (alarm.s !== undefined) ? (alarm.s < 10 ? '0' + alarm.s : alarm.s) : '00';

        li.innerHTML = `
            <span class="alarm-time">${displayH}:${mStr}:${sStr} ${ampm}</span>
            <button class="btn-delete" onclick="deleteAlarm(${alarm.id})">×</button>
        `;
        alarmsList.appendChild(li);
    });
}

setAlarmBtn.addEventListener('click', addAlarm);

formatToggleBtn.addEventListener('click', () => {
    is24HourFormat = !is24HourFormat;
    formatToggleBtn.innerText = is24HourFormat ? '12H Mode' : '24H Mode';
    updateClock();
});

// --- STOPWATCH LOGIC ---
function startStopwatch() {
    swStartTime = Date.now() - swElapsedTime;
    swInterval = setInterval(updateStopwatchDisplay, 10); // Update every 10ms
    swStartBtn.disabled = true;
    swStopBtn.disabled = false;
    swResetBtn.disabled = false;
    swLapBtn.disabled = false;
}

function stopStopwatch() {
    clearInterval(swInterval);
    swInterval = null;
    swStartBtn.disabled = false;
    swStopBtn.disabled = true;
}

function resetStopwatch() {
    stopStopwatch();
    swElapsedTime = 0;
    swLapCounter = 1;
    updateStopwatchDisplay(); // Reset display to 00:00.00
    lapsList.innerHTML = '';
    swResetBtn.disabled = true;
    swLapBtn.disabled = true;
}

function recordLap() {
    const li = document.createElement('li');
    li.classList.add('lap-item');
    li.innerHTML = `
        <span class="lap-number">Lap ${swLapCounter}</span>
        <span class="lap-time">${formatTime(swElapsedTime)}</span>
    `;
    // Insert at top
    lapsList.insertBefore(li, lapsList.firstChild);
    swLapCounter++;
}

function updateStopwatchDisplay() {
    // If running, calculate elapsed. If stopped, use stored elapsed.
    if (swInterval) {
        swElapsedTime = Date.now() - swStartTime;
    }

    // Format: MM:SS.ms
    const totalMs = swElapsedTime;
    const ms = Math.floor((totalMs % 1000) / 10); // Get first 2 digits of ms
    const totalSeconds = Math.floor(totalMs / 1000);
    const sec = totalSeconds % 60;
    const min = Math.floor(totalSeconds / 60);

    swMin.innerText = min < 10 ? '0' + min : min;
    swSec.innerText = sec < 10 ? '0' + sec : sec;
    swMs.innerText = ms < 10 ? '0' + ms : ms;
}

function formatTime(msTime) {
    const ms = Math.floor((msTime % 1000) / 10);
    const totalSeconds = Math.floor(msTime / 1000);
    const sec = totalSeconds % 60;
    const min = Math.floor(totalSeconds / 60);

    const mStr = min < 10 ? '0' + min : min;
    const sStr = sec < 10 ? '0' + sec : sec;
    const msStr = ms < 10 ? '0' + ms : ms;

    return `${mStr}:${sStr}.${msStr}`;
}

swStartBtn.addEventListener('click', startStopwatch);
swStopBtn.addEventListener('click', stopStopwatch);
swResetBtn.addEventListener('click', resetStopwatch);
swLapBtn.addEventListener('click', recordLap);


// --- WORLD CLOCK LOGIC ---
function addWorldClock() {
    const timezone = worldTimezoneSelect.value;
    if (!worldClocks.includes(timezone)) {
        worldClocks.push(timezone);
        saveWorldClocks();
        renderWorldClocks();
    } else {
        alert("Clock for this timezone already exists!");
    }
}

function deleteWorldClock(timezone) {
    worldClocks = worldClocks.filter(tz => tz !== timezone);
    saveWorldClocks();
    renderWorldClocks();
}

function saveWorldClocks() {
    localStorage.setItem('worldClocks', JSON.stringify(worldClocks));
}

function renderWorldClocks() {
    worldClocksContainer.innerHTML = '';
    worldClocks.forEach(tz => {
        const div = document.createElement('div');
        div.classList.add('world-clock-card');

        // Use a placeholder, updated by updateWorldClocksDisplay
        const city = tz.split('/')[1].replace('_', ' ');

        div.innerHTML = `
            <button class="wc-delete" onclick="deleteWorldClock('${tz}')">×</button>
            <div class="wc-city">${city}</div>
            <div class="wc-time" id="time-${tz}">--:--</div>
            <div class="wc-date" id="date-${tz}">--</div>
        `;
        worldClocksContainer.appendChild(div);
    });
    updateWorldClocksDisplay();
}

function updateWorldClocksDisplay() {
    const now = new Date();
    worldClocks.forEach(tz => {
        const timeEl = document.getElementById(`time-${tz}`);
        const dateEl = document.getElementById(`date-${tz}`);
        if (timeEl && dateEl) {
            const timeString = now.toLocaleTimeString('en-US', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: !is24HourFormat });
            const dateString = now.toLocaleDateString('en-US', { timeZone: tz, weekday: 'short', month: 'short', day: 'numeric' });

            timeEl.innerText = timeString;
            dateEl.innerText = dateString;
        }
    });
}

addWorldClockBtn.addEventListener('click', addWorldClock);


// Initialize
updateClock();
renderAlarms();
renderWorldClocks();
setInterval(updateClock, 1000);
