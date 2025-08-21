// Configurazione del cubo
const CUBE_SIZE = 3;
const COLORS = {
    front: 0xff0000,    // Rosso
    back: 0x0000ff,     // Blu
    left: 0x00ff00,     // Verde
    right: 0xffff00,    // Giallo
    top: 0xffffff,      // Bianco
    bottom: 0xff8000    // Arancione
};

// Variabili globali
let scene, camera, renderer;
let cubeGroup;
let isDragging = false;
let previousMousePosition = { x: 0, y: 0 };
let rotationX = 0, rotationY = 0;
let timerInterval;
let startTime = 0;
let isTimerRunning = false;
let isPaused = false;
let isSolved = true;
let selectedFace = null;
let animationId = null;

// Inizializzazione
function init() {
    // Creazione della scena
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a1a2e);
    
    // Creazione della telecamera
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = 5;
    
    // Creazione del renderer
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    document.getElementById('canvas-container').appendChild(renderer.domElement);
    
    // Aggiunta della luce
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);
    
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(1, 1, 1);
    scene.add(directionalLight);
    
    // Creazione del gruppo del cubo
    cubeGroup = new THREE.Group();
    scene.add(cubeGroup);
    
    // Creazione del cubo
    createCube();
    
    // Aggiunta degli eventi del mouse
    setupEventListeners();
    
    // Avvio del rendering
    animate();
    
    // Inizializzazione del timer
    updateTimer();
}

// Creazione del cubo 3D
function createCube() {
    // Rimuovi eventuali cubetti esistenti
    while (cubeGroup.children.length > 0) {
        cubeGroup.remove(cubeGroup.children[0]);
    }
    
    // Creazione dei cubetti
    for (let x = 0; x < CUBE_SIZE; x++) {
        for (let y = 0; y < CUBE_SIZE; y++) {
            for (let z = 0; z < CUBE_SIZE; z++) {
                // Non creare il cubetto centrale (che non è visibile)
                if (x === 1 && y === 1 && z === 1) continue;
                
                const cube = createCubelet(x, y, z);
                cubeGroup.add(cube);
            }
        }
    }
    
    // Resetta lo stato del cubo
    resetCubeState();
}

// Creazione di un singolo cubetto
function createCubelet(x, y, z) {
    const geometry = new THREE.BoxGeometry(0.9, 0.9, 0.9);
    
    // Creazione dei materiali per ogni faccia
    const materials = [];
    
    // Fronte (faccia davanti)
    materials.push(new THREE.MeshPhongMaterial({ color: COLORS.front }));
    // Retro (faccia dietro)
    materials.push(new THREE.MeshPhongMaterial({ color: COLORS.back }));
    // Sinistra
    materials.push(new THREE.MeshPhongMaterial({ color: COLORS.left }));
    // Destra
    materials.push(new THREE.MeshPhongMaterial({ color: COLORS.right }));
    // Alto
    materials.push(new THREE.MeshPhongMaterial({ color: COLORS.top }));
    // Basso
    materials.push(new THREE.MeshPhongMaterial({ color: COLORS.bottom }));
    
    const cubelet = new THREE.Mesh(geometry, materials);
    
    // Posizionamento del cubetto
    cubelet.position.x = x - 1;
    cubelet.position.y = y - 1;
    cubelet.position.z = z - 1;
    
    return cubelet;
}

// Resetta lo stato del cubo
function resetCubeState() {
    // Tutti i cubetti sono nella loro posizione originale
    // Questo è un cubo risolto
    isSolved = true;
    document.getElementById('status').textContent = 'Risolto';
    updateTimer();
}

// Impostazione degli eventi del mouse
function setupEventListeners() {
    const canvas = renderer.domElement;
    
    canvas.addEventListener('mousedown', onMouseDown);
    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('mouseup', onMouseUp);
    canvas.addEventListener('wheel', onMouseWheel);
    
    // Touch events for mobile
    canvas.addEventListener('touchstart', onTouchStart);
    canvas.addEventListener('touchmove', onTouchMove);
    canvas.addEventListener('touchend', onTouchEnd);
    
    // Pulsanti
    document.getElementById('scramble').addEventListener('click', scrambleCube);
    document.getElementById('pause').addEventListener('click', togglePause);
    
    // Layer buttons
    const layerButtons = document.querySelectorAll('.layer-btn');
    layerButtons.forEach(button => {
        button.addEventListener('click', function() {
            const face = this.getAttribute('data-face');
            // Default to clockwise rotation
            rotateLayer(face, true);
        });
    });
    
    // Keyboard controls
    document.addEventListener('keydown', handleKeyDown);
    
    // Win screen
    document.getElementById('save-score').addEventListener('click', saveScore);
    document.getElementById('close-leaderboard').addEventListener('click', hideLeaderboard);
    
    // Resize
    window.addEventListener('resize', onWindowResize);
}

