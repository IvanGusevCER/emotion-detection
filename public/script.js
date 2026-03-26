const video = document.getElementById('video');
const overlay = document.getElementById('overlay');
const container = document.getElementById('vid-container');
const loader = document.getElementById('loader');
const statsPanel = document.getElementById('stats');
const snapBtn = document.getElementById('snap-btn');

// --- LISAFUNKTSIOON 1: Figma piltide laadimine (Загрузка картинок из Figma) ---
const figmaImages = {
    happy: new Image(),
    sad: new Image(),
    angry: new Image(),
    neutral: new Image()
};
figmaImages.happy.src = 'assets/happy.png';
figmaImages.sad.src = 'assets/sad.png';
figmaImages.angry.src = 'assets/angry.png';
figmaImages.neutral.src = 'assets/neutral.png';

let currentEmotion = "";

// 1. Samm: Laeme AI mudelid (Загружаем веса нейросети из интернета)
Promise.all([
    faceapi.nets.tinyFaceDetector.loadFromUri('https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@master/weights'),
    faceapi.nets.faceExpressionNet.loadFromUri('https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@master/weights')
]).then(startVideo);

// 2. Samm: Käivitame veebikaamera (Включаем веб-камеру)
function startVideo() {
    navigator.mediaDevices.getUserMedia({ video: true })
        .then(stream => {
            video.srcObject = stream;
            loader.style.display = 'none';
            container.style.display = 'block';
            statsPanel.style.display = 'flex';
            snapBtn.style.display = 'block';
        })
        .catch(err => {
            console.error("Kaamera viga:", err);
            loader.innerHTML = "Palun luba kaamera kasutamist!";
        });
}

// 3. Samm: Analüüsime videot reaalajas (Анализ кадров в реальном времени)
video.addEventListener('play', () => {
    const ctx = overlay.getContext('2d');
    const displaySize = { width: video.width, height: video.height };
    faceapi.matchDimensions(overlay, displaySize);

    setInterval(async () => {
        // Tuvastame näod ja emotsioonid (Находим лицо и эмоции)
        const detections = await faceapi.detectAllFaces(video, new faceapi.TinyFaceDetectorOptions()).withFaceExpressions();
        const resizedDetections = faceapi.resizeResults(detections, displaySize);

        // Puhastame eelmise kaadri (Очищаем холст перед новым кадром)
        ctx.clearRect(0, 0, overlay.width, overlay.height);

        if (resizedDetections.length > 0) {
            const data = resizedDetections[0];
            const expressions = data.expressions;
            const box = data.detection.box;

            // Uuendame statistikat (Обновляем проценты)
            document.getElementById('val-happy').innerText = Math.round(expressions.happy * 100);
            document.getElementById('val-sad').innerText = Math.round(expressions.sad * 100);
            document.getElementById('val-angry').innerText = Math.round(expressions.angry * 100);
            document.getElementById('val-neutral').innerText = Math.round(expressions.neutral * 100);

            // Leiame domineeriva emotsiooni (Ищем самую сильную эмоцию)
            let maxEmotion = 'neutral';
            let maxValue = 0;
            for (const [emotion, value] of Object.entries(expressions)) {
                if (value > maxValue) {
                    maxValue = value;
                    maxEmotion = emotion;
                }
            }

            // --- PÕHIÜLESANNE: Tausta muutmine (Меняем фон в зависимости от эмоции) ---
            updateAppColors(maxEmotion);

            // --- LISAFUNKTSIOON 1: Joonistame Figma pildi näo kõrvale (Рисуем картинку из Фигмы) ---
            if (['happy', 'sad', 'angry', 'neutral'].includes(maxEmotion) && figmaImages[maxEmotion].complete) {
                // Joonistame pildi näost paremale
                ctx.drawImage(figmaImages[maxEmotion], box.x + box.width + 20, box.y, 100, 100);
            }

            // --- LISAFUNKTSIOON 5: Heli tagasiside (Озвучка при смене настроения) ---
            if (currentEmotion !== maxEmotion && maxValue > 0.8) {
                currentEmotion = maxEmotion;
                speakEmotion(maxEmotion);
            }
        }
    }, 200); // Kontrollime iga 200ms tagant (Проверяем каждые 200мс)
});

// Funktsioon tausta ja varjude muutmiseks
function updateAppColors(emotion) {
    const colors = {
        happy: { bg: '#27ae60', glow: 'rgba(46, 204, 113, 0.8)' },  // Roheline
        sad: { bg: '#2980b9', glow: 'rgba(52, 152, 219, 0.8)' },    // Sinine
        angry: { bg: '#c0392b', glow: 'rgba(231, 76, 60, 0.8)' },   // Punane
        neutral: { bg: '#2c3e50', glow: 'rgba(255, 255, 255, 0.3)' } // Hall/Tumesinine
    };

    if(colors[emotion]) {
        document.body.style.backgroundColor = colors[emotion].bg;
        container.style.boxShadow = `0 0 40px ${colors[emotion].glow}`; // Lisafunktsioon 2
    }
}

// Funktsioon emotsiooni välja ütlemiseks (Eesti keeles)
function speakEmotion(emotion) {
    const translations = { happy: "Sa oled rõõmus!", sad: "Ära ole kurb!", angry: "Oled vihane!", neutral: "Neutraalne." };
    if(translations[emotion]) {
        const speech = new SpeechSynthesisUtterance(translations[emotion]);
        speech.lang = "et-EE"; // Eesti keel
        window.speechSynthesis.speak(speech);
    }
}

// --- LISAFUNKTSIOON 4: Pildi tegemine (Создание скриншота экрана) ---
snapBtn.addEventListener('click', () => {
    const snapCanvas = document.createElement('canvas');
    snapCanvas.width = video.width;
    snapCanvas.height = video.height;
    const snapCtx = snapCanvas.getContext('2d');
    
    // Joonistame video ja Figma pildi ühele lõuendile
    snapCtx.drawImage(video, 0, 0, snapCanvas.width, snapCanvas.height);
    snapCtx.drawImage(overlay, 0, 0, snapCanvas.width, snapCanvas.height);
    
    // Laeme alla
    const link = document.createElement('a');
    link.download = `emotsioon_${currentEmotion}.png`;
    link.href = snapCanvas.toDataURL();
    link.click();
});