// Gestione della pressione di tasti
function handleKeyDown(event) {
    // Evita l'azione predefinita per i tasti di controllo
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
        event.preventDefault();
    }
    
    // Mappa i tasti alle facce del cubo
    switch(event.key.toLowerCase()) {
        case 'f': // Front
            rotateLayer('front', true);
            break;
        case 'b': // Back
            rotateLayer('back', true);
            break;
        case 'l': // Left
            rotateLayer('left', true);
            break;
        case 'r': // Right
            rotateLayer('right', true);
            break;
        case 'u': // Top
            rotateLayer('top', true);
            break;
        case 'd': // Bottom
            rotateLayer('bottom', true);
            break;
        case 'shift+f': // Front counter-clockwise
            rotateLayer('front', false);
            break;
        case 'shift+b': // Back counter-clockwise
            rotateLayer('back', false);
            break;
        case 'shift+l': // Left counter-clockwise
            rotateLayer('left', false);
            break;
        case 'shift+r': // Right counter-clockwise
            rotateLayer('right', false);
            break;
        case 'shift+u': // Top counter-clockwise
            rotateLayer('top', false);
            break;
        case 'shift+d': // Bottom counter-clockwise
            rotateLayer('bottom', false);
            break;
    }
}

// Gestione del mouse down
function onMouseDown(event) {
    isDragging = true;
    previousMousePosition = {
        x: event.clientX,
        y: event.clientY
    };
}

// Gestione del mouse move
function onMouseMove(event) {
    if (isDragging) {
        const deltaX = event.clientX - previousMousePosition.x;
        const deltaY = event.clientY - previousMousePosition.y;
        
        rotationY += deltaX * 0.01;
        rotationX += deltaY * 0.01;
        
        cubeGroup.rotation.x = rotationX;
        cubeGroup.rotation.y = rotationY;
        
        previousMousePosition = {
            x: event.clientX,
            y: event.clientY
        };
    }
}

// Gestione del mouse up
function onMouseUp() {
    isDragging = false;
}

// Gestione della rotella del mouse (zoom)
function onMouseWheel(event) {
    event.preventDefault();
    camera.position.z += event.deltaY * 0.01;
    camera.position.z = Math.min(Math.max(camera.position.z, 3), 10);
}

// Gestione touch start
function onTouchStart(event) {
    if (event.touches.length === 1) {
        isDragging = true;
        previousMousePosition = {
            x: event.touches[0].clientX,
            y: event.touches[0].clientY
        };
        event.preventDefault();
    }
}

// Gestione touch move
function onTouchMove(event) {
    if (isDragging && event.touches.length === 1) {
        const deltaX = event.touches[0].clientX - previousMousePosition.x;
        const deltaY = event.touches[0].clientY - previousMousePosition.y;
        
        rotationY += deltaX * 0.01;
        rotationX += deltaY * 0.01;
        
        cubeGroup.rotation.x = rotationX;
        cubeGroup.rotation.y = rotationY;
        
        previousMousePosition = {
            x: event.touches[0].clientX,
            y: event.touches[0].clientY
        };
        event.preventDefault();
    }
}

// Gestione touch end
function onTouchEnd() {
    isDragging = false;
}

// Ridimensionamento della finestra
function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

// Funzione di animazione
function animate() {
    animationId = requestAnimationFrame(animate);
    renderer.render(scene, camera);
}

// Funzione per mescolare il cubo
function scrambleCube() {
    // Resetta il timer se non è in esecuzione
    if (!isTimerRunning) {
        startTimer();
    }
    
    // Esegui un numero casuale di mosse
    const moves = 20;
    for (let i = 0; i < moves; i++) {
        // Seleziona una faccia casuale e una direzione casuale
        const faces = ['front', 'back', 'left', 'right', 'top', 'bottom'];
        const face = faces[Math.floor(Math.random() * faces.length)];
        const clockwise = Math.random() > 0.5;
        
        // Esegui la mossa
        rotateLayer(face, clockwise);
    }
    
    // Imposta lo stato del cubo come non risolto
    isSolved = false;
    document.getElementById('status').textContent = 'In gioco';
}

// Funzione per ruotare un layer del cubo
function rotateLayer(face, clockwise) {
    // Avvia il timer se non è già in esecuzione
    if (!isTimerRunning) {
        startTimer();
    }
    
    // Imposta lo stato del cubo come non risolto
    if (isSolved) {
        isSolved = false;
        document.getElementById('status').textContent = 'In gioco';
    }
    
    // Trova tutti i cubetti che appartengono al layer da ruotare
    const cubesToRotate = [];
    const layerPosition = 1; // Il layer centrale (posizione 1) è quello che vogliamo ruotare
    
    // Identifica i cubetti che fanno parte del layer da ruotare
    for (let i = 0; i < cubeGroup.children.length; i++) {
        const cubelet = cubeGroup.children[i];
        let include = false;
        
        switch(face) {
            case 'front':
                if (Math.abs(cubelet.position.z - layerPosition) < 0.1) {
                    include = true;
                }
                break;
            case 'back':
                if (Math.abs(cubelet.position.z - (-layerPosition)) < 0.1) {
                    include = true;
                }
                break;
            case 'left':
                if (Math.abs(cubelet.position.x - (-layerPosition)) < 0.1) {
                    include = true;
                }
                break;
            case 'right':
                if (Math.abs(cubelet.position.x - layerPosition) < 0.1) {
                    include = true;
                }
                break;
            case 'top':
                if (Math.abs(cubelet.position.y - layerPosition) < 0.1) {
                    include = true;
                }
                break;
            case 'bottom':
                if (Math.abs(cubelet.position.y - (-layerPosition)) < 0.1) {
                    include = true;
                }
                break;
        }
        
        if (include) {
            cubesToRotate.push({
                cubelet: cubelet,
                originalPosition: cubelet.position.clone(),
                originalRotation: cubelet.rotation.clone()
            });
        }
    }
    
    // Calcola l'asse di rotazione e l'angolo
    let rotationAxis = new THREE.Vector3();
    let rotationAngle = clockwise ? -Math.PI/2 : Math.PI/2;
    
    switch(face) {
        case 'front':
            rotationAxis.set(0, 0, 1); // Rotazione attorno all'asse Z
            break;
        case 'back':
            rotationAxis.set(0, 0, -1); // Rotazione attorno all'asse Z
            break;
        case 'left':
            rotationAxis.set(-1, 0, 0); // Rotazione attorno all'asse X
            break;
        case 'right':
            rotationAxis.set(1, 0, 0); // Rotazione attorno all'asse X
            break;
        case 'top':
            rotationAxis.set(0, 1, 0); // Rotazione attorno all'asse Y
            break;
        case 'bottom':
            rotationAxis.set(0, -1, 0); // Rotazione attorno all'asse Y
            break;
    }
    
    // Anima la rotazione
    const startTime = Date.now();
    const duration = 200; // ms
    
    function animateRotation() {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        // Interpolazione lineare per la posizione e la rotazione
        for (let i = 0; i < cubesToRotate.length; i++) {
            const cubeInfo = cubesToRotate[i];
            const cubelet = cubeInfo.cubelet;
            
            // Interpola la posizione
            cubelet.position.lerpVectors(
                cubeInfo.originalPosition,
                cubeInfo.originalPosition.clone().applyAxisAngle(rotationAxis, rotationAngle * progress),
                progress
            );
            
            // Interpola la rotazione
            cubelet.rotation.set(0, 0, 0);
            cubelet.rotation.applyAxisAngle(rotationAxis, rotationAngle * progress);
        }
        
        if (progress < 1) {
            requestAnimationFrame(animateRotation);
        } else {
            // Assicurati che i cubetti siano nella posizione corretta dopo la rotazione
            for (let i = 0; i < cubesToRotate.length; i++) {
                const cubeInfo = cubesToRotate[i];
                const cubelet = cubeInfo.cubelet;
                
                // Applica la rotazione finale
                cubelet.position.applyAxisAngle(rotationAxis, rotationAngle);
                cubelet.rotation.applyAxisAngle(rotationAxis, rotationAngle);
                
                // Aggiusta la posizione per assicurare che sia esattamente nel posto giusto
                adjustCubeletPosition(cubelet, face);
            }
        }
    }
    
    animateRotation();
}

// Funzione per aggiustare la posizione di un cubetto dopo la rotazione
function adjustCubeletPosition(cubelet, face) {
    // Questa funzione assicura che i cubetti siano posizionati correttamente dopo la rotazione
    const gridSize = 2; // La distanza tra i centri dei cubetti è 2 (3 cubetti, quindi 2 unità di distanza)
    
    // Arrotonda le coordinate per assicurare che siano esattamente su una griglia
    switch(face) {
        case 'front':
        case 'back':
            cubelet.position.x = Math.round(cubelet.position.x);
            cubelet.position.y = Math.round(cubelet.position.y);
            break;
        case 'left':
        case 'right':
            cubelet.position.y = Math.round(cubelet.position.y);
            cubelet.position.z = Math.round(cubelet.position.z);
            break;
        case 'top':
        case 'bottom':
            cubelet.position.x = Math.round(cubelet.position.x);
            cubelet.position.z = Math.round(cubelet.position.z);
            break;
    }
}

// Funzione per avviare il timer
function startTimer() {
    if (!isTimerRunning) {
        isTimerRunning = true;
        isPaused = false;
        startTime = Date.now() - (startTime || 0);
        timerInterval = setInterval(updateTimer, 10);
    }
}

// Funzione per mettere in pausa il timer
function togglePause() {
    if (!isTimerRunning) return;
    
    isPaused = !isPaused;
    document.getElementById('pause').textContent = isPaused ? 'Riprendi' : 'Pausa';
    
    if (isPaused) {
        clearInterval(timerInterval);
    } else {
        startTimer();
    }
}

// Funzione per aggiornare il timer
function updateTimer() {
    if (!isTimerRunning || isPaused) return;
    
    const elapsed = Date.now() - startTime;
    const minutes = Math.floor(elapsed / 60000);
    const seconds = Math.floor((elapsed % 60000) / 1000);
    const milliseconds = Math.floor((elapsed % 1000) / 10);
    
    const timerDisplay = document.getElementById('timer');
    timerDisplay.textContent = 
        `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${milliseconds.toString().padStart(2, '0')}`;
}

// Funzione per salvare il punteggio
function saveScore() {
    const playerName = document.getElementById('player-name').value.trim();
    const time = document.getElementById('win-time').textContent;
    
    if (!playerName) {
        alert('Inserisci il tuo nome!');
        return;
    }
    
    // Salva il punteggio nei cookie
    saveScoreToCookie(playerName, time);
    
    // Mostra la classifica
    showLeaderboard();
    
    // Nascondi lo schermo di vittoria
    document.getElementById('win-screen').classList.add('hidden');
}

// Funzione per salvare il punteggio nei cookie
function saveScoreToCookie(name, time) {
    // Recupera i punteggi esistenti
    let scores = getScoresFromCookie();
    
    // Aggiungi il nuovo punteggio
    scores.push({ name, time });
    
    // Ordina i punteggi (dal più veloce al più lento)
    scores.sort((a, b) => {
        // Converte i tempi in millisecondi per confronto
        const timeA = parseTime(a.time);
        const timeB = parseTime(b.time);
        return timeA - timeB;
    });
    
    // Mantieni solo i primi 10
    scores = scores.slice(0, 10);
    
    // Salva i punteggi aggiornati
    document.cookie = `rubik_scores=${JSON.stringify(scores)}; max-age=31536000`;
}

// Funzione per ottenere i punteggi dai cookie
function getScoresFromCookie() {
    const name = "rubik_scores=";
    const decodedCookie = decodeURIComponent(document.cookie);
    const ca = decodedCookie.split(';');
    
    for(let i = 0; i < ca.length; i++) {
        let c = ca[i];
        while (c.charAt(0) === ' ') {
            c = c.substring(1);
        }
        if (c.indexOf(name) === 0) {
            return JSON.parse(c.substring(name.length, c.length));
        }
    }
    return [];
}

// Funzione per analizzare il tempo
function parseTime(timeString) {
    const [minutes, secondsMs] = timeString.split(':');
    const [seconds, milliseconds] = secondsMs.split('.');
    
    return (parseInt(minutes) * 60 * 1000) + 
           (parseInt(seconds) * 1000) + 
           parseInt(milliseconds);
}

// Funzione per mostrare la classifica
function showLeaderboard() {
    const scores = getScoresFromCookie();
    const leaderboardList = document.getElementById('leaderboard-list');
    
    // Svuota la lista
    leaderboardList.innerHTML = '';
    
    // Aggiungi i punteggi
    scores.forEach((score, index) => {
        const li = document.createElement('li');
        li.textContent = `${index + 1}. ${score.name} - ${score.time}`;
        leaderboardList.appendChild(li);
    });
    
    document.getElementById('leaderboard').classList.remove('hidden');
}

// Funzione per nascondere la classifica
function hideLeaderboard() {
    document.getElementById('leaderboard').classList.add('hidden');
}

// Inizializzazione quando la pagina è caricata
window.addEventListener('load', init);

// Gestione del resize della finestra
window.addEventListener('resize', function() {
    if (renderer && camera) {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    }
});